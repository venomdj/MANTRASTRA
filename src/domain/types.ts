/**
 * CHAYAN Domain Contracts
 * Core table field names preserve the project brief schema for straightforward
 * future mapping to Supabase PostgreSQL with row-level security.
 */

export type UserRole = 'student' | 'company' | 'admin';

export type AdminPermissionLevel = 'tnp_lead' | 'coordinator' | 'faculty_advisor';

export type Branch =
  | 'Computer Science'
  | 'Information Technology'
  | 'Electronics & Comm.'
  | 'Electrical Engineering'
  | 'Mechanical Engineering'
  | 'Civil Engineering'
  | 'Chemical Engineering';

export type StudyYear = 1 | 2 | 3 | 4;

export type CompanyVerificationStatus =
  | 'Pending verification'
  | 'Verified'
  | 'Changes requested'
  | 'Rejected';

export type DriveStatus =
  | 'Draft'
  | 'Submitted for review'
  | 'Changes requested'
  | 'Approved'
  | 'Published'
  | 'Applications closed'
  | 'Completed'
  | 'Rejected';

export type ApplicationStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Shortlisted'
  | 'Assessment'
  | 'Interview'
  | 'Selected'
  | 'Rejected'
  | 'Withdrawn';

export type ExperienceModerationStatus =
  | 'Pending review'
  | 'Approved'
  | 'Needs changes'
  | 'Rejected';

export type DifficultyLevel = 'Easy' | 'Moderate' | 'Hard';

export type SkillNodeStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface Profile {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  roll_no?: string;
  branch?: Branch | '';
  year?: StudyYear | null;
  hostel?: string;
  cgpa?: number | null;
  active_backlogs?: number | null;
  resume_url?: string;
  resume_filename?: string;
  resume_size_kb?: number;
  phone?: string;
  company_id?: string;
  permission_level?: AdminPermissionLevel;
  skill_tree_score?: number;
  mock_interview_avg?: number;
  active_days_30d?: number;
  completed_skill_ids?: string[];
  consent_given?: boolean;
  is_demo?: boolean;
}

export type StudentProfile = Profile & {
  role: 'student';
  roll_no: string;
};

export interface CompanyProfile {
  id: string;
  name: string;
  description: string;
  website?: string;
  industry?: string;
  location?: string;
  contact_name: string;
  contact_designation: string;
  work_email: string;
  verification_status: CompanyVerificationStatus;
  admin_feedback?: string;
  logo_filename?: string;
  created_at: string;
  is_demo?: boolean;
}

export interface Drive {
  id: string;
  company_id: string;
  role_title: string;
  package: number; // LPA (numeric for sorting/filtering)
  min_cgpa: number;
  max_backlogs: number;
  branches: Branch[];
  years: StudyYear[];
  deadline: string; // ISO date YYYY-MM-DD
  status: DriveStatus;
  description?: string;
  preparation_notes?: string;
  additional_instructions?: string;
  location?: string;
  admin_feedback?: string;
  created_at: string;
  published_at?: string;
  closed_at?: string;
  history: DriveHistoryEntry[];
  is_demo?: boolean;
}

export interface DriveHistoryEntry {
  id: string;
  label: string;
  actor_role: UserRole;
  actor_name: string;
  created_at: string;
}

export interface CompanyRecommendation {
  status: 'Recommended for shortlist' | 'Hold' | 'Not recommended';
  round_feedback?: string;
  suggested_next_stage?: ApplicationStatus;
  submitted_at: string;
}

export interface Application {
  id: string;
  drive_id: string;
  student_id: string;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
  next_step?: string;
  official_note?: string;
  shortlisted_by_admin?: boolean;
  company_recommendation?: CompanyRecommendation;
  is_demo?: boolean;
}

export interface RoundResultEntry {
  id: string;
  drive_id: string;
  student_id: string;
  round_name: string;
  result_status: ApplicationStatus;
  notes?: string;
  source: 'admin_confirmed' | 'company_submitted';
  created_at: string;
}

export interface InterviewExperience {
  id: string;
  drive_id?: string;
  company_id: string;
  author_id: string;
  role_title?: string;
  rounds: string;
  topics: string;
  difficulty: DifficultyLevel;
  advice?: string;
  approved: boolean;
  moderation_status: ExperienceModerationStatus;
  moderator_note?: string;
  created_at: string;
  is_demo?: boolean;
}

export interface SkillNode {
  id: string;
  category: 'Foundations' | 'Core Engineering' | 'Problem Solving' | 'Communication';
  title: string;
  description: string;
  prerequisite_ids: string[];
  xp: number;
  challenge_prompt: string;
  sample_answer_hint: string;
}

export interface Quest {
  id: string;
  skill: string;
  title: string;
  instructions: string;
  xp: number;
  period: 'weekly' | 'daily';
  due_date?: string;
  season: string;
  requirement_label: string;
}

export type ActivityEventType =
  | 'profile_completed'
  | 'skill_challenge_passed'
  | 'weekly_quest_completed'
  | 'daily_action_completed'
  | 'mock_interview_completed'
  | 'experience_approved'
  | 'drive_submitted'
  | 'drive_approved'
  | 'drive_published'
  | 'drive_closed'
  | 'deadline_reminder_sent'
  | 'shortlist_exported'
  | 'round_result_confirmed'
  | 'report_generated'
  | 'company_verified'
  | 'application_submitted';

export interface ActivityEvent {
  id: string;
  user_id: string;
  type: ActivityEventType;
  ref_id: string;
  summary: string;
  created_at: string; // ISO string
  verified?: boolean;
}

export interface XpLedgerEntry {
  id: string;
  user_id: string;
  event_id: string; // conceptually UNIQUE
  points: number;
  reason: string;
  season: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title?: string;
  message: string;
  category: 'drive' | 'deadline' | 'application' | 'result' | 'moderation' | 'company' | 'system';
  read: boolean;
  link?: string;
  created_at: string;
}

export interface EligibilityCriterionResult {
  key: 'cgpa' | 'backlogs' | 'branch' | 'year';
  label: string;
  passed: boolean;
  missing: boolean;
  required_text: string;
  student_text: string;
  explanation: string;
}

export interface EligibilityResult {
  status: 'Eligible' | 'Not eligible' | 'Pending profile information';
  eligible: boolean;
  criteria: EligibilityCriterionResult[];
  failedCriteria: EligibilityCriterionResult[];
  missingFields: string[];
}

export interface ReadinessBreakdown {
  total: number;
  skillTree: { raw: number; weight: number; weighted: number };
  profileCompleteness: { raw: number; weight: number; weighted: number };
  mockInterviewAvg: { raw: number; weight: number; weighted: number };
  activityLast30Days: { raw: number; weight: number; weighted: number };
}

export interface DemoSession {
  user_id: string;
  role: UserRole;
  logged_in_at: string;
}

export interface StoreState {
  version: number;
  season: string;
  profiles: Profile[];
  companies: CompanyProfile[];
  drives: Drive[];
  applications: Application[];
  experiences: InterviewExperience[];
  skill_nodes: SkillNode[];
  quests: Quest[];
  events: ActivityEvent[];
  xp_ledger: XpLedgerEntry[];
  notifications: Notification[];
  round_results: RoundResultEntry[];
}
