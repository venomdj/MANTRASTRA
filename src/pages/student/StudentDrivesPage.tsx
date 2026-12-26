import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Search, XCircle } from 'lucide-react';
import { AppShell, BackLink } from '../../components/layout/AppShell';
import {
  Button,
  DemoBadge,
  EmptyState,
  PageHeader,
  SegmentedTabs,
  Select,
  StatusTag,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { BRANCHES } from '../../domain/constants';
import {
  calculateEligibility,
  canApplyToDrive,
  formatPackage,
  formatShortDate,
  getDriveDisplayStatus,
  hasApplied,
} from '../../domain/calculations';

export function StudentDrivesPage() {
  const { state, currentUser } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [eligFilter, setEligFilter] = useState<'all' | 'eligible' | 'not_eligible'>('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'package' | 'newest'>('deadline');

  const visibleDrives = useMemo(() => {
    if (!currentUser) return [];
    // Students see Published, Applications closed, and Completed drives (not Draft/Submitted)
    const studentFacing = state.drives.filter((d) =>
      ['Published', 'Applications closed', 'Completed'].includes(d.status)
    );

    const enriched = studentFacing.map((drive) => {
      const existingApp = state.applications.find(
        (a) => a.drive_id === drive.id && a.student_id === currentUser.id
      );
      return {
        drive,
        company: state.companies.find((c) => c.id === drive.company_id),
        eligibility: calculateEligibility(currentUser, drive),
        applied: Boolean(existingApp),
        appStatus: existingApp?.status,
        displayStatus: getDriveDisplayStatus(drive),
      };
    });

    return enriched
      .filter(({ drive, company, eligibility }) => {
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const match =
            drive.role_title.toLowerCase().includes(q) ||
            (company?.name || '').toLowerCase().includes(q) ||
            (drive.description || '').toLowerCase().includes(q);
          if (!match) return false;
        }
        if (eligFilter === 'eligible' && !eligibility.eligible) return false;
        if (eligFilter === 'not_eligible' && eligibility.eligible) return false;
        if (branchFilter !== 'all' && !drive.branches.includes(branchFilter as typeof drive.branches[number])) {
          return false;
        }
        if (statusFilter === 'open' && drive.status !== 'Published') return false;
        if (statusFilter === 'closed' && drive.status === 'Published') return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'package') return b.drive.package - a.drive.package;
        if (sortBy === 'newest') return b.drive.created_at.localeCompare(a.drive.created_at);
        return a.drive.deadline.localeCompare(b.drive.deadline);
      });
  }, [state, currentUser, query, eligFilter, branchFilter, statusFilter, sortBy]);

  if (!currentUser) return null;

  const hasFilters =
    query.trim() !== '' || eligFilter !== 'all' || branchFilter !== 'all' || statusFilter !== 'all';

  return (
    <AppShell>
      <PageHeader
        title="Placement drives"
        description="Every drive evaluates CGPA, active backlogs, branch and study year against your saved profile."
        meta={<DemoBadge />}
      />

      <div className="space-y-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search drives by company or role"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, role, or keyword"
              className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 pl-10 pr-3.5 py-2.5 text-sm min-h-[42px]"
            />
          </div>
          <SegmentedTabs
            ariaLabel="Filter by eligibility"
            value={eligFilter}
            onChange={setEligFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'eligible', label: 'Eligible' },
              { value: 'not_eligible', label: 'Not eligible' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-52">
            <Select aria-label="Filter by branch" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
              <option value="all">All branches</option>
              {BRANCHES.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-40">
            <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'open' | 'closed')}>
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </Select>
          </div>
          <div className="w-full sm:w-44">
            <Select aria-label="Sort drives" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'deadline' | 'package' | 'newest')}>
              <option value="deadline">Sort: Deadline</option>
              <option value="package">Sort: Package (high)</option>
              <option value="newest">Sort: Newest</option>
            </Select>
          </div>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('');
                setEligFilter('all');
                setBranchFilter('all');
                setStatusFilter('all');
              }}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {visibleDrives.length === 0 ? (
        <EmptyState
          title="No matching drives"
          description="Try clearing your search or widening the eligibility and branch filters."
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setEligFilter('all');
                  setBranchFilter('all');
                  setStatusFilter('all');
                }}
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden">
          {visibleDrives.map(({ drive, company, eligibility, applied, appStatus, displayStatus }) => (
            <div
              key={drive.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--surface-muted)]/35 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/student/drives/${drive.id}`}
                    className="text-base font-semibold text-[var(--ink)] hover:underline underline-offset-4"
                  >
                    {drive.role_title}
                  </Link>
                  <StatusTag
                    status={drive.status === 'Published' ? eligibility.status : displayStatus}
                  />
                  {applied && appStatus ? <StatusTag status={appStatus} tone="accent" /> : null}
                </div>
                <p className="text-sm text-[var(--ink-muted)] tabular-nums">
                  {company?.name} · {formatPackage(drive.package)} · Min CGPA {drive.min_cgpa.toFixed(1)} · Max backlogs {drive.max_backlogs} · Due {formatShortDate(drive.deadline)}
                </p>
                {!eligibility.eligible ? (
                  <p className="text-xs text-[var(--danger)]">
                    {eligibility.status === 'Pending profile information'
                      ? `Missing profile fields: ${eligibility.missingFields.join(', ')}.`
                      : `Failed: ${eligibility.failedCriteria.map((c) => c.label).join(', ')}. Open details to see every criterion.`}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--ink-muted)]">
                    Branches: {drive.branches.join(', ')} · Year {drive.years.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant={eligibility.eligible && drive.status === 'Published' && !applied ? 'primary' : 'secondary'}
                  onClick={() => navigate(`/student/drives/${drive.id}`)}
                >
                  {applied ? 'View application' : 'Inspect eligibility'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export function StudentDriveDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, currentUser, applyToDrive } = useApp();
  const [applyFeedback, setApplyFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  if (!currentUser) return null;

  const drive = state.drives.find((d) => d.id === id);
  if (!drive) {
    return (
      <AppShell>
        <BackLink to="/student/drives" label="Back to drives" />
        <EmptyState
          title="Drive not found"
          description="This placement drive record is unavailable in the current demo dataset."
          action={<Button onClick={() => navigate('/student/drives')}>View all drives</Button>}
        />
      </AppShell>
    );
  }

  const company = state.companies.find((c) => c.id === drive.company_id);
  const applyCheck = canApplyToDrive(currentUser, drive, state.applications);
  const existingApp = state.applications.find(
    (a) => a.drive_id === drive.id && a.student_id === currentUser.id
  );

  const handleApply = () => {
    const res = applyToDrive(drive.id);
    setApplyFeedback(res);
  };

  return (
    <AppShell>
      <BackLink to="/student/drives" label="Back to drives" />
      <PageHeader
        title={drive.role_title}
        description={`${company?.name || 'Organisation'} · ${drive.location || 'Campus'} · ${formatPackage(drive.package)} · Deadline ${formatShortDate(drive.deadline)}`}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <StatusTag status={getDriveDisplayStatus(drive)} />
            <DemoBadge />
          </div>
        }
        actions={
          existingApp ? (
            <Button variant="secondary" onClick={() => navigate('/student/applications')}>
              Track application ({existingApp.status})
            </Button>
          ) : (
            <Button disabled={!applyCheck.allowed} onClick={handleApply}>
              Apply now (demo)
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Role overview</h2>
            <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
              {drive.description || 'No additional role summary provided.'}
            </p>
            {drive.preparation_notes ? (
              <div className="pt-3 border-t border-[var(--border)] space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--ink)]">Preparation focus</h3>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{drive.preparation_notes}</p>
              </div>
            ) : null}
            {drive.additional_instructions ? (
              <p className="text-xs text-[var(--ink-muted)] pt-2">{drive.additional_instructions}</p>
            ) : null}
          </section>

          <section className="p-5 neu-panel-sm rounded-[12px] space-y-2">
            <h2 className="text-base font-semibold text-[var(--ink)]">About {company?.name}</h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{company?.description}</p>
            {company?.industry || company?.location ? (
              <p className="text-xs text-[var(--ink-muted)]">
                {[company.industry, company.location].filter(Boolean).join(' · ')}
              </p>
            ) : null}
          </section>
        </div>

        <aside className="lg:col-span-5 p-6 neu-panel rounded-[14px] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
            <h2 className="text-base font-semibold text-[var(--ink)]">Your eligibility check</h2>
            <StatusTag status={applyCheck.eligibility.status} />
          </div>

          <ul className="space-y-3.5">
            {applyCheck.eligibility.criteria.map((c) => (
              <li key={c.key} className="flex items-start gap-2.5 text-sm">
                {c.passed ? (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 text-[var(--success)] shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 mt-0.5 text-[var(--danger)] shrink-0" aria-hidden="true" />
                )}
                <div className="space-y-0.5">
                  <p className="font-medium text-[var(--ink)]">{c.label}</p>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{c.explanation}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[var(--border)] space-y-3">
            {existingApp ? (
              <div className="p-3.5 rounded-[10px] bg-[var(--accent-subtle)] border border-[var(--border)] text-sm space-y-1">
                <p className="font-medium text-[var(--ink)]">Application recorded: {existingApp.status}</p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Applied {formatShortDate(existingApp.applied_at)}. Duplicate applications are blocked.
                </p>
              </div>
            ) : applyCheck.allowed ? (
              <Button className="w-full" onClick={handleApply}>
                Submit demo application
              </Button>
            ) : (
              <div className="space-y-2.5">
                <Button className="w-full" disabled>
                  Apply unavailable
                </Button>
                <p className="text-xs text-[var(--ink-muted)]">{applyCheck.reason}</p>
                {applyCheck.eligibility.status === 'Pending profile information' ? (
                  <Link to="/student/profile" className="inline-block text-xs font-medium text-[var(--ink)] underline underline-offset-4">
                    Complete your profile
                  </Link>
                ) : null}
              </div>
            )}

            {applyFeedback ? (
              <p
                role="status"
                className={`text-xs ${applyFeedback.ok ? 'text-[var(--success-ink)]' : 'text-[var(--danger)]'}`}
              >
                {applyFeedback.message}
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
