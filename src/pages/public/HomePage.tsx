import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, XCircle } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import {
  Button,
  DemoBadge,
  ProgressBar,
  SegmentedTabs,
  StatusTag,
} from '../../components/ui/Primitives';
import {
  CHAYAN_EASE,
  ParallaxSurface,
  Reveal,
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
      {/* 1. Hero: Asymmetric editorial headline beside live interactive eligibility preview */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-20 sm:pt-20 sm:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: CHAYAN_EASE }}
            className="lg:col-span-6 space-y-6"
          >
            <h1 className="text-[36px] sm:text-[48px] lg:text-[56px] font-semibold tracking-[-0.036em] leading-[1.06] text-[var(--ink)]">
              Campus placements, structured for clarity.
            </h1>
            <p className="text-base sm:text-lg text-[var(--ink-muted)] leading-relaxed max-w-[54ch]">
              Discover the drives you qualify for, track preparation with a transparent readiness score, and follow every round from one workspace built for MMMUT.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/signup')}>
                Get started
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/login')}>
                Log in
              </Button>
            </div>
            <p className="text-xs font-mono text-[var(--ink-muted)] tracking-tight">
              Madan Mohan Malaviya University of Technology · Student, Company and T&amp;P portals
            </p>
          </motion.div>

          <ParallaxSurface offset={18} className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08, ease: CHAYAN_EASE }}
              className="neu-panel rounded-[16px] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-muted)]/50">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ink)] truncate">
                    {previewDrive?.role_title || 'Placement drive preview'}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                    {previewCompany?.name} · {previewDrive ? formatPackage(previewDrive.package) : ''} · Due {previewDrive ? formatShortDate(previewDrive.deadline) : ''}
                  </p>
                </div>
                <DemoBadge />
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    Compare sample student record
                  </span>
                  <SegmentedTabs
                    ariaLabel="Preview sample student"
                    value={previewStudentId}
                    onChange={setPreviewStudentId}
                    options={[
                      { value: 'stu-01', label: 'Aarav · 8.42' },
                      { value: 'stu-03', label: 'Rohan · 6.75' },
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
                      className="space-y-3.5"
                    >
                      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--border)]">
                        <div>
                          <p className="text-sm font-semibold text-[var(--ink)]">
                            {previewStudent.name}
                          </p>
                          <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                            {previewStudent.branch} · Year {previewStudent.year} ·{' '}
                            <span className="whitespace-nowrap">Backlogs: {previewStudent.active_backlogs}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="hidden sm:inline-block text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                            Score {Math.round(previewReadiness.total)}/100
                          </span>
                          <StatusTag status={previewEligibility.status} />
                        </div>
                      </div>

                      <ul className="space-y-2.5">
                        {previewEligibility.criteria.map((c) => (
                          <li key={c.key} className="flex items-start gap-2.5 text-sm">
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
                            <span className="text-[var(--ink)] leading-snug">{c.explanation}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </AnimatePresence>
                ) : null}

                <div className="pt-3.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[var(--ink-muted)]">
                    Same four-condition rule runs across all three portals.
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      enterDemoRole('student');
                      navigate('/student/drives');
                    }}
                  >
                    Open Student demo
                  </Button>
                </div>
              </div>
            </motion.div>
          </ParallaxSurface>
        </div>
      </section>

      {/* 2. Ecosystem overview: Clean editorial horizontal rows */}
      <section id="product" className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-20 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <Reveal className="lg:col-span-4 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
                Built for the friction points of campus placements
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
                CHAYAN replaces scattered notices, manual eligibility sheets, and disconnected preparation notes with one shared operational record.
              </p>
            </Reveal>

            <StaggerGroup className="lg:col-span-8 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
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
                  className="py-6 px-2 -mx-2 rounded-[10px] grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 row-interactive"
                >
                  <h3 className="sm:col-span-5 text-base font-semibold text-[var(--ink)]">
                    {item.title}
                  </h3>
                  <p className="sm:col-span-7 text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
                    {item.body}
                  </p>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </div>
      </section>

      {/* 3. Three portals ledger bands */}
      <section id="roles" className="border-t border-[var(--border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-20 sm:py-24 space-y-10">
          <Reveal className="max-w-2xl space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
              Three distinct portals, one shared dataset
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--ink-muted)]">
              Updates made in one portal reflect immediately across the other two inside this local demo environment.
            </p>
          </Reveal>

          <StaggerGroup className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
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
                className="py-7 px-3 -mx-3 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start lg:items-center row-interactive"
              >
                <div className="lg:col-span-2">
                  <h3 className="text-xl font-semibold text-[var(--ink)]">{entry.title}</h3>
                </div>
                <p className="lg:col-span-6 text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
                  {entry.summary}
                </p>
                <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full lg:max-w-[332px] lg:ml-auto">
                  <Button size="sm" className="w-full" onClick={() => navigate(entry.primaryTo)}>
                    {entry.primary}
                  </Button>
                  <Button
                    size="sm"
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
        </div>
      </section>

      {/* 4. Placement drive workflow: Parallel timelines */}
      <section id="how-it-works" className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-20 sm:py-24 space-y-10">
          <Reveal className="max-w-2xl space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
              How placement drives move through CHAYAN
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--ink-muted)]">
              Student progress and T&amp;P coordination stay aligned at each stage from publication to confirmed outcome.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <Reveal className="space-y-5">
              <h3 className="text-base font-semibold text-[var(--ink)] pb-3 border-b border-[var(--border)]">
                Student workflow
              </h3>
              <ol className="space-y-4">
                {[
                  ['Discover a drive', 'Browse open placement drives with clear package, deadline, and branch details.'],
                  ['Check eligibility', 'Review pass/fail output across CGPA, active backlogs, branch, and study year.'],
                  ['Apply once', 'Submit directly when open and eligible; duplicate entries are prevented.'],
                  ['Track progress', 'Follow confirmed stages from Submitted through Interview and Selected.'],
                  ['Prepare next', 'Use the skill tree, weekly quests, and approved interview notes to stay ready.'],
                ].map(([title, desc], i) => (
                  <li
                    key={title}
                    className="grid grid-cols-[28px_1fr] gap-3 py-1.5 px-2 -mx-2 rounded-[8px] row-interactive"
                  >
                    <span className="text-xs font-mono font-medium text-[var(--ink-muted)] pt-0.5 tabular-nums">
                      {i + 1}.
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">{title}</p>
                      <p className="text-sm text-[var(--ink-muted)] mt-0.5">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>

            <Reveal delay={0.08} className="space-y-5">
              <h3 className="text-base font-semibold text-[var(--ink)] pb-3 border-b border-[var(--border)]">
                Admin / T&amp;P workflow
              </h3>
              <ol className="space-y-4">
                {[
                  ['Review and publish', 'Verify companies, edit submitted drive criteria, and control official publication.'],
                  ['Auto-filter eligible list', 'Compute eligible, ineligible, and incomplete-profile counts immediately.'],
                  ['Notify targeted students', 'Generate in-app notices only for students meeting all four conditions.'],
                  ['Shortlist and export CSV', 'Review company recommendations, shortlist officially, and export CSV files.'],
                  ['Confirm round outcomes', 'Update application trackers and notify affected students in one step.'],
                ].map(([title, desc], i) => (
                  <li
                    key={title}
                    className="grid grid-cols-[28px_1fr] gap-3 py-1.5 px-2 -mx-2 rounded-[8px] row-interactive"
                  >
                    <span className="text-xs font-mono font-medium text-[var(--ink-muted)] pt-0.5 tabular-nums">
                      {i + 1}.
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">{title}</p>
                      <p className="text-sm text-[var(--ink-muted)] mt-0.5">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. Readiness Quest: Weighted breakdown + XP rules table */}
      <section className="border-t border-[var(--border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-20 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <Reveal className="lg:col-span-6 space-y-6">
              <div className="space-y-2.5">
                <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
                  Placement readiness built on real preparation
                </h2>
                <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
                  Every Readiness Quest point maps to a verifiable action. The readiness score (0 to 100) shows how profile completeness, skills, mock interviews, and consistent activity add up.
                </p>
              </div>

              <div className="neu-panel rounded-[14px] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Sample breakdown · {previewStudent.name}
                    </p>
                    <p className="text-3xl font-semibold text-[var(--ink)] tabular-nums tracking-[-0.03em] mt-0.5">
                      {Math.round(previewReadiness.total)} / 100
                    </p>
                  </div>
                  <DemoBadge />
                </div>

                <div className="space-y-3">
                  {[
                    ['Skill tree (40%)', previewReadiness.skillTree.raw, `${previewReadiness.skillTree.weighted.toFixed(1)} pts`],
                    ['Profile completeness (20%)', previewReadiness.profileCompleteness.raw, `${previewReadiness.profileCompleteness.weighted.toFixed(1)} pts`],
                    ['Mock interview avg (25%)', previewReadiness.mockInterviewAvg.raw, `${previewReadiness.mockInterviewAvg.weighted.toFixed(1)} pts`],
                    ['Active days last 30d (15%)', previewReadiness.activityLast30Days.raw, `${previewReadiness.activityLast30Days.weighted.toFixed(1)} pts`],
                  ].map(([label, raw, weighted]) => (
                    <div key={String(label)} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--ink)] font-medium">{label}</span>
                        <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                          {Math.round(Number(raw))}/100 · {weighted}
                        </span>
                      </div>
                      <ProgressBar value={Number(raw)} label={String(label)} />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[var(--ink-muted)] pt-1">
                  Weights: {READINESS_WEIGHTS.skillTree * 100}% skill tree + {READINESS_WEIGHTS.profileCompleteness * 100}% profile + {READINESS_WEIGHTS.mockInterviewAvg * 100}% mock interviews + {READINESS_WEIGHTS.activityLast30Days * 100}% activity.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-6 space-y-4">
              <h3 className="text-base font-semibold text-[var(--ink)]">
                Proposed XP rules (daily cap: 150 XP)
              </h3>
              <div className="neu-panel-sm overflow-x-auto rounded-[12px]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/55">
                      <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Verified action</th>
                      <th className="py-3 px-4 font-medium text-[var(--ink-muted)] text-right">XP</th>
                      <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Safeguard</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {[
                      ['Complete profile', XP_RULES.profileCompleted, 'Awarded once'],
                      ['Pass a skill-tree challenge', XP_RULES.skillChallengePassed, 'Once per skill node'],
                      ['Finish a weekly quest', XP_RULES.weeklyQuestCompleted, 'Once per quest'],
                      ['Complete a mock interview', XP_RULES.mockInterviewCompleted, 'Interviewer verified'],
                      ['Share an interview experience', XP_RULES.experienceApproved, 'After Admin approval'],
                    ].map(([action, xp, guard]) => (
                      <tr key={String(action)} className="row-interactive">
                        <td className="py-3 px-4 text-[var(--ink)]">{action}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">{xp}</td>
                        <td className="py-3 px-4 text-[var(--ink-muted)]">{guard}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                Level formula: <span className="font-mono">1 + floor(total XP / 200)</span>. Season leaderboards rank XP earned in the current placement season so newcomers start on equal footing.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6. Drive automation matrix */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-20 sm:py-24 space-y-8">
          <Reveal className="max-w-2xl space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
              Drive automation mapped to everyday triggers
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--ink-muted)]">
              Simulated locally in this frontend demo using a shared activity log. Designed to connect directly to scheduled backend jobs in a later phase.
            </p>
          </Reveal>

          <Reveal>
            <div className="neu-panel-sm overflow-x-auto rounded-[12px] bg-[var(--bg)]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/55">
                    <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Trigger</th>
                    <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">System action</th>
                    <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Replaces</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {AUTOMATION_TRIGGERS.map((row) => (
                    <tr key={row.id} className="row-interactive">
                      <td className="py-3.5 px-4 font-medium text-[var(--ink)]">{row.trigger}</td>
                      <td className="py-3.5 px-4 text-[var(--ink)]">{row.action}</td>
                      <td className="py-3.5 px-4 text-[var(--ink-muted)]">{row.replaces}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. Governance and analytics transparency */}
      <section className="border-t border-[var(--border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-20 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <Reveal className="lg:col-span-5">
              <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
                One workspace where governance stays clear
              </h2>
            </Reveal>
            <Reveal delay={0.08} className="lg:col-span-7 space-y-4 text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed">
              <p>
                CHAYAN keeps company coordination structured without removing university oversight. Organisations submit drive requests, review only their own applicants, and send shortlist recommendations. Admin / T&amp;P retains final authority over verification, publication, official exports, and confirmed round outcomes.
              </p>
              <p>
                This build operates completely client-side with fictional demo records (3 companies, 5 drives, and 30 student records). It does not invent placement outcomes or claim live university integration.
              </p>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-80 transition-opacity"
                >
                  <span>Read how the architecture maps to future backend integration</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 8. Closing CTA */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-20 sm:py-24">
          <Reveal className="max-w-2xl space-y-5">
            <h2 className="text-2xl sm:text-4xl font-semibold text-[var(--ink)] tracking-[-0.03em]">
              Explore CHAYAN across all three portals.
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
              Create a demo student or company profile, or enter any role preview directly. Admin / T&amp;P access is provisioned by the university.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/signup')}>
                Get started
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/login?role=admin')}>
                Admin / T&amp;P log in
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </PublicLayout>
  );
}
