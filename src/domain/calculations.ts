import { CURRENT_SEASON, DAILY_XP_CAP, READINESS_WEIGHTS, XP_PER_LEVEL } from './constants';
import type {
  ActivityEvent,
  Application,
  Drive,
  EligibilityCriterionResult,
  EligibilityResult,
  Profile,
  ReadinessBreakdown,
  XpLedgerEntry,
} from './types';

function isNilOrEmpty(val: unknown): boolean {
  return val === null || val === undefined || val === '';
}

/**
 * Exact 4-condition eligibility rule from the CHAYAN specification:
 * Pass iff:
 *   1. cgpa >= min_cgpa
 *   2. active_backlogs <= max_backlogs
 *   3. branch in drive.branches
 *   4. year in drive.years
 * Always returns every criterion's individual outcome and identifies any missing profile fields.
 */
export function calculateEligibility(student: Profile, drive: Drive): EligibilityResult {
  const missingFields: string[] = [];
  const criteria: EligibilityCriterionResult[] = [];

  // 1. CGPA
  const cgpaMissing = isNilOrEmpty(student.cgpa) || Number.isNaN(Number(student.cgpa));
  if (cgpaMissing) {
    missingFields.push('CGPA');
    criteria.push({
      key: 'cgpa',
      label: 'CGPA',
      passed: false,
      missing: true,
      required_text: `>= ${drive.min_cgpa.toFixed(1)}`,
      student_text: 'Not provided',
      explanation: `Complete your profile to calculate eligibility (missing CGPA; ${drive.min_cgpa.toFixed(1)} required).`,
    });
  } else {
    const studentCgpa = Number(student.cgpa);
    const passed = studentCgpa >= drive.min_cgpa;
    criteria.push({
      key: 'cgpa',
      label: 'CGPA',
      passed,
      missing: false,
      required_text: `${drive.min_cgpa.toFixed(1)} required`,
      student_text: `${studentCgpa.toFixed(2)}`,
      explanation: passed
        ? `CGPA: ${studentCgpa.toFixed(2)} meets the minimum requirement of ${drive.min_cgpa.toFixed(1)}.`
        : `CGPA: ${drive.min_cgpa.toFixed(1)} required; your CGPA is ${studentCgpa.toFixed(2)}, which does not meet the criterion.`,
    });
  }

  // 2. Active backlogs
  const backlogsMissing =
    isNilOrEmpty(student.active_backlogs) || Number.isNaN(Number(student.active_backlogs));
  if (backlogsMissing) {
    missingFields.push('Active backlogs');
    criteria.push({
      key: 'backlogs',
      label: 'Active backlogs',
      passed: false,
      missing: true,
      required_text: `<= ${drive.max_backlogs}`,
      student_text: 'Not provided',
      explanation: `Complete your profile to calculate eligibility (missing active backlogs; maximum ${drive.max_backlogs} allowed).`,
    });
  } else {
    const studentBacklogs = Number(student.active_backlogs);
    const passed = studentBacklogs <= drive.max_backlogs;
    criteria.push({
      key: 'backlogs',
      label: 'Active backlogs',
      passed,
      missing: false,
      required_text: `maximum ${drive.max_backlogs}`,
      student_text: `${studentBacklogs}`,
      explanation: passed
        ? `Backlogs: ${studentBacklogs} active backlog${studentBacklogs === 1 ? '' : 's'}, which meets the maximum of ${drive.max_backlogs}.`
        : `Backlogs: maximum ${drive.max_backlogs}; your active backlogs are ${studentBacklogs}, which does not meet the criterion.`,
    });
  }

  // 3. Branch
  const branchMissing = isNilOrEmpty(student.branch);
  if (branchMissing) {
    missingFields.push('Branch');
    criteria.push({
      key: 'branch',
      label: 'Branch',
      passed: false,
      missing: true,
      required_text: drive.branches.join(', '),
      student_text: 'Not provided',
      explanation: 'Complete your profile to calculate eligibility (missing branch).',
    });
  } else {
    const passed = drive.branches.includes(student.branch as Drive['branches'][number]);
    criteria.push({
      key: 'branch',
      label: 'Branch',
      passed,
      missing: false,
      required_text: `${drive.branches.length} branches allowed`,
      student_text: String(student.branch),
      explanation: passed
        ? `Branch: ${student.branch} is included and meets the criterion.`
        : `Branch: ${student.branch} is not included and does not meet the criterion.`,
    });
  }

  // 4. Year
  const yearMissing = isNilOrEmpty(student.year);
  if (yearMissing) {
    missingFields.push('Year of study');
    criteria.push({
      key: 'year',
      label: 'Year of study',
      passed: false,
      missing: true,
      required_text: `Year ${drive.years.join(', ')}`,
      student_text: 'Not provided',
      explanation: 'Complete your profile to calculate eligibility (missing year of study).',
    });
  } else {
    const yearVal = Number(student.year) as Drive['years'][number];
    const passed = drive.years.includes(yearVal);
    criteria.push({
      key: 'year',
      label: 'Year of study',
      passed,
      missing: false,
      required_text: `Year ${drive.years.join(', ')}`,
      student_text: `Year ${yearVal}`,
      explanation: passed
        ? `Year: Year ${yearVal} is accepted and meets the criterion.`
        : `Year: Year ${yearVal} is not included (accepted: Year ${drive.years.join(', ')}), which does not meet the criterion.`,
    });
  }

  const failedCriteria = criteria.filter((c) => !c.passed);

  if (missingFields.length > 0) {
    return {
      status: 'Pending profile information',
      eligible: false,
      criteria,
      failedCriteria,
      missingFields,
    };
  }

  const eligible = failedCriteria.length === 0;
  return {
    status: eligible ? 'Eligible' : 'Not eligible',
    eligible,
    criteria,
    failedCriteria,
    missingFields: [],
  };
}

