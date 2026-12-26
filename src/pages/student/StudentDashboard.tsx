import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import {
  Button,
  DemoBadge,
  PageHeader,
  ProgressBar,
  SectionHeading,
  StatusTag,
} from '../../components/ui/Primitives';
import { CHAYAN_EASE } from '../../components/ui/Motion';
import { useApp } from '../../context/AppContext';
import {
  calculateEligibility,
  calculateProfileCompleteness,
  computeStudentReadiness,
  formatPackage,
  formatShortDate,
  getMissingRequiredProfileFields,
  getStreak,
  getTodayXp,
  getTotalXp,
  getXpProgressToNextLevel,
  hasApplied,
  isDriveOpenForApplications,
} from '../../domain/calculations';
import { DAILY_XP_CAP } from '../../domain/constants';

function ReadinessRing({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const r = 38;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);

  return (
    <div className="relative w-24 h-24 shrink-0" aria-label={`Readiness score ${clamped} out of 100`}>
      <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth="8"
        />
        <motion.circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: CHAYAN_EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold text-[var(--ink)] tabular-nums leading-none tracking-[-0.03em]">
          {clamped}
        </span>
        <span className="text-[10px] font-mono text-[var(--ink-muted)] mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

export function StudentDashboard() {
  const { state, currentUser } = useApp();
  const navigate = useNavigate();
  if (!currentUser) return null;

  const profileCompleteness = calculateProfileCompleteness(currentUser);
  const missingFields = getMissingRequiredProfileFields(currentUser);
  const readiness = computeStudentReadiness(currentUser, state.skill_nodes.length);
  const totalXp = getTotalXp(state.xp_ledger, currentUser.id);
  const xpProgress = getXpProgressToNextLevel(totalXp);
  const todayXp = getTodayXp(state.xp_ledger, currentUser.id);
  const userEvents = state.events.filter((e) => e.user_id === currentUser.id);
  const streak = getStreak(userEvents);

  const openDrives = state.drives.filter((d) => isDriveOpenForApplications(d));
  const eligibleDrives = openDrives.filter((d) => calculateEligibility(currentUser, d).eligible);
  const unappliedEligible = eligibleDrives.filter(
    (d) => !hasApplied(state.applications, d.id, currentUser.id)
  );

  const myApplications = state.applications
    .filter((a) => a.student_id === currentUser.id)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  const appCounts = myApplications.reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  const myNotifications = state.notifications
    .filter((n) => n.user_id === currentUser.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 3);

  const nextAction =
    missingFields.length > 0
      ? {
          title: 'Complete your placement profile',
          detail: `Missing: ${missingFields.join(', ')}. Required to calculate exact drive eligibility and unlock the one-time 50 XP reward.`,
          cta: 'Edit profile',
          to: '/student/profile',
        }
      : unappliedEligible.length > 0
        ? {
            title: `Apply to ${unappliedEligible[0].role_title}`,
            detail: `You meet all four eligibility rules. Deadline is ${formatShortDate(unappliedEligible[0].deadline)}.`,
            cta: 'Review drive',
            to: `/student/drives/${unappliedEligible[0].id}`,
          }
        : {
            title: 'Keep building your readiness score',
            detail: 'Review open skill-tree challenges or weekly quests to earn verified XP today.',
            cta: 'Open Preparation',
            to: '/student/preparation',
          };

  return (
    <AppShell>
      <PageHeader
        title={`Welcome, ${currentUser.name.split(' ')[0]}`}
        description={`${currentUser.branch || 'Branch not set'} · ${currentUser.year ? `Year ${currentUser.year}` : 'Year not set'} · Roll ${currentUser.roll_no || 'Not set'}`}
        meta={<DemoBadge />}
        actions={
          <Button onClick={() => navigate('/student/drives')}>Browse drives</Button>
        }
      />

      {/* Focal Asymmetric Row: Readiness Spotlight + Recommended Next Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-9">
        <section className="neu-panel lg:col-span-5 rounded-[16px] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <ReadinessRing score={readiness.total} />
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-[var(--ink-muted)]">Readiness score</p>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Level {xpProgress.level} · {totalXp} XP
                </p>
                <Link
                  to="/student/preparation"
                  className="inline-block text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
                >
                  Open breakdown
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[var(--border)]">
            <div>
              <p className="text-[11px] text-[var(--ink-muted)]">Streak</p>
              <p className="text-base font-semibold text-[var(--ink)] tabular-nums">
                {streak}d
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--ink-muted)]">Today XP</p>
              <p className="text-base font-semibold text-[var(--ink)] font-mono tabular-nums">
                {todayXp}/{DAILY_XP_CAP}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--ink-muted)]">Profile</p>
              <p className="text-base font-semibold text-[var(--ink)] tabular-nums">
                {profileCompleteness}%
              </p>
            </div>
          </div>

          <ProgressBar
            value={profileCompleteness}
            label="Profile completeness"
            tone={profileCompleteness === 100 ? 'success' : 'accent'}
          />
        </section>

        <section className="neu-panel-sm neu-interactive lg:col-span-7 rounded-[16px] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-mono font-medium text-[var(--ink-muted)]">
              Recommended next action
            </p>
            <h2 className="text-2xl font-semibold text-[var(--ink)] tracking-[-0.025em]">
              {nextAction.title}
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed max-w-[60ch]">
              {nextAction.detail}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border)]">
            <Button onClick={() => navigate(nextAction.to)}>
              <span>{nextAction.cta}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Link
              to="/student/applications"
              className="text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              View {myApplications.length} application{myApplications.length === 1 ? '' : 's'}
            </Link>
          </div>
        </section>
      </div>

      {/* Main Split: Eligible Drives + Applications, Deadlines & Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-9">
          <section>
            <SectionHeading
              title={`Eligible open drives (${eligibleDrives.length})`}
              description="Calculated live from your CGPA, active backlogs, branch, and study year."
              action={
                <Link to="/student/drives" className="text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
                  All drives
                </Link>
              }
            />
            {eligibleDrives.length === 0 ? (
              <div className="neu-panel-sm p-6 rounded-[12px] text-sm text-[var(--ink-muted)]">
                {missingFields.length > 0
                  ? `Complete your profile (${missingFields.join(', ')}) to calculate eligibility.`
                  : 'No currently open drives match all four of your profile criteria.'}
              </div>
            ) : (
              <div className="neu-panel-sm divide-y divide-[var(--border)] rounded-[12px] overflow-hidden">
                {eligibleDrives.map((drive) => {
                  const company = state.companies.find((c) => c.id === drive.company_id);
                  const existingApp = state.applications.find(
                    (a) => a.drive_id === drive.id && a.student_id === currentUser.id
                  );
                  const applied = Boolean(existingApp);
                  return (
                    <div
                      key={drive.id}
                      className="row-interactive p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/student/drives/${drive.id}`}
                            className="text-base font-semibold text-[var(--ink)] hover:underline underline-offset-4"
                          >
                            {drive.role_title}
                          </Link>
                          {applied && existingApp ? (
                            <StatusTag status={existingApp.status} tone="accent" />
                          ) : (
                            <StatusTag status="Eligible" />
                          )}
                        </div>
                        <p className="text-sm text-[var(--ink-muted)] tabular-nums">
                          {company?.name} · {formatPackage(drive.package)} · Due {formatShortDate(drive.deadline)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={applied ? 'secondary' : 'primary'}
                        onClick={() => navigate(`/student/drives/${drive.id}`)}
                      >
                        {applied ? 'View status' : 'Review and apply'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <SectionHeading
              title="Recent activity"
              description="Verified preparation and application events recorded for your account."
              action={
                <Link to="/student/quests" className="text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
                  Open quests
                </Link>
              }
            />
            {userEvents.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">No preparation events yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                {userEvents.slice(0, 5).map((ev) => (
                  <li
                    key={ev.id}
                    className="row-interactive py-3 px-2 -mx-2 rounded-[8px] flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 text-[var(--success)] shrink-0" aria-hidden="true" />
                      <span className="text-[var(--ink)]">{ev.summary}</span>
                    </div>
                    <span className="text-xs font-mono text-[var(--ink-muted)] whitespace-nowrap tabular-nums">
                      {formatShortDate(ev.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="neu-panel-sm p-5 rounded-[12px] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--ink)]">Applications summary</h2>
              <Link to="/student/applications" className="text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
                Tracker
              </Link>
            </div>
            {myApplications.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">
                You have not applied to any drives yet.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {Object.entries(appCounts).map(([status, count]) => (
                    <span
                      key={status}
                      className="text-xs font-mono px-2.5 py-1 rounded-[7px] border border-[var(--border)] bg-[var(--surface-muted)]/70 text-[var(--ink)] tabular-nums"
                    >
                      {status}: {count}
                    </span>
                  ))}
                </div>
                <div className="divide-y divide-[var(--border)] pt-2">
                  {myApplications.slice(0, 3).map((app) => {
                    const drive = state.drives.find((d) => d.id === app.drive_id);
                    const company = drive ? state.companies.find((c) => c.id === drive.company_id) : undefined;
                    return (
                      <div key={app.id} className="row-interactive py-2.5 px-1.5 -mx-1.5 rounded-[8px] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--ink)] truncate">{drive?.role_title}</p>
                          <p className="text-xs text-[var(--ink-muted)] truncate">{company?.name}</p>
                        </div>
                        <StatusTag status={app.status} />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="neu-panel-sm p-5 rounded-[12px] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--ink)]">Upcoming deadlines</h2>
              <Clock className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
            </div>
            <ul className="divide-y divide-[var(--border)]">
              {openDrives
                .sort((a, b) => a.deadline.localeCompare(b.deadline))
                .slice(0, 3)
                .map((d) => {
                  const company = state.companies.find((c) => c.id === d.company_id);
                  const elig = calculateEligibility(currentUser, d);
                  return (
                    <li key={d.id} className="row-interactive py-2.5 px-1.5 -mx-1.5 rounded-[8px] flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/student/drives/${d.id}`}
                          className="text-sm font-medium text-[var(--ink)] hover:underline underline-offset-4 block truncate"
                        >
                          {d.role_title}
                        </Link>
                        <p className="text-xs text-[var(--ink-muted)] truncate">
                          {company?.name} · {elig.status}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-medium text-[var(--ink)] tabular-nums whitespace-nowrap">
                        {formatShortDate(d.deadline)}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>

          <section className="neu-panel-sm p-5 rounded-[12px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--ink)]">Recent notifications</h2>
              <Link to="/student/notifications" className="text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
                View all
              </Link>
            </div>
            {myNotifications.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {myNotifications.map((n) => (
                  <li key={n.id} className="py-2.5 space-y-0.5">
                    <p className={`text-sm ${n.read ? 'text-[var(--ink-muted)]' : 'text-[var(--ink)] font-medium'}`}>
                      {n.title || 'Notice'}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)] line-clamp-2">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
