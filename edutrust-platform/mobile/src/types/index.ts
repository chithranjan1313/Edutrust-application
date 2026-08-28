// ─── Core domain types, mirroring the Data Model in docs/Technical_Documentation_v2.md ───

export type UserRole = 'candidate' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

// Fields Edu (the AI counselor) progressively collects during onboarding / chat.
// `undefined` = not yet collected. This drives both the dashboard's
// "profile completeness" meter and Edu's next-question logic.
export interface StudentProfile {
  userId: string;
  fullName?: string;
  dateOfBirth?: string;
  highestQualification?: string;
  cgpa?: number;
  cgpaScale?: number; // e.g. 4 or 10
  graduationYear?: number;
  activeBacklogs?: number;
  englishTest?: 'IELTS' | 'TOEFL' | 'PTE' | 'Duolingo' | 'None';
  englishScore?: number;
  workExperienceYears?: number;
  preferredCountries?: string[];
  preferredCourses?: string[];
  preferredIntake?: string; // e.g. "Fall 2027"
  budgetMin?: number;
  budgetMax?: number;
  budgetCurrency?: string; // e.g. "USD", "INR"
  notes?: string;
  updatedAt?: string;
}

export const REQUIRED_PROFILE_FIELDS: (keyof StudentProfile)[] = [
  'fullName',
  'highestQualification',
  'cgpa',
  'graduationYear',
  'activeBacklogs',
  'englishTest',
  'preferredCountries',
  'preferredCourses',
  'budgetMin',
  'budgetMax',
];

export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  // fields Edu extracted from this turn, if any (for transparency/debugging)
  extractedFields?: Partial<StudentProfile>;
}

export type DocumentType =
  | 'passport'
  | 'transcript'
  | 'english_test_score'
  | 'resume'
  | 'financial_statement'
  | 'other';

export type VerificationBand = 'A' | 'B' | 'C' | 'Pending';

export interface StudentDocument {
  id: string;
  userId: string;
  type: DocumentType;
  fileName: string;
  uri: string;
  sizeBytes: number;
  band: VerificationBand;
  status: 'Pending Verification' | 'Verified' | 'Flagged' | 'Rejected';
  ocrExtractedText?: string;
  ocrConfidence?: number;
  uploadedAt: string;
}

export interface University {
  id: string;
  name: string;
  country: string;
  city: string;
  courses: string[];
  ranking: number;
  tuitionPerYear: number;
  currency: string;
  minCgpa: number;
  minEnglishScore: number;
  intakeMonths: string[];
  matchScore?: number; // computed at recommendation time
  matchRationale?: string[];
}

export interface ShortlistEntry {
  universityId: string;
  addedAt: string;
  rationale: string[];
}

export type ApplicationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Offer Issued'
  | 'Waitlisted'
  | 'Rejected';

export interface Application {
  id: string;
  userId: string;
  universityId: string;
  universityName: string;
  status: ApplicationStatus;
  sopId?: string;
  submittedAt?: string;
  updatedAt: string;
  timeline: { status: ApplicationStatus; at: string; note?: string }[];
}

export interface SOPDraft {
  id: string;
  userId: string;
  universityId?: string;
  content: string;
  version: number;
  similarityScore: number; // 0-100, lower is better
  status: 'Draft' | 'Needs Rewrite' | 'Approved' | 'Final';
  createdAt: string;
}

export type NotificationType =
  | 'document_reminder'
  | 'shortlist_ready'
  | 'application_status'
  | 'offer_letter'
  | 'sop_ready'
  | 'system';

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}
