export const CURRENT_SCHEMA_VERSION = 1;

export type DisasterType = 'ems' | 'hazmat' | 'fire' | 'trc' | 'usar';

export type TriageLevel = 'red' | 'yellow' | 'green' | 'black';

export interface SopTask {
  id: string;
  title: string;
  details: string[];
  critical?: boolean;
}

export interface SopPhase {
  id: string;
  orderLabel: string;
  title: string;
  tasks: SopTask[];
}

export interface DisasterTemplate {
  type: DisasterType;
  name: string;
  shortName: string;
  subtitle: string;
  accentColor: string;
  sourceNote?: string;
  phases: SopPhase[];
}

export interface ChecklistEntry {
  checked: boolean;
  checkedAt?: string; // ISO timestamp
  note?: string;
}

export interface PatientRecord {
  id: string;
  triageLevel: TriageLevel;
  triageTag: string;
  name: string;
  phone: string;
  idNumber: string;
  hospital: string;
  ambulanceUnit: string;
  statusNote: string;
  photos: string[]; // Compressed JPEG Data URLs stored offline in IndexedDB
  createdAt: string;
  updatedAt: string;
}

export interface FieldTimer {
  id: string;
  label: string;
  durationSec: number;
  endAt: number | null; // Epoch ms when running; null when paused/idle
  remainingSec: number;
  isRunning: boolean;
  alerted?: boolean;
}

export interface ManualTriageAdjustments {
  red: number;
  yellow: number;
  green: number;
  black: number;
}

export interface IncidentRecord {
  id: string;
  schemaVersion: number;
  title: string;
  location: string;
  primaryType: DisasterType;
  attachedTypes: DisasterType[]; // e.g., attach 'ems' to a 'hazmat' or 'trc' incident
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  checklist: Record<string, ChecklistEntry>;
  patients: PatientRecord[];
  manualTriageOffset: ManualTriageAdjustments;
  timers: FieldTimer[];
  hotWashNotes: string;
  commanderName?: string;
  dispatchUnit?: string;
}

export interface TriageSummary {
  red: number;
  yellow: number;
  green: number;
  black: number;
  total: number;
}
