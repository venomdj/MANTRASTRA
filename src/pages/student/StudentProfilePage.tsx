import { useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertCircle, FileText, Trash2, Upload } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import {
  Button,
  DemoBadge,
  Input,
  PageHeader,
  ProgressBar,
  Select,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { BRANCHES, XP_RULES, YEARS } from '../../domain/constants';
import {
  calculateProfileCompleteness,
  getMissingRequiredProfileFields,
} from '../../domain/calculations';
import type { Branch, StudyYear } from '../../domain/types';

export function StudentProfilePage() {
  const { currentUser, updateStudentProfile, state } = useApp();
  const [name, setName] = useState(currentUser?.name || '');
  const [rollNo, setRollNo] = useState(currentUser?.roll_no || '');
  const [branch, setBranch] = useState<Branch | ''>(currentUser?.branch || '');
  const [year, setYear] = useState<string>(currentUser?.year ? String(currentUser.year) : '');
  const [hostel, setHostel] = useState(currentUser?.hostel || '');
  const [cgpa, setCgpa] = useState(
    currentUser?.cgpa !== null && currentUser?.cgpa !== undefined ? String(currentUser.cgpa) : ''
  );
  const [backlogs, setBacklogs] = useState(
    currentUser?.active_backlogs !== null && currentUser?.active_backlogs !== undefined
      ? String(currentUser.active_backlogs)
      : ''
  );
  const [resumeUrl, setResumeUrl] = useState(currentUser?.resume_url || '');
  const [resumeFilename, setResumeFilename] = useState(currentUser?.resume_filename || '');
  const [resumeSizeKb, setResumeSizeKb] = useState<number | undefined>(currentUser?.resume_size_kb);
  const [uploadError, setUploadError] = useState('');
  const [formError, setFormError] = useState('');

  if (!currentUser) return null;

  const completeness = calculateProfileCompleteness(currentUser);
  const missing = getMissingRequiredProfileFields(currentUser);
  const profileXpAwarded = state.xp_ledger.some(
    (e) => e.event_id === `ev-profile-complete-${currentUser.id}` || (e.user_id === currentUser.id && e.event_id === 'ev-01')
  );

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please select a PDF file for the resume preview.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File exceeds the 5 MB demo limit.');
      return;
    }
    setResumeFilename(file.name);
    setResumeSizeKb(Math.max(1, Math.round(file.size / 1024)));
    setResumeUrl(`demo://local-preview/${encodeURIComponent(file.name)}`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim() || !rollNo.trim()) {
      setFormError('Full name and roll number are required.');
      return;
    }
    const parsedCgpa = cgpa.trim() === '' ? null : Number(cgpa);
    if (parsedCgpa !== null && (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10)) {
      setFormError('CGPA must be between 0.00 and 10.00.');
      return;
    }
    const parsedBacklogs = backlogs.trim() === '' ? null : Number(backlogs);
    if (
      parsedBacklogs !== null &&
      (Number.isNaN(parsedBacklogs) || parsedBacklogs < 0 || !Number.isInteger(parsedBacklogs))
    ) {
      setFormError('Active backlogs must be a whole number (0 or higher).');
      return;
    }

    updateStudentProfile({
      name: name.trim(),
      roll_no: rollNo.trim(),
      branch,
      year: year ? (Number(year) as StudyYear) : null,
      hostel: hostel.trim(),
      cgpa: parsedCgpa,
      active_backlogs: parsedBacklogs,
      resume_url: resumeUrl.trim() || undefined,
      resume_filename: resumeFilename || undefined,
      resume_size_kb: resumeSizeKb,
    });
  };

  return (
    <AppShell>
      <PageHeader
        title="Student profile"
        description="Branch, year, CGPA and active backlogs directly drive eligibility checks across every placement drive."
        meta={<DemoBadge />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 p-6 neu-panel-sm rounded-[14px] space-y-6"
          noValidate
        >
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--ink)]">Academic details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="University roll number" value={rollNo} onChange={(e) => setRollNo(e.target.value)} required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Branch"
                hint="Used in eligibility filter"
                value={branch}
                onChange={(e) => setBranch(e.target.value as Branch | '')}
              >
                <option value="">Select branch</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </Select>
              <Select
                label="Year of study"
                hint="Used in eligibility filter"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                <option value="">Select year</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>Year {y}</option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="CGPA (0 to 10)"
                type="number"
                step="0.01"
                min="0"
                max="10"
                hint="Used in eligibility filter"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                placeholder="e.g. 8.20"
              />
              <Input
                label="Active backlogs"
                type="number"
                step="1"
                min="0"
                hint="Used in eligibility filter"
                value={backlogs}
                onChange={(e) => setBacklogs(e.target.value)}
                placeholder="e.g. 0"
              />
              <Input
                label="Hostel (optional)"
                value={hostel}
                onChange={(e) => setHostel(e.target.value)}
                placeholder="e.g. Raman Hostel"
              />
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--border)] space-y-4">
            <h2 className="text-base font-semibold text-[var(--ink)]">Resume (local demo preview)</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Selecting a PDF validates file type and size locally only. No file is uploaded to a server in demo mode.
            </p>

            {resumeFilename ? (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[10px] border border-[var(--border)] bg-[var(--bg)]">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--ink)] truncate">{resumeFilename}</p>
                    <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                      Local demo attachment {resumeSizeKb ? `· ${resumeSizeKb} KB` : ''}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setResumeFilename('');
                    setResumeSizeKb(undefined);
                    setResumeUrl('');
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Remove
                </Button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer min-h-[42px]">
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{resumeFilename ? 'Replace PDF' : 'Select PDF resume'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>
            </div>
            {uploadError ? <p role="alert" className="text-xs text-[var(--danger)]">{uploadError}</p> : null}

            <Input
              label="Resume URL (optional)"
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
              placeholder="https://example.edu/resume.pdf"
              hint="Or provide a reference link stored locally in demo data."
            />
          </div>

          {formError ? (
            <p role="alert" className="flex items-start gap-2 text-sm text-[var(--danger)] bg-[var(--danger-bg)] border border-dashed border-[var(--danger)] rounded-[10px] px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[var(--border)]">
            <Button type="submit">Save profile</Button>
          </div>
        </form>

        <aside className="lg:col-span-4 p-5 neu-panel-sm rounded-[14px] space-y-5">
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--ink)]">Profile completeness</h2>
            <p className="text-2xl font-semibold text-[var(--ink)] tabular-nums">{completeness}%</p>
            <ProgressBar
              value={completeness}
              label="Profile completeness"
              tone={completeness === 100 ? 'success' : 'accent'}
            />
          </div>

          {missing.length > 0 ? (
            <div className="space-y-2 pt-3 border-t border-[var(--border)]">
              <p className="text-xs font-medium text-[var(--ink)]">Remaining required fields:</p>
              <ul className="space-y-1 text-xs text-[var(--ink-muted)] list-disc list-inside">
                {missing.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-[var(--success-ink)] pt-3 border-t border-[var(--border)]">
              All required placement profile fields are complete.
            </p>
          )}

          <div className="pt-3 border-t border-[var(--border)] space-y-1 text-xs text-[var(--ink-muted)]">
            <p className="font-medium text-[var(--ink)]">One-time XP reward</p>
            <p>
              {profileXpAwarded
                ? `+${XP_RULES.profileCompleted} XP already awarded for completing your profile. Repeated saves will not duplicate XP.`
                : `Complete all 7 required fields and save once to earn +${XP_RULES.profileCompleted} XP.`}
            </p>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