export function getMissingRequiredProfileFields(student: Profile): string[] {
  const missing: string[] = [];
  if (isNilOrEmpty(student.name)) missing.push('Full name');
  if (isNilOrEmpty(student.roll_no)) missing.push('Roll number');
  if (isNilOrEmpty(student.branch)) missing.push('Branch');
  if (isNilOrEmpty(student.year)) missing.push('Year of study');
  if (isNilOrEmpty(student.cgpa)) missing.push('CGPA');
  if (isNilOrEmpty(student.active_backlogs)) missing.push('Active backlogs');
  if (isNilOrEmpty(student.resume_url) && isNilOrEmpty(student.resume_filename)) {
    missing.push('Resume');
  }
  return missing;
}

export function calculateProfileCompleteness(student: Profile): number {
  const totalFields = 7; // name, roll_no, branch, year, cgpa, active_backlogs, resume
  const missing = getMissingRequiredProfileFields(student).length;
  return Math.round(((totalFields - missing) / totalFields) * 100);
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/**
 * Source brief formula:
 * Readiness score (0-100) = 0.40 * skillTree + 0.20 * profileCompleteness + 0.25 * mockInterviewAvg + 0.15 * activityLast30Days
 * Returns unrounded total plus rounded-on-display component contributions.
 */
export function calculateReadinessScore(metrics: {
  skillTree: number;
  profileCompleteness: number;
  mockInterviewAvg: number;
  activityLast30Days: number;
}): ReadinessBreakdown {
  const s = clampScore(metrics.skillTree);
  const p = clampScore(metrics.profileCompleteness);
  const m = clampScore(metrics.mockInterviewAvg);
  const a = clampScore(metrics.activityLast30Days);

  const sw = s * READINESS_WEIGHTS.skillTree;
  const pw = p * READINESS_WEIGHTS.profileCompleteness;
  const mw = m * READINESS_WEIGHTS.mockInterviewAvg;
  const aw = a * READINESS_WEIGHTS.activityLast30Days;

  return {
    total: sw + pw + mw + aw,
    skillTree: { raw: s, weight: READINESS_WEIGHTS.skillTree, weighted: sw },
    profileCompleteness: { raw: p, weight: READINESS_WEIGHTS.profileCompleteness, weighted: pw },
    mockInterviewAvg: { raw: m, weight: READINESS_WEIGHTS.mockInterviewAvg, weighted: mw },
    activityLast30Days: { raw: a, weight: READINESS_WEIGHTS.activityLast30Days, weighted: aw },
  };
}

export function computeStudentReadiness(
  student: Profile,
  totalSkillNodes: number,
  activeDaysOverride?: number
): ReadinessBreakdown {
  const completedSkills = student.completed_skill_ids?.length ?? 0;
  const skillTree =
    totalSkillNodes > 0 && student.completed_skill_ids
      ? Math.max(student.skill_tree_score ?? 0, (completedSkills / totalSkillNodes) * 100)
      : (student.skill_tree_score ?? 0);
  const profileCompleteness = calculateProfileCompleteness(student);
  const mockInterviewAvg = student.mock_interview_avg ?? 0;
  const activeDays = activeDaysOverride ?? student.active_days_30d ?? 0;
  const activityLast30Days = Math.min(100, (activeDays / 30) * 100);

  return calculateReadinessScore({
    skillTree,
    profileCompleteness,
    mockInterviewAvg,
    activityLast30Days,
  });
}

export function getLevel(totalXp: number): number {
  const safeXp = Math.max(0, Math.floor(totalXp));
  return 1 + Math.floor(safeXp / XP_PER_LEVEL);
}

export function getXpProgressToNextLevel(totalXp: number): {
  level: number;
  currentIntoLevel: number;
  neededForNext: number;
  percent: number;
} {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = getLevel(safeXp);
  const currentIntoLevel = safeXp % XP_PER_LEVEL;
  return {
    level,
    currentIntoLevel,
    neededForNext: XP_PER_LEVEL - currentIntoLevel,
    percent: Math.round((currentIntoLevel / XP_PER_LEVEL) * 100),
  };
}

export function getTotalXp(ledger: XpLedgerEntry[], userId: string): number {
  return ledger
    .filter((entry) => entry.user_id === userId)
    .reduce((sum, entry) => sum + entry.points, 0);
}

export function getSeasonXp(
  ledger: XpLedgerEntry[],
  userId: string,
  season: string = CURRENT_SEASON
): number {
  return ledger
    .filter((entry) => entry.user_id === userId && entry.season === season)
    .reduce((sum, entry) => sum + entry.points, 0);
}

function isoDateKey(iso: string): string {
  return iso.slice(0, 10);
}

export function getTodayXp(
  ledger: XpLedgerEntry[],
  userId: string,
  todayIsoDate: string = new Date().toISOString().slice(0, 10)
): number {
  return ledger
    .filter((entry) => entry.user_id === userId && isoDateKey(entry.created_at) === todayIsoDate)
    .reduce((sum, entry) => sum + entry.points, 0);
}

/**
 * Consecutive days ending at today (or yesterday if none yet today) with at least
 * one verified preparation action.
 */
export function getStreak(
  verifiedPreparationEvents: ActivityEvent[],
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): number {
  const prepTypes = new Set<ActivityEvent['type']>([
    'profile_completed',
    'skill_challenge_passed',
    'weekly_quest_completed',
    'daily_action_completed',
    'mock_interview_completed',
    'experience_approved',
  ]);

  const activeDays = new Set(
    verifiedPreparationEvents
      .filter((e) => e.verified !== false && prepTypes.has(e.type))
      .map((e) => isoDateKey(e.created_at))
  );

  if (activeDays.size === 0) return 0;

  const ref = new Date(`${referenceDateIso}T00:00:00Z`);
  const formatDay = (d: Date) => d.toISOString().slice(0, 10);

  // Start at reference date, or yesterday if student hasn't completed an action today yet
  const cursor = new Date(ref);
  if (!activeDays.has(formatDay(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!activeDays.has(formatDay(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDays.has(formatDay(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export interface AwardXpResult {
  awarded: boolean;
  pointsAwarded: number;
  cappedByDailyLimit: boolean;
  duplicateEvent: boolean;
  entry?: XpLedgerEntry;
  reason?: string;
}

/**
 * Enforce one XP award per event_id AND the 150 XP daily cap.
 */
export function awardXpOnce(params: {
  ledger: XpLedgerEntry[];
  userId: string;
  eventId: string;
  points: number;
  reason: string;
  season?: string;
  createdAt?: string;
  dailyCap?: number;
}): AwardXpResult {
  const {
    ledger,
    userId,
    eventId,
    points,
    reason,
    season = CURRENT_SEASON,
    createdAt = new Date().toISOString(),
    dailyCap = DAILY_XP_CAP,
  } = params;

  const duplicate = ledger.some((entry) => entry.event_id === eventId);
  if (duplicate) {
    return {
      awarded: false,
      pointsAwarded: 0,
      cappedByDailyLimit: false,
      duplicateEvent: true,
      reason: 'XP for this event has already been recorded.',
    };
  }

  const dayKey = isoDateKey(createdAt);
  const earnedToday = getTodayXp(ledger, userId, dayKey);
  const remaining = Math.max(0, dailyCap - earnedToday);

  if (remaining <= 0) {
    return {
      awarded: false,
      pointsAwarded: 0,
      cappedByDailyLimit: true,
      duplicateEvent: false,
      reason: `Daily XP cap of ${dailyCap} XP reached for today. Action still verified.`,
    };
  }

  const pointsAwarded = Math.min(points, remaining);
  const entry: XpLedgerEntry = {
    id: `xp-${eventId}`,
    user_id: userId,
    event_id: eventId,
    points: pointsAwarded,
    reason,
    season,
    created_at: createdAt,
  };

  return {
    awarded: true,
    pointsAwarded,
    cappedByDailyLimit: pointsAwarded < points,
    duplicateEvent: false,
    entry,
    reason:
      pointsAwarded < points
        ? `Awarded ${pointsAwarded} XP (remaining under ${dailyCap} XP daily cap).`
        : `Awarded ${pointsAwarded} XP.`,
  };
}

export function isDriveOpenForApplications(
  drive: Drive,
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): boolean {
  if (drive.status !== 'Published') return false;
  return drive.deadline >= referenceDateIso;
}

export function hasApplied(applications: Application[], driveId: string, studentId: string): boolean {
  return applications.some((app) => app.drive_id === driveId && app.student_id === studentId);
}

export function canApplyToDrive(
  student: Profile,
  drive: Drive,
  applications: Application[],
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): { allowed: boolean; reason: string; eligibility: EligibilityResult } {
  const eligibility = calculateEligibility(student, drive);

  if (hasApplied(applications, drive.id, student.id)) {
    return {
      allowed: false,
      reason: 'You have already submitted an application for this drive.',
      eligibility,
    };
  }

  if (drive.status !== 'Published') {
    return {
      allowed: false,
      reason:
        drive.status === 'Applications closed' || drive.status === 'Completed'
          ? 'Applications for this drive are closed.'
          : 'This drive is not currently open for applications.',
      eligibility,
    };
  }

  if (drive.deadline < referenceDateIso) {
    return {
      allowed: false,
      reason: `The application deadline (${drive.deadline}) has passed.`,
      eligibility,
    };
  }

  if (eligibility.status === 'Pending profile information') {
    return {
      allowed: false,
      reason: `Complete your profile first (missing: ${eligibility.missingFields.join(', ')}).`,
      eligibility,
    };
  }

  if (!eligibility.eligible) {
    return {
      allowed: false,
      reason: 'You do not meet all four eligibility criteria for this drive.',
      eligibility,
    };
  }

  return {
    allowed: true,
    reason: 'Eligible and open for applications.',
    eligibility,
  };
}

export function getDriveDisplayStatus(
  drive: Drive,
  referenceDateIso: string = new Date().toISOString().slice(0, 10)
): string {
  if (drive.status === 'Published' && drive.deadline < referenceDateIso) {
    return 'Deadline passed';
  }
  return drive.status;
}

export function formatPackage(lpa: number): string {
  return `${lpa.toFixed(1)} LPA`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function toCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const escape = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
