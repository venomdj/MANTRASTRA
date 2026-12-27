import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { SplitFormShell } from '../../components/ui/SplitFormShell';
import {
  Button,
  EmptyState,
  Input,
  PageHeader,
  SegmentedTabs,
  Select,
  StatusTag,
  Textarea,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { XP_RULES } from '../../domain/constants';
import { formatShortDate } from '../../domain/calculations';
import type { DifficultyLevel } from '../../domain/types';

export function StudentExperiencesPage() {
  const { state, currentUser, submitExperience } = useApp();
  const [tab, setTab] = useState<'browse' | 'mine' | 'submit'>('browse');
  const [companyId, setCompanyId] = useState(state.companies[0]?.id || '');
  const [roleTitle, setRoleTitle] = useState('');
  const [rounds, setRounds] = useState('');
  const [topics, setTopics] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Moderate');
  const [advice, setAdvice] = useState('');
  const [error, setError] = useState('');

  if (!currentUser) return null;

  const approved = state.experiences.filter((e) => e.approved);
  const mine = state.experiences.filter((e) => e.author_id === currentUser.id);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!companyId || rounds.trim().length < 5 || topics.trim().length < 5) {
      setError('Select a company and describe both rounds and topics discussed.');
      return;
    }
    const res = submitExperience({
      company_id: companyId,
      role_title: roleTitle,
      rounds,
      topics,
      difficulty,
      advice,
    });
    if (!res.ok) {
      setError(res.error || 'Could not submit experience.');
      return;
    }
    setRoleTitle('');
    setRounds('');
    setTopics('');
    setAdvice('');
    setTab('mine');
  };

  return (
    <AppShell>
      <PageHeader
        title="Interview experiences"
        description={`Only Admin/T&P approved entries appear publicly. Authors receive +${XP_RULES.experienceApproved} XP once after moderation approval.`}
        actions={
          <Button onClick={() => setTab('submit')}>Share experience</Button>
        }
      />

      <div className="mb-6">
        <SegmentedTabs
          ariaLabel="Interview experience views"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'browse', label: 'Approved bank', count: approved.length },
            { value: 'mine', label: 'My submissions', count: mine.length },
            { value: 'submit', label: 'Submit new' },
          ]}
        />
      </div>

      {tab === 'submit' ? (
        <SplitFormShell
          variant="portal"
          eyebrow="Peer Prep Bank"
          welcomeTitle="SHARE NOTES"
          welcomeSubtitle="+40 XP ON APPROVAL"
          welcomeDescription="Help future MMMUT batches prepare with real round breakdowns and topics. Submissions go to Admin moderation before publishing."
          formTitle="Submit interview experience"
          formSubtitle="New submissions start in Pending review. Log into the Admin portal afterwards to approve it and trigger the one-time 40 XP award."
        >
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <Select soft label="Company" value={companyId} onChange={(e) => setCompanyId(e.target.value)} required>
                {state.companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              <Input soft label="Role (optional)" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. Graduate Software Engineer" />
            </div>
            <Textarea soft label="Interview rounds" value={rounds} onChange={(e) => setRounds(e.target.value)} required placeholder="Describe round sequence, format, and duration." />
            <Textarea soft label="Topics / questions discussed" value={topics} onChange={(e) => setTopics(e.target.value)} required placeholder="Key technical, core engineering, or SQL topics asked." />
            <Select soft label="Difficulty rating" value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}>
              <option value="Easy">Easy</option>
              <option value="Moderate">Moderate</option>
              <option value="Hard">Hard</option>
            </Select>
            <Textarea soft label="Advice for future candidates" value={advice} onChange={(e) => setAdvice(e.target.value)} placeholder="What should juniors focus on first?" />
            {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
            <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border)]">
              <Button variant="secondary" onClick={() => setTab('browse')}>Cancel</Button>
              <Button type="submit">Submit for moderation</Button>
            </div>
          </form>
        </SplitFormShell>
      ) : tab === 'mine' ? (
        mine.length === 0 ? (
          <EmptyState
            title="No submissions yet"
            description="Share what you were asked after a drive to help future MMMUT batches."
            action={<Button onClick={() => setTab('submit')}>Submit experience</Button>}
          />
        ) : (
          <div className="space-y-4">
            {mine.map((exp) => {
              const company = state.companies.find((c) => c.id === exp.company_id);
              return (
                <article key={exp.id} className="p-5 neu-panel-sm rounded-[12px] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[var(--ink)]">
                      {company?.name} {exp.role_title ? `(${exp.role_title})` : ''}
                    </h3>
                    <StatusTag status={exp.moderation_status} />
                  </div>
                  <p className="text-sm text-[var(--ink-muted)]"><strong className="text-[var(--ink)]">Rounds:</strong> {exp.rounds}</p>
                  <p className="text-sm text-[var(--ink-muted)]"><strong className="text-[var(--ink)]">Topics:</strong> {exp.topics}</p>
                  {exp.moderator_note ? (
                    <p className="text-xs text-[var(--warning)] bg-[var(--warning-bg)] border border-[var(--warning)]/30 rounded-[8px] px-3 py-2">
                      Moderator note: {exp.moderator_note}
                    </p>
                  ) : null}
                  <p className="text-xs text-[var(--ink-muted)]">
                    Submitted {formatShortDate(exp.created_at)} · {exp.approved ? `+${XP_RULES.experienceApproved} XP eligible/awarded` : 'XP awarded after Admin approval'}
                  </p>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {approved.map((exp) => {
            const company = state.companies.find((c) => c.id === exp.company_id);
            const author = state.profiles.find((p) => p.id === exp.author_id);
            return (
              <article key={exp.id} className="p-5 neu-panel-sm rounded-[12px] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--ink)]">
                      {company?.name} {exp.role_title ? `(${exp.role_title})` : ''}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {author?.branch || 'MMMUT student'} · Difficulty: {exp.difficulty} · {formatShortDate(exp.created_at)}
                    </p>
                  </div>
                  <StatusTag status="Approved" />
                </div>
                <div className="space-y-1.5 text-sm text-[var(--ink-muted)]">
                  <p><strong className="text-[var(--ink)]">Rounds:</strong> {exp.rounds}</p>
                  <p><strong className="text-[var(--ink)]">Topics:</strong> {exp.topics}</p>
                  {exp.advice ? <p><strong className="text-[var(--ink)]">Advice:</strong> {exp.advice}</p> : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

export function NotificationsCenterPage({ roleLabel }: { roleLabel: string }) {
  const { state, currentUser, markNotificationRead, markAllNotificationsRead } = useApp();
  if (!currentUser) return null;

  const list = state.notifications
    .filter((n) => n.user_id === currentUser.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const unread = list.filter((n) => !n.read).length;

  return (
    <AppShell>
      <PageHeader
        title="Notifications"
        description={`In-app demo notices for your ${roleLabel} account (${unread} unread).`}
        actions={
          unread > 0 ? (
            <Button variant="secondary" size="sm" onClick={markAllNotificationsRead}>
              Mark all read
            </Button>
          ) : null
        }
      />

      {list.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Drive announcements, deadline reminders, and status updates appear here."
          icon={<Bell className="w-8 h-8" />}
        />
      ) : (
        <div className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
          {list.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                n.read ? '' : 'bg-[var(--accent-subtle)]/35'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-sm ${n.read ? 'text-[var(--ink)] font-medium' : 'text-[var(--ink)] font-semibold'}`}>
                    {n.title || 'Update'}
                  </p>
                  {!n.read ? <span className="text-[11px] font-medium text-[var(--accent-link)]">Unread</span> : null}
                </div>
                <p className="text-sm text-[var(--ink-muted)]">{n.message}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)] pt-0.5">
                  <span className="tabular-nums">{formatShortDate(n.created_at)}</span>
                  {n.link ? (
                    <Link to={n.link} className="text-[var(--ink)] underline underline-offset-4">
                      Open related view
                    </Link>
                  ) : null}
                </div>
              </div>
              {!n.read ? (
                <Button size="sm" variant="secondary" onClick={() => markNotificationRead(n.id)}>
                  Mark read
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export function AccountSettingsPage() {
  const { currentUser, logout, resetDemoData } = useApp();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  if (!currentUser) return null;

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        description="Theme preferences and local demo session controls."
      />

      <div className="max-w-2xl space-y-6">
        <section className="p-5 neu-panel-sm rounded-[12px] space-y-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">Appearance</h2>
          <p className="text-sm text-[var(--ink-muted)]">
            Choose between Day (Arctic Ice) and Night (Black Sesame).
          </p>
          <SegmentedTabs
            ariaLabel="Theme preference"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Arctic Ice (Day)' },
              { value: 'dark', label: 'Black Sesame (Night)' },
            ]}
          />
        </section>

        <section className="p-5 neu-panel-sm rounded-[12px] space-y-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">Demo account</h2>
          <p className="text-sm text-[var(--ink-muted)]">
            Signed in as <strong className="text-[var(--ink)]">{currentUser.name}</strong> ({currentUser.role}) · {currentUser.email}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="secondary"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign out
            </Button>
            <Button variant="ghost" onClick={resetDemoData}>
              Reset demo dataset
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
