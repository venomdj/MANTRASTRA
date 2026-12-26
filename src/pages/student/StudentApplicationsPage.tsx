import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import {
  Button,
  DemoBadge,
  Dialog,
  EmptyState,
  PageHeader,
  StatusTag,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { APPLICATION_STAGE_ORDER } from '../../domain/constants';
import { formatPackage, formatShortDate } from '../../domain/calculations';
import type { Application } from '../../domain/types';

export function StudentApplicationsPage() {
  const { state, currentUser } = useApp();
  const [selected, setSelected] = useState<Application | null>(null);

  if (!currentUser) return null;

  const myApps = state.applications
    .filter((a) => a.student_id === currentUser.id)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  const selectedDrive = selected ? state.drives.find((d) => d.id === selected.drive_id) : undefined;
  const selectedCompany = selectedDrive
    ? state.companies.find((c) => c.id === selectedDrive.company_id)
    : undefined;

  return (
    <AppShell>
      <PageHeader
        title="Application tracker"
        description="Official status values are updated by Admin/T&P confirmation. Students cannot modify official outcomes."
        meta={<DemoBadge />}
      />

      {myApps.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Browse open placement drives and apply to any role where you meet all four criteria."
          action={
            <Link to="/student/drives">
              <Button>Explore eligible drives</Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
          <table className="w-full text-left border-collapse text-sm min-w-[680px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Company &amp; role</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Applied</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Status</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Updated</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Next step</th>
                <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {myApps.map((app) => {
                const drive = state.drives.find((d) => d.id === app.drive_id);
                const company = drive ? state.companies.find((c) => c.id === drive.company_id) : undefined;
                return (
                  <tr key={app.id} className="hover:bg-[var(--surface-muted)]/30">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[var(--ink)]">{drive?.role_title || 'Drive'}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {company?.name} {drive ? `· ${formatPackage(drive.package)}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
                      {formatShortDate(app.applied_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusTag status={app.status} />
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
                      {formatShortDate(app.updated_at)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[var(--ink-muted)] max-w-[260px]">
                      {app.next_step || app.official_note || 'Awaiting next T&P update.'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button size="sm" variant="secondary" onClick={() => setSelected(app)}>
                        View progress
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
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selectedDrive?.role_title || 'Application progress'}
        description={selectedCompany?.name}
        footer={<Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>}
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <span className="text-sm text-[var(--ink-muted)]">Current official status</span>
              <StatusTag status={selected.status} />
            </div>

            {selected.status === 'Rejected' || selected.status === 'Withdrawn' ? (
              <p className="text-sm text-[var(--ink-muted)]">
                This application ended at <strong>{selected.status}</strong>.
              </p>
            ) : (
              <ol className="space-y-3">
                {APPLICATION_STAGE_ORDER.map((stage, i) => {
                  const currentIndex = APPLICATION_STAGE_ORDER.indexOf(selected.status);
                  const done = currentIndex >= i;
                  return (
                    <li key={stage} className="flex items-center gap-3 text-sm">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center border tabular-nums ${
                          done
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent'
                            : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] border-[var(--border)]'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className={done ? 'text-[var(--ink)] font-medium' : 'text-[var(--ink-muted)]'}>
                        {stage}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            {selected.official_note || selected.next_step ? (
              <div className="p-3.5 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] space-y-1 text-sm">
                <p className="font-medium text-[var(--ink)]">T&amp;P note</p>
                <p className="text-[var(--ink-muted)]">{selected.next_step || selected.official_note}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </AppShell>
  );
}
