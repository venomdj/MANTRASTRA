/**
 * CHAYAN Demo Repository & Service Layer
 *
 * IMPORTANT SECURITY / INTEGRATION NOTE:
 * - This module simulates backend behaviour strictly in browser localStorage for demo exploration.
 * - Passwords are NEVER stored, cached, or logged anywhere.
 * - Client-side role checks are for UI navigation testing ONLY.
 * - Future Supabase integration maps directly onto each exported service interface:
 *     authService         -> Supabase Auth (signInWithPassword, signUp, signOut, verified JWT role)
 *     studentService      -> profiles + Storage (signed resume upload)
 *     driveService        -> drives + server-computed eligibility endpoint
 *     applicationService  -> applications (unique index on drive_id, student_id)
 *     companyService      -> companies + drive submission RPC (RLS scoped to own company_id)
 *     adminService        -> privileged T&P endpoints + scheduled jobs (Supabase Cron)
 *     experienceService   -> experiences + moderation RPC awarding one-time 40 XP
 *     notificationService -> notifications table (in-app first, optional email worker later)
 */

import { createInitialSeedState } from '../data/seedData';
import {
  CURRENT_SEASON,
  DEMO_ADMIN_ID,
  DEMO_COMPANY_USER_ID,
  DEMO_STUDENT_ID,
  XP_RULES,
} from '../domain/constants';
import {
  awardXpOnce,
  calculateEligibility,
  canApplyToDrive,
  getMissingRequiredProfileFields,
  isDriveOpenForApplications,
} from '../domain/calculations';
import type {
  ActivityEvent,
  Application,
  ApplicationStatus,
  Branch,
  CompanyProfile,
  CompanyRecommendation,
  CompanyVerificationStatus,
  DemoSession,
  DifficultyLevel,
  Drive,
  DriveStatus,
  EligibilityResult,
  ExperienceModerationStatus,
  InterviewExperience,
  Notification,
  Profile,
  StoreState,
  StudyYear,
  UserRole,
} from '../domain/types';

const STORE_KEY = 'chayan_demo_store_v2';
const SESSION_KEY = 'chayan_demo_session_v1';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function loadStore(): StoreState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return createInitialSeedState();
    const parsed = JSON.parse(raw) as StoreState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.profiles)) {
      return createInitialSeedState();
    }
    return parsed;
  } catch {
    return createInitialSeedState();
  }
}

export function saveStore(state: StoreState): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota failures in restricted browsing contexts
  }
}

export function resetStore(): StoreState {
  const fresh = createInitialSeedState();
  saveStore(fresh);
  return fresh;
}

export function loadSession(): DemoSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSession;
    if (!parsed || !parsed.user_id || !parsed.role) return null;
    // Strip any unexpected fields so only mock user_id, role, and timestamp exist
    return {
      user_id: parsed.user_id,
      role: parsed.role,
      logged_in_at: parsed.logged_in_at || nowIso(),
    };
  } catch {
    return null;
  }
}

export function saveSession(session: DemoSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          user_id: session.user_id,
          role: session.role,
          logged_in_at: session.logged_in_at,
        })
      );
    }
  } catch {
    // Ignore storage issues
  }
}

/**
 * Service Interfaces (pure transitions over StoreState for predictable reactivity)
 */

