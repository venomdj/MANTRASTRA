import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type {
  ApplicationStatus,
  Branch,
  CompanyProfile,
  CompanyRecommendation,
  CompanyVerificationStatus,
  DemoSession,
  DifficultyLevel,
  DriveStatus,
  ExperienceModerationStatus,
  Profile,
  StoreState,
  StudyYear,
  UserRole,
} from '../domain/types';
import {
  adminService,
  applicationService,
  authService,
  companyService,
  experienceService,
  loadSession,
  loadStore,
  notificationService,
  resetStore,
  saveSession,
  saveStore,
  studentService,
} from '../services/store';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'danger' | 'reward';
}

interface AppContextValue {
  state: StoreState;
  session: DemoSession | null;
  currentUser: Profile | undefined;
  currentCompany: CompanyProfile | undefined;
  unreadCount: number;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // Auth
  loginDemo: (role: UserRole, identifier: string) => { ok: boolean; error?: string };
  enterDemoRole: (role: UserRole) => void;
  registerStudent: (input: {
    name: string;
    roll_no: string;
    email: string;
    branch: Branch;
    year: StudyYear;
    consent: boolean;
  }) => { ok: boolean; error?: string };
  registerCompany: (input: {
    company_name: string;
    work_email: string;
    contact_name: string;
    designation: string;
    website?: string;
    consent: boolean;
  }) => { ok: boolean; error?: string };
  logout: () => void;

  // Student actions
  updateStudentProfile: (patch: Partial<Profile>) => void;
  completeSkillNode: (skillId: string) => { ok: boolean; message: string };
  completeQuest: (questId: string) => { ok: boolean; message: string };
  applyToDrive: (driveId: string) => { ok: boolean; message: string };
  submitExperience: (input: {
    company_id: string;
    drive_id?: string;
    role_title?: string;
    rounds: string;
    topics: string;
    difficulty: DifficultyLevel;
    advice?: string;
  }) => { ok: boolean; error?: string };

  // Company actions
  updateCompanyProfile: (companyId: string, patch: Partial<CompanyProfile>) => void;
  submitCompanyDrive: (input: {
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
  }) => { ok: boolean; driveId?: string; error?: string };
  submitRecommendation: (
    applicationId: string,
    recommendation: Omit<CompanyRecommendation, 'submitted_at'>
  ) => void;

  // Admin actions
  setCompanyVerification: (
    companyId: string,
    status: CompanyVerificationStatus,
    feedback?: string
  ) => void;
  createAdminDrive: (input: {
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
  }) => string;
  updateDriveStatus: (driveId: string, status: DriveStatus, feedback?: string) => void;
  publishDrive: (driveId: string) => void;
  sendDeadlineReminders: (driveId: string) => number;
  confirmRoundResult: (input: {
    drive_id: string;
    student_id: string;
    round_name: string;
    result_status: ApplicationStatus;
    notes?: string;
  }) => void;
  toggleShortlist: (applicationId: string) => void;
  moderateExperience: (
    experienceId: string,
    status: ExperienceModerationStatus,
    note?: string
  ) => void;
  logExport: (refId: string, summary: string) => void;
  logReportGenerated: (reportType: string, filterSummary: string) => void;
  broadcastNotice: (input: {
    title: string;
    message: string;
    audience: 'all_students' | 'all_companies' | 'specific_branch';
    branch?: Branch;
  }) => number;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>(loadStore);
  const [session, setSession] = useState<DemoSession | null>(loadSession);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const commit = useCallback((next: StoreState) => {
    setState(next);
    saveStore(next);
  }, []);

  const currentUser = useMemo(
    () => (session ? state.profiles.find((p) => p.id === session.user_id) : undefined),
    [session, state.profiles]
  );

