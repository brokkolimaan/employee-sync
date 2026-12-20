import { matchEmployees } from '../match.js';
import type { EmployeeRecord } from '@employee-sync/shared';

function rec(overrides: Partial<EmployeeRecord> = {}): EmployeeRecord {
  return {
    externalKey: 'key-1',
    email: 'a@example.com',
    fullName: 'Иванов Иван Иванович',
    position: 'инженер',
    department: 'Отдел ИТ',
    marks: ['метка1'],
    group: 'Группа 1',
    language: 'Русский',
    manager: '',
    ...overrides,
  };
}

describe('matchEmployees', () => {
  it('returns matched with no changes when records are identical', () => {
    const oldRecords = [rec()];
    const newRecords = [rec()];
    const results = matchEmployees(oldRecords, newRecords);

    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('matched');
    if (results[0].status === 'matched') {
      expect(results[0].changes).toEqual([]);
    }
  });

  it('detects email change', () => {
    const oldRecords = [rec({ email: 'old@example.com' })];
    const newRecords = [rec({ email: 'new@example.com' })];
    const results = matchEmployees(oldRecords, newRecords);

    expect(results[0].status).toBe('matched');
    if (results[0].status === 'matched') {
      expect(results[0].changes).toEqual([
        { field: 'email', oldValue: 'old@example.com', newValue: 'new@example.com' },
      ]);
    }
  });

  it('detects fullName change', () => {
    const oldRecords = [rec({ fullName: 'Иванов Иван Иванович' })];
    const newRecords = [rec({ fullName: 'Петров Пётр Петрович' })];
    const results = matchEmployees(oldRecords, newRecords);

    if (results[0].status === 'matched') {
      expect(results[0].changes).toEqual([
        {
          field: 'fullName',
          oldValue: 'Иванов Иван Иванович',
          newValue: 'Петров Пётр Петрович',
        },
      ]);
    }
  });

  it('ignores case and whitespace differences', () => {
    const oldRecords = [rec({ email: 'A@Example.com' })];
    const newRecords = [rec({ email: ' a@example.com ' })];
    const results = matchEmployees(oldRecords, newRecords);

    if (results[0].status === 'matched') {
      expect(results[0].changes).toEqual([]);
    }
  });

  it('returns new for records only in new file', () => {
    const oldRecords = [rec({ externalKey: 'key-1' })];
    const newRecords = [rec({ externalKey: 'key-1' }), rec({ externalKey: 'key-2' })];
    const results = matchEmployees(oldRecords, newRecords);

    const newResult = results.find((r) => r.status === 'new');
    expect(newResult).toBeDefined();
    if (newResult && newResult.status === 'new') {
      expect(newResult.employee.externalKey).toBe('key-2');
    }
  });

  it('returns missing for records only in old file', () => {
    const oldRecords = [rec({ externalKey: 'key-1' }), rec({ externalKey: 'key-2' })];
    const newRecords = [rec({ externalKey: 'key-1' })];
    const results = matchEmployees(oldRecords, newRecords);

    const missingResult = results.find((r) => r.status === 'missing');
    expect(missingResult).toBeDefined();
    if (missingResult && missingResult.status === 'missing') {
      expect(missingResult.externalKey).toBe('key-2');
    }
  });

  it('detects conflict when duplicate externalKey in old file', () => {
    const oldRecords = [rec({ externalKey: 'dup' }), rec({ externalKey: 'dup' })];
    const newRecords = [rec({ externalKey: 'dup' })];
    const results = matchEmployees(oldRecords, newRecords);

    const conflict = results.find((r) => r.status === 'conflict');
    expect(conflict).toBeDefined();
    if (conflict && conflict.status === 'conflict') {
      expect(conflict.reason).toBe('duplicate_in_old');
    }
  });

  it('detects multiple field changes at once', () => {
    const oldRecords = [rec({ email: 'old@example.com', fullName: 'Иванов Иван' })];
    const newRecords = [rec({ email: 'new@example.com', fullName: 'Петров Пётр' })];
    const results = matchEmployees(oldRecords, newRecords);

    if (results[0].status === 'matched') {
      expect(results[0].changes).toHaveLength(2);
      expect(results[0].changes.map((c) => c.field).sort()).toEqual(['email', 'fullName']);
    }
  });

  it('detects marks change', () => {
    const oldRecords = [rec({ marks: ['a', 'b'] })];
    const newRecords = [rec({ marks: ['a', 'b', 'c'] })];
    const results = matchEmployees(oldRecords, newRecords);

    if (results[0].status === 'matched') {
      expect(results[0].changes).toEqual([
        { field: 'marks', oldValue: 'a; b', newValue: 'a; b; c' },
      ]);
    }
  });
});