export const authService = {
  demoAccountForRole(role: UserRole): string {
    if (role === 'admin') return DEMO_ADMIN_ID;
    if (role === 'company') return DEMO_COMPANY_USER_ID;
    return DEMO_STUDENT_ID;
  },

  login(
    state: StoreState,
    role: UserRole,
    identifier: string
  ): { ok: boolean; session?: DemoSession; error?: string } {
    const q = identifier.trim().toLowerCase();
    if (!q) {
      return { ok: false, error: 'Enter your roll number, email, or admin ID.' };
    }
    const matched = state.profiles.find((p) => {
      if (p.role !== role) return false;
      return (
        p.email.toLowerCase() === q ||
        (p.roll_no && p.roll_no.toLowerCase() === q) ||
        p.id.toLowerCase() === q
      );
    });
    if (matched) {
      return {
        ok: true,
        session: { user_id: matched.id, role: matched.role, logged_in_at: nowIso() },
      };
    }
    return {
      ok: false,
      error: `No demo ${role} account matches "${identifier}". Try "Explore demo" below to preview the ${role} portal.`,
    };
  },

  registerStudent(
    state: StoreState,
    input: { name: string; roll_no: string; email: string; branch: Branch; year: StudyYear; consent: boolean }
  ): { ok: boolean; nextState: StoreState; session?: DemoSession; error?: string } {
    if (!input.consent) {
      return { ok: false, nextState: state, error: 'Please confirm consent to continue.' };
    }
    const duplicate = state.profiles.some(
      (p) =>
        p.email.toLowerCase() === input.email.trim().toLowerCase() ||
        (p.roll_no && p.roll_no.toLowerCase() === input.roll_no.trim().toLowerCase())
    );
    if (duplicate) {
      return {
        ok: false,
        nextState: state,
        error: 'A demo profile with that email or roll number already exists.',
      };
    }
    const newId = uid('stu');
    const profile: Profile = {
      id: newId,
      role: 'student',
      name: input.name.trim(),
      roll_no: input.roll_no.trim(),
      email: input.email.trim().toLowerCase(),
      branch: input.branch,
      year: input.year,
      cgpa: null,
      active_backlogs: null,
      skill_tree_score: 0,
      mock_interview_avg: 0,
      active_days_30d: 1,
      completed_skill_ids: [],
      consent_given: true,
      is_demo: true,
    };
    const nextState: StoreState = {
      ...state,
      profiles: [...state.profiles, profile],
      notifications: [
        {
          id: uid('ntf'),
          user_id: newId,
          title: 'Complete your placement profile',
          message: 'Add your CGPA, active backlogs, and resume to calculate drive eligibility and earn your one-time 50 XP reward.',
          category: 'system',
          read: false,
          link: '/student/profile',
          created_at: nowIso(),
        },
        ...state.notifications,
      ],
    };
    return {
      ok: true,
      nextState,
      session: { user_id: newId, role: 'student', logged_in_at: nowIso() },
    };
  },

  registerCompany(
    state: StoreState,
    input: {
      company_name: string;
      work_email: string;
      contact_name: string;
      designation: string;
      website?: string;
      consent: boolean;
    }
  ): { ok: boolean; nextState: StoreState; session?: DemoSession; error?: string } {
    if (!input.consent) {
      return { ok: false, nextState: state, error: 'Please accept the terms acknowledgement.' };
    }
    const email = input.work_email.trim().toLowerCase();
    if (state.profiles.some((p) => p.email.toLowerCase() === email)) {
      return { ok: false, nextState: state, error: 'That work email is already registered in demo data.' };
    }
    const companyId = uid('cmp');
    const userId = uid('cmp-user');
    const company: CompanyProfile = {
      id: companyId,
      name: input.company_name.trim(),
      description: 'New company profile submitted for MMMUT T&P verification.',
      website: input.website?.trim() || undefined,
      contact_name: input.contact_name.trim(),
      contact_designation: input.designation.trim(),
      work_email: email,
      verification_status: 'Pending verification',
      created_at: nowIso(),
      is_demo: true,
    };
    const profile: Profile = {
      id: userId,
      role: 'company',
      name: input.contact_name.trim(),
      email,
      company_id: companyId,
      consent_given: true,
      is_demo: true,
    };
    const nextState: StoreState = {
      ...state,
      companies: [...state.companies, company],
      profiles: [...state.profiles, profile],
      notifications: [
        {
          id: uid('ntf'),
          user_id: userId,
          title: 'Verification pending',
          message: 'Your company registration is Pending verification by MMMUT Admin/T&P.',
          category: 'company',
          read: false,
          link: '/company/profile',
          created_at: nowIso(),
        },
        {
          id: uid('ntf'),
          user_id: DEMO_ADMIN_ID,
          title: 'New company awaiting verification',
          message: `${company.name} registered and needs T&P verification review.`,
          category: 'company',
          read: false,
          link: '/admin/companies',
          created_at: nowIso(),
        },
        ...state.notifications,
      ],
    };
    return {
      ok: true,
      nextState,
      session: { user_id: userId, role: 'company', logged_in_at: nowIso() },
    };
  },

  logout(): void {
    saveSession(null);
  },
};