  const currentCompany = useMemo(
    () =>
      currentUser?.company_id
        ? state.companies.find((c) => c.id === currentUser.company_id)
        : undefined,
    [currentUser, state.companies]
  );

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return state.notifications.filter((n) => n.user_id === currentUser.id && !n.read).length;
  }, [currentUser, state.notifications]);

  const resetDemoData = useCallback(() => {
    const fresh = resetStore();
    setState(fresh);
    pushToast('Demo dataset reset to initial seed state.', 'info');
  }, [pushToast]);

  const loginDemo = useCallback(
    (role: UserRole, identifier: string) => {
      const res = authService.login(state, role, identifier);
      if (!res.ok || !res.session) return { ok: false, error: res.error };
      setSession(res.session);
      saveSession(res.session);
      return { ok: true };
    },
    [state]
  );

  const enterDemoRole = useCallback(
    (role: UserRole) => {
      const userId = authService.demoAccountForRole(role);
      const nextSession: DemoSession = {
        user_id: userId,
        role,
        logged_in_at: new Date().toISOString(),
      };
      setSession(nextSession);
      saveSession(nextSession);
      pushToast(`Entered ${role} demo workspace.`, 'info');
    },
    [pushToast]
  );

  const registerStudent = useCallback(
    (input: {
      name: string;
      roll_no: string;
      email: string;
      branch: Branch;
      year: StudyYear;
      consent: boolean;
    }) => {
      const res = authService.registerStudent(state, input);
      if (!res.ok || !res.session) return { ok: false, error: res.error };
      commit(res.nextState);
      setSession(res.session);
      saveSession(res.session);
      pushToast('Demo student account created. Complete your profile to calculate eligibility.', 'success');
      return { ok: true };
    },
    [state, commit, pushToast]
  );

  const registerCompany = useCallback(
    (input: {
      company_name: string;
      work_email: string;
      contact_name: string;
      designation: string;
      website?: string;
      consent: boolean;
    }) => {
      const res = authService.registerCompany(state, input);
      if (!res.ok || !res.session) return { ok: false, error: res.error };
      commit(res.nextState);
      setSession(res.session);
      saveSession(res.session);
      pushToast('Company registered as Pending verification.', 'success');
      return { ok: true };
    },
    [state, commit, pushToast]
  );

  const logout = useCallback(() => {
    authService.logout();
    setSession(null);
    pushToast('Signed out of demo session.', 'info');
  }, [pushToast]);

  const updateStudentProfile = useCallback(
    (patch: Partial<Profile>) => {
      if (!currentUser) return;
      const res = studentService.updateProfile(state, currentUser.id, patch);
      commit(res.nextState);
      if (res.xpMessage) {
        pushToast(res.xpMessage, res.awardedXp > 0 ? 'reward' : 'warning');
      } else {
        pushToast('Profile saved in local demo store.', 'success');
      }
    },
    [currentUser, state, commit, pushToast]
  );

  const completeSkillNode = useCallback(
    (skillId: string) => {
      if (!currentUser) return { ok: false, message: 'Not signed in.' };
      const res = studentService.completeSkillNode(state, currentUser.id, skillId);
      if (res.ok) {
        commit(res.nextState);
        pushToast(res.message, res.awardedXp > 0 ? 'reward' : 'warning');
      }
      return { ok: res.ok, message: res.message };
    },
    [currentUser, state, commit, pushToast]
  );

  const completeQuest = useCallback(
    (questId: string) => {
      if (!currentUser) return { ok: false, message: 'Not signed in.' };
      const res = studentService.completeQuest(state, currentUser.id, questId);
      if (res.ok) {
        commit(res.nextState);
        pushToast(res.message, res.awardedXp > 0 ? 'reward' : 'warning');
      }
      return { ok: res.ok, message: res.message };
    },
    [currentUser, state, commit, pushToast]
  );

  const applyToDrive = useCallback(
    (driveId: string) => {
      if (!currentUser) return { ok: false, message: 'Not signed in.' };
      const res = applicationService.apply(state, driveId, currentUser.id);
      if (res.ok) {
        commit(res.nextState);
        pushToast(res.message, 'success');
      } else {
        pushToast(res.message, 'warning');
      }
      return { ok: res.ok, message: res.message };
    },
    [currentUser, state, commit, pushToast]
  );

  const submitExperience = useCallback(
    (input: {
      company_id: string;
      drive_id?: string;
      role_title?: string;
      rounds: string;
      topics: string;
      difficulty: DifficultyLevel;
      advice?: string;
    }) => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const res = experienceService.submit(state, { ...input, author_id: currentUser.id });
      if (!res.ok) return { ok: false, error: res.error };
      commit(res.nextState);
      pushToast('Submitted for Admin/T&P moderation. 40 XP awards on approval.', 'success');
      return { ok: true };
    },
    [currentUser, state, commit, pushToast]
  );

  const updateCompanyProfile = useCallback(
    (companyId: string, patch: Partial<CompanyProfile>) => {
      commit(companyService.updateProfile(state, companyId, patch));
      pushToast('Company profile updated.', 'success');
    },
    [state, commit, pushToast]
  );

  const submitCompanyDrive = useCallback(
    (input: {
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
    }) => {
      if (!currentUser?.company_id) {
        return { ok: false, error: 'No company associated with this account.' };
      }
      const res = companyService.submitDrive(state, currentUser.company_id, currentUser.name, input);
      if (!res.ok || !res.drive) return { ok: false, error: res.error };
      commit(res.nextState);
      pushToast('Drive request submitted for Admin/T&P review.', 'success');
      return { ok: true, driveId: res.drive.id };
    },
    [currentUser, state, commit, pushToast]
  );

  const submitRecommendation = useCallback(
    (applicationId: string, recommendation: Omit<CompanyRecommendation, 'submitted_at'>) => {
      commit(companyService.submitRecommendation(state, applicationId, recommendation));
      pushToast('Recommendation sent to Admin/T&P for official confirmation.', 'success');
    },
    [state, commit, pushToast]
  );

  const setCompanyVerification = useCallback(
    (companyId: string, status: CompanyVerificationStatus, feedback?: string) => {
      commit(adminService.setCompanyVerification(state, companyId, status, feedback));
      pushToast(`Company status updated to ${status}.`, 'success');
    },
    [state, commit, pushToast]
  );

  const createAdminDrive = useCallback(
    (input: {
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
    }) => {
      const res = adminService.createDrive(state, input);
      commit(res.nextState);
      pushToast(
        input.publishImmediately
          ? 'Drive published and eligible student notices generated.'
          : 'Drive created as Approved.',
        'success'
      );
      return res.drive.id;
    },
    [state, commit, pushToast]
  );

  const updateDriveStatus = useCallback(
    (driveId: string, status: DriveStatus, feedback?: string) => {
      commit(adminService.updateDriveStatus(state, driveId, status, feedback));
      pushToast(`Drive status updated to ${status}.`, 'success');
    },
    [state, commit, pushToast]
  );

  const publishDrive = useCallback(
    (driveId: string) => {
      commit(adminService.publishDrive(state, driveId));
      pushToast('Drive published. Eligible students notified in demo store.', 'success');
    },
    [state, commit, pushToast]
  );

  const sendDeadlineReminders = useCallback(
    (driveId: string) => {
      const res = adminService.sendDeadlineReminders(state, driveId);
      commit(res.nextState);
      pushToast(`Simulated reminders sent to ${res.count} eligible non-applicants.`, 'info');
      return res.count;
    },
    [state, commit, pushToast]
  );

  const confirmRoundResult = useCallback(
    (input: {
      drive_id: string;
      student_id: string;
      round_name: string;
      result_status: ApplicationStatus;
      notes?: string;
    }) => {
      commit(adminService.confirmRoundResult(state, input));
      pushToast('Round result confirmed. Student tracker and notification updated.', 'success');
    },
    [state, commit, pushToast]
  );

  const toggleShortlist = useCallback(
    (applicationId: string) => {
      commit(adminService.toggleShortlist(state, applicationId));
      pushToast('Shortlist selection updated.', 'info');
    },
    [state, commit, pushToast]
  );

  const moderateExperience = useCallback(
    (experienceId: string, status: ExperienceModerationStatus, note?: string) => {
      const res = experienceService.moderate(state, experienceId, status, note);
      commit(res.nextState);
      pushToast(
        status === 'Approved'
          ? `Experience approved. ${res.xpMessage || ''}`
          : `Experience marked "${status}".`,
        status === 'Approved' ? 'reward' : 'info'
      );
    },
    [state, commit, pushToast]
  );

  const logExport = useCallback(
    (refId: string, summary: string) => {
      commit(adminService.logExport(state, refId, summary));
    },
    [state, commit]
  );

  const logReportGenerated = useCallback(
    (reportType: string, filterSummary: string) => {
      commit(adminService.logReportGenerated(state, reportType, filterSummary));
    },
    [state, commit]
  );

  const broadcastNotice = useCallback(
    (input: {
      title: string;
      message: string;
      audience: 'all_students' | 'all_companies' | 'specific_branch';
      branch?: Branch;
    }) => {
      const res = notificationService.broadcast(state, input);
      commit(res.nextState);
      pushToast(`Demo notice sent to ${res.recipientCount} accounts.`, 'success');
      return res.recipientCount;
    },
    [state, commit, pushToast]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      commit(notificationService.markRead(state, id));
    },
    [state, commit]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    commit(notificationService.markAllRead(state, currentUser.id));
    pushToast('All notifications marked read.', 'info');
  }, [currentUser, state, commit, pushToast]);

  const value: AppContextValue = {
    state,
    session,
    currentUser,
    currentCompany,
    unreadCount,
    toasts,
    pushToast,
    dismissToast,
    resetDemoData,
    loginDemo,
    enterDemoRole,
    registerStudent,
    registerCompany,
    logout,
    updateStudentProfile,
    completeSkillNode,
    completeQuest,
    applyToDrive,
    submitExperience,
    updateCompanyProfile,
    submitCompanyDrive,
    submitRecommendation,
    setCompanyVerification,
    createAdminDrive,
    updateDriveStatus,
    publishDrive,
    sendDeadlineReminders,
    confirmRoundResult,
    toggleShortlist,
    moderateExperience,
    logExport,
    logReportGenerated,
    broadcastNotice,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
