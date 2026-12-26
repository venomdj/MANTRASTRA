import type { ApplicationStatus, Branch, DriveStatus, StudyYear } from './types';

export const CURRENT_SEASON = '2026-S1';

export const BRANCHES: Branch[] = [
  'Computer Science',
  'Information Technology',
  'Electronics & Comm.',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
];

export const BRANCH_SHORT_LABELS: Record<Branch, string> = {
  'Computer Science': 'CSE',
  'Information Technology': 'IT',
  'Electronics & Comm.': 'ECE',
  'Electrical Engineering': 'EE',
  'Mechanical Engineering': 'ME',
  'Civil Engineering': 'CE',
  'Chemical Engineering': 'ChE',
};

export const YEARS: StudyYear[] = [1, 2, 3, 4];

/** Centralized Readiness Quest XP and formula rules from the project brief. */
export const XP_RULES = {
  profileCompleted: 50,
  skillChallengePassed: 30,
  weeklyQuestCompleted: 60,
  mockInterviewCompleted: 80,
  experienceApproved: 40,
  dailyActionCompleted: 20,
} as const;

export const DAILY_XP_CAP = 150;
export const XP_PER_LEVEL = 200;

export const READINESS_WEIGHTS = {
  skillTree: 0.4,
  profileCompleteness: 0.2,
  mockInterviewAvg: 0.25,
  activityLast30Days: 0.15,
} as const;

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Submitted',
  'Under Review',
  'Shortlisted',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
  'Withdrawn',
];

export const APPLICATION_STAGE_ORDER: ApplicationStatus[] = [
  'Submitted',
  'Under Review',
  'Shortlisted',
  'Assessment',
  'Interview',
  'Selected',
];

export const DRIVE_STATUSES: DriveStatus[] = [
  'Draft',
  'Submitted for review',
  'Changes requested',
  'Approved',
  'Published',
  'Applications closed',
  'Completed',
  'Rejected',
];

export interface AutomationTriggerSpec {
  id: string;
  trigger: string;
  action: string;
  replaces: string;
}

export const AUTOMATION_TRIGGERS: AutomationTriggerSpec[] = [
  {
    id: 'publish_drive',
    trigger: 'T&P publishes a drive',
    action: 'Calculate the eligible list and notify only eligible students',
    replaces: 'Spreadsheet filtering and group messages',
  },
  {
    id: 'deadline_reminder',
    trigger: '24 hours before deadline',
    action: 'Remind eligible students who have not applied',
    replaces: 'Manual follow-up',
  },
  {
    id: 'close_applications',
    trigger: 'T&P closes applications',
    action: 'Prepare applicant and shortlist export',
    replaces: 'Compiling details by hand',
  },
  {
    id: 'upload_results',
    trigger: 'T&P uploads round results',
    action: 'Update the application tracker and notify affected students',
    replaces: 'Posting result lists',
  },
  {
    id: 'request_report',
    trigger: 'T&P requests a report',
    action: 'Generate branch, drive or year summary',
    replaces: 'Preparing reports by hand',
  },
];

export const DEMO_STUDENT_ID = 'stu-01';
export const DEMO_COMPANY_USER_ID = 'cmp-user-01';
export const DEMO_ADMIN_ID = 'adm-01';
export const DEMO_COMPANY_ID = 'cmp-01';
