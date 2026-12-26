import type { ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from './context/ThemeContext';
import { AppProvider, useApp } from './context/AppContext';
import { Button, ToastViewport } from './components/ui/Primitives';
import { PublicLayout } from './components/layout/PublicLayout';
import type { UserRole } from './domain/types';

import { HomePage } from './pages/public/HomePage';
import { AboutPage, ForgotPasswordPage, LoginPage, PrivacyPage, SignupPage } from './pages/public/AuthPages';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { StudentDriveDetailPage, StudentDrivesPage } from './pages/student/StudentDrivesPage';
import { StudentApplicationsPage } from './pages/student/StudentApplicationsPage';
import {
  StudentLeaderboardPage,
  StudentPreparationPage,
  StudentQuestsPage,
} from './pages/student/StudentPrepPages';
import {
  AccountSettingsPage,
  NotificationsCenterPage,
  StudentExperiencesPage,
} from './pages/student/StudentCommunityPages';

import {
  CompanyAnalyticsPage,
  CompanyApplicantsPage,
  CompanyDashboard,
  CompanyDriveDetailPage,
  CompanyDrivesPage,
  CompanyNewDrivePage,
  CompanyProfilePage,
} from './pages/company/CompanyPages';

import {
  AdminCompaniesPage,
  AdminDashboard,
  AdminDriveDetailPage,
  AdminDrivesPage,
  AdminNewDrivePage,
  AdminStudentsPage,
} from './pages/admin/AdminCorePages';
import {
  AdminAnalyticsPage,
  AdminApplicationsPage,
  AdminAutomationPage,
  AdminExperiencesPage,
  AdminNotificationsPage,
  AdminReportsPage,
  AdminSettingsPage,
} from './pages/admin/AdminOpsPages';

/**
 * NOTE: Client-side route guards exist ONLY for demo navigation UX.
 * Real authorization must be enforced on the backend with verified JWT claims
 * and database Row-Level Security (e.g., Supabase RLS).
 */
function RequireRole({ role, children }: { role: UserRole; children: ReactNode }) {
  const { session, enterDemoRole } = useApp();

  if (!session) {
    return <Navigate to={`/login?role=${role}`} replace />;
  }

  if (session.role !== role) {
    return (
      <PublicLayout>
        <div className="max-w-lg mx-auto px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-semibold text-[var(--ink)]">Access scoped to {role} role</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            You are currently viewing the <strong>{session.role}</strong> demo portal. Sign in as <strong>{role}</strong> to open this route.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to={`/${session.role}`}>
              <Button variant="secondary">Back to {session.role} portal</Button>
            </Link>
            <Button onClick={() => enterDemoRole(role)}>Switch to {role} demo</Button>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="text-3xl font-semibold text-[var(--ink)]">Page not found</h1>
        <p className="text-sm text-[var(--ink-muted)]">
          That route does not exist in CHAYAN. Return to the homepage to choose a portal.
        </p>
        <Link to="/" className="inline-block">
          <Button>Back to homepage</Button>
        </Link>
      </div>
    </PublicLayout>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AppProvider>
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />

              {/* Student routes */}
              <Route path="/student" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
              <Route path="/student/profile" element={<RequireRole role="student"><StudentProfilePage /></RequireRole>} />
              <Route path="/student/drives" element={<RequireRole role="student"><StudentDrivesPage /></RequireRole>} />
              <Route path="/student/drives/:id" element={<RequireRole role="student"><StudentDriveDetailPage /></RequireRole>} />
              <Route path="/student/applications" element={<RequireRole role="student"><StudentApplicationsPage /></RequireRole>} />
              <Route path="/student/preparation" element={<RequireRole role="student"><StudentPreparationPage /></RequireRole>} />
              <Route path="/student/quests" element={<RequireRole role="student"><StudentQuestsPage /></RequireRole>} />
              <Route path="/student/leaderboard" element={<RequireRole role="student"><StudentLeaderboardPage /></RequireRole>} />
              <Route path="/student/experiences" element={<RequireRole role="student"><StudentExperiencesPage /></RequireRole>} />
              <Route path="/student/notifications" element={<RequireRole role="student"><NotificationsCenterPage roleLabel="student" /></RequireRole>} />
              <Route path="/student/settings" element={<RequireRole role="student"><AccountSettingsPage /></RequireRole>} />

              {/* Company routes */}
              <Route path="/company" element={<RequireRole role="company"><CompanyDashboard /></RequireRole>} />
              <Route path="/company/profile" element={<RequireRole role="company"><CompanyProfilePage /></RequireRole>} />
              <Route path="/company/drives" element={<RequireRole role="company"><CompanyDrivesPage /></RequireRole>} />
              <Route path="/company/drives/new" element={<RequireRole role="company"><CompanyNewDrivePage /></RequireRole>} />
              <Route path="/company/drives/:id" element={<RequireRole role="company"><CompanyDriveDetailPage /></RequireRole>} />
              <Route path="/company/applicants" element={<RequireRole role="company"><CompanyApplicantsPage /></RequireRole>} />
              <Route path="/company/analytics" element={<RequireRole role="company"><CompanyAnalyticsPage /></RequireRole>} />
              <Route path="/company/notifications" element={<RequireRole role="company"><NotificationsCenterPage roleLabel="company" /></RequireRole>} />
              <Route path="/company/settings" element={<RequireRole role="company"><AccountSettingsPage /></RequireRole>} />

              {/* Admin / T&P routes */}
              <Route path="/admin" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
              <Route path="/admin/students" element={<RequireRole role="admin"><AdminStudentsPage /></RequireRole>} />
              <Route path="/admin/companies" element={<RequireRole role="admin"><AdminCompaniesPage /></RequireRole>} />
              <Route path="/admin/drives" element={<RequireRole role="admin"><AdminDrivesPage /></RequireRole>} />
              <Route path="/admin/drives/new" element={<RequireRole role="admin"><AdminNewDrivePage /></RequireRole>} />
              <Route path="/admin/drives/:id" element={<RequireRole role="admin"><AdminDriveDetailPage /></RequireRole>} />
              <Route path="/admin/applications" element={<RequireRole role="admin"><AdminApplicationsPage /></RequireRole>} />
              <Route path="/admin/experiences" element={<RequireRole role="admin"><AdminExperiencesPage /></RequireRole>} />
              <Route path="/admin/automation" element={<RequireRole role="admin"><AdminAutomationPage /></RequireRole>} />
              <Route path="/admin/analytics" element={<RequireRole role="admin"><AdminAnalyticsPage /></RequireRole>} />
              <Route path="/admin/reports" element={<RequireRole role="admin"><AdminReportsPage /></RequireRole>} />
              <Route path="/admin/notifications" element={<RequireRole role="admin"><AdminNotificationsPage /></RequireRole>} />
              <Route path="/admin/settings" element={<RequireRole role="admin"><AdminSettingsPage /></RequireRole>} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <ToastViewport />
          </BrowserRouter>
        </AppProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