export const studentService = {
  getProfile(state: StoreState, userId: string): Profile | undefined {
    return state.profiles.find((p) => p.id === userId);
  },

  updateProfile(
    state: StoreState,
    userId: string,
    patch: Partial<Profile>
  ): { nextState: StoreState; xpMessage?: string; awardedXp: number } {
    const existing = state.profiles.find((p) => p.id === userId);
    if (!existing) return { nextState: state, awardedXp: 0 };

    const updated: Profile = { ...existing, ...patch, role: existing.role, id: existing.id };
    let nextEvents = state.events;
    let nextLedger = state.xp_ledger;
    let nextNotifications = state.notifications;
    let xpMessage: string | undefined;
    let awardedXp = 0;

    const missing = getMissingRequiredProfileFields(updated);
    if (missing.length === 0 && updated.role === 'student') {
      const eventId = `ev-profile-complete-${userId}`;
      const res = awardXpOnce({
        ledger: nextLedger,
        userId,
        eventId,
        points: XP_RULES.profileCompleted,
        reason: 'Completed all required placement profile fields',
        season: state.season,
      });
      if (res.awarded && res.entry) {
        awardedXp = res.pointsAwarded;
        xpMessage = `Profile complete! +${res.pointsAwarded} XP recorded once.`;
        const ev: ActivityEvent = {
          id: eventId,
          user_id: userId,
          type: 'profile_completed',
          ref_id: userId,
          summary: 'Completed required placement profile fields',
          created_at: nowIso(),
          verified: true,
        };
        nextEvents = [ev, ...nextEvents];
        nextLedger = [res.entry, ...nextLedger];
        nextNotifications = [
          {
            id: uid('ntf'),
            user_id: userId,
            title: `+${res.pointsAwarded} XP awarded`,
            message: 'One-time reward for completing all required placement profile fields.',
            category: 'system',
            read: false,
            link: '/student/preparation',
            created_at: nowIso(),
          },
          ...nextNotifications,
        ];
      } else if (res.cappedByDailyLimit) {
        xpMessage = res.reason;
      }
    }

    return {
      nextState: {
        ...state,
        profiles: state.profiles.map((p) => (p.id === userId ? updated : p)),
        events: nextEvents,
        xp_ledger: nextLedger,
        notifications: nextNotifications,
      },
      xpMessage,
      awardedXp,
    };
  },

  completeSkillNode(
    state: StoreState,
    userId: string,
    skillId: string
  ): { ok: boolean; nextState: StoreState; message: string; awardedXp: number } {
    const profile = state.profiles.find((p) => p.id === userId);
    const node = state.skill_nodes.find((s) => s.id === skillId);
    if (!profile || !node) {
      return { ok: false, nextState: state, message: 'Skill node not found.', awardedXp: 0 };
    }
    const done = new Set(profile.completed_skill_ids ?? []);
    if (done.has(skillId)) {
      return { ok: false, nextState: state, message: 'This challenge is already completed.', awardedXp: 0 };
    }
    const prereqsMet = node.prerequisite_ids.every((id) => done.has(id));
    if (!prereqsMet) {
      return {
        ok: false,
        nextState: state,
        message: 'Complete the prerequisite skill nodes first.',
        awardedXp: 0,
      };
    }

    done.add(skillId);
    const newCompleted = Array.from(done);
    const newSkillScore = Math.round((newCompleted.length / state.skill_nodes.length) * 100);
    const eventId = `ev-skill-${userId}-${skillId}`;
    const xpRes = awardXpOnce({
      ledger: state.xp_ledger,
      userId,
      eventId,
      points: node.xp,
      reason: `Skill challenge passed: ${node.title}`,
      season: state.season,
    });

    const ev: ActivityEvent = {
      id: eventId,
      user_id: userId,
      type: 'skill_challenge_passed',
      ref_id: skillId,
      summary: `Passed skill challenge: ${node.title}`,
      created_at: nowIso(),
      verified: true,
    };

    const nextState: StoreState = {
      ...state,
      profiles: state.profiles.map((p) =>
        p.id === userId
          ? {
              ...p,
              completed_skill_ids: newCompleted,
              skill_tree_score: Math.max(p.skill_tree_score ?? 0, newSkillScore),
              active_days_30d: Math.min(30, Math.max(p.active_days_30d ?? 0, 1)),
            }
          : p
      ),
      events: [ev, ...state.events],
      xp_ledger: xpRes.awarded && xpRes.entry ? [xpRes.entry, ...state.xp_ledger] : state.xp_ledger,
    };

    return {
      ok: true,
      nextState,
      message: xpRes.awarded
        ? `Challenge verified! +${xpRes.pointsAwarded} XP awarded${xpRes.cappedByDailyLimit ? ' (daily cap reached)' : ''}.`
        : xpRes.reason || 'Challenge verified.',
      awardedXp: xpRes.pointsAwarded,
    };
  },

  completeQuest(
    state: StoreState,
    userId: string,
    questId: string
  ): { ok: boolean; nextState: StoreState; message: string; awardedXp: number } {
    const quest = state.quests.find((q) => q.id === questId);
    if (!quest) {
      return { ok: false, nextState: state, message: 'Quest not found.', awardedXp: 0 };
    }
    const todayKey = nowIso().slice(0, 10);
    const eventId =
      quest.period === 'daily'
        ? `ev-quest-${userId}-${questId}-${todayKey}`
        : `ev-quest-${userId}-${questId}`;

    if (state.events.some((e) => e.id === eventId)) {
      return { ok: false, nextState: state, message: 'This quest has already been completed once.', awardedXp: 0 };
    }

    const xpRes = awardXpOnce({
      ledger: state.xp_ledger,
      userId,
      eventId,
      points: quest.xp,
      reason: `Quest completed: ${quest.title}`,
      season: state.season,
    });

    const ev: ActivityEvent = {
      id: eventId,
      user_id: userId,
      type: quest.period === 'daily' ? 'daily_action_completed' : 'weekly_quest_completed',
      ref_id: questId,
      summary: `Completed ${quest.period} quest: ${quest.title}`,
      created_at: nowIso(),
      verified: true,
    };

    const nextState: StoreState = {
      ...state,
      events: [ev, ...state.events],
      xp_ledger: xpRes.awarded && xpRes.entry ? [xpRes.entry, ...state.xp_ledger] : state.xp_ledger,
    };

    return {
      ok: true,
      nextState,
      message: xpRes.awarded
        ? `Quest verified! +${xpRes.pointsAwarded} XP recorded${xpRes.cappedByDailyLimit ? ' (daily 150 XP cap applied)' : ''}.`
        : `Quest verified. ${xpRes.reason || ''}`,
      awardedXp: xpRes.pointsAwarded,
    };
  },
};

