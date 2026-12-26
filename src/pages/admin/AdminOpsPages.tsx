import { useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Play } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import {
  Button,
  DemoBadge,
  Dialog,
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
import { APPLICATION_STATUSES, AUTOMATION_TRIGGERS, BRANCHES, BRANCH_SHORT_LABELS, XP_RULES } from '../../domain/constants';
import {
  calculateEligibility,
  computeStudentReadiness,
  downloadCsvFile,
  formatShortDate,
  toCsv,
} from '../../domain/calculations';
import type { ApplicationStatus, Branch, ExperienceModerationStatus } from '../../domain/types';

export function AdminApplicationsPage() {
  const { state, toggleShortlist, confirmRoundResult, logExport } = useApp();
  const [driveFilter, setDriveFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [resultModalOpen, setResultModalOpen] = useState(false);

  const [resDriveId, setResDriveId] = useState(state.drives[0]?.id || '');
  const [resStudentId, setResStudentId] = useState(state.profiles.find((p) => p.role === 'student')?.id || '');
  const [resRoundName, setResRoundName] = useState('Technical Interview');
  const [resStatus, setResStatus] = useState<ApplicationStatus>('Selected');
  const [resNotes, setResNotes] = useState('');

  const rows = state.applications.filter((a) => {
    if (driveFilter !== 'all' && a.drive_id !== driveFilter) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    return true;
  });

  const handleExport = () => {
    const csv = toCsv(
      ['Drive', 'Roll No', 'Student', 'Branch', 'Year', 'Official Status', 'Shortlisted', 'Company Feedback'],
      rows.map((a) => {
        const d = state.drives.find((x) => x.id === a.drive_id);
        const s = state.profiles.find((x) => x.id === a.student_id);
        return [
          d?.role_title,
          s?.roll_no,
          s?.name,
          s?.branch,
          s?.year,
          a.status,
          a.shortlisted_by_admin ? 'Yes' : 'No',
          a.company_recommendation?.status || '',
        ];
      })
    );
    downloadCsvFile('chayan-shortlist-demo.csv', csv);
    logExport(driveFilter, `Exported ${rows.length} filtered application rows as CSV`);
  };

  const handleConfirmResult = (e: FormEvent) => {
    e.preventDefault();
    confirmRoundResult({
      drive_id: resDriveId,
      student_id: resStudentId,
      round_name: resRoundName,
      result_status: resStatus,
      notes: resNotes.trim() || undefined,
    });
    setResultModalOpen(false);
    setResNotes('');
  };

  return (
    <AppShell>
      <PageHeader
        title="Applications & round results"
        description="Official shortlist status is separate from company recommendations. Confirming a round result updates student trackers and notifications."
        meta={<DemoBadge />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleExport} disabled={rows.length === 0}>
              <Download className="w-4 h-4" aria-hidden="true" />
              Export CSV
            </Button>
            <Button onClick={() => setResultModalOpen(true)}>Confirm round result</Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3 mb-5">
        <div className="w-full sm:w-64">
          <Select aria-label="Filter by drive" value={driveFilter} onChange={(e) => setDriveFilter(e.target.value)}>
            <option value="all">All drives</option>
            {state.drives.map((d) => <option key={d.id} value={d.id}>{d.role_title}</option>)}
          </Select>
        </div>
        <div className="w-full sm:w-48">
          <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No applications match" description="Try adjusting the drive or status filter." />
      ) : (
        <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
          <table className="w-full text-left border-collapse text-sm min-w-[780px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Student</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Drive</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Official status</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Company feedback</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Shortlist</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {rows.map((a) => {
                const s = state.profiles.find((p) => p.id === a.student_id);
                const d = state.drives.find((x) => x.id === a.drive_id);
                return (
                  <tr key={a.id}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[var(--ink)]">{s?.name}</p>
                      <p className="text-xs text-[var(--ink-muted)] tabular-nums">{s?.roll_no} · {s?.branch}</p>
                    </td>
                    <td className="py-3 px-4 text-[var(--ink)]">{d?.role_title}</td>
                    <td className="py-3 px-4"><StatusTag status={a.status} /></td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)]">
                      {a.company_recommendation?.status || '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button size="sm" variant={a.shortlisted_by_admin ? 'primary' : 'secondary'} onClick={() => toggleShortlist(a.id)}>
                        {a.shortlisted_by_admin ? 'Shortlisted' : 'Shortlist'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={resultModalOpen}
        onClose={() => setResultModalOpen(false)}
        title="Confirm official round result"
        description="Updates the student's application tracker and sends an in-app demo notice immediately."
        footer={
          <>
            <Button variant="secondary" onClick={() => setResultModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="round-result-form">Confirm &amp; notify student</Button>
          </>
        }
      >
        <form id="round-result-form" onSubmit={handleConfirmResult} className="space-y-4">
          <Select label="Drive" value={resDriveId} onChange={(e) => setResDriveId(e.target.value)} required>
            {state.drives.map((d) => <option key={d.id} value={d.id}>{d.role_title}</option>)}
          </Select>
          <Select label="Student" value={resStudentId} onChange={(e) => setResStudentId(e.target.value)} required>
            {state.profiles.filter((p) => p.role === 'student').map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.roll_no})</option>
            ))}
          </Select>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Round / stage" value={resRoundName} onChange={(e) => setResRoundName(e.target.value)} required />
            <Select label="Confirmed status" value={resStatus} onChange={(e) => setResStatus(e.target.value as ApplicationStatus)}>
              {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <Textarea label="Official note (optional)" value={resNotes} onChange={(e) => setResNotes(e.target.value)} />
        </form>
      </Dialog>
    </AppShell>
  );
}

export function AdminExperiencesPage() {
  const { state, moderateExperience } = useApp();
  const [filter, setFilter] = useState<'all' | ExperienceModerationStatus>('all');
  const [note, setNote] = useState<Record<string, string>>({});

  const list = state.experiences.filter((e) => filter === 'all' || e.moderation_status === filter);

  return (
    <AppShell>
      <PageHeader
        title="Experience moderation"
        description={`Approving an interview experience publishes it to the student bank and awards +${XP_RULES.experienceApproved} XP once to the author.`}
        meta={<DemoBadge />}
      />

      <div className="mb-6">
        <SegmentedTabs
          ariaLabel="Filter experiences by moderation state"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: state.experiences.length },
            { value: 'Pending review', label: 'Pending', count: state.experiences.filter((e) => e.moderation_status === 'Pending review').length },
            { value: 'Approved', label: 'Approved', count: state.experiences.filter((e) => e.moderation_status === 'Approved').length },
            { value: 'Needs changes', label: 'Needs changes', count: state.experiences.filter((e) => e.moderation_status === 'Needs changes').length },
          ]}
        />
      </div>

      <div className="space-y-4">
        {list.map((exp) => {
          const company = state.companies.find((c) => c.id === exp.company_id);
          const author = state.profiles.find((p) => p.id === exp.author_id);
          const xpAlreadyAwarded = state.xp_ledger.some((x) => x.event_id === `ev-exp-approved-${exp.id}`);
          return (
            <article key={exp.id} className="p-5 neu-panel-sm rounded-[12px] space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[var(--ink)]">
                    {company?.name} {exp.role_title ? `(${exp.role_title})` : ''}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Author: {author?.name} ({author?.branch}) · Difficulty: {exp.difficulty} · {formatShortDate(exp.created_at)}
                    {xpAlreadyAwarded ? ' · 40 XP awarded' : ''}
                  </p>
                </div>
                <StatusTag status={exp.moderation_status} />
              </div>
              <p className="text-sm text-[var(--ink-muted)]"><strong className="text-[var(--ink)]">Rounds:</strong> {exp.rounds}</p>
              <p className="text-sm text-[var(--ink-muted)]"><strong className="text-[var(--ink)]">Topics:</strong> {exp.topics}</p>
              {exp.advice ? <p className="text-sm text-[var(--ink-muted)]"><strong className="text-[var(--ink)]">Advice:</strong> {exp.advice}</p> : null}

              <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  type="text"
                  aria-label="Optional moderator note"
                  value={note[exp.id] || ''}
                  onChange={(e) => setNote((prev) => ({ ...prev, [exp.id]: e.target.value }))}
                  placeholder="Optional note for author..."
                  className="flex-1 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] px-3 py-2 text-xs min-h-[38px]"
                />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => moderateExperience(exp.id, 'Approved', note[exp.id])}>
                    Approve (+40 XP)
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => moderateExperience(exp.id, 'Needs changes', note[exp.id])}>
                    Needs changes
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => moderateExperience(exp.id, 'Rejected', note[exp.id])}>
                    Reject
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </AppShell>
  );
}

