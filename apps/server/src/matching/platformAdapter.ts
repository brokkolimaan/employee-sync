import type { EmployeeRecord } from '@employee-sync/shared';

function normalizeGroup(value?: string): string | undefined {
  if (!value) return undefined;
  return value.replace(/\s*\/\s*/g, '/').trim();
}

export function targetToEmployeeRecord(
  target: any,
  languages?: Map<number, string>
): EmployeeRecord {
  return {
    externalKey: target.externalKey ?? '',
    email: (target.email ?? '').toString().toLowerCase(),
    fullName: target.fullName ?? '',
    position: target.position ?? undefined,
    department: target.department?.name ?? undefined,
    marks: Array.isArray(target.marks) ? target.marks : undefined,
    group: normalizeGroup(target.group?.fullName ?? target.group?.name),
    language: target.languageId && languages ? languages.get(target.languageId) : undefined,
    manager: target.manager ? String(target.manager) : undefined,
  };
}