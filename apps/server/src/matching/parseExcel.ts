import * as XLSX from 'xlsx';
import type { EmployeeRecord } from '@employee-sync/shared';

// Нормализация имени колонки: trim, lower, схлопнуть пробелы
function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, ' ');
}

// Поиск колонки по возможным названиям
function findColumn(
  headers: Map<string, number>,
  candidates: string[]
): number | undefined {
  for (const c of candidates) {
    const key = normalizeHeader(c);
    if (headers.has(key)) {
      return headers.get(key);
    }
  }
  return undefined;
}

// Разбить строку меток по ; или , (с trim)
function splitMarks(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function parseExcel(filePath: string): EmployeeRecord[] {
  const wb = XLSX.readFile(filePath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

  if (rows.length < 2) return [];

  // Первая строка — заголовки
  const headerRow = rows[0].map((h) => String(h ?? ''));
  const headers = new Map<string, number>();
  headerRow.forEach((h, idx) => {
    const key = normalizeHeader(h);
    if (key && !headers.has(key)) {
      headers.set(key, idx);
    }
  });

  // Ищем колонки по возможным названиям
  const colId = findColumn(headers, [
    'id пользователя в системах клиента',
    'id',
    'employeeid',
    'externalid',
    'external_key',
  ]);
  const colEmail = findColumn(headers, ['email', 'e-mail', 'почта']);
  const colFullName = findColumn(headers, ['фио', 'fullname', 'ф.и.о.']);
  const colLastName = findColumn(headers, ['фамилия', 'lastname', 'secondname']);
  const colFirstName = findColumn(headers, ['имя', 'firstname']);
  const colMiddleName = findColumn(headers, ['отчество', 'thirdname', 'middlename']);
  const colPosition = findColumn(headers, ['должность', 'position']);
  const colDepartment = findColumn(headers, ['отдел', 'department']);
  const colMarks = findColumn(headers, ['метки', 'marks', 'tags']);
  const colGroup = findColumn(headers, ['группа риска', 'group', 'risk group']);
  const colLanguage = findColumn(headers, ['язык', 'language']);
  const colManager = findColumn(headers, ['руководитель', 'manager']);

  if (colId === undefined) {
    throw new Error('ID column not found in Excel');
  }
  if (colEmail === undefined) {
    throw new Error('Email column not found in Excel');
  }

  const records: EmployeeRecord[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const externalKey = String(row[colId] ?? '').trim();
    const email = String(row[colEmail] ?? '').trim().toLowerCase();

    if (!externalKey || !email) continue; // пропускаем пустые строки

    // ФИО: либо одна колонка, либо три
    let fullName = '';
    if (colFullName !== undefined) {
      fullName = String(row[colFullName] ?? '').trim();
    } else if (colLastName !== undefined && colFirstName !== undefined) {
      const last = String(row[colLastName] ?? '').trim();
      const first = String(row[colFirstName] ?? '').trim();
      const middle = colMiddleName !== undefined ? String(row[colMiddleName] ?? '').trim() : '';
      fullName = [last, first, middle].filter(Boolean).join(' ');
    }

    records.push({
      externalKey,
      email,
      fullName,
      position: colPosition !== undefined ? String(row[colPosition] ?? '').trim() : undefined,
      department: colDepartment !== undefined ? String(row[colDepartment] ?? '').trim() : undefined,
      marks: colMarks !== undefined ? splitMarks(String(row[colMarks] ?? '')) : undefined,
      group: colGroup !== undefined ? String(row[colGroup] ?? '').trim() : undefined,
      language: colLanguage !== undefined ? String(row[colLanguage] ?? '').trim() : undefined,
      manager: colManager !== undefined ? String(row[colManager] ?? '').trim() : undefined,
    });
  }

  return records;
}