export const driveService = {
  listDrives(state: StoreState): Drive[] {
    return state.drives;
  },

  getEligibility(student: Profile, drive: Drive): EligibilityResult {
    return calculateEligibility(student, drive);
  },

  isOpen(drive: Drive): boolean {
    return isDriveOpenForApplications(drive);
  },
};

export const applicationService = {
  apply(
    state: StoreState,
    driveId: string,
    studentId: string
  ): { ok: boolean; nextState: StoreState; message: string } {
    const drive = state.drives.find((d) => d.id === driveId);
    const student = state.profiles.find((p) => p.id === studentId);
    if (!drive || !student) {
      return { ok: false, nextState: state, message: 'Drive or student profile not found.' };
    }
    const check = canApplyToDrive(student, drive, state.applications);
    if (!check.allowed) {
      return { ok: false, nextState: state, message: check.reason };
    }

    const ts = nowIso();
    const company = state.companies.find((c) => c.id === drive.company_id);
    const newApp: Application = {
      id: uid('app'),
      drive_id: driveId,
      student_id: studentId,
      status: 'Submitted',
      applied_at: ts,
      updated_at: ts,
      next_step: 'Submitted in demo store. Awaiting T&P screening.',
      is_demo: true,
    };

    const nextState: StoreState = {
      ...state,
      applications: [newApp, ...state.applications],
      events: [
        {
          id: uid('ev'),
          user_id: studentId,
          type: 'application_submitted',
          ref_id: driveId,
          summary: `Applied to ${drive.role_title} at ${company?.name || 'Company'}`,
          created_at: ts,
          verified: true,
        },
        ...state.events,
      ],
      notifications: [
        {
          id: uid('ntf'),
          user_id: studentId,
          title: 'Application submitted (demo)',
          message: `You applied for ${drive.role_title} at ${company?.name || 'Company'}. Track status updates here.`,
          category: 'application',
          read: false,
          link: '/student/applications',
          created_at: ts,
        },
        ...state.notifications,
      ],
    };

    return { ok: true, nextState, message: 'Application submitted to the demo store.' };
  },
};

export const companyService = {
  updateProfile(
    state: StoreState,
    companyId: string,
    patch: Partial<CompanyProfile>
  ): StoreState {
    return {
      ...state,
      companies: state.companies.map((c) =>
        c.id === companyId
          ? {
              ...c,
              ...patch,
              id: c.id,
              // Companies cannot self-verify
              verification_status: c.verification_status,
            }
          : c
      ),
    };
  },

  submitDrive(
    state: StoreState,
    companyId: string,
    actorName: string,
    input: {
      role_title: string;
      package: number;
      min_cgpa: number;
      max_backlogs: number;
      branches: Branch[];
      years: StudyYear[];
      deadline: string;
      location?: string;
      description: string;
      additional_instructions?: string;
    }
  ): { ok: boolean; nextState: StoreState; drive?: Drive; error?: string } {
    const company = state.companies.find((c) => c.id === companyId);
    if (!company) return { ok: false, nextState: state, error: 'Company record not found.' };
    if (company.verification_status !== 'Verified') {
      return {
        ok: false,
        nextState: state,
        error: 'Only verified companies can submit placement drive requests.',
      };
    }

    const ts = nowIso();
    const newDrive: Drive = {
      id: uid('drv'),
      company_id: companyId,
      role_title: input.role_title.trim(),
      package: Number(input.package),
      min_cgpa: Number(input.min_cgpa),
      max_backlogs: Number(input.max_backlogs),
      branches: input.branches,
      years: input.years,
      deadline: input.deadline,
      location: input.location?.trim() || 'Campus / Remote',
      description: input.description.trim(),
      additional_instructions: input.additional_instructions?.trim() || undefined,
      status: 'Submitted for review',
      created_at: ts,
      history: [
        {
          id: uid('dh'),
          label: 'Submitted for T&P review',
          actor_role: 'company',
          actor_name: actorName,
          created_at: ts,
        },
      ],
      is_demo: true,
    };

    const nextState: StoreState = {
      ...state,
      drives: [newDrive, ...state.drives],
      events: [
        {
          id: uid('ev'),
          user_id: companyId,
          type: 'drive_submitted',
          ref_id: newDrive.id,
          summary: `${company.name} submitted ${newDrive.role_title} for T&P review`,
          created_at: ts,
          verified: true,
        },
        ...state.events,
      ],
      notifications: [
        {
          id: uid('ntf'),
          user_id: DEMO_ADMIN_ID,
          title: 'New drive request',
          message: `${company.name} submitted "${newDrive.role_title}" for review.`,
          category: 'drive',
          read: false,
          link: `/admin/drives/${newDrive.id}`,
          created_at: ts,
        },
        ...state.notifications,
      ],
    };

    return { ok: true, nextState, drive: newDrive };
  },

  submitRecommendation(
    state: StoreState,
    applicationId: string,
    recommendation: Omit<CompanyRecommendation, 'submitted_at'>
  ): StoreState {
    const ts = nowIso();
    return {
      ...state,
      applications: state.applications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              // Does NOT overwrite official status: Admin/T&P confirms officially
              company_recommendation: { ...recommendation, submitted_at: ts },
              updated_at: ts,
            }
          : a
      ),
      notifications: [
        {
          id: uid('ntf'),
          user_id: DEMO_ADMIN_ID,
          title: 'Company shortlist feedback received',
          message: `Recommendation "${recommendation.status}" submitted. Awaiting Admin/T&P confirmation.`,
          category: 'application',
          read: false,
          link: '/admin/applications',
          created_at: ts,
        },
        ...state.notifications,
      ],
    };
  },
};

