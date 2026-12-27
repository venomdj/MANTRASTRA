import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Download, Search, XCircle } from 'lucide-react';
import { AppShell, BackLink } from '../../components/layout/AppShell';
import { SplitFormShell } from '../../components/ui/SplitFormShell';
import {
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  SectionHeading,
  SegmentedTabs,
  Select,
  StatMetric,
  StatusTag,
  Textarea,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { APPLICATION_STATUSES, BRANCHES, BRANCH_SHORT_LABELS, YEARS } from '../../domain/constants';
import {
  calculateEligibility,
  calculateProfileCompleteness,
  computeStudentReadiness,
  downloadCsvFile,
  formatPackage,
  formatShortDate,
  toCsv,
} from '../../domain/calculations';
import type {
  ApplicationStatus,
  Branch,
  CompanyVerificationStatus,
  StudyYear,
} from '../../domain/types';

export function AdminDashboard() {
  const { state } = useApp();
  const { chartColors } = useTheme();
  const navigate = useNavigate();

  const students = state.profiles.filter((p) => p.role === 'student');
  const activeDrives = state.drives.filter((d) => d.status === 'Published');
  const pendingCompanies = state.companies.filter((c) => c.verification_status === 'Pending verification');
  const pendingDrives = state.drives.filter((d) => d.status === 'Submitted for review');
  const pendingExperiences = state.experiences.filter((e) => e.moderation_status === 'Pending review');

  const branchReadiness = useMemo(() => {
    return BRANCHES.map((branch) => {
      const group = students.filter((s) => s.branch === branch);
      const avg =
        group.length === 0
          ? 0
          : Math.round(
              group.reduce((sum, s) => sum + computeStudentReadiness(s, state.skill_nodes.length).total, 0) /
                group.length
            );
      return {
        branch: BRANCH_SHORT_LABELS[branch],
        fullName: branch,
        readiness: avg,
        students: group.length,
      };
    });
  }, [students, state.skill_nodes.length]);

  const adminEvents = state.events
    .filter((e) =>
      ['drive_published', 'drive_submitted', 'drive_closed', 'shortlist_exported', 'round_result_confirmed', 'company_verified', 'deadline_reminder_sent', 'report_generated', 'experience_approved'].includes(e.type)
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  return (
    <AppShell>
      <PageHeader
        title="Admin / T&P overview"
        description="Unified placement operations across student records, company verification, drive publishing and reporting."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => navigate('/admin/reports')}>
              Reports
            </Button>
            <Button onClick={() => navigate('/admin/drives/new')}>
              Create drive
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <StatMetric elevated label="Active drives" value={activeDrives.length} note={`${state.drives.length} total drives`} />
        <StatMetric elevated label="Applications received" value={state.applications.length} note={`${students.length} student records`} />
        <StatMetric elevated label="Pending approvals" value={pendingCompanies.length + pendingDrives.length} note={`${pendingDrives.length} drive · ${pendingCompanies.length} company`} />
        <StatMetric elevated label="Pending moderation" value={pendingExperiences.length} note="Interview experiences" />
      </div>

      {/* Quick Actions Dock */}
      <div className="flex flex-wrap gap-2.5 mb-8">
        <Button size="sm" variant="secondary" onClick={() => navigate('/admin/drives')}>Review drive submissions</Button>
        <Button size="sm" variant="secondary" onClick={() => navigate('/admin/companies')}>Verify companies</Button>
        <Button size="sm" variant="secondary" onClick={() => navigate('/admin/applications')}>Shortlist and results</Button>
        <Button size="sm" variant="secondary" onClick={() => navigate('/admin/experiences')}>Moderate experiences</Button>
        <Button size="sm" variant="secondary" onClick={() => navigate('/admin/automation')}>Automation engine</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="neu-panel lg:col-span-7 p-5 sm:p-6 rounded-[14px] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--ink)]">Branch-wise average readiness (demo)</h2>
            <Link to="/admin/analytics" className="text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
              Full analytics
            </Link>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchReadiness}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="branch" interval={0} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={{ stroke: chartColors.grid }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [`${value}/100`, 'Avg readiness']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                  contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, color: chartColors.tooltipInk, borderRadius: 10 }}
                />
                <Bar dataKey="readiness" fill={chartColors.series1} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <SectionHeading title="Recent T&P activity" />
          <ul className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {adminEvents.map((ev) => (
              <li key={ev.id} className="row-interactive py-3 px-2 -mx-2 rounded-[8px] space-y-0.5">
                <p className="text-sm text-[var(--ink)] leading-snug">{ev.summary}</p>
                <p className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">{formatShortDate(ev.created_at)}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

export function AdminStudentsPage() {
  const { state } = useApp();
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const students = useMemo(() => {
    return state.profiles
      .filter((p) => p.role === 'student')
      .filter((s) => {
        if (branchFilter !== 'all' && s.branch !== branchFilter) return false;
        if (yearFilter !== 'all' && String(s.year) !== yearFilter) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          return (
            s.name.toLowerCase().includes(q) ||
            (s.roll_no || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [state.profiles, query, branchFilter, yearFilter]);

  const totalPages = Math.max(1, Math.ceil(students.length / perPage));
  const slice = students.slice((page - 1) * perPage, page * perPage);

  return (
    <AppShell>
      <PageHeader
        title="Student directory"
        description={`${students.length} fictional student records matched. Showing operational fields only.`}
      />

      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search students by name or roll number"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or roll number"
              className="neu-inset w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] pl-10 pr-3.5 py-2.5 text-sm min-h-[42px] focus:border-[var(--focus-ring)] focus:bg-[var(--surface)] transition-colors"
            />
        </div>
        <div className="w-full sm:w-52">
          <Select aria-label="Filter by branch" value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}>
            <option value="all">All branches</option>
            {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
          </Select>
        </div>
        <div className="w-full sm:w-36">
          <Select aria-label="Filter by year" value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}>
            <option value="all">All years</option>
            {YEARS.map((y) => <option key={y} value={String(y)}>Year {y}</option>)}
          </Select>
        </div>
      </div>

      <div className="neu-panel-sm overflow-x-auto rounded-[12px]">
        <table className="w-full text-left border-collapse text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Student</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Branch &amp; year</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">CGPA</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Backlogs</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Profile</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Readiness</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {slice.map((s) => {
              const comp = calculateProfileCompleteness(s);
              const readiness = Math.round(computeStudentReadiness(s, state.skill_nodes.length).total);
              return (
                <tr key={s.id} className="row-interactive">
                  <td className="py-3 px-4">
                    <p className="font-medium text-[var(--ink)]">{s.name}</p>
                    <p className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">{s.roll_no}</p>
                  </td>
                  <td className="py-3 px-4 text-[var(--ink-muted)]">{s.branch || 'Not set'} · Y{s.year ?? '-'}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{s.cgpa !== null && s.cgpa !== undefined ? s.cgpa.toFixed(2) : 'Missing'}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{s.active_backlogs !== null && s.active_backlogs !== undefined ? s.active_backlogs : 'Missing'}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{comp}%</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">{readiness}/100</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} totalItems={students.length} onChange={setPage} />
    </AppShell>
  );
}

export function AdminCompaniesPage() {
  const { state, setCompanyVerification } = useApp();
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [status, setStatus] = useState<CompanyVerificationStatus>('Verified');
  const [feedback, setFeedback] = useState('');

  const reviewing = state.companies.find((c) => c.id === reviewingId);

  return (
    <AppShell>
      <PageHeader
        title="Companies & verification"
        description="Verify registered organisations before they can submit placement drive requests."
      />

      <div className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
        {state.companies.map((c) => {
          const drivesCount = state.drives.filter((d) => d.company_id === c.id).length;
          return (
            <div key={c.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-[var(--ink)]">{c.name}</h2>
                  <StatusTag status={c.verification_status} />
                </div>
                <p className="text-sm text-[var(--ink-muted)]">{c.description}</p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Contact: {c.contact_name} ({c.contact_designation}) · {c.work_email} · {drivesCount} drive{drivesCount === 1 ? '' : 's'}
                </p>
                {c.admin_feedback ? (
                  <p className="text-xs text-[var(--warning)]">Note: {c.admin_feedback}</p>
                ) : null}
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setReviewingId(c.id);
                  setStatus(c.verification_status);
                  setFeedback(c.admin_feedback || '');
                }}
              >
                Review status
              </Button>
            </div>
          );
        })}
      </div>

      <Dialog
        open={Boolean(reviewing)}
        onClose={() => setReviewingId(null)}
        title={`Verify ${reviewing?.name || ''}`}
        description="Companies cannot self-verify. Changes notify the company portal immediately."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewingId(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (reviewing) {
                  setCompanyVerification(reviewing.id, status, feedback.trim() || undefined);
                  setReviewingId(null);
                }
              }}
            >
              Save decision
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select label="Verification status" value={status} onChange={(e) => setStatus(e.target.value as CompanyVerificationStatus)}>
            <option value="Pending verification">Pending verification</option>
            <option value="Verified">Verified</option>
            <option value="Changes requested">Changes requested</option>
            <option value="Rejected">Rejected</option>
          </Select>
          <Textarea label="Admin feedback (optional)" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </div>
      </Dialog>
    </AppShell>
  );
}

export function AdminDrivesPage() {
  const { state } = useApp();
  const [statusFilter, setStatusFilter] = useState('all');
  const navigate = useNavigate();

  const drives = state.drives.filter((d) => statusFilter === 'all' || d.status === statusFilter);
  const students = state.profiles.filter((p) => p.role === 'student');

  return (
    <AppShell>
      <PageHeader
        title="Drive management"
        description="Review company submissions, publish approved drives, inspect eligibility counts and close applications."
        actions={<Button onClick={() => navigate('/admin/drives/new')}>Create drive</Button>}
      />

      <div className="mb-5 w-full sm:w-60">
        <Select aria-label="Filter drives by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="Submitted for review">Submitted for review</option>
          <option value="Approved">Approved</option>
          <option value="Published">Published</option>
          <option value="Changes requested">Changes requested</option>
          <option value="Applications closed">Applications closed</option>
        </Select>
      </div>

      <div className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
        {drives.map((d) => {
          const company = state.companies.find((c) => c.id === d.company_id);
          const eligibleCount = students.filter((s) => calculateEligibility(s, d).eligible).length;
          const appCount = state.applications.filter((a) => a.drive_id === d.id).length;
          return (
            <div key={d.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/admin/drives/${d.id}`} className="text-base font-semibold text-[var(--ink)] hover:underline underline-offset-4">
                    {d.role_title}
                  </Link>
                  <StatusTag status={d.status} />
                </div>
                <p className="text-sm text-[var(--ink-muted)] tabular-nums">
                  {company?.name} · {formatPackage(d.package)} · Min CGPA {d.min_cgpa.toFixed(1)} · Due {formatShortDate(d.deadline)}
                </p>
                <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                  {eligibleCount} eligible of {students.length} demo students · {appCount} applicant{appCount === 1 ? '' : 's'}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => navigate(`/admin/drives/${d.id}`)}>
                Operate drive
              </Button>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}

export function AdminNewDrivePage() {
  const { state, createAdminDrive } = useApp();
  const navigate = useNavigate();

  const [companyId, setCompanyId] = useState(state.companies[0]?.id || '');
  const [roleTitle, setRoleTitle] = useState('');
  const [pkg, setPkg] = useState('12.0');
  const [minCgpa, setMinCgpa] = useState('7.0');
  const [maxBacklogs, setMaxBacklogs] = useState('0');
  const [branches, setBranches] = useState<Branch[]>(['Computer Science', 'Information Technology', 'Electronics & Comm.']);
  const [years, setYears] = useState<StudyYear[]>([4]);
  const [deadline, setDeadline] = useState('2027-01-28');
  const [description, setDescription] = useState('');
  const [publishNow, setPublishNow] = useState(true);
  const [error, setError] = useState('');

  const toggleBranch = (b: Branch) =>
    setBranches((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  const toggleYear = (y: StudyYear) =>
    setYears((prev) => (prev.includes(y) ? prev.filter((x) => x !== y) : [...prev, y]));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!roleTitle.trim() || !companyId || branches.length === 0 || years.length === 0) {
      setError('Company, role title, at least one branch and one year are required.');
      return;
    }
    const id = createAdminDrive({
      company_id: companyId,
      role_title: roleTitle,
      package: Number(pkg),
      min_cgpa: Number(minCgpa),
      max_backlogs: Number(maxBacklogs),
      branches,
      years,
      deadline,
      description,
      publishImmediately: publishNow,
    });
    navigate(`/admin/drives/${id}`);
  };

  return (
    <AppShell>
      <BackLink to="/admin/drives" label="Back to drives" />
      <SplitFormShell
        variant="portal"
        eyebrow="Admin / T&P Drive"
        welcomeTitle="NEW DRIVE"
        welcomeSubtitle="ELIGIBILITY & PUBLICATION"
        welcomeDescription="Publishing immediately runs the 4-condition eligibility engine across all 30 student records and dispatches targeted in-app notices."
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <Select soft label="Company" value={companyId} onChange={(e) => setCompanyId(e.target.value)} required>
              {state.companies.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.verification_status})</option>)}
            </Select>
            <Input soft label="Role title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Input soft label="Package (LPA)" type="number" step="0.1" value={pkg} onChange={(e) => setPkg(e.target.value)} required />
            <Input soft label="Min CGPA" type="number" step="0.1" min="0" max="10" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} required />
            <Input soft label="Max backlogs" type="number" step="1" min="0" value={maxBacklogs} onChange={(e) => setMaxBacklogs(e.target.value)} required />
            <Input soft label="Deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <span className="text-sm font-medium text-[var(--ink)] block">Eligible branches</span>
            <div className="flex flex-wrap gap-2">
              {BRANCHES.map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={branches.includes(b)}
                  onClick={() => toggleBranch(b)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer min-h-[36px] transition-colors ${
                    branches.includes(b)
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                      : 'bg-[var(--bg-surface)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-sm font-medium text-[var(--ink)] block">Eligible years</span>
            <div className="flex flex-wrap gap-2">
              {YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  aria-pressed={years.includes(y)}
                  onClick={() => toggleYear(y)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium border cursor-pointer min-h-[36px] transition-colors ${
                    years.includes(y)
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                      : 'bg-[var(--bg-surface)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  Year {y}
                </button>
              ))}
            </div>
          </div>
          <Textarea soft label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <label className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
            <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} className="w-4 h-4 accent-[var(--accent)]" />
            Publish immediately and notify eligible students (demo)
          </label>
          {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
          <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border)]">
            <Button variant="secondary" onClick={() => navigate('/admin/drives')}>Cancel</Button>
            <Button type="submit">{publishNow ? 'Create & publish drive' : 'Save as Approved'}</Button>
          </div>
        </form>
      </SplitFormShell>
    </AppShell>
  );
}

export function AdminDriveDetailPage() {
  const { id } = useParams();
  const { state, publishDrive, updateDriveStatus, toggleShortlist, logExport } = useApp();
  const [tab, setTab] = useState<'eligibility' | 'applicants' | 'history'>('eligibility');
  const [eligFilter, setEligFilter] = useState<'all' | 'Eligible' | 'Not eligible' | 'Pending profile information'>('all');
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const drive = state.drives.find((d) => d.id === id);
  if (!drive) {
    return (
      <AppShell>
        <BackLink to="/admin/drives" label="Back to drives" />
        <EmptyState title="Drive not found" description="Check the drive directory." />
      </AppShell>
    );
  }

  const company = state.companies.find((c) => c.id === drive.company_id);
  const students = state.profiles.filter((p) => p.role === 'student');
  const evaluations = students.map((s) => ({ student: s, result: calculateEligibility(s, drive) }));
  const eligibleCount = evaluations.filter((e) => e.result.status === 'Eligible').length;
  const ineligibleCount = evaluations.filter((e) => e.result.status === 'Not eligible').length;
  const pendingCount = evaluations.filter((e) => e.result.status === 'Pending profile information').length;
  const filteredEvals = evaluations.filter((e) => eligFilter === 'all' || e.result.status === eligFilter);

  const driveApps = state.applications.filter((a) => a.drive_id === drive.id);

  const handleExportCsv = () => {
    const csv = toCsv(
      ['Roll No', 'Name', 'Branch', 'Year', 'CGPA', 'Backlogs', 'Status', 'Shortlisted (Admin)', 'Company Feedback'],
      driveApps.map((a) => {
        const s = state.profiles.find((p) => p.id === a.student_id);
        return [
          s?.roll_no,
          s?.name,
          s?.branch,
          s?.year,
          s?.cgpa,
          s?.active_backlogs,
          a.status,
          a.shortlisted_by_admin ? 'Yes' : 'No',
          a.company_recommendation?.status || '',
        ];
      })
    );
    downloadCsvFile(`chayan-${drive.id}-applicants-demo.csv`, csv);
    logExport(drive.id, `Exported ${driveApps.length} demo applicants for "${drive.role_title}" as CSV`);
  };

  return (
    <AppShell>
      <BackLink to="/admin/drives" label="Back to drives" />
      <PageHeader
        title={drive.role_title}
        description={`${company?.name} · ${formatPackage(drive.package)} · Min CGPA ${drive.min_cgpa.toFixed(1)} · Max backlogs ${drive.max_backlogs} · Due ${formatShortDate(drive.deadline)}`}
        meta={<StatusTag status={drive.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            {drive.status === 'Submitted for review' || drive.status === 'Changes requested' ? (
              <>
                <Button size="sm" variant="secondary" onClick={() => updateDriveStatus(drive.id, 'Changes requested', 'Please clarify interview round timeline.')}>
                  Request changes
                </Button>
                <Button size="sm" variant="secondary" onClick={() => updateDriveStatus(drive.id, 'Approved')}>
                  Approve
                </Button>
              </>
            ) : null}
            {drive.status === 'Approved' || drive.status === 'Submitted for review' ? (
              <Button size="sm" onClick={() => publishDrive(drive.id)}>
                Publish &amp; notify eligible
              </Button>
            ) : null}
            {drive.status === 'Published' ? (
              <Button size="sm" variant="danger" onClick={() => setConfirmCloseOpen(true)}>
                Close applications
              </Button>
            ) : null}
            <Button size="sm" variant="secondary" onClick={handleExportCsv} disabled={driveApps.length === 0}>
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pb-6 mb-6 border-b border-[var(--border)]">
        <StatMetric label="Records considered" value={students.length} />
        <StatMetric label="Eligible" value={eligibleCount} />
        <StatMetric label="Not eligible" value={ineligibleCount} />
        <StatMetric label="Pending profile info" value={pendingCount} />
      </div>

      <div className="mb-6">
        <SegmentedTabs
          ariaLabel="Drive operations view"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'eligibility', label: 'Eligibility preview', count: students.length },
            { value: 'applicants', label: 'Applicants & shortlist', count: driveApps.length },
            { value: 'history', label: 'Activity history', count: drive.history.length },
          ]}
        />
      </div>

      {tab === 'eligibility' ? (
        <div className="space-y-4">
          <div className="w-full sm:w-64">
            <Select aria-label="Filter eligibility preview" value={eligFilter} onChange={(e) => setEligFilter(e.target.value as typeof eligFilter)}>
              <option value="all">All students ({students.length})</option>
              <option value="Eligible">Eligible ({eligibleCount})</option>
              <option value="Not eligible">Not eligible ({ineligibleCount})</option>
              <option value="Pending profile information">Pending profile info ({pendingCount})</option>
            </Select>
          </div>
          <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
            <table className="w-full text-left border-collapse text-sm min-w-[820px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Student</th>
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Branch · Year</th>
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">CGPA · BL</th>
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Result</th>
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Criteria notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredEvals.map(({ student, result }) => (
                  <tr key={student.id}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[var(--ink)]">{student.name}</p>
                      <p className="text-xs text-[var(--ink-muted)] tabular-nums">{student.roll_no}</p>
                    </td>
                    <td className="py-3 px-4 text-[var(--ink-muted)]">{student.branch || '-'} · Y{student.year ?? '-'}</td>
                    <td className="py-3 px-4 tabular-nums text-[var(--ink)]">
                      {student.cgpa?.toFixed(2) ?? '-'} · {student.active_backlogs ?? '-'}
                    </td>
                    <td className="py-3 px-4"><StatusTag status={result.status} /></td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)]">
                      {result.eligible ? (
                        <span className="inline-flex items-center gap-1 text-[var(--success-ink)]">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          All 4 criteria met
                        </span>
                      ) : (
                        <span className="inline-flex items-start gap-1 text-[var(--danger)]">
                          <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{result.failedCriteria.map((f) => `${f.label} (${f.student_text})`).join('; ')}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'applicants' ? (
        driveApps.length === 0 ? (
          <EmptyState title="No applicants yet" description="Students apply once the drive is published and open." />
        ) : (
          <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
            <table className="w-full text-left border-collapse text-sm min-w-[740px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Candidate</th>
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Official status</th>
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Company feedback</th>
                  <th className="py-3 px-4 font-medium text-[var(--ink-muted)] text-right">Shortlist</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {driveApps.map((a) => {
                  const s = state.profiles.find((p) => p.id === a.student_id);
                  return (
                    <tr key={a.id}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[var(--ink)]">{s?.name}</p>
                        <p className="text-xs text-[var(--ink-muted)] tabular-nums">{s?.roll_no} · {s?.branch}</p>
                      </td>
                      <td className="py-3 px-4"><StatusTag status={a.status} /></td>
                      <td className="py-3 px-4 text-xs text-[var(--ink-muted)]">
                        {a.company_recommendation?.status || '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button size="sm" variant={a.shortlisted_by_admin ? 'primary' : 'secondary'} onClick={() => toggleShortlist(a.id)}>
                          {a.shortlisted_by_admin ? 'Shortlisted' : 'Add to shortlist'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <ol className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
          {drive.history.map((h) => (
            <li key={h.id} className="p-4 text-sm flex flex-wrap justify-between gap-2">
              <span className="font-medium text-[var(--ink)]">{h.label}</span>
              <span className="text-xs text-[var(--ink-muted)] tabular-nums">{h.actor_name} · {formatShortDate(h.created_at)}</span>
            </li>
          ))}
        </ol>
      )}

      <ConfirmDialog
        open={confirmCloseOpen}
        onClose={() => setConfirmCloseOpen(false)}
        onConfirm={() => updateDriveStatus(drive.id, 'Applications closed')}
        title="Close applications?"
        description="Students will no longer be able to apply to this drive. You can export the shortlist CSV afterwards."
        confirmLabel="Close applications"
        danger
      />
    </AppShell>
  );
}
