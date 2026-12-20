import type { EmployeeRecord, MatchResult, FieldChange } from '@employee-sync/shared';

type IndexEntry = EmployeeRecord | 'CONFLICT';

function buildIndex(records: EmployeeRecord[]): Map<string, IndexEntry> {
  const index = new Map<string, IndexEntry>();
  for (const rec of records) {
    if (!rec.externalKey) continue;
    if (index.has(rec.externalKey)) {
      index.set(rec.externalKey, 'CONFLICT');
    } else {
      index.set(rec.externalKey, rec);
    }
  }
  return index;
}

function diffRecords(oldRec: EmployeeRecord, newRec: EmployeeRecord): FieldChange[] {
  const changes: FieldChange[] = [];
  const fields: Array<keyof EmployeeRecord> = [
    'email',
    'fullName',
    'position',
    'department',
    'group',
    'language',
    'manager',
  ];

  for (const field of fields) {
    const oldVal = (oldRec[field] ?? '').toString().trim();
    const newVal = (newRec[field] ?? '').toString().trim();
    if (oldVal.toLowerCase() !== newVal.toLowerCase()) {
      changes.push({ field, oldValue: oldVal, newValue: newVal });
    }
  }

  // marks — массив, сравниваем как строку через ;
  const oldMarks = (oldRec.marks ?? []).join('; ');
  const newMarks = (newRec.marks ?? []).join('; ');
  if (oldMarks !== newMarks) {
    changes.push({ field: 'marks', oldValue: oldMarks, newValue: newMarks });
  }

  return changes;
}

export function matchEmployees(
  oldRecords: EmployeeRecord[],
  newRecords: EmployeeRecord[]
): MatchResult[] {
  const oldIndex = buildIndex(oldRecords);
  const newIndex = buildIndex(newRecords);
  const results: MatchResult[] = [];

  for (const newRec of newRecords) {
    const key = newRec.externalKey;
    if (!key) continue;

    const oldEntry = oldIndex.get(key);

    if (oldEntry === 'CONFLICT') {
      results.push({ status: 'conflict', externalKey: key, reason: 'duplicate_in_old' });
      continue;
    }
    if (!oldEntry) {
      results.push({ status: 'new', employee: newRec });
      continue;
    }

    const changes = diffRecords(oldEntry, newRec);
    results.push({
      status: 'matched',
      externalKey: key,
      internalId: 0, // заполним позже из mapping
      changes,
    });
  }

  for (const [key, oldEntry] of oldIndex) {
    if (oldEntry === 'CONFLICT') continue;
    if (!newIndex.has(key)) {
      results.push({ status: 'missing', externalKey: key, internalId: 0 });
    }
  }

  return results;
}