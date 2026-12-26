import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, XCircle } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import {
  Button,
  SegmentedTabs,
  StatusTag,
} from '../../components/ui/Primitives';
import {
  CHAYAN_EASE,
  CHAYAN_RUBBER,
  HeroDepth,
  MaskedReveal,
  RankedBarRow,
  Reveal,
  RubberbandScroll,
  StaggerGroup,
  StaggerItem,
} from '../../components/ui/Motion';
import { useApp } from '../../context/AppContext';
import { AUTOMATION_TRIGGERS, READINESS_WEIGHTS, XP_RULES } from '../../domain/constants';
import {
  calculateEligibility,
  computeStudentReadiness,
  formatPackage,
  formatShortDate,
} from '../../domain/calculations';

const CHAPTERS = [
  { id: 'product', name: 'Product' },
  { id: 'roles', name: 'Portals' },
  { id: 'how-it-works', name: 'How It Works' },
  { id: 'readiness', name: 'Readiness' },
];

/** Desktop 01–04 section jumper. Appears once the reader leaves the hero. */
function ChapterJumper() {
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const updateActive = () => {
      const probe = window.scrollY + window.innerHeight * 0.4;
      let current: string | null = null;
      let firstTop = Infinity;
      let lastBottom = -Infinity;
      for (const c of CHAPTERS) {
        const el = document.getElementById(c.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const bottom = top + rect.height;
        if (top < firstTop) firstTop = top;
        if (bottom > lastBottom) lastBottom = bottom;
        if (probe >= top) {
          current = c.id;
        }
      }
      if (probe < firstTop || probe >= lastBottom) {
        current = null;
      }
      setActive(current);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, []);

  if (!active) return null;
  const shown = CHAPTERS.find((c) => c.id === (hovered ?? active));

  return (
    <motion.nav
      aria-label="Page sections"
      onMouseLeave={() => setHovered(null)}
      initial={reduce ? false : { opacity: 0, y: -12, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduce ? { duration: 0 } : CHAYAN_RUBBER}
      className="no-print neu-panel-sm hidden lg:flex fixed top-[84px] right-4 sm:right-6 lg:right-8 z-30 items-center gap-1 rounded-full bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs"
    >
      <span className="relative h-4 w-24 overflow-hidden text-[var(--text-primary)]" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.span
            key={shown?.id}
            initial={reduce ? false : { y: '105%' }}
            animate={{ y: '0%' }}
            exit={reduce ? undefined : { y: '-105%' }}
            transition={reduce ? { duration: 0 } : CHAYAN_RUBBER}
            className="absolute inset-0 whitespace-nowrap font-medium"
          >
            {shown?.name}
          </motion.span>
        </AnimatePresence>
      </span>
      {CHAPTERS.map((c, i) => {
        const isActive = (hovered ?? active) === c.id;
        return (
          <motion.button
            key={c.id}
            type="button"
            aria-label={c.name}
            aria-current={active === c.id ? 'location' : undefined}
            whileTap={reduce ? undefined : { scale: 0.88 }}
            transition={CHAYAN_RUBBER}
            onMouseEnter={() => setHovered(c.id)}
            onFocus={() => setHovered(c.id)}
            onBlur={() => setHovered(null)}
            onClick={() => document.getElementById(c.id)?.scrollIntoView({
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            })}
            className={`relative cursor-pointer px-2 py-1 rounded-full tabular-nums transition-colors ${
              isActive ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isActive ? (
              <motion.span
                layoutId="chapter-jumper-pill"
                transition={reduce ? { duration: 0 } : CHAYAN_RUBBER}
                aria-hidden="true"
                className="neu-inset-sm absolute inset-0 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] pointer-events-none"
              />
            ) : null}
            <span className="relative z-10">0{i + 1}</span>
          </motion.button>
        );
      })}
    </motion.nav>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { state, enterDemoRole } = useApp();
  const [previewStudentId, setPreviewStudentId] = useState<'stu-01' | 'stu-03'>('stu-01');

  const previewDrive = state.drives.find((d) => d.id === 'drv-01') || state.drives[0];
  const previewCompany = state.companies.find((c) => c.id === previewDrive?.company_id);
  const previewStudent = state.profiles.find((p) => p.id === previewStudentId) || state.profiles[0];
  const previewEligibility = previewDrive ? calculateEligibility(previewStudent, previewDrive) : null;
  const previewReadiness = computeStudentReadiness(previewStudent, state.skill_nodes.length);

  return (
    <PublicLayout>
      <ChapterJumper />
      {/* 1. Hero — Editorial headline beside live interactive eligibility preview */}
      <section className="relative">
        <div className="w-full px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
          <RubberbandScroll intensity={0.75}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-center">
            <div className="lg:col-span-5 xl:col-span-5 space-y-6">
              <h1 className="text-[40px] sm:text-[50px] lg:text-[46px] xl:text-[58px] 2xl:text-[68px] font-semibold tracking-[-0.03em] leading-[1.04] text-[var(--text-primary)]">
                <MaskedReveal delay={0.02}>Campus placements,</MaskedReveal>
                <MaskedReveal delay={0.1}>structured for clarity</MaskedReveal>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14, ease: CHAYAN_EASE }}
                className="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-[60ch]"
              >
                Discover every drive you qualify for, see exactly why any rule failed, prepare with a transparent readiness score, and coordinate campus rounds in one workspace for MMMUT.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.22, ease: CHAYAN_EASE }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <Button size="lg" variant="primary" onClick={() => navigate('/signup')}>
                  Get started
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => {
                    enterDemoRole('student');
                    navigate('/student');
                  }}
                >
                  Explore live demo
                </Button>
              </motion.div>
            </div>

            <div className="lg:col-span-7 xl:col-span-7">
              <HeroDepth>
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.56, delay: 0.12, ease: CHAYAN_EASE }}
                className="neu-panel rounded-[20px] overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-surface-muted)]">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {previewDrive?.role_title || 'Placement drive preview'}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {previewCompany?.name} · {previewDrive ? formatPackage(previewDrive.package) : ''} · Due {previewDrive ? formatShortDate(previewDrive.deadline) : ''}
                    </p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Switch sample student record
                    </span>
                    <SegmentedTabs
                      ariaLabel="Preview sample student"
                      value={previewStudentId}
                      onChange={setPreviewStudentId}
                      options={[
                        { value: 'stu-01', label: 'Aarav (8.42)' },
                        { value: 'stu-03', label: 'Rohan (6.75)' },
                      ]}
                    />
                  </div>

                  {previewEligibility ? (
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={previewStudentId}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: CHAYAN_EASE }}
                        className="space-y-4"
                      >
                        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-subtle)]">
                          <div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {previewStudent.name}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] tabular-nums">
                              {previewStudent.branch}, Year {previewStudent.year}, {previewStudent.active_backlogs} active backlogs
                            </p>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="hidden sm:inline-block text-xs font-mono tabular-nums px-2.5 py-1 rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
                              {Math.round(previewReadiness.total)}/100
                            </span>
                            <StatusTag status={previewEligibility.status} />
                          </div>
                        </div>

                        <ul className="space-y-2.5">
                          {previewEligibility.criteria.map((c) => (
                            <li
                              key={c.key}
                              className="neu-inset-sm flex items-start gap-2.5 text-sm rounded-[12px] px-3 py-2 bg-[var(--bg-canvas)]/55 row-interactive"
                            >
                              {c.passed ? (
                                <CheckCircle2
                                  className="w-4 h-4 mt-0.5 text-[var(--success)] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <XCircle
                                  className="w-4 h-4 mt-0.5 text-[var(--danger)] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="text-[var(--text-primary)] leading-snug">{c.explanation}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    </AnimatePresence>
                  ) : null}

                  <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[var(--text-muted)]">
                      Same four-condition rule runs across all three portals
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      roll
                      onClick={() => {
                        enterDemoRole('student');
                        navigate('/student/drives');
                      }}
                    >
                      Open drives
                    </Button>
                  </div>
                </div>
              </motion.div>
              </HeroDepth>
            </div>
          </div>
          </RubberbandScroll>
        </div>
      </section>

      {/* 2. Ecosystem overview — clean tonal band + interactive rows */}
      <section id="product" className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RubberbandScroll intensity={0.9}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <Reveal className="lg:col-span-4 space-y-3">
              <h2 className="text-2xl sm:text-[34px] font-medium tracking-[-0.028em] leading-[1.16] text-[var(--text-primary)]">
                Built for the friction points of campus placements
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
                CHAYAN replaces scattered notices, manual eligibility sheets, and disconnected preparation notes with one shared operational record.
              </p>
            </Reveal>

            <StaggerGroup className="lg:col-span-8 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {[
                {
                  title: 'Missed opportunities and unclear criteria',
                  body: 'When drive notices travel across chat groups, eligible students can spot them late or stay unsure which rule excluded them. CHAYAN evaluates all four conditions up front and lists every failed check.',
                },
                {
                  title: 'Fragmented preparation guidance',
                  body: 'Students across software and core branches often lack a single view of profile completeness, interview notes, and weekly progress. Readiness Quest connects daily work to a visible score.',
                },
                {
                  title: 'Repetitive filtering, notices, and exports',
                  body: 'Building eligible spreadsheets, sending deadline reminders, compiling shortlists, and publishing round outcomes consumes coordination time. CHAYAN models each trigger in one connected workflow.',
                },
              ].map((item) => (
                <StaggerItem
                  key={item.title}
                  className="py-6 px-3 -mx-3 rounded-[14px] grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 row-interactive"
                >
                  <h3 className="sm:col-span-5 text-base font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="sm:col-span-7 text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
                    {item.body}
                  </p>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
          </RubberbandScroll>
        </div>
      </section>

      {/* 3. Three portals ledger bands */}
      <section id="roles" className="border-t border-[var(--border-subtle)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RubberbandScroll intensity={1} className="space-y-8">
          <Reveal className="max-w-3xl space-y-2.5">
            <h2 className="text-2xl sm:text-[34px] font-medium tracking-[-0.028em] leading-[1.16] text-[var(--text-primary)]">
              Three distinct portals, one shared dataset
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--text-muted)]">
              Updates made in one portal reflect immediately across the other two inside this local demo environment.
            </p>
          </Reveal>

          <StaggerGroup className="space-y-3">
            {[
              {
                role: 'student' as const,
                title: 'Student',
                summary:
                  'Maintain your academic profile, check every eligible and ineligible drive with exact reasons, apply once, track round updates, complete Readiness Quest milestones, and read moderated interview experiences.',
                primary: 'Student sign up',
                primaryTo: '/signup?role=student',
                demoLabel: 'Preview Student',
              },
              {
                role: 'company' as const,
                title: 'Company',
                summary:
                  'Register your organisation for T&P verification, submit structured drive requests for review, inspect applicants restricted to your own drives, and share shortlist recommendations pending official confirmation.',
                primary: 'Company sign up',
                primaryTo: '/signup?role=company',
                demoLabel: 'Preview Company',
              },
              {
                role: 'admin' as const,
                title: 'Admin / T&P',
                summary:
                  'Provisioned access only. Verify companies, approve and publish drives, inspect eligibility previews, export applicant shortlists as CSV, confirm round results, moderate experiences, and monitor analytics.',
                primary: 'Admin log in',
                primaryTo: '/login?role=admin',
                demoLabel: 'Preview Admin',
              },
            ].map((entry) => (
              <StaggerItem
                key={entry.role}
                className="neu-panel neu-interactive rounded-[16px] p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-[minmax(0,176px)_minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto] gap-5 lg:gap-8 items-start lg:items-center"
              >
                <div>
                  <h3 className="text-xl font-semibold text-[var(--text-primary)] tracking-[-0.02em]">
                    {entry.title}
                  </h3>
                </div>
                <p className="text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
                  {entry.summary}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-[178px_178px] gap-2.5 w-full sm:w-auto lg:justify-self-end">
                  <Button
                    size="md"
                    variant="editorial"
                    className="w-full"
                    onClick={() => navigate(entry.primaryTo)}
                  >
                    {entry.primary}
                  </Button>
                  <Button
                    size="md"
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      enterDemoRole(entry.role);
                      navigate(`/${entry.role}`);
                    }}
                  >
                    {entry.demoLabel}
                  </Button>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
          </RubberbandScroll>
        </div>
      </section>

      {/* 4. Placement drive workflow: Parallel sequential timelines (real 01–05 sequence) */}
      <section id="how-it-works" className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RubberbandScroll intensity={0.95} className="space-y-8">
          <Reveal className="max-w-3xl space-y-2.5">
            <h2 className="text-2xl sm:text-[34px] font-medium tracking-[-0.028em] leading-[1.16] text-[var(--text-primary)]">
              How placement drives move through CHAYAN
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--text-muted)]">
              Student progress and T&amp;P coordination stay aligned at each step from publication to confirmed outcome.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <Reveal className="space-y-4">
              <h3 className="text-base font-semibold text-[var(--text-primary)] pb-3 border-b border-[var(--border-subtle)]">
                Student workflow
              </h3>
              <ol className="space-y-1.5">
                {[
                  ['Discover a drive', 'Browse open placement drives with clear package, deadline, and branch details.'],
                  ['Check eligibility', 'Review pass/fail output across CGPA, active backlogs, branch, and study year.'],
                  ['Apply once', 'Submit directly when open and eligible; duplicate entries are prevented.'],
                  ['Track progress', 'Follow confirmed stages from Submitted through Interview and Selected.'],
                  ['Prepare next', 'Use the skill tree, weekly quests, and approved interview notes to stay ready.'],
                ].map(([title, desc], i) => (
                  <li
                    key={title}
                    className="grid grid-cols-[36px_1fr] gap-3 py-2.5 px-3 -mx-3 rounded-[12px] row-interactive"
                  >
                    <span className="text-xs font-mono font-semibold text-[var(--accent-link)] pt-0.5 tabular-nums">
                      0{i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
                      <p className="text-sm text-[var(--text-muted)] mt-0.5">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>

            <Reveal delay={0.08} className="space-y-4">
              <h3 className="text-base font-semibold text-[var(--text-primary)] pb-3 border-b border-[var(--border-subtle)]">
                Admin / T&amp;P workflow
              </h3>
              <ol className="space-y-1.5">
                {[
                  ['Review and publish', 'Verify companies, edit submitted drive criteria, and control official publication.'],
                  ['Auto-filter eligible list', 'Compute eligible, ineligible, and incomplete-profile counts immediately.'],
                  ['Notify targeted students', 'Generate in-app notices only for students meeting all four conditions.'],
                  ['Shortlist and export CSV', 'Review company recommendations, shortlist officially, and export CSV files.'],
                  ['Confirm round outcomes', 'Update application trackers and notify affected students in one step.'],
                ].map(([title, desc], i) => (
                  <li
                    key={title}
                    className="grid grid-cols-[36px_1fr] gap-3 py-2.5 px-3 -mx-3 rounded-[12px] row-interactive"
                  >
                    <span className="text-xs font-mono font-semibold text-[var(--accent-link)] pt-0.5 tabular-nums">
                      0{i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
                      <p className="text-sm text-[var(--text-muted)] mt-0.5">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
          </RubberbandScroll>
        </div>
      </section>

      {/* 5. Readiness Quest — Hover-swap ranked bars inspired by teamcafeteria.com/2027 Ch 08 */}
      <section id="readiness" className="border-t border-[var(--border-subtle)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RubberbandScroll intensity={1}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <Reveal className="lg:col-span-6 space-y-6">
              <div className="space-y-2.5">
                <h2 className="text-2xl sm:text-[34px] font-medium tracking-[-0.028em] leading-[1.16] text-[var(--text-primary)]">
                  Placement readiness built on real preparation
                </h2>
                <p className="text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
                  Every Readiness Quest point maps to a verifiable action. Hover or focus any bar below to swap raw score for its weighted contribution.
                </p>
              </div>

              <div className="neu-panel rounded-[20px] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Sample breakdown for {previewStudent.name}
                    </p>
                    <p className="text-3xl font-semibold text-[var(--text-primary)] tabular-nums tracking-[-0.025em] mt-0.5">
                      {Math.round(previewReadiness.total)} / 100
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <RankedBarRow
                    highlight
                    label="Skill tree (40% weight)"
                    valueLabel={`${Math.round(previewReadiness.skillTree.raw)}%`}
                    detailLabel={`+${previewReadiness.skillTree.weighted.toFixed(1)} pts`}
                    ratio={previewReadiness.skillTree.raw / 100}
                  />
                  <RankedBarRow
                    label="Mock interview avg (25% weight)"
                    valueLabel={`${Math.round(previewReadiness.mockInterviewAvg.raw)}%`}
                    detailLabel={`+${previewReadiness.mockInterviewAvg.weighted.toFixed(1)} pts`}
                    ratio={previewReadiness.mockInterviewAvg.raw / 100}
                  />
                  <RankedBarRow
                    label="Profile completeness (20% weight)"
                    valueLabel={`${Math.round(previewReadiness.profileCompleteness.raw)}%`}
                    detailLabel={`+${previewReadiness.profileCompleteness.weighted.toFixed(1)} pts`}
                    ratio={previewReadiness.profileCompleteness.raw / 100}
                  />
                  <RankedBarRow
                    label="Active days in last 30d (15% weight)"
                    valueLabel={`${Math.round(previewReadiness.activityLast30Days.raw)}%`}
                    detailLabel={`+${previewReadiness.activityLast30Days.weighted.toFixed(1)} pts`}
                    ratio={previewReadiness.activityLast30Days.raw / 100}
                  />
                </div>

                <p className="text-xs text-[var(--text-muted)] pt-1">
                  Formula: {READINESS_WEIGHTS.skillTree * 100}% skill tree + {READINESS_WEIGHTS.profileCompleteness * 100}% profile + {READINESS_WEIGHTS.mockInterviewAvg * 100}% mock interviews + {READINESS_WEIGHTS.activityLast30Days * 100}% activity.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-6 space-y-4">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Proposed XP rules (daily cap: 150 XP)
              </h3>
              <div className="neu-panel overflow-x-auto rounded-[16px]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
                      <th className="py-3.5 px-4 font-medium text-[var(--text-secondary)]">Verified action</th>
                      <th className="py-3.5 px-4 font-medium text-[var(--text-secondary)] text-right">XP</th>
                      <th className="py-3.5 px-4 font-medium text-[var(--text-secondary)]">Safeguard</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {[
                      ['Complete profile', XP_RULES.profileCompleted, 'Awarded once'],
                      ['Pass a skill-tree challenge', XP_RULES.skillChallengePassed, 'Once per skill node'],
                      ['Finish a weekly quest', XP_RULES.weeklyQuestCompleted, 'Once per quest'],
                      ['Complete a mock interview', XP_RULES.mockInterviewCompleted, 'Interviewer verified'],
                      ['Share an interview experience', XP_RULES.experienceApproved, 'After Admin approval'],
                    ].map(([action, xp, guard]) => (
                      <tr key={String(action)} className="row-interactive">
                        <td className="py-3.5 px-4 text-[var(--text-primary)]">{action}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[var(--accent-link)]">
                          +{xp}
                        </td>
                        <td className="py-3.5 px-4 text-[var(--text-muted)]">{guard}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Level formula: <span className="font-mono text-[var(--text-secondary)]">1 + floor(total XP / 200)</span>. Season leaderboards rank XP earned in the current placement season so newcomers start on equal footing.
              </p>
            </Reveal>
          </div>
          </RubberbandScroll>
        </div>
      </section>

      {/* 6. Drive automation matrix */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RubberbandScroll intensity={0.9} className="space-y-8">
          <Reveal className="max-w-3xl space-y-2.5">
            <h2 className="text-2xl sm:text-[34px] font-medium tracking-[-0.028em] leading-[1.16] text-[var(--text-primary)]">
              Drive automation mapped to everyday triggers
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--text-muted)]">
              Simulated locally in this frontend demo using a shared activity log. Ready to connect to Supabase triggers and scheduled jobs.
            </p>
          </Reveal>

          <Reveal>
            <div className="neu-panel overflow-x-auto rounded-[16px] bg-[var(--bg-canvas)]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
                    <th className="py-3.5 px-4 font-medium text-[var(--text-secondary)]">Trigger</th>
                    <th className="py-3.5 px-4 font-medium text-[var(--text-secondary)]">System action</th>
                    <th className="py-3.5 px-4 font-medium text-[var(--text-secondary)]">Replaces</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {AUTOMATION_TRIGGERS.map((row) => (
                    <tr key={row.id} className="row-interactive">
                      <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)]">{row.trigger}</td>
                      <td className="py-3.5 px-4 text-[var(--text-primary)]">{row.action}</td>
                      <td className="py-3.5 px-4 text-[var(--text-muted)]">{row.replaces}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
          </RubberbandScroll>
        </div>
      </section>

      {/* 7. Governance and analytics transparency */}
      <section className="border-t border-[var(--border-subtle)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RubberbandScroll intensity={0.85}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <Reveal className="lg:col-span-5">
              <h2 className="text-2xl sm:text-[34px] font-medium tracking-[-0.028em] leading-[1.16] text-[var(--text-primary)]">
                One workspace where governance stays clear
              </h2>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-7 space-y-4 text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
              <p>
                CHAYAN keeps company coordination structured without removing university oversight. Organisations submit drive requests, review only their own applicants, and send shortlist recommendations. Admin / T&amp;P retains final authority over verification, publication, official exports, and confirmed round outcomes.
              </p>
              <p>
                This build operates completely client-side with fictional demo records (3 companies, 5 drives, and 30 student records). It does not invent placement outcomes or claim live university integration.
              </p>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-link)] underline decoration-[var(--border-control)] underline-offset-4 hover:decoration-[var(--accent-link)] transition-colors"
                >
                  <span>Read how the architecture maps to future backend integration</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </div>
          </RubberbandScroll>
        </div>
      </section>

      {/* 8. Closing CTA Band — tonal contrast block */}
      <section className="w-full px-4 sm:px-6 lg:px-8 pb-8">
        <RubberbandScroll intensity={0.75}>
        <Reveal>
          <div className="neu-panel rounded-[24px] p-8 sm:p-12 lg:p-14 bg-[var(--bg-surface-muted)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-2xl sm:text-[36px] font-semibold text-[var(--text-primary)] tracking-[-0.025em] leading-[1.1]">
                Explore CHAYAN across all three portals
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                Create a demo student or company profile, or enter any role preview directly. Admin / T&amp;P access is provisioned by the university.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button size="lg" variant="primary" onClick={() => navigate('/signup')}>
                Get started
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/login?role=admin')}>
                Admin log in
              </Button>
            </div>
          </div>
        </Reveal>
        </RubberbandScroll>
      </section>
    </PublicLayout>
  );
}
