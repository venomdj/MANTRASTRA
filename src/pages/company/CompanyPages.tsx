import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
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
import { AlertTriangle, Building2, FileText, Search, Upload } from 'lucide-react';
import { AppShell, BackLink } from '../../components/layout/AppShell';
import { SplitFormShell } from '../../components/ui/SplitFormShell';
import {
  Button,
  Dialog,
  EmptyState,
  Input,
  PageHeader,
  ProgressBar,
  SectionHeading,
  SegmentedTabs,
  Select,
  StatMetric,
  StatusTag,
  Textarea,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { BRANCHES, YEARS } from '../../domain/constants';
import {
  calculateEligibility,
  formatPackage,
  formatShortDate,
} from '../../domain/calculations';
import type { Application, Branch, CompanyRecommendation, StudyYear } from '../../domain/types';

function useScopedCompanyData() {
  const { state, currentCompany } = useApp();
  return useMemo(() => {
    const companyId = currentCompany?.id;
    const ownDrives = companyId ? state.drives.filter((d) => d.company_id === companyId) : [];
    const ownDriveIds = new Set(ownDrives.map((d) => d.id));
    const ownApplications = state.applications.filter((a) => ownDriveIds.has(a.drive_id));
    return { ownDrives, ownApplications };
  }, [state.drives, state.applications, currentCompany]);
}

function getCompanyCompleteness(c?: { name?: string; description?: string; website?: string; industry?: string; location?: string; contact_name?: string; contact_designation?: string; work_email?: string }) {
  if (!c) return 0;
  const fields = [c.name, c.description, c.website, c.industry, c.location, c.contact_name, c.contact_designation, c.work_email];
  return Math.round((fields.filter((f) => Boolean(f && f.trim())).length / fields.length) * 100);
}

export function CompanyDashboard() {
  const { currentCompany } = useApp();
  const { ownDrives, ownApplications } = useScopedCompanyData();
  const navigate = useNavigate();

  if (!currentCompany) {
    return (
      <AppShell>
        <EmptyState title="No company linked" description="Sign in with a company demo account to explore this portal." />
      </AppShell>
    );
  }

  const completeness = getCompanyCompleteness(currentCompany);
  const activeCount = ownDrives.filter((d) => d.status === 'Published').length;
  const submittedCount = ownDrives.filter((d) => d.status === 'Submitted for review' || d.status === 'Changes requested').length;
  const closedCount = ownDrives.filter((d) => d.status === 'Applications closed' || d.status === 'Completed').length;
  const isVerified = currentCompany.verification_status === 'Verified';

  return (
    <AppShell>
      <PageHeader
        title={currentCompany.name}
        description="Scoped strictly to your organisation's profile, drive requests and authorised applicants."
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <StatusTag status={currentCompany.verification_status} />
          </div>
        }
        actions={
          <Button disabled={!isVerified} onClick={() => navigate('/company/drives/new')}>
            Submit drive request
          </Button>
        }
      />

      {!isVerified ? (
        <div className="mb-8 p-5 rounded-[12px] border border-[var(--warning)]/40 bg-[var(--warning-bg)] text-sm space-y-2">
          <div className="flex items-center gap-2 font-semibold text-[var(--warning)]">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Verification required before submitting live drive requests</span>
          </div>
          <p className="text-[var(--ink)]">
            Current status: <strong>{currentCompany.verification_status}</strong>. {currentCompany.admin_feedback || 'Admin/T&P reviews new organisations before drive submissions open.'}
          </p>
          <Link to="/company/profile" className="inline-block font-medium text-[var(--ink)] underline underline-offset-4">
            Review company profile
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatMetric elevated label="Profile completeness" value={`${completeness}%`} note={completeness < 100 ? 'Complete optional details' : 'All fields set'} />
        <StatMetric elevated label="Active drives" value={activeCount} note="Published by T&P" />
        <StatMetric elevated label="Pending review" value={submittedCount} note="Awaiting T&P decision" />
        <StatMetric elevated label="Applicants (own drives)" value={ownApplications.length} note={`${closedCount} closed drive${closedCount === 1 ? '' : 's'}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7">
          <SectionHeading
            title="Your placement drives"
            action={<Link to="/company/drives" className="text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">View all</Link>}
          />
          {ownDrives.length === 0 ? (
            <EmptyState
              title="No drive requests yet"
              description={isVerified ? 'Submit your first role specification for Admin/T&P review.' : 'Drive submission opens once Admin/T&P verifies your organisation.'}
              action={isVerified ? <Button onClick={() => navigate('/company/drives/new')}>Submit drive request</Button> : undefined}
            />
          ) : (
            <div className="neu-panel-sm divide-y divide-[var(--border)] rounded-[12px] overflow-hidden">
              {ownDrives.slice(0, 5).map((d) => {
                const count = ownApplications.filter((a) => a.drive_id === d.id).length;
                return (
                  <div key={d.id} className="row-interactive p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/company/drives/${d.id}`} className="text-base font-semibold text-[var(--ink)] hover:underline underline-offset-4">
                          {d.role_title}
                        </Link>
                        <StatusTag status={d.status} />
                      </div>
                      <p className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
                        {formatPackage(d.package)} · Due {formatShortDate(d.deadline)} · {count} applicant{count === 1 ? '' : 's'}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/company/drives/${d.id}`)}>
                      Manage
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="neu-panel lg:col-span-5 p-6 rounded-[14px] space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Coordination boundary</h2>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            New drives remain in <strong>Submitted for review</strong> until Admin/T&amp;P approves and publishes them. Shortlist recommendations and round feedback are sent to T&amp;P for official confirmation before updating student records.
          </p>
          <div className="pt-2 space-y-2 border-t border-[var(--border)]">
            <ProgressBar value={completeness} label="Company profile completeness" showValue />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" variant="secondary" onClick={() => navigate('/company/profile')}>
              Edit profile
            </Button>
            <Button size="sm" variant="secondary" onClick={() => navigate('/company/applicants')}>
              Review applicants
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export function CompanyProfilePage() {
  const { currentCompany, updateCompanyProfile } = useApp();
  const [name, setName] = useState(currentCompany?.name || '');
  const [description, setDescription] = useState(currentCompany?.description || '');
  const [website, setWebsite] = useState(currentCompany?.website || '');
  const [industry, setIndustry] = useState(currentCompany?.industry || '');
  const [location, setLocation] = useState(currentCompany?.location || '');
  const [contactName, setContactName] = useState(currentCompany?.contact_name || '');
  const [contactDesignation, setContactDesignation] = useState(currentCompany?.contact_designation || '');
  const [workEmail, setWorkEmail] = useState(currentCompany?.work_email || '');
  const [logoFilename, setLogoFilename] = useState(currentCompany?.logo_filename || '');

  if (!currentCompany) return null;

  const handleLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setLogoFilename(file.name);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateCompanyProfile(currentCompany.id, {
      name: name.trim(),
      description: description.trim(),
      website: website.trim(),
      industry: industry.trim(),
      location: location.trim(),
      contact_name: contactName.trim(),
      contact_designation: contactDesignation.trim(),
      work_email: workEmail.trim(),
      logo_filename: logoFilename || undefined,
    });
  };

  return (
    <AppShell>
      <PageHeader
        title="Company profile"
        description="Verification status is controlled exclusively by Admin/T&P."
        meta={<StatusTag status={currentCompany.verification_status} />}
      />

      {currentCompany.admin_feedback ? (
        <div className="mb-6 p-4 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-muted)]/60 text-sm">
          <span className="font-semibold text-[var(--ink)]">Admin/T&amp;P note: </span>
          <span className="text-[var(--ink-muted)]">{currentCompany.admin_feedback}</span>
        </div>
      ) : null}

      <SplitFormShell
        variant="portal"
        eyebrow="Organisation Profile"
        welcomeTitle="COMPANY"
        welcomeSubtitle={currentCompany.verification_status}
        welcomeDescription="Keep your recruiter profile, signatory contact details, and hiring description up to date for MMMUT T&P verification."
        formTitle="Company details"
        formSubtitle="Changes apply immediately across your submitted drives in local demo mode."
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <Input soft label="Company name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input soft label="Industry / category" value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="e.g. Software & Cloud" />
          </div>
          <Textarea soft label="Company description" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <Input soft label="Website" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://company.example" />
            <Input soft label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bengaluru / Noida" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 pt-4 border-t border-[var(--border)]">
            <Input soft label="Authorised contact" value={contactName} onChange={(e) => setContactName(e.target.value)} required />
            <Input soft label="Designation" value={contactDesignation} onChange={(e) => setContactDesignation(e.target.value)} required />
            <Input soft label="Work email" type="email" value={workEmail} onChange={(e) => setWorkEmail(e.target.value)} required />
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-[var(--ink-muted)]" aria-hidden="true" />
              <span className="text-xs text-[var(--ink-muted)]">
                {logoFilename ? `Selected local logo: ${logoFilename}` : 'Optional logo (local demo preview only)'}
              </span>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer min-h-[38px]">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Choose logo
              <input type="file" accept="image/*" className="sr-only" onChange={handleLogo} />
            </label>
          </div>

          <div className="flex justify-end pt-3 border-t border-[var(--border)]">
            <Button type="submit">Save company profile</Button>
          </div>
        </form>
      </SplitFormShell>
    </AppShell>
  );
}

export function CompanyDrivesPage() {
  const { currentCompany } = useApp();
  const { ownDrives, ownApplications } = useScopedCompanyData();
  const [statusFilter, setStatusFilter] = useState('all');
  const navigate = useNavigate();

  const filtered = ownDrives.filter((d) => statusFilter === 'all' || d.status === statusFilter);
  const isVerified = currentCompany?.verification_status === 'Verified';

  return (
    <AppShell>
      <PageHeader
        title="Company drives"
        description="Only drives submitted by your organisation appear here."
        actions={
          <Button disabled={!isVerified} onClick={() => navigate('/company/drives/new')}>
            Submit drive request
          </Button>
        }
      />

      <div className="mb-5 w-full sm:w-60">
        <Select aria-label="Filter drives by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="Submitted for review">Submitted for review</option>
          <option value="Changes requested">Changes requested</option>
          <option value="Approved">Approved</option>
          <option value="Published">Published</option>
          <option value="Applications closed">Applications closed</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching drives"
          description={isVerified ? 'Submit a drive request for T&P review to get started.' : 'Pending verification companies must be verified by Admin/T&P first.'}
          action={isVerified ? <Button onClick={() => navigate('/company/drives/new')}>Submit drive request</Button> : undefined}
        />
      ) : (
        <div className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
          {filtered.map((d) => {
            const apps = ownApplications.filter((a) => a.drive_id === d.id).length;
            return (
              <div key={d.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/company/drives/${d.id}`} className="text-base font-semibold text-[var(--ink)] hover:underline underline-offset-4">
                      {d.role_title}
                    </Link>
                    <StatusTag status={d.status} />
                  </div>
                  <p className="text-sm text-[var(--ink-muted)] tabular-nums">
                    {formatPackage(d.package)} · Min CGPA {d.min_cgpa.toFixed(1)} · Max backlogs {d.max_backlogs} · Due {formatShortDate(d.deadline)} · {apps} applicant{apps === 1 ? '' : 's'}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => navigate(`/company/drives/${d.id}`)}>
                  View details
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

export function CompanyNewDrivePage() {
  const { currentCompany, submitCompanyDrive } = useApp();
  const navigate = useNavigate();

  const [roleTitle, setRoleTitle] = useState('');
  const [pkg, setPkg] = useState('10.0');
  const [minCgpa, setMinCgpa] = useState('7.0');
  const [maxBacklogs, setMaxBacklogs] = useState('0');
  const [branches, setBranches] = useState<Branch[]>(['Computer Science', 'Information Technology']);
  const [years, setYears] = useState<StudyYear[]>([4]);
  const [deadline, setDeadline] = useState('2027-02-05');
  const [location, setLocation] = useState('Bengaluru');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState('');

  if (!currentCompany) return null;

  const toggleBranch = (b: Branch) =>
    setBranches((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  const toggleYear = (y: StudyYear) =>
    setYears((prev) => (prev.includes(y) ? prev.filter((x) => x !== y) : [...prev, y]));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!roleTitle.trim() || !description.trim()) {
      setError('Role title and job description are required.');
      return;
    }
    if (branches.length === 0 || years.length === 0) {
      setError('Select at least one eligible branch and study year.');
      return;
    }
    const res = submitCompanyDrive({
      role_title: roleTitle,
      package: Number(pkg),
      min_cgpa: Number(minCgpa),
      max_backlogs: Number(maxBacklogs),
      branches,
      years,
      deadline,
      location,
      description,
      additional_instructions: instructions,
    });
    if (!res.ok) {
      setError(res.error || 'Could not submit drive.');
      return;
    }
    navigate(`/company/drives/${res.driveId}`);
  };

  return (
    <AppShell>
      <BackLink to="/company/drives" label="Back to company drives" />
      <PageHeader
        title="Submit drive request"
        description="Submitted requests remain Pending review until Admin/T&P approves and publishes them."
      />

      {currentCompany.verification_status !== 'Verified' ? (
        <EmptyState
          title="Verification required"
          description={`Your account status is "${currentCompany.verification_status}". Only verified organisations may submit placement drives.`}
          action={<Button variant="secondary" onClick={() => navigate('/company/profile')}>Return to profile</Button>}
        />
      ) : (
        <SplitFormShell
          variant="portal"
          eyebrow="Recruiter Drive Request"
          welcomeTitle="NEW ROLE"
          welcomeSubtitle="SUBMIT FOR T&P REVIEW"
          welcomeDescription="Define eligibility criteria clearly up front so CHAYAN notifies only matching MMMUT students once approved and published."
          formTitle="Submit drive request"
          formSubtitle="Requests stay in Pending review until Admin/T&P verifies and publishes the drive."
        >
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <Input soft label="Role title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} required placeholder="e.g. Cloud Platform Associate" />
              <Input soft label="Package (LPA)" type="number" step="0.1" min="0" value={pkg} onChange={(e) => setPkg(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
              <Input soft label="Minimum CGPA" type="number" step="0.1" min="0" max="10" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} required />
              <Input soft label="Max active backlogs" type="number" step="1" min="0" value={maxBacklogs} onChange={(e) => setMaxBacklogs(e.target.value)} required />
              <Input soft label="Application deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
            </div>
            <Input soft label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />

            <div className="space-y-2">
              <span className="text-sm font-medium text-[var(--ink)] block">Eligible branches</span>
              <div className="flex flex-wrap gap-2">
                {BRANCHES.map((b) => {
                  const active = branches.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleBranch(b)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer min-h-[36px] transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                          : 'bg-[var(--bg-surface)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      {b}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-[var(--ink)] block">Eligible years</span>
              <div className="flex flex-wrap gap-2">
                {YEARS.map((y) => {
                  const active = years.includes(y);
                  return (
                    <button
                      key={y}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleYear(y)}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium border cursor-pointer min-h-[36px] transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                          : 'bg-[var(--bg-surface)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      Year {y}
                    </button>
                  );
                })}
              </div>
            </div>

            <Textarea soft label="Role description / job summary" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} required />
            <Textarea soft label="Additional instructions (optional)" value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={2} />

            {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}

            <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border)]">
              <Button variant="secondary" onClick={() => navigate('/company/drives')}>Cancel</Button>
              <Button type="submit">Submit for Admin/T&amp;P review</Button>
            </div>
          </form>
        </SplitFormShell>
      )}
    </AppShell>
  );
}

export function CompanyDriveDetailPage() {
  const { id } = useParams();
  const { ownDrives, ownApplications } = useScopedCompanyData();
  const navigate = useNavigate();

  const drive = ownDrives.find((d) => d.id === id);
  if (!drive) {
    return (
      <AppShell>
        <BackLink to="/company/drives" label="Back to drives" />
        <EmptyState title="Drive not accessible" description="You can only view drives belonging to your organisation." />
      </AppShell>
    );
  }

  const appsCount = ownApplications.filter((a) => a.drive_id === drive.id).length;

  return (
    <AppShell>
      <BackLink to="/company/drives" label="Back to drives" />
      <PageHeader
        title={drive.role_title}
        description={`${formatPackage(drive.package)} · ${drive.location || 'Campus'} · Deadline ${formatShortDate(drive.deadline)}`}
        meta={<StatusTag status={drive.status} />}
        actions={
          appsCount > 0 ? (
            <Button variant="secondary" onClick={() => navigate(`/company/applicants?drive=${drive.id}`)}>
              View {appsCount} applicant{appsCount === 1 ? '' : 's'}
            </Button>
          ) : null
        }
      />

      {drive.admin_feedback ? (
        <div className="mb-6 p-4 rounded-[12px] border border-[var(--warning)]/40 bg-[var(--warning-bg)] text-sm">
          <strong className="text-[var(--warning)]">Admin/T&amp;P feedback: </strong>
          <span className="text-[var(--ink)]">{drive.admin_feedback}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="p-5 neu-panel-sm rounded-[12px] space-y-3">
            <h2 className="text-base font-semibold text-[var(--ink)]">Submitted criteria</h2>
            <p className="text-xs text-[var(--ink-muted)]">Official criteria after publication are controlled by Admin/T&amp;P.</p>
            <dl className="grid grid-cols-2 gap-4 pt-2 text-sm">
              <div><dt className="text-[var(--ink-muted)] text-xs">Minimum CGPA</dt><dd className="font-medium tabular-nums">{drive.min_cgpa.toFixed(1)}</dd></div>
              <div><dt className="text-[var(--ink-muted)] text-xs">Max active backlogs</dt><dd className="font-medium tabular-nums">{drive.max_backlogs}</dd></div>
              <div><dt className="text-[var(--ink-muted)] text-xs">Branches</dt><dd className="font-medium">{drive.branches.join(', ')}</dd></div>
              <div><dt className="text-[var(--ink-muted)] text-xs">Years</dt><dd className="font-medium">Year {drive.years.join(', ')}</dd></div>
            </dl>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--ink)]">Role summary</h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{drive.description}</p>
          </section>
        </div>

        <aside className="lg:col-span-5 p-5 neu-panel-sm rounded-[12px] space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Approval timeline</h2>
          <ol className="space-y-3">
            {drive.history.map((h) => (
              <li key={h.id} className="text-sm space-y-0.5 pb-3 border-b border-[var(--border)] last:border-b-0 last:pb-0">
                <p className="font-medium text-[var(--ink)]">{h.label}</p>
                <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                  {h.actor_name} ({h.actor_role}) · {formatShortDate(h.created_at)}
                </p>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </AppShell>
  );
}

export function CompanyApplicantsPage() {
  const { state, submitRecommendation } = useApp();
  const { ownDrives, ownApplications } = useScopedCompanyData();
  const [driveFilter, setDriveFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Application | null>(null);
  const [recStatus, setRecStatus] = useState<CompanyRecommendation['status']>('Recommended for shortlist');
  const [recFeedback, setRecFeedback] = useState('');

  const rows = ownApplications
    .map((app) => {
      const student = state.profiles.find((p) => p.id === app.student_id);
      const drive = ownDrives.find((d) => d.id === app.drive_id);
      const eligibility = student && drive ? calculateEligibility(student, drive) : null;
      return { app, student, drive, eligibility };
    })
    .filter(({ app, student }) => {
      if (driveFilter !== 'all' && app.drive_id !== driveFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          (student?.name || '').toLowerCase().includes(q) ||
          (student?.roll_no || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

  const handleSaveRec = () => {
    if (!editing) return;
    submitRecommendation(editing.id, {
      status: recStatus,
      round_feedback: recFeedback.trim() || undefined,
    });
    setEditing(null);
    setRecFeedback('');
  };

  return (
    <AppShell>
      <PageHeader
        title="Applicants (own drives)"
        description="Shows only students who applied to your organisation's drives. Recommendations still require Admin/T&P confirmation."
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search applicants by name or roll number"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search candidate name or roll number"
            className="neu-inset w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] pl-10 pr-3.5 py-2.5 text-sm min-h-[42px]"
          />
        </div>
        <div className="w-full sm:w-64">
          <Select aria-label="Filter by own drive" value={driveFilter} onChange={(e) => setDriveFilter(e.target.value)}>
            <option value="all">All own drives</option>
            {ownDrives.map((d) => (
              <option key={d.id} value={d.id}>{d.role_title}</option>
            ))}
          </Select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No applicants found" description="Only candidates who have applied to your approved drives appear here." />
      ) : (
        <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
          <table className="w-full text-left border-collapse text-sm min-w-[760px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Candidate</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Drive</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Academics</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Official status</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Your feedback</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {rows.map(({ app, student, drive, eligibility }) => (
                <tr key={app.id}>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-[var(--ink)]">{student?.name}</p>
                    <p className="text-xs text-[var(--ink-muted)] tabular-nums">{student?.roll_no}</p>
                  </td>
                  <td className="py-3.5 px-4 text-[var(--ink)]">{drive?.role_title}</td>
                  <td className="py-3.5 px-4 text-xs text-[var(--ink-muted)] tabular-nums">
                    {student?.branch} · Y{student?.year} · CGPA {student?.cgpa?.toFixed(2) ?? '-'} · BL {student?.active_backlogs ?? '-'}
                    {student?.resume_filename ? (
                      <span className="flex items-center gap-1 mt-0.5 text-[var(--ink)]">
                        <FileText className="w-3 h-3" aria-hidden="true" />
                        Resume attached (demo)
                      </span>
                    ) : null}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusTag status={app.status} />
                    {eligibility && !eligibility.eligible ? (
                      <span className="block text-[11px] text-[var(--danger)] mt-1">Flag: {eligibility.status}</span>
                    ) : null}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[var(--ink-muted)]">
                    {app.company_recommendation ? (
                      <div className="space-y-0.5">
                        <span className="font-medium text-[var(--ink)]">{app.company_recommendation.status}</span>
                        {app.company_recommendation.round_feedback ? (
                          <p className="line-clamp-2">{app.company_recommendation.round_feedback}</p>
                        ) : null}
                      </div>
                    ) : (
                      'None sent'
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setEditing(app);
                        setRecStatus(app.company_recommendation?.status || 'Recommended for shortlist');
                        setRecFeedback(app.company_recommendation?.round_feedback || '');
                      }}
                    >
                      Recommend
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Submit shortlist recommendation"
        description="This submits feedback to Admin/T&P. Official student tracker status updates only after T&P confirmation."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleSaveRec}>Send recommendation</Button>
          </>
        }
      >
        <div className="space-y-4">
          <SegmentedTabs
            ariaLabel="Recommendation status"
            value={recStatus}
            onChange={setRecStatus}
            options={[
              { value: 'Recommended for shortlist', label: 'Shortlist' },
              { value: 'Hold', label: 'Hold' },
              { value: 'Not recommended', label: 'Not recommended' },
            ]}
          />
          <Textarea
            label="Round feedback (optional)"
            value={recFeedback}
            onChange={(e) => setRecFeedback(e.target.value)}
            placeholder="Share structured interview or screening notes for T&P review."
          />
        </div>
      </Dialog>
    </AppShell>
  );
}

export function CompanyAnalyticsPage() {
  const { ownDrives, ownApplications } = useScopedCompanyData();
  const { chartColors } = useTheme();

  const appsByDrive = ownDrives.map((d) => ({
    name: d.role_title.length > 15 ? `${d.role_title.slice(0, 14).trimEnd()}…` : d.role_title,
    fullName: d.role_title,
    applicants: ownApplications.filter((a) => a.drive_id === d.id).length,
  }));

  const stageCounts = ['Submitted', 'Under Review', 'Shortlisted', 'Assessment', 'Interview', 'Selected'].map(
    (status) => ({
      stage: status,
      count: ownApplications.filter((a) => a.status === status).length,
    })
  );

  return (
    <AppShell>
      <PageHeader
        title="Company analytics"
        description="Hiring funnel metrics scoped strictly to your organisation's own drives."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-5 neu-panel-sm rounded-[12px] space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Applications per drive</h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appsByDrive} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" height={56} tick={{ fill: chartColors.axis, fontSize: 11 }} axisLine={{ stroke: chartColors.grid }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip labelFormatter={(_, p) => p?.[0]?.payload?.fullName || ''} contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, color: chartColors.tooltipInk, borderRadius: 8 }} />
                <Bar dataKey="applicants" fill={chartColors.series1} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="p-5 neu-panel-sm rounded-[12px] space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Candidate stage distribution</h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageCounts}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="stage" interval={0} angle={-20} textAnchor="end" height={48} tick={{ fill: chartColors.axis, fontSize: 11 }} axisLine={{ stroke: chartColors.grid }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: chartColors.tooltipBg, border: `1px solid ${chartColors.tooltipBorder}`, color: chartColors.tooltipInk, borderRadius: 8 }} />
                <Bar dataKey="count" fill={chartColors.series2} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