export const adminService = {
  setCompanyVerification(
    state: StoreState,
    companyId: string,
    status: CompanyVerificationStatus,
    feedback?: string
  ): StoreState {
    const company = state.companies.find((c) => c.id === companyId);
    if (!company) return state;
    const ts = nowIso();
    const companyUsers = state.profiles.filter((p) => p.company_id === companyId);

    const companyNotifications: Notification[] = companyUsers.map((u) => ({
      id: uid('ntf'),
      user_id: u.id,
      title: `Verification: ${status}`,
      message: feedback
        ? `${company.name} verification status set to ${status}. Note: ${feedback}`
        : `${company.name} verification status set to ${status}.`,
      category: 'company',
      read: false,
      link: '/company/profile',
      created_at: ts,
    }));

    return {
      ...state,
      companies: state.companies.map((c) =>
        c.id === companyId ? { ...c, verification_status: status, admin_feedback: feedback } : c
      ),
      events: [
        {
          id: uid('ev'),
          user_id: DEMO_ADMIN_ID,
          type: 'company_verified',
          ref_id: companyId,
          summary: `Set ${company.name} verification status to ${status}`,
          created_at: ts,
          verified: true,
        },
        ...state.events,
      ],
      notifications: [...companyNotifications, ...state.notifications],
    };
  },

  createDrive(
    state: StoreState,
    input: {
      company_id: string;
      role_title: string;
      package: number;
      min_cgpa: number;
      max_backlogs: number;
      branches: Branch[];
      years: StudyYear[];
      deadline: string;
      location?: string;
      description?: string;
      publishImmediately?: boolean;
    }
  ): { nextState: StoreState; drive: Drive } {
    const ts = nowIso();
    const drive: Drive = {
      id: uid('drv'),
      company_id: input.company_id,
      role_title: input.role_title.trim(),
      package: Number(input.package),
      min_cgpa: Number(input.min_cgpa),
      max_backlogs: Number(input.max_backlogs),
      branches: input.branches,
      years: input.years,
      deadline: input.deadline,
      location: input.location?.trim() || 'Campus / Hybrid',
      description: input.description?.trim() || '',
      status: input.publishImmediately ? 'Published' : 'Approved',
      created_at: ts,
      published_at: input.publishImmediately ? ts : undefined,
      history: [
        {
          id: uid('dh'),
          label: input.publishImmediately ? 'Created and published by Admin/T&P' : 'Created as Approved by Admin/T&P',
          actor_role: 'admin',
          actor_name: 'Dr. Arvind Tripathi',
          created_at: ts,
        },
      ],
      is_demo: true,
    };

    let nextState: StoreState = {
      ...state,
      drives: [drive, ...state.drives],
    };
    if (input.publishImmediately) {
      nextState = adminService.publishDrive(nextState, drive.id);
    }
    return { nextState, drive };
  },

  updateDriveStatus(
    state: StoreState,
    driveId: string,
    status: DriveStatus,
    feedback?: string
  ): StoreState {
    if (status === 'Published') return adminService.publishDrive(state, driveId);
    const drive = state.drives.find((d) => d.id === driveId);
    if (!drive) return state;
    const ts = nowIso();
    const companyUsers = state.profiles.filter((p) => p.company_id === drive.company_id);

    const notifs: Notification[] = companyUsers.map((u) => ({
      id: uid('ntf'),
      user_id: u.id,
      title: `Drive status: ${status}`,
      message: feedback
        ? `${drive.role_title}: ${status}. Note: ${feedback}`
        : `${drive.role_title} moved to ${status}.`,
      category: 'drive',
      read: false,
      link: `/company/drives/${driveId}`,
      created_at: ts,
    }));

    return {
      ...state,
      drives: state.drives.map((d) =>
        d.id === driveId
          ? {
              ...d,
              status,
              admin_feedback: feedback ?? d.admin_feedback,
              closed_at: status === 'Applications closed' ? ts : d.closed_at,
              history: [
                ...d.history,
                {
                  id: uid('dh'),
                  label: feedback ? `Status → ${status} (${feedback})` : `Status → ${status}`,
                  actor_role: 'admin',
                  actor_name: 'Dr. Arvind Tripathi',
                  created_at: ts,
                },
              ],
            }
          : d
      ),
      events: [
        {
          id: uid('ev'),
          user_id: DEMO_ADMIN_ID,
          type:
            status === 'Approved'
              ? 'drive_approved'
              : status === 'Applications closed'
                ? 'drive_closed'
                : 'drive_submitted',
          ref_id: driveId,
          summary: `Drive "${drive.role_title}" updated to ${status}`,
          created_at: ts,
          verified: true,
        },
        ...state.events,
      ],
      notifications: [...notifs, ...state.notifications],
    };
  },

  publishDrive(state: StoreState, driveId: string): StoreState {
    const drive = state.drives.find((d) => d.id === driveId);
    if (!drive || drive.status === 'Published') return state; // no duplicate notices
    const company = state.companies.find((c) => c.id === drive.company_id);
    const ts = nowIso();

    const students = state.profiles.filter((p) => p.role === 'student');
    const eligibleStudents = students.filter((s) => calculateEligibility(s, drive).eligible);

    const eligibleNotifs: Notification[] = eligibleStudents.map((s) => ({
      id: uid('ntf'),
      user_id: s.id,
      title: `New eligible drive: ${company?.name || 'Company'}`,
      message: `${drive.role_title} (${drive.package.toFixed(1)} LPA) is open until ${drive.deadline}. You meet all 4 criteria.`,
      category: 'drive',
      read: false,
      link: `/student/drives/${drive.id}`,
      created_at: ts,
    }));

    return {
      ...state,
      drives: state.drives.map((d) =>
        d.id === driveId
          ? {
              ...d,
              status: 'Published',
              published_at: ts,
              history: [
                ...d.history,
                {
                  id: uid('dh'),
                  label: `Published: notified ${eligibleStudents.length} eligible demo students`,
                  actor_role: 'admin',
                  actor_name: 'Dr. Arvind Tripathi',
                  created_at: ts,
                },
              ],
            }
          : d
      ),
      events: [
        {
          id: uid('ev'),
          user_id: DEMO_ADMIN_ID,
          type: 'drive_published',
          ref_id: driveId,
          summary: `Published ${drive.role_title} (${company?.name || 'Company'}). Calculated ${eligibleStudents.length} eligible students & generated demo notices`,
          created_at: ts,
          verified: true,
        },
        ...state.events,
      ],
      notifications: [...eligibleNotifs, ...state.notifications],
    };
  },

  sendDeadlineReminders(state: StoreState, driveId: string): { nextState: StoreState; count: number } {
    const drive = state.drives.find((d) => d.id === driveId);
    if (!drive) return { nextState: state, count: 0 };
    const company = state.companies.find((c) => c.id === drive.company_id);
    const ts = nowIso();
    const appliedIds = new Set(
      state.applications.filter((a) => a.drive_id === driveId).map((a) => a.student_id)
    );
    const targets = state.profiles.filter(
      (p) => p.role === 'student' && !appliedIds.has(p.id) && calculateEligibility(p, drive).eligible
    );
    const notifs: Notification[] = targets.map((s) => ({
      id: uid('ntf'),
      user_id: s.id,
      title: `Deadline reminder: ${company?.name || 'Company'}`,
      message: `Applications for ${drive.role_title} close on ${drive.deadline}. You are eligible and have not applied yet.`,
      category: 'deadline',
      read: false,
      link: `/student/drives/${driveId}`,
      created_at: ts,
    }));
    return {
      count: targets.length,
      nextState: {
        ...state,
        events: [
          {
            id: uid('ev'),
            user_id: DEMO_ADMIN_ID,
            type: 'deadline_reminder_sent',
            ref_id: driveId,
            summary: `Simulated 24h deadline reminder for "${drive.role_title}" to ${targets.length} eligible non-applicants`,
            created_at: ts,
            verified: true,
          },
          ...state.events,
        ],
        notifications: [...notifs, ...state.notifications],
      },
    };
  },

  confirmRoundResult(
    state: StoreState,
    input: {
      drive_id: string;
      student_id: string;
      round_name: string;
      result_status: ApplicationStatus;
      notes?: string;
    }
  ): StoreState {
    const ts = nowIso();
    const drive = state.drives.find((d) => d.id === input.drive_id);
    const company = drive ? state.companies.find((c) => c.id === drive.company_id) : undefined;
    const student = state.profiles.find((p) => p.id === input.student_id);

    const existingApp = state.applications.find(
      (a) => a.drive_id === input.drive_id && a.student_id === input.student_id
    );

    const updatedApplications = existingApp
      ? state.applications.map((a) =>
          a.id === existingApp.id
            ? {
                ...a,
                status: input.result_status,
                updated_at: ts,
                official_note: input.notes || `${input.round_name}: ${input.result_status}`,
                next_step: `${input.round_name} confirmed by Admin/T&P.`,
                shortlisted_by_admin:
                  ['Shortlisted', 'Assessment', 'Interview', 'Selected'].includes(input.result_status)
                    ? true
                    : a.shortlisted_by_admin,
              }
            : a
        )
      : [
          {
            id: uid('app'),
            drive_id: input.drive_id,
            student_id: input.student_id,
            status: input.result_status,
            applied_at: ts,
            updated_at: ts,
            official_note: input.notes || `${input.round_name}: ${input.result_status}`,
            shortlisted_by_admin: ['Shortlisted', 'Assessment', 'Interview', 'Selected'].includes(
              input.result_status
            ),
            is_demo: true,
          },
          ...state.applications,
        ];

    return {
      ...state,
      applications: updatedApplications,
      round_results: [
        {
          id: uid('rr'),
          drive_id: input.drive_id,
          student_id: input.student_id,
          round_name: input.round_name,
          result_status: input.result_status,
          notes: input.notes,
          source: 'admin_confirmed',
          created_at: ts,
        },
        ...state.round_results,
      ],
      events: [
        {
          id: uid('ev'),
          user_id: DEMO_ADMIN_ID,
          type: 'round_result_confirmed',
          ref_id: input.drive_id,
          summary: `Confirmed ${input.round_name} → ${input.result_status} for ${student?.name || input.student_id} (${drive?.role_title || 'Drive'})`,
          created_at: ts,
          verified: true,
        },
        ...state.events,
      ],
      notifications: [
        {
          id: uid('ntf'),
          user_id: input.student_id,
          title: `Result updated: ${input.result_status}`,
          message: `${company?.name || 'Company'} (${drive?.role_title || 'Drive'}): ${input.round_name} outcome confirmed by T&P: ${input.result_status}.`,
          category: 'result',
          read: false,
          link: '/student/applications',
          created_at: ts,
        },
        ...state.notifications,
      ],
    };
  },

  toggleShortlist(state: StoreState, applicationId: string): StoreState {
    const ts = nowIso();
    const target = state.applications.find((a) => a.id === applicationId);
    if (!target) return state;
    const nextShortlist = !target.shortlisted_by_admin;
    return {
      ...state,
      applications: state.applications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              shortlisted_by_admin: nextShortlist,
              status: nextShortlist && (a.status === 'Submitted' || a.status === 'Under Review') ? 'Shortlisted' : a.status,
              next_step: nextShortlist && (a.status === 'Submitted' || a.status === 'Under Review') ? 'Shortlisted by T&P. Await the next round notice.' : a.next_step,
              updated_at: ts,
            }
          : a
      ),
    };
  },

  logExport(state: StoreState, refId: string, summary: string): StoreState {
    return {
      ...state,
      events: [
        {
          id: uid('ev'),
          user_id: DEMO_ADMIN_ID,
          type: 'shortlist_exported',
          ref_id: refId,
          summary,
          created_at: nowIso(),
          verified: true,
        },
        ...state.events,
      ],
    };
  },

  logReportGenerated(state: StoreState, reportType: string, filterSummary: string): StoreState {
    return {
      ...state,
      events: [
        {
          id: uid('ev'),
          user_id: DEMO_ADMIN_ID,
          type: 'report_generated',
          ref_id: reportType,
          summary: `Generated ${reportType} report preview (${filterSummary})`,
          created_at: nowIso(),
          verified: true,
        },
        ...state.events,
      ],
    };
  },
};