export function AdminAutomationPage() {
  const { state, publishDrive, sendDeadlineReminders, logReportGenerated } = useApp();
  const [selectedDriveId, setSelectedDriveId] = useState(
    state.drives.find((d) => d.status === 'Published')?.id || state.drives[0]?.id || ''
  );

  const automationLogs = state.events
    .filter((e) =>
      ['drive_published', 'deadline_reminder_sent', 'drive_closed', 'shortlist_exported', 'round_result_confirmed', 'report_generated'].includes(e.type)
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const runSimulation = (triggerId: string) => {
    if (!selectedDriveId) return;
    if (triggerId === 'publish_drive') {
      publishDrive(selectedDriveId);
    } else if (triggerId === 'deadline_reminder') {
      sendDeadlineReminders(selectedDriveId);
    } else if (triggerId === 'request_report') {
      logReportGenerated('automation-summary', `Drive ${selectedDriveId}`);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Automation engine"
        description="Trigger-based workflow overview simulated in the local demo store. Scheduled background jobs and email delivery are not active yet."
        meta={<DemoBadge label="Simulation only" />}
        actions={
          <div className="w-64">
            <Select aria-label="Target drive for simulation" value={selectedDriveId} onChange={(e) => setSelectedDriveId(e.target.value)}>
              {state.drives.map((d) => <option key={d.id} value={d.id}>{d.role_title}</option>)}
            </Select>
          </div>
        }
      />

      <div className="overflow-x-auto neu-panel-sm rounded-[12px] mb-10">
        <table className="w-full text-left border-collapse text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Trigger</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">System action</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Replaces</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Demo trigger</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {AUTOMATION_TRIGGERS.map((row) => {
              const runnable = ['publish_drive', 'deadline_reminder', 'request_report'].includes(row.id);
              return (
                <tr key={row.id}>
                  <td className="py-3.5 px-4 font-medium text-[var(--ink)]">{row.trigger}</td>
                  <td className="py-3.5 px-4 text-[var(--ink)]">{row.action}</td>
                  <td className="py-3.5 px-4 text-[var(--ink-muted)]">{row.replaces}</td>
                  <td className="py-3.5 px-4 text-right">
                    {runnable ? (
                      <Button size="sm" variant="secondary" onClick={() => runSimulation(row.id)}>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        Simulate
                      </Button>
                    ) : (
                      <span className="text-xs text-[var(--ink-muted)]">Via Drive / Results view</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--ink)]">Event activity log ({automationLogs.length})</h2>
        <ul className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
          {automationLogs.slice(0, 15).map((ev) => (
            <li key={ev.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <span className="text-[var(--ink)]">{ev.summary}</span>
              <span className="text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap">{formatShortDate(ev.created_at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}

export function AdminAnalyticsPage() {
  const { state } = useApp();
  const { chartColors } = useTheme();
  const students = state.profiles.filter((p) => p.role === 'student');

  const branchData = BRANCHES.map((branch) => {
    const group = students.filter((s) => s.branch === branch);
    const avgReadiness = group.length
      ? Math.round(group.reduce((acc, s) => acc + computeStudentReadiness(s, state.skill_nodes.length).total, 0) / group.length)
      : 0;
    const apps = state.applications.filter((a) => group.some((s) => s.id === a.student_id)).length;
    return {
      branch: BRANCH_SHORT_LABELS[branch],
      fullName: branch,
      readiness: avgReadiness,
      applications: apps,
    };
  });

  const statusData = ['Submitted', 'Under Review', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected']
    .map((status) => ({
      name: status,
      value: state.applications.filter((a) => a.status === status).length,
    }))
    .filter((d) => d.value > 0);

  const piePalette = [chartColors.series1, chartColors.series2, chartColors.series3, chartColors.series4, chartColors.series5];

  return (
    <AppShell>
      <PageHeader
        title="Placement analytics"
        description="Calculated live from the local fictional demo dataset (30 students, 5 drives, 3 companies)."
        meta={<DemoBadge label="Sample metrics" />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="p-6 neu-panel-sm rounded-[16px] space-y-4 lg:col-span-8">
          <h2 className="text-base font-semibold text-[var(--ink)]">Readiness score by branch</h2>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchData}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="branch" interval={0} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={{ stroke: chartColors.grid }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip labelFormatter={(_, p) => p?.[0]?.payload?.fullName || ''} contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, color: chartColors.tooltipInk, borderRadius: 8 }} />
                <Bar dataKey="readiness" fill={chartColors.series1} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="p-6 neu-panel-sm rounded-[16px] space-y-4 lg:col-span-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Application status</h2>
          <ul className="divide-y divide-[var(--border)] text-sm">
            {statusData.map((row, i) => (
              <li key={row.name} className="py-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[var(--ink)]">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: piePalette[i % piePalette.length] }} aria-hidden="true" />
                  {row.name}
                </span>
                <span className="tabular-nums font-medium text-[var(--ink)]">{row.value}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="p-6 neu-panel-sm rounded-[16px] space-y-4 lg:col-span-8">
          <h2 className="text-base font-semibold text-[var(--ink)]">Applications by branch</h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchData}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="branch" interval={0} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={{ stroke: chartColors.grid }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip labelFormatter={(_, p) => p?.[0]?.payload?.fullName || ''} contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, color: chartColors.tooltipInk, borderRadius: 8 }} />
                <Bar dataKey="applications" fill={chartColors.series2} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="p-6 neu-panel-sm rounded-[16px] space-y-4 lg:col-span-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Status share</h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={92} paddingAngle={2} stroke={chartColors.tooltipBg} strokeWidth={2}>
                  {statusData.map((_, i) => (
                    <Cell key={i} fill={piePalette[i % piePalette.length]} stroke={chartColors.tooltipBg} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, color: chartColors.tooltipInk, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export function AdminReportsPage() {
  const { state, logReportGenerated } = useApp();
  const [reportType, setReportType] = useState<'branch' | 'drive' | 'year'>('branch');
  const students = state.profiles.filter((p) => p.role === 'student');

  const table = useMemo(() => {
    if (reportType === 'branch') {
      return {
        headers: ['Branch', 'Students', 'Avg Readiness', 'Applications'],
        rows: BRANCHES.map((branch) => {
          const group = students.filter((s) => s.branch === branch);
          const avg = group.length
            ? Math.round(group.reduce((sum, s) => sum + computeStudentReadiness(s, state.skill_nodes.length).total, 0) / group.length)
            : 0;
          const apps = state.applications.filter((a) => group.some((s) => s.id === a.student_id)).length;
          return [branch, group.length, `${avg}/100`, apps];
        }),
      };
    }
    if (reportType === 'year') {
      return {
        headers: ['Study Year', 'Students', 'Avg Readiness', 'Applications'],
        rows: ([2, 3, 4] as const).map((y) => {
          const group = students.filter((s) => s.year === y);
          const avg = group.length
            ? Math.round(group.reduce((sum, s) => sum + computeStudentReadiness(s, state.skill_nodes.length).total, 0) / group.length)
            : 0;
          const apps = state.applications.filter((a) => group.some((s) => s.id === a.student_id)).length;
          return [`Year ${y}`, group.length, `${avg}/100`, apps];
        }),
      };
    }
    return {
      headers: ['Drive', 'Company', 'Status', 'Eligible', 'Applicants'],
      rows: state.drives.map((d) => {
        const company = state.companies.find((c) => c.id === d.company_id);
        const eligible = students.filter((s) => calculateEligibility(s, d).eligible).length;
        const apps = state.applications.filter((a) => a.drive_id === d.id).length;
        return [d.role_title, company?.name || '', d.status, eligible, apps];
      }),
    };
  }, [reportType, state, students]);

  const handleDownload = () => {
    const csv = toCsv(table.headers, table.rows);
    downloadCsvFile(`chayan-${reportType}-report-demo.csv`, csv);
    logReportGenerated(`${reportType}-summary`, `Season ${state.season}`);
  };

  return (
    <AppShell>
      <PageHeader
        title="Reports & CSV export"
        description={`Preview period: Season ${state.season} (demo data only, not an official university placement report).`}
        meta={<DemoBadge label="Demo preview" />}
        actions={
          <Button onClick={handleDownload}>
            <Download className="w-4 h-4" aria-hidden="true" />
            Download CSV
          </Button>
        }
      />

      <div className="mb-6">
        <SegmentedTabs
          ariaLabel="Report type"
          value={reportType}
          onChange={setReportType}
          options={[
            { value: 'branch', label: 'Branch summary' },
            { value: 'drive', label: 'Drive summary' },
            { value: 'year', label: 'Year summary' },
          ]}
        />
      </div>

      <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
              {table.headers.map((h) => (
                <th key={h} className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {table.rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) => (
                  <td key={j} className={`py-3 px-4 ${j === 0 ? 'font-medium text-[var(--ink)]' : 'text-[var(--ink-muted)] tabular-nums'}`}>
                    {String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

export function AdminNotificationsPage() {
  const { state, currentUser, broadcastNotice, markNotificationRead } = useApp();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<'all_students' | 'all_companies' | 'specific_branch'>('all_students');
  const [branch, setBranch] = useState<Branch>('Computer Science');

  const inbox = currentUser
    ? state.notifications.filter((n) => n.user_id === currentUser.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
    : [];

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    broadcastNotice({ title, message, audience, branch: audience === 'specific_branch' ? branch : undefined });
    setTitle('');
    setMessage('');
  };

  return (
    <AppShell>
      <PageHeader
        title="Notices & notifications"
        description="Simulate targeted in-app demo notices across students or registered companies."
        meta={<DemoBadge />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSend} className="lg:col-span-5 p-5 neu-panel-sm rounded-[12px] space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Send demo notice</h2>
          <Select label="Audience" value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)}>
            <option value="all_students">All demo students</option>
            <option value="all_companies">All demo companies</option>
            <option value="specific_branch">Specific student branch</option>
          </Select>
          {audience === 'specific_branch' ? (
            <Select label="Branch" value={branch} onChange={(e) => setBranch(e.target.value as Branch)}>
              {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
            </Select>
          ) : null}
          <Input label="Notice title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Pre-placement talk schedule" />
          <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required />
          <Button type="submit" className="w-full">Broadcast in-app notice</Button>
        </form>

        <section className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">Admin inbox</h2>
          <div className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
            {inbox.map((n) => (
              <div key={n.id} className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[var(--ink)]">{n.title || 'Notice'}</p>
                  <p className="text-xs text-[var(--ink-muted)]">{n.message}</p>
                  <p className="text-xs text-[var(--ink-muted)] tabular-nums">{formatShortDate(n.created_at)}</p>
                </div>
                {!n.read ? (
                  <Button size="sm" variant="secondary" onClick={() => markNotificationRead(n.id)}>
                    Read
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export function AdminSettingsPage() {
  const { resetDemoData, logout } = useApp();
  const { theme, setTheme } = useTheme();
  return (
    <AppShell>
      <PageHeader
        title="Platform settings & permissions"
        description="Frontend configuration preview. Role-based enforcement must be implemented via backend auth and database Row-Level Security."
      />
      <div className="max-w-2xl space-y-6">
        <section className="p-5 neu-panel-sm rounded-[12px] space-y-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">Appearance</h2>
          <SegmentedTabs
            ariaLabel="Theme"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Arctic Ice (Day)' },
              { value: 'dark', label: 'Cherry Cola (Night)' },
            ]}
          />
        </section>
        <section className="p-5 neu-panel-sm rounded-[12px] space-y-2 text-sm text-[var(--ink-muted)]">
          <h2 className="text-base font-semibold text-[var(--ink)]">Planned Admin permission levels</h2>
          <p><strong className="text-[var(--ink)]">T&amp;P Lead:</strong> Verify companies, approve/publish drives, export shortlists, confirm results, manage coordinators.</p>
          <p><strong className="text-[var(--ink)]">Coordinator:</strong> Moderate experiences, manage drive notices, inspect eligibility previews.</p>
          <p><strong className="text-[var(--ink)]">Faculty Advisor:</strong> Read-only branch readiness analytics and report previews.</p>
        </section>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={resetDemoData}>Reset demo dataset</Button>
          <Button variant="ghost" onClick={logout}>Sign out</Button>
        </div>
      </div>
    </AppShell>
  );
}
