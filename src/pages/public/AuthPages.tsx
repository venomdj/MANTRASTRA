import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Briefcase, Building2, CheckCircle2, Gauge, Globe, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { SplitFormShell } from '../../components/ui/SplitFormShell';
import {
  Button,
  Checkbox,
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
      <div className="w-full px-3 sm:px-5 lg:px-8 py-4 sm:py-6">
        <SplitFormShell
          variant="auth"
          welcomeTitle="WELCOME"
          welcomeSubtitle="MMMUT PLACEMENT PORTAL"
          welcomeDescription={ROLE_SUMMARIES[role]}
          welcomeAside={
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full">
              <div className="split-feature-tile flex flex-col gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#A9E4F7] dark:text-[#6AD6A3]" aria-hidden="true" />
                <div>
                  <p className="font-ios text-[15px] font-semibold text-white dark:text-[#F2ECE1] leading-tight">
                    4-Rule Eligibility
                  </p>
                  <p className="font-ios text-[12.5px] text-white/75 dark:text-[#DDD3C3]/75 mt-1 leading-snug">
                    Transparent checks
                  </p>
                </div>
              </div>
              <div className="split-feature-tile flex flex-col gap-2">
                <Gauge className="w-5 h-5 text-[#A9E4F7] dark:text-[#6AD6A3]" aria-hidden="true" />
                <div>
                  <p className="font-ios text-[15px] font-semibold text-white dark:text-[#F2ECE1] leading-tight">
                    Readiness Score
                  </p>
                  <p className="font-ios text-[12.5px] text-white/75 dark:text-[#DDD3C3]/75 mt-1 leading-snug">
                    Weighted progress
                  </p>
                </div>
              </div>
              <div className="split-feature-tile flex flex-col gap-2">
                <ShieldCheck className="w-5 h-5 text-[#A9E4F7] dark:text-[#6AD6A3]" aria-hidden="true" />
                <div>
                  <p className="font-ios text-[15px] font-semibold text-white dark:text-[#F2ECE1] leading-tight">
                    Local Demo Safe
                  </p>
                  <p className="font-ios text-[12.5px] text-white/75 dark:text-[#DDD3C3]/75 mt-1 leading-snug">
                    No stored passwords
                  </p>
                </div>
              </div>
            </div>
          }
          formTitle="Log in"
          formSubtitle="Choose your role to enter the local frontend preview. Production authentication connects later via Supabase Auth."
          formFooter={
            <p className="text-center">
              Need a student or company account?{' '}
              <Link to="/signup" className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
                Sign up
              </Link>
            </p>
          }
        >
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

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <Input
              soft
              label={idLabel}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={sampleIdentifier}
              autoComplete="username"
              leftIcon={role === 'student' ? <User className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
              required
            />

            <Input
              soft
              label="Password"
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Any non-empty value for demo"
              autoComplete="current-password"
              hint="Demo mode never stores or transmits passwords."
              leftIcon={<Lock className="w-4 h-4" />}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase text-[var(--accent-link)] hover:bg-[var(--bg-selected)]/70 cursor-pointer transition-colors"
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              }
              required
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              <Checkbox
                label="Remember preference"
                checked={rememberUi}
                onChange={setRememberUi}
              />
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-[var(--accent-link)] underline underline-offset-4 hover:opacity-75 transition-opacity"
              >
                Forgot password?
              </Link>
            </div>

            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 text-sm text-[var(--danger)] bg-[var(--danger-bg)] border border-dashed border-[var(--danger)] rounded-[12px] px-4 py-3"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : null}

            <Button type="submit" size="lg" loading={loading} className="w-full min-h-12 text-[15px] font-semibold">
              Log in as {role === 'admin' ? 'Admin / T&P' : role === 'company' ? 'Company' : 'Student'}
            </Button>
          </form>

          <div className="flex items-center gap-4 text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span>Or jump into demo</span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Button
                size="md"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  enterDemoRole('student');
                  navigate('/student');
                }}
              >
                Student demo
              </Button>
              <Button
                size="md"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  enterDemoRole('company');
                  navigate('/company');
                }}
              >
                Company demo
              </Button>
              <Button
                size="md"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  enterDemoRole('admin');
                  navigate('/admin');
                }}
              >
                Admin demo
              </Button>
            </div>
            <p className="text-xs text-[var(--ink-muted)] text-center sm:text-left">
              Demo identifier: <span className="font-mono tabular-nums">{sampleIdentifier}</span>
            </p>
          </div>
        </SplitFormShell>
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
      <div className="w-full px-3 sm:px-5 lg:px-8 py-4 sm:py-6">
        <SplitFormShell
          variant="auth"
          eyebrow={role === 'admin' ? 'Invitation Only' : role === 'company' ? 'Recruiter Onboarding' : 'Student Onboarding'}
          welcomeTitle="JOIN CHAYAN"
          welcomeSubtitle={
            role === 'admin'
              ? 'UNIVERSITY T&P PROVISIONING'
              : role === 'company'
                ? 'PARTNER WITH MMMUT'
                : 'START YOUR PLACEMENT JOURNEY'
          }
          welcomeDescription={ROLE_SUMMARIES[role]}
          welcomeAside={
            <p className="text-xs text-white/80 dark:text-[#DDD3C3]/80 leading-relaxed">
              Public registration works locally in demo mode. Passwords are validated in-memory only and never stored or transmitted.
            </p>
          }
          formTitle="Create account"
          formSubtitle="Public registration is open for Students and Companies in demo mode. Admin / T&P accounts are provisioned internally."
          formFooter={
            <p className="text-center">
              Already have a demo account?{' '}
              <Link to="/login" className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
                Log in
              </Link>
            </p>
          }
        >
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
            <div className="p-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface-muted)]/60 space-y-4">
              <div className="flex items-center gap-2.5 text-[var(--ink)] font-semibold text-base">
                <ShieldCheck className="w-5 h-5 text-[var(--accent-link)]" aria-hidden="true" />
                <span>Admin access is invitation-only</span>
              </div>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Public registration for Admin / T&amp;P accounts is intentionally disabled. University placement coordinators and authorised faculty advisors receive provisioned credentials directly from the institution.
              </p>
              <div className="pt-1">
                <Button variant="secondary" size="md" onClick={() => navigate('/login?role=admin')}>
                  Go to Admin log in
                </Button>
              </div>
            </div>
          ) : role === 'student' ? (
            <form onSubmit={handleStudentSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <Input soft leftIcon={<User className="w-4 h-4" />} label="Full name" value={sName} onChange={(e) => setSName(e.target.value)} required placeholder="e.g. Devika Rao" />
                <Input soft label="University roll number" value={sRoll} onChange={(e) => setSRoll(e.target.value)} required placeholder="e.g. 2023021099" />
              </div>
              <Input soft leftIcon={<Mail className="w-4 h-4" />} label="University email" type="email" value={sEmail} onChange={(e) => setSEmail(e.target.value)} required placeholder="name@mmmut.example" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <Select soft label="Branch" value={sBranch} onChange={(e) => setSBranch(e.target.value as Branch)} required>
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </Select>
                <Select soft label="Year of study" value={String(sYear)} onChange={(e) => setSYear(Number(e.target.value) as StudyYear)} required>
                  {YEARS.map((y) => (
                    <option key={y} value={y}>Year {y}</option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <Input soft leftIcon={<Lock className="w-4 h-4" />} label="Password" type="password" value={sPw} onChange={(e) => setSPw(e.target.value)} required hint="Demo check only; never stored." />
                <Input soft leftIcon={<Lock className="w-4 h-4" />} label="Confirm password" type="password" value={sConfirm} onChange={(e) => setSConfirm(e.target.value)} required />
              </div>
              <Checkbox
                label="I consent to using my profile details for placement eligibility and T&P features."
                checked={sConsent}
                onChange={setSConsent}
                required
              />
              {error ? (
                <p role="alert" className="flex items-start gap-2 text-sm text-[var(--danger)] bg-[var(--danger-bg)] border border-dashed border-[var(--danger)] rounded-[12px] px-4 py-3">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}
              <Button type="submit" size="lg" className="w-full min-h-12 text-[15px] font-semibold">
                Create student profile and continue
              </Button>
            </form>
          ) : (
            <form onSubmit={handleCompanySubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <Input soft leftIcon={<Building2 className="w-4 h-4" />} label="Company name" value={cName} onChange={(e) => setCName(e.target.value)} required placeholder="e.g. Yamuna Engineering Ltd" />
                <Input soft leftIcon={<Mail className="w-4 h-4" />} label="Work email" type="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} required placeholder="talent@company.example" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <Input soft leftIcon={<User className="w-4 h-4" />} label="Contact person's name" value={cContact} onChange={(e) => setCContact(e.target.value)} required />
                <Input soft leftIcon={<Briefcase className="w-4 h-4" />} label="Designation" value={cDesignation} onChange={(e) => setCDesignation(e.target.value)} required placeholder="e.g. Campus Lead" />
              </div>
              <Input soft leftIcon={<Globe className="w-4 h-4" />} label="Company website (optional)" type="url" value={cWebsite} onChange={(e) => setCWebsite(e.target.value)} placeholder="https://company.example" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <Input soft leftIcon={<Lock className="w-4 h-4" />} label="Password" type="password" value={cPw} onChange={(e) => setCPw(e.target.value)} required hint="Demo check only; never stored." />
                <Input soft leftIcon={<Lock className="w-4 h-4" />} label="Confirm password" type="password" value={cConfirm} onChange={(e) => setCConfirm(e.target.value)} required />
              </div>
              <Checkbox
                label="I acknowledge that new company accounts start as Pending verification and cannot publish drives until approved by Admin/T&P."
                checked={cConsent}
                onChange={setCConsent}
                required
              />
              {error ? (
                <p role="alert" className="flex items-start gap-2 text-sm text-[var(--danger)] bg-[var(--danger-bg)] border border-dashed border-[var(--danger)] rounded-[12px] px-4 py-3">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}
              <Button type="submit" size="lg" className="w-full min-h-12 text-[15px] font-semibold">
                Submit company registration
              </Button>
            </form>
          )}
        </SplitFormShell>
      </div>
    </PublicLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <PublicLayout>
      <div className="w-full px-3 sm:px-5 lg:px-8 py-4 sm:py-6">
        <SplitFormShell
          variant="auth"
          eyebrow="Account Recovery"
          welcomeTitle="RESET ACCESS"
          welcomeSubtitle="CHAYAN DEMO PREVIEW"
          welcomeDescription="Password reset emails are simulated locally in this preview. Enter your registered identifier to record a demo acknowledgement."
          formTitle="Reset password"
          formSubtitle="No email is transmitted in local demo mode. Production links dispatch via the configured authentication provider."
          formFooter={
            <p className="text-center">
              Remembered your password?{' '}
              <Link to="/login" className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:opacity-75">
                Return to log in
              </Link>
            </p>
          }
        >
          {submitted ? (
            <div className="p-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface-muted)]/60 space-y-3">
              <p className="text-base font-semibold text-[var(--success-ink)]">
                Demo acknowledgement recorded
              </p>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                In production, a reset link would be dispatched to{' '}
                <span className="text-[var(--ink)] font-medium">{email}</span> via the configured authentication provider.
              </p>
              <Link to="/login" className="inline-block text-sm font-semibold text-[var(--accent-link)] underline underline-offset-4 pt-1">
                Return to log in
              </Link>
            </div>
          ) : (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) setSubmitted(true);
              }}
            >
              <Input
                soft
                leftIcon={<Mail className="w-4 h-4" />}
                label="Registered email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@mmmut.example"
              />
              <Button type="submit" size="lg" className="w-full min-h-12 text-[15px] font-semibold">
                Request reset link (demo)
              </Button>
            </form>
          )}
        </SplitFormShell>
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
