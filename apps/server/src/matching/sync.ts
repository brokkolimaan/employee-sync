import type { EmployeeRecord, MatchResult } from '@employee-sync/shared';
import type { PlatformClient } from '../platform/PlatformClient.js';
import type Database from 'better-sqlite3';
import { matchEmployees } from './match.js';
import { targetToEmployeeRecord } from './platformAdapter.js';

interface SyncOptions {
  dryRun: boolean;
}

export interface SyncSummary {
  matched: number;
  updated: number;
  new: number;
  missing: number;
  conflicts: number;
  errors: Array<{ externalKey: string; error: string }>;
  results: MatchResult[];
}

export async function syncEmployees(
  db: Database.Database,
  client: PlatformClient,
  newRecords: EmployeeRecord[],
  options: SyncOptions
): Promise<SyncSummary> {
  const summary: SyncSummary = {
    matched: 0, updated: 0, new: 0, missing: 0, conflicts: 0, errors: [], results: [],
  };

  const [platformEmployees, languagesList] = await Promise.all([
    client.listEmployees(),
    client.listLanguages(),
  ]);

  const languages = new Map<number, string>();
  for (const l of languagesList) languages.set(l.id, l.name);

  const byInternalId = new Map<number, any>();
  const byEmail = new Map<string, any>();
  for (const emp of platformEmployees) {
    byInternalId.set(emp.id, emp);
    if (emp.email) byEmail.set(String(emp.email).toLowerCase(), emp);
  }

  const getMapping = db.prepare('SELECT internal_id FROM mapping WHERE external_key = ?');
  const upsertMapping = db.prepare(`
    INSERT INTO mapping (external_key, internal_id, last_email, last_sync)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(external_key) DO UPDATE SET
      internal_id = excluded.internal_id,
      last_email = excluded.last_email,
      last_sync = excluded.last_sync
  `);

  const oldRecords: EmployeeRecord[] = [];
  for (const newRec of newRecords) {
    let internalId: number | null = null;
    const existing = getMapping.get(newRec.externalKey) as { internal_id: number } | undefined;
    if (existing) internalId = existing.internal_id;
    else {
      const found = byEmail.get(newRec.email.toLowerCase());
      if (found) internalId = found.id;
    }
    if (internalId && byInternalId.has(internalId)) {
      const rec = targetToEmployeeRecord(byInternalId.get(internalId), languages);
      rec.externalKey = newRec.externalKey;
      oldRecords.push(rec);
    }
  }

  const results = matchEmployees(oldRecords, newRecords);
  summary.results = results;

  for (const result of results) {
    if (result.status === 'conflict') { summary.conflicts++; continue; }
    if (result.status === 'missing') { summary.missing++; continue; }
    if (result.status === 'new') { summary.new++; continue; }

    summary.matched++;
    const newRec = newRecords.find((r) => r.externalKey === result.externalKey)!;
    const existing = getMapping.get(result.externalKey) as { internal_id: number } | undefined;
    let internalId = existing?.internal_id;
    if (!internalId) {
      const found = byEmail.get(newRec.email.toLowerCase());
      if (found) internalId = found.id;
    }
    if (!internalId) {
      summary.errors.push({ externalKey: result.externalKey, error: 'Не найден во внутренней базе (нет соответствия)' });
      continue;
    }

    if (result.changes.length === 0) {
      upsertMapping.run(result.externalKey, internalId, newRec.email, new Date().toISOString());
      continue;
    }

    if (options.dryRun) {
      summary.updated++;
      upsertMapping.run(result.externalKey, internalId, newRec.email, new Date().toISOString());
      continue;
    }

    const currentTarget = byInternalId.get(internalId);
    try {
      await client.updateEmployee(internalId, {
        email: newRec.email,
        fullName: newRec.fullName,
        position: newRec.position,
        department: currentTarget?.department,
        group: currentTarget?.group,
        marks: newRec.marks,
        languageId: currentTarget?.languageId,
        manager: newRec.manager || null,
      });
      summary.updated++;
      upsertMapping.run(result.externalKey, internalId, newRec.email, new Date().toISOString());
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      summary.errors.push({
        externalKey: result.externalKey,
        error: msg.includes('422')
          ? 'Платформа отклонила запрос (422). Проверьте данные сотрудника.'
          : msg.includes('401') || msg.includes('403')
            ? 'Ошибка авторизации. Переподключитесь.'
            : msg,
      });
    }
  }

  return summary;
}