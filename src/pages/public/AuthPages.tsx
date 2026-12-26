import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import {
  Button,
  Checkbox,
  DemoBadge,
  Input,
  SegmentedTabs,
  Select,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { BRANCHES, YEARS } from '../../domain/constants';
import type { Branch, StudyYear, UserRole } from '../../domain/types';

function parseRole(raw: string | null): UserRole {
  if (raw === 'company' || raw === 'admin' || raw === 'student') return raw;
  return 'student';
}

const ROLE_SUMMARIES: Record<UserRole, string> = {
  student:
    'Discover eligible drives, apply once, track round updates, and build your Readiness Quest score.',
  company:
    'Manage your organisation profile, submit drive requests for review, and recommend shortlisted candidates.',
  admin:
    'University T&P operations: verify companies, publish drives, export CSV shortlists, and confirm outcomes.',
};

export function LoginPage() {
  const [params] = useSearchParams();
  const [role, setRole] = useState<UserRole>(parseRole(params.get('role')));
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [rememberUi, setRememberUi] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { loginDemo, enterDemoRole } = useApp();
  const navigate = useNavigate();

  const sampleIdentifier =
    role === 'student'
      ? '2023021001'
      : role === 'company'
        ? 'campus@kaveri-systems.example'
        : 'tnp.admin@mmmut.example';

  const idLabel =
    role === 'student'
      ? 'University roll number or registered email'
      : role === 'company'
        ? 'Registered work email'
        : 'Institutional email or admin ID';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Please enter your identifier.');
      return;
    }
    if (!password) {
      setError('Enter any demo password to continue (passwords are never stored).');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const res = loginDemo(role, identifier);
      setLoading(false);
      if (!res.ok) {
        setError(res.error || 'Could not sign in.');
        return;
      }
      navigate(`/${role}`);
    }, 180);
  };

  return (
    <PublicLayout>
      <div className="max-w-[540px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
                Log in to CHAYAN
              </h1>
              <DemoBadge label="Demo auth" />
            </div>
            <p className="text-sm text-[var(--ink-muted)]">
              Choose your role to enter the local frontend preview. Production authentication connects later via Supabase Auth.
            </p>
          </div>

          <div className="neu-panel p-6 sm:p-7 rounded-[16px] space-y-5">
            <SegmentedTabs
              ariaLabel="Select login role"
              value={role}
              onChange={(r) => {
                setRole(r);
                setError('');
                setIdentifier('');
              }}
              className="w-full grid grid-cols-3"
              options={[
                { value: 'student', label: 'Student' },
                { value: 'company', label: 'Company' },
                { value: 'admin', label: 'Admin' },
              ]}
            />

            <p className="text-sm text-[var(--ink-muted)] bg-[var(--surface-muted)]/60 rounded-[10px] px-3.5 py-2.5 border border-[var(--border)]">
              {ROLE_SUMMARIES[role]}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label={idLabel}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={sampleIdentifier}
                autoComplete="username"
                required
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Any non-empty value for demo"
                  autoComplete="current-password"
                  hint="Demo mode never stores or transmits passwords."
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-[34px] p-1.5 rounded-[6px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Checkbox
                  label="Remember preference"
                  checked={rememberUi}
                  onChange={setRememberUi}
                />
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
                >
                  Forgot password?
                </Link>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 text-sm text-[var(--danger)] bg-[var(--danger-bg)] border border-dashed border-[var(--danger)] rounded-[10px] px-3.5 py-2.5"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}

              <Button type="submit" loading={loading} className="w-full">
                Log in as {role === 'admin' ? 'Admin / T&P' : role === 'company' ? 'Company' : 'Student'}
              </Button>
            </form>

            <div className="pt-4 border-t border-[var(--border)] space-y-3">
              <p className="text-xs text-[var(--ink-muted)]">
                Explore the demo immediately without credentials (loads a mock user ID and role locally):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    enterDemoRole('student');
                    navigate('/student');
                  }}
                >
                  Student demo
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    enterDemoRole('company');
                    navigate('/company');
                  }}
                >
                  Company demo
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    enterDemoRole('admin');
                    navigate('/admin');
                  }}
                >
                  Admin demo
                </Button>
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                Demo identifier: <span className="font-mono tabular-nums">{sampleIdentifier}</span>
              </p>
            </div>
          </div>

          <p className="text-sm text-center text-[var(--ink-muted)]">
            Need a student or company account?{' '}
            <Link to="/signup" className="font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