export const experienceService = {
  submit(
    state: StoreState,
    input: {
      author_id: string;
      company_id: string;
      drive_id?: string;
      role_title?: string;
      rounds: string;
      topics: string;
      difficulty: DifficultyLevel;
      advice?: string;
    }
  ): { ok: boolean; nextState: StoreState; error?: string } {
    const dup = state.experiences.some(
      (e) =>
        e.author_id === input.author_id &&
        e.company_id === input.company_id &&
        e.rounds.trim().toLowerCase() === input.rounds.trim().toLowerCase()
    );
    if (dup) {
      return {
        ok: false,
        nextState: state,
        error: 'A matching experience entry from your account already exists.',
      };
    }

    const ts = nowIso();
    const company = state.companies.find((c) => c.id === input.company_id);
    const exp: InterviewExperience = {
      id: uid('exp'),
      company_id: input.company_id,
      drive_id: input.drive_id,
      author_id: input.author_id,
      role_title: input.role_title?.trim() || undefined,
      rounds: input.rounds.trim(),
      topics: input.topics.trim(),
      difficulty: input.difficulty,
      advice: input.advice?.trim() || undefined,
      approved: false,
      moderation_status: 'Pending review',
      created_at: ts,
      is_demo: true,
    };

    return {
      ok: true,
      nextState: {
        ...state,
        experiences: [exp, ...state.experiences],
        notifications: [
          {
            id: uid('ntf'),
            user_id: input.author_id,
            title: 'Experience submitted for moderation',
            message: `Your submission for ${company?.name || 'Company'} is Pending review. 40 XP is awarded once approved.`,
            category: 'moderation',
            read: false,
            link: '/student/experiences',
            created_at: ts,
          },
          {
            id: uid('ntf'),
            user_id: DEMO_ADMIN_ID,
            title: 'New experience pending review',
            message: `Interview experience for ${company?.name || 'Company'} awaits moderation.`,
            category: 'moderation',
            read: false,
            link: '/admin/experiences',
            created_at: ts,
          },
          ...state.notifications,
        ],
      },
    };
  },

  moderate(
    state: StoreState,
    experienceId: string,
    status: ExperienceModerationStatus,
    note?: string
  ): { nextState: StoreState; xpMessage?: string } {
    const exp = state.experiences.find((e) => e.id === experienceId);
    if (!exp) return { nextState: state };
    const company = state.companies.find((c) => c.id === exp.company_id);
    const ts = nowIso();

    let nextEvents = state.events;
    let nextLedger = state.xp_ledger;
    let xpMessage: string | undefined;

    if (status === 'Approved') {
      const eventId = `ev-exp-approved-${exp.id}`;
      const res = awardXpOnce({
        ledger: state.xp_ledger,
        userId: exp.author_id,
        eventId,
        points: XP_RULES.experienceApproved,
        reason: `Interview experience approved (${company?.name || 'Company'})`,
        season: state.season,
      });
      if (res.awarded && res.entry) {
        nextLedger = [res.entry, ...state.xp_ledger];
        nextEvents = [
          {
            id: eventId,
            user_id: exp.author_id,
            type: 'experience_approved',
            ref_id: exp.id,
            summary: `Approved interview experience for ${company?.name || 'Company'}`,
            created_at: ts,
            verified: true,
          },
          ...state.events,
        ];
        xpMessage = `Awarded +${res.pointsAwarded} XP to author once.`;
      } else {
        xpMessage = res.reason;
      }
    }

    const authorNotif: Notification = {
      id: uid('ntf'),
      user_id: exp.author_id,
      title: `Experience ${status}`,
      message:
        status === 'Approved'
          ? `Your ${company?.name || 'Company'} interview experience is now live. ${xpMessage || ''}`
          : `Your ${company?.name || 'Company'} interview experience status is "${status}".${note ? ` Note: ${note}` : ''}`,
      category: 'moderation',
      read: false,
      link: '/student/experiences',
      created_at: ts,
    };

    return {
      xpMessage,
      nextState: {
        ...state,
        experiences: state.experiences.map((e) =>
          e.id === experienceId
            ? {
                ...e,
                approved: status === 'Approved',
                moderation_status: status,
                moderator_note: note ?? e.moderator_note,
              }
            : e
        ),
        events: nextEvents,
        xp_ledger: nextLedger,
        notifications: [authorNotif, ...state.notifications],
      },
    };
  },
};

