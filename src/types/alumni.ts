export interface AlumniRosterEntry {
  id: string;
  roll?: string;
  name: string;
  department: string;
  departmentBn?: string;
  session?: string;
  remarks?: string;
}

export interface BatchRoster {
  batchId: string;
  label: string;
  shortLabel: string;
  session?: string;
  departments: string[];
  students: AlumniRosterEntry[];
}

export interface PreviousCompany {
  company: string;
  position: string;
  duration?: string;
}

export interface FactoryReview {
  targetType: "present" | "previous" | "other";
  companyName: string;
  review: string;
}

export interface SubmissionInput {
  batchId: string;
  department: string;
  departmentBn?: string;
  session?: string;
  name: string;
  studentId: string;
  roll?: string;
  currentCompany: string;
  currentPosition: string;
  previousCompanies: PreviousCompany[];
  linkedin?: string;
  guidelineForJuniors?: string;
  factoryReview?: FactoryReview | null;
  phone: string;
  bloodGroup: string;
}

export interface EditHistoryEntry {
  editedAt: string;
  previousData: SubmissionInput;
}

export interface SubmissionRecord extends SubmissionInput {
  id: string;
  editToken: string;
  createdAt: string;
  updatedAt: string;
  editHistory?: EditHistoryEntry[];
}

export interface PublicAlumniRecord {
  id: string;
  batchId: string;
  department: string;
  name: string;
  currentCompany: string;
  currentPosition: string;
  updatedAt: string;
}

export interface JuniorAlumniRecord extends PublicAlumniRecord {
  studentId: string;
  roll?: string;
  previousCompanies: PreviousCompany[];
  linkedin?: string;
  guidelineForJuniors?: string;
  factoryReview?: FactoryReview | null;
  phone: string;
  bloodGroup: string;
}

export interface DuplicateGroup {
  key: string;
  batchId: string;
  studentId: string;
  name: string;
  department: string;
  records: SubmissionRecord[];
}