export function SignupPage() {
  const [params] = useSearchParams();
  const initialRole = parseRole(params.get('role'));
  const [role, setRole] = useState<UserRole>(initialRole);
  const { registerStudent, registerCompany } = useApp();
  const navigate = useNavigate();

  // Student form
  const [sName, setSName] = useState('');
  const [sRoll, setSRoll] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sBranch, setSBranch] = useState<Branch>('Computer Science');
  const [sYear, setSYear] = useState<StudyYear>(4);
  const [sPw, setSPw] = useState('');
  const [sConfirm, setSConfirm] = useState('');
  const [sConsent, setSConsent] = useState(false);

  // Company form
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cContact, setCContact] = useState('');
  const [cDesignation, setCDesignation] = useState('');
  const [cWebsite, setCWebsite] = useState('');
  const [cPw, setCPw] = useState('');
  const [cConfirm, setCConfirm] = useState('');
  const [cConsent, setCConsent] = useState(false);

  const [error, setError] = useState('');

  const handleStudentSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!sName.trim() || !sRoll.trim() || !sEmail.trim()) {
      setError('Fill in name, university roll number, and email.');
      return;
    }
    if (sPw.length < 6 || sPw !== sConfirm) {
      setError('Enter matching demo passwords of at least 6 characters (never stored).');
      return;
    }
    const res = registerStudent({
      name: sName,
      roll_no: sRoll,
      email: sEmail,
      branch: sBranch,
      year: sYear,
      consent: sConsent,
    });
    if (!res.ok) {
      setError(res.error || 'Could not create student profile.');
      return;
    }
    navigate('/student/profile');
  };

  const handleCompanySubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!cName.trim() || !cEmail.trim() || !cContact.trim() || !cDesignation.trim()) {
      setError('Fill in all required organisation and signatory fields.');
      return;
    }
    if (cPw.length < 6 || cPw !== cConfirm) {
      setError('Enter matching demo passwords of at least 6 characters (never stored).');
      return;
    }
    const res = registerCompany({
      company_name: cName,
      work_email: cEmail,
      contact_name: cContact,
      designation: cDesignation,
      website: cWebsite,
      consent: cConsent,
    });
    if (!res.ok) {
      setError(res.error || 'Could not register company.');
      return;
    }
    navigate('/company/profile');
  };

  return (
    <PublicLayout>
      <div className="max-w-[580px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
              Create a CHAYAN account
            </h1>
            <DemoBadge label="Demo signup" />
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            Public registration is open for Students and Companies in demo mode. Admin / T&amp;P accounts are provisioned internally.
          </p>
        </div>

        <div className="neu-panel p-6 sm:p-7 rounded-[16px] space-y-5">
          <SegmentedTabs
            ariaLabel="Select account type"
            value={role}
            onChange={(r) => {
              setRole(r);
              setError('');
            }}
            className="w-full grid grid-cols-3"
            options={[
              { value: 'student', label: 'Student' },
              { value: 'company', label: 'Company' },
              { value: 'admin', label: 'Admin' },
            ]}
          />

          {role === 'admin' ? (
            <div className="p-5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-muted)]/60 space-y-3">
              <div className="flex items-center gap-2 text-[var(--ink)] font-semibold">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                <span>Admin access is invitation-only</span>
              </div>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Public registration for Admin / T&amp;P accounts is intentionally disabled. University placement coordinators and authorised faculty advisors receive provisioned credentials directly from the institution.
              </p>
              <div className="pt-1">
                <Button variant="secondary" size="sm" onClick={() => navigate('/login?role=admin')}>
                  Go to Admin log in
                </Button>
              </div>
            </div>
          ) : role === 'student' ? (
            <form onSubmit={handleStudentSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full name" value={sName} onChange={(e) => setSName(e.target.value)} required placeholder="e.g. Devika Rao" />
                <Input label="University roll number" value={sRoll} onChange={(e) => setSRoll(e.target.value)} required placeholder="e.g. 2023021099" />
              </div>
              <Input label="University email" type="email" value={sEmail} onChange={(e) => setSEmail(e.target.value)} required placeholder="name@mmmut.example" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select label="Branch" value={sBranch} onChange={(e) => setSBranch(e.target.value as Branch)} required>
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </Select>
                <Select label="Year of study" value={String(sYear)} onChange={(e) => setSYear(Number(e.target.value) as StudyYear)} required>
                  {YEARS.map((y) => (
                    <option key={y} value={y}>Year {y}</option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Password" type="password" value={sPw} onChange={(e) => setSPw(e.target.value)} required hint="Demo check only; never stored." />
                <Input label="Confirm password" type="password" value={sConfirm} onChange={(e) => setSConfirm(e.target.value)} required />
              </div>
              <Checkbox
                label="I consent to using my profile details for placement eligibility and T&P features."
                checked={sConsent}
                onChange={setSConsent}
                required
              />
              {error ? (
                <p role="alert" className="flex items-start gap-2 text-sm text-[var(--danger)] bg-[var(--danger-bg)] border border-dashed border-[var(--danger)] rounded-[10px] px-3.5 py-2.5">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}
              <Button type="submit" className="w-full">
                Create student profile and continue
              </Button>
            </form>
          ) : (
            <form onSubmit={handleCompanySubmit} className="space-y-4" noValidate>
              <Input label="Company name" value={cName} onChange={(e) => setCName(e.target.value)} required placeholder="e.g. Yamuna Engineering Ltd" />
              <Input label="Work email" type="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} required placeholder="talent@company.example" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Contact person's name" value={cContact} onChange={(e) => setCContact(e.target.value)} required />
                <Input label="Designation" value={cDesignation} onChange={(e) => setCDesignation(e.target.value)} required placeholder="e.g. Campus Lead" />
              </div>
              <Input label="Company website (optional)" type="url" value={cWebsite} onChange={(e) => setCWebsite(e.target.value)} placeholder="https://company.example" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Password" type="password" value={cPw} onChange={(e) => setCPw(e.target.value)} required hint="Demo check only; never stored." />
                <Input label="Confirm password" type="password" value={cConfirm} onChange={(e) => setCConfirm(e.target.value)} required />
              </div>
              <Checkbox
                label="I acknowledge that new company accounts start as Pending verification and cannot publish drives until approved by Admin/T&P."
                checked={cConsent}
                onChange={setCConsent}
                required
              />
              {error ? (
                <p role="alert" className="flex items-start gap-2 text-sm text-[var(--danger)] bg-[var(--danger-bg)] border border-dashed border-[var(--danger)] rounded-[10px] px-3.5 py-2.5">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}
              <Button type="submit" className="w-full">
                Submit company registration
              </Button>
            </form>
          )}
        </div>

        <p className="text-sm text-center text-[var(--ink-muted)]">
          Already have a demo account?{' '}
          <Link to="/login" className="font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
            Log in
          </Link>
        </p>
      </div>
    </PublicLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <PublicLayout>
      <div className="max-w-[480px] mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-[var(--ink)]">Reset password</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Password reset links are simulated in this frontend preview. No email is sent.
          </p>
        </div>
        <div className="neu-panel p-6 rounded-[16px] space-y-4">
          {submitted ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-[var(--success-ink)]">
                Demo acknowledgement recorded
              </p>
              <p className="text-sm text-[var(--ink-muted)]">
                In production, a reset link would be dispatched to{' '}
                <span className="text-[var(--ink)] font-medium">{email}</span> via the configured authentication provider.
              </p>
              <Link to="/login" className="inline-block text-sm font-medium text-[var(--ink)] underline underline-offset-4">
                Return to log in
              </Link>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) setSubmitted(true);
              }}
            >
              <Input
                label="Registered email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@mmmut.example"
              />
              <Button type="submit" className="w-full">
                Request reset link (demo)
              </Button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

export function AboutPage() {
  return (
    <PublicLayout>
      <article className="max-w-[820px] mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-10">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-semibold text-[var(--ink)]">About CHAYAN</h1>
          <p className="text-base text-[var(--ink-muted)] leading-relaxed">
            CHAYAN is a placement readiness and drive management platform designed for Madan Mohan Malaviya University of Technology (MMMUT). It connects students, recruiting organisations, and the Training and Placement team inside a single web interface.
          </p>
        </div>
        <div className="space-y-4 border-t border-[var(--border)] pt-8">
          <h2 className="text-xl font-semibold text-[var(--ink)]">
            Frontend scope and backend readiness
          </h2>
          <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
            This version runs completely client-side with a typed local repository. Core entity names (profiles, companies, drives, applications, experiences, quests, events, xp_ledger, notifications) and calculation utilities live inside dedicated service modules so future Supabase PostgreSQL, Row-Level Security, Storage, Authentication, and scheduled-job integrations can replace the mock adapter without rewriting screens.
          </p>
        </div>
        <div className="space-y-4 border-t border-[var(--border)] pt-8">
          <h2 className="text-xl font-semibold text-[var(--ink)]">Role governance</h2>
          <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
            Three login verticals exist: Student, Company, and Admin. T&amp;P coordinators and faculty advisors are planned as permission levels inside Admin rather than a separate fourth portal. Companies remain scoped to their own submissions and applicants; Admin / T&amp;P retains final approval over publication, exports, and official placement outcomes.
          </p>
        </div>
      </article>
    </PublicLayout>
  );
}

export function PrivacyPage() {
  return (
    <PublicLayout>
      <article className="max-w-[820px] mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-8">
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold text-[var(--ink)]">Privacy and Demo Data Notice</h1>
          <p className="text-base text-[var(--ink-muted)] leading-relaxed">
            CHAYAN is running in frontend-only demo mode. All seeded student, company, drive, and application records are fictional sample data.
          </p>
        </div>
        <div className="space-y-3 border-t border-[var(--border)] pt-6 text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
          <p>No passwords are saved in localStorage, sessionStorage, or source files.</p>
          <p>Demo session storage keeps only a mock user ID, role, and login timestamp so you can navigate between portals.</p>
          <p>Resumes and company logos selected in forms are previewed locally as filename and size metadata only and are never uploaded to a server.</p>
          <p>Production deployment requires server-side authentication, database Row-Level Security policies, consent logging, and minimal retention controls.</p>
        </div>
      </article>
    </PublicLayout>
  );
}