export const notificationService = {
  list(state: StoreState, userId: string): Notification[] {
    return state.notifications
      .filter((n) => n.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  markRead(state: StoreState, notificationId: string): StoreState {
    return {
      ...state,
      notifications: state.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    };
  },

  markAllRead(state: StoreState, userId: string): StoreState {
    return {
      ...state,
      notifications: state.notifications.map((n) =>
        n.user_id === userId ? { ...n, read: true } : n
      ),
    };
  },

  broadcast(
    state: StoreState,
    input: { title: string; message: string; audience: 'all_students' | 'all_companies' | 'specific_branch'; branch?: Branch }
  ): { nextState: StoreState; recipientCount: number } {
    const ts = nowIso();
    const recipients = state.profiles.filter((p) => {
      if (input.audience === 'all_students') return p.role === 'student';
      if (input.audience === 'all_companies') return p.role === 'company';
      return p.role === 'student' && p.branch === input.branch;
    });

    const newNotifs: Notification[] = recipients.map((p) => ({
      id: uid('ntf'),
      user_id: p.id,
      title: input.title.trim(),
      message: input.message.trim(),
      category: 'system',
      read: false,
      created_at: ts,
    }));

    return {
      recipientCount: recipients.length,
      nextState: {
        ...state,
        notifications: [...newNotifs, ...state.notifications],
        events: [
          {
            id: uid('ev'),
            user_id: DEMO_ADMIN_ID,
            type: 'report_generated',
            ref_id: 'notice',
            summary: `Broadcast in-app notice "${input.title.trim()}" to ${recipients.length} demo accounts`,
            created_at: ts,
            verified: true,
          },
          ...state.events,
        ],
      },
    };
  },
};

export function getActiveSeasonLabel(): string {
  return CURRENT_SEASON;
}
