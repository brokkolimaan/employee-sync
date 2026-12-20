export interface EmployeeRecord {
  externalKey: string;
  email: string;
  fullName: string;
  position?: string;
  department?: string;
  marks?: string[];
  group?: string;
  language?: string;
  manager?: string;
}

export interface MappingEntry {
  externalKey: string;
  internalId: number;
  lastEmail: string;
  lastSync: string;
}

export interface FieldChange {
  field: string;
  oldValue: string;
  newValue: string;
}

export type MatchResult =
  | { status: 'matched'; externalKey: string; internalId: number; changes: FieldChange[] }
  | { status: 'new'; employee: EmployeeRecord }
  | { status: 'missing'; externalKey: string; internalId: number }
  | { status: 'conflict'; externalKey: string; reason: string };