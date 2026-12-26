import { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Trophy } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import {
  Button,
  DemoBadge,
  Dialog,
  PageHeader,
  ProgressBar,
  SectionHeading,
  SegmentedTabs,
  Select,
  StatusTag,
} from '../../components/ui/Primitives';
import { useApp } from '../../context/AppContext';
import { BRANCHES, CURRENT_SEASON, DAILY_XP_CAP, XP_RULES } from '../../domain/constants';
import {
  computeStudentReadiness,
  getLevel,
  getSeasonXp,
  getStreak,
  getTodayXp,
  getTotalXp,
  getXpProgressToNextLevel,
} from '../../domain/calculations';
import type { SkillNode } from '../../domain/types';

export function StudentPreparationPage() {
  const { state, currentUser, completeSkillNode } = useApp();
  const [activeNode, setActiveNode] = useState<SkillNode | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState('');

  if (!currentUser) return null;

  const readiness = computeStudentReadiness(currentUser, state.skill_nodes.length);
  const completedIds = new Set(currentUser.completed_skill_ids ?? []);
  const categories = Array.from(new Set(state.skill_nodes.map((n) => n.category)));

  const handlePassChallenge = () => {
    if (!activeNode) return;
    completeSkillNode(activeNode.id);
    setActiveNode(null);
    setChallengeAnswer('');
  };

  return (
    <AppShell>
      <PageHeader
        title="Readiness & preparation"
        description="Readiness score = 40% skill tree + 20% profile completeness + 25% mock interview average + 15% activity (last 30 days)."
        meta={<DemoBadge />}
      />

      {/* Formula Breakdown */}
      <section className="p-6 neu-panel rounded-[14px] mb-9 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[var(--ink-muted)]">Overall placement readiness</p>
            <p className="text-4xl font-semibold text-[var(--ink)] tabular-nums mt-0.5">
              {Math.round(readiness.total)}
              <span className="text-lg font-normal text-[var(--ink-muted)]"> / 100</span>
            </p>
          </div>
          <p className="text-xs text-[var(--ink-muted)] max-w-sm">
            Exact weighted sum: {readiness.skillTree.weighted.toFixed(1)} + {readiness.profileCompleteness.weighted.toFixed(1)} + {readiness.mockInterviewAvg.weighted.toFixed(1)} + {readiness.activityLast30Days.weighted.toFixed(1)} = {readiness.total.toFixed(1)} (rounded for display).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4 border-t border-[var(--border)]">
          {[
            { label: 'Skill tree (40%)', raw: readiness.skillTree.raw, pts: readiness.skillTree.weighted, note: `${completedIds.size} of ${state.skill_nodes.length} nodes completed` },
            { label: 'Profile completeness (20%)', raw: readiness.profileCompleteness.raw, pts: readiness.profileCompleteness.weighted, note: '7 required placement fields' },
            { label: 'Mock interview avg (25%)', raw: readiness.mockInterviewAvg.raw, pts: readiness.mockInterviewAvg.weighted, note: 'Demo verified score' },
            { label: 'Activity last 30d (15%)', raw: readiness.activityLast30Days.raw, pts: readiness.activityLast30Days.weighted, note: `${currentUser.active_days_30d ?? 0} / 30 active days` },
          ].map((part) => (
            <div key={part.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ink)]">{part.label}</span>
                <span className="tabular-nums text-[var(--ink-muted)]">+{part.pts.toFixed(1)}</span>
              </div>
              <ProgressBar value={part.raw} label={part.label} />
              <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                {Math.round(part.raw)}/100 · {part.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Skill Tree */}
      <section className="space-y-6">
        <SectionHeading
          title="Skill tree"
          description={`Complete prerequisite nodes to unlock the next tier. Each verified challenge awards +${XP_RULES.skillChallengePassed} XP once (subject to the ${DAILY_XP_CAP} XP daily cap).`}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categories.map((cat) => (
            <div key={cat} className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--ink)] pb-2 border-b border-[var(--border)]">
                {cat}
              </h3>
              <div className="space-y-3">
                {state.skill_nodes
                  .filter((n) => n.category === cat)
                  .map((node) => {
                    const isDone = completedIds.has(node.id);
                    const unlocked = node.prerequisite_ids.every((id) => completedIds.has(id));
                    return (
                      <div
                        key={node.id}
                        className="p-4 neu-panel-sm rounded-[12px] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-0.5 min-w-0">
                            <p className="text-sm font-semibold text-[var(--ink)]">{node.title}</p>
                            <p className="text-xs text-[var(--ink-muted)]">{node.description}</p>
                          </div>
                          {isDone ? (
                            <StatusTag status="Completed" />
                          ) : unlocked ? (
                            <span className="text-xs font-medium text-[var(--ink)] tabular-nums shrink-0">
                              +{node.xp} XP
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] shrink-0">
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              Locked
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-xs text-[var(--ink-muted)]">
                            {isDone
                              ? 'Verified once'
                              : unlocked
                                ? 'Ready for challenge check'
                                : 'Requires earlier node'}
                          </span>
                          {!isDone && unlocked ? (
                            <Button size="sm" variant="secondary" onClick={() => setActiveNode(node)}>
                              Open challenge
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <Dialog
        open={Boolean(activeNode)}
        onClose={() => setActiveNode(null)}
        title={activeNode?.title || 'Skill challenge'}
        description={`Awards +${activeNode?.xp || 30} XP once (daily cap ${DAILY_XP_CAP} XP applies).`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveNode(null)}>
              Cancel
            </Button>
            <Button
              disabled={challengeAnswer.trim().length < 10}
              onClick={handlePassChallenge}
            >
              Verify &amp; record challenge
            </Button>
          </>
        }
      >
        {activeNode ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--ink)] font-medium">{activeNode.challenge_prompt}</p>
            <p className="text-xs text-[var(--ink-muted)] bg-[var(--surface-muted)]/60 p-3 rounded-[8px] border border-[var(--border)]">
              Guide hint: {activeNode.sample_answer_hint}
            </p>
            <div className="space-y-1.5">
              <label htmlFor="challenge-response" className="text-sm font-medium text-[var(--ink)] block">
                Your concise response (at least 10 characters for demo check)
              </label>
              <textarea
                id="challenge-response"
                rows={4}
                value={challengeAnswer}
                onChange={(e) => setChallengeAnswer(e.target.value)}
                placeholder="Write your reasoning here before verifying..."
                className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        ) : null}
      </Dialog>
    </AppShell>
  );
}

export function StudentQuestsPage() {
  const { state, currentUser, completeQuest } = useApp();
  const [periodFilter, setPeriodFilter] = useState<'all' | 'weekly' | 'daily'>('all');

  if (!currentUser) return null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const totalXp = getTotalXp(state.xp_ledger, currentUser.id);
  const levelInfo = getXpProgressToNextLevel(totalXp);
  const todayXp = getTodayXp(state.xp_ledger, currentUser.id, todayKey);
  const streak = getStreak(state.events.filter((e) => e.user_id === currentUser.id), todayKey);

  const isQuestDone = (qId: string, period: 'weekly' | 'daily') => {
    const evId = period === 'daily' ? `ev-quest-${currentUser.id}-${qId}-${todayKey}` : `ev-quest-${currentUser.id}-${qId}`;
    return state.events.some((e) => e.id === evId);
  };

  const quests = state.quests.filter((q) => periodFilter === 'all' || q.period === periodFilter);

  return (
    <AppShell>
      <PageHeader
        title="Quests & XP ledger"
        description={`Verified preparation quests earn XP once. Daily XP cap is ${DAILY_XP_CAP} XP; level = 1 + floor(total XP / 200).`}
        meta={<DemoBadge />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <div className="p-5 neu-panel-sm rounded-[12px] space-y-2">
          <p className="text-xs text-[var(--ink-muted)]">Level {levelInfo.level} · Season {CURRENT_SEASON}</p>
          <p className="text-2xl font-semibold text-[var(--ink)] tabular-nums">{totalXp} XP</p>
          <ProgressBar value={levelInfo.currentIntoLevel} max={200} label="Progress to next level" />
          <p className="text-xs text-[var(--ink-muted)] tabular-nums">{levelInfo.neededForNext} XP to Level {levelInfo.level + 1}</p>
        </div>
        <div className="p-5 neu-panel-sm rounded-[12px] space-y-2">
          <p className="text-xs text-[var(--ink-muted)]">Daily XP cap</p>
          <p className="text-2xl font-semibold text-[var(--ink)] tabular-nums">{todayXp} / {DAILY_XP_CAP}</p>
          <ProgressBar
            value={todayXp}
            max={DAILY_XP_CAP}
            label="Daily XP cap"
            tone={todayXp >= DAILY_XP_CAP ? 'warning' : 'success'}
          />
          <p className="text-xs text-[var(--ink-muted)]">
            {todayXp >= DAILY_XP_CAP ? 'Cap reached today; actions still verify.' : `${DAILY_XP_CAP - todayXp} XP remaining today.`}
          </p>
        </div>
        <div className="p-5 neu-panel-sm rounded-[12px] space-y-1.5">
          <p className="text-xs text-[var(--ink-muted)]">Active streak</p>
          <p className="text-2xl font-semibold text-[var(--ink)] tabular-nums">
            {streak} day{streak === 1 ? '' : 's'}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            Consecutive days with at least one verified preparation action.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 mb-5">
        <SegmentedTabs
          ariaLabel="Filter quests by cadence"
          value={periodFilter}
          onChange={setPeriodFilter}
          options={[
            { value: 'all', label: 'All quests' },
            { value: 'weekly', label: 'Weekly (60 XP)' },
            { value: 'daily', label: 'Daily (20 XP)' },
          ]}
        />
      </div>

      <div className="divide-y divide-[var(--border)] neu-panel-sm rounded-[12px] overflow-hidden mb-10">
        {quests.map((q) => {
          const done = isQuestDone(q.id, q.period);
          return (
            <div key={q.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-[var(--ink)]">{q.title}</h3>
                  {done ? (
                    <StatusTag status="Completed" />
                  ) : (
                    <span className="text-xs font-medium text-[var(--ink)] tabular-nums">+{q.xp} XP</span>
                  )}
                </div>
                <p className="text-sm text-[var(--ink-muted)]">{q.instructions}</p>
                <p className="text-xs text-[var(--ink-muted)]">
                  {q.skill} · {q.period === 'weekly' ? 'Weekly quest' : 'Daily action'} · {q.requirement_label}
                </p>
              </div>
              <div className="shrink-0">
                <Button
                  size="sm"
                  variant={done ? 'secondary' : 'primary'}
                  disabled={done}
                  onClick={() => completeQuest(q.id)}
                >
                  {done ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Recorded
                    </>
                  ) : (
                    'Mark verified'
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--ink)]">Recent XP ledger</h2>
        <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Reason</th>
                <th className="py-3 px-4 font-medium text-[var(--ink-muted)]">Event ID</th>
                <th className="py-3 px-4 font-medium text-[var(--ink-muted)] text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {state.xp_ledger
                .filter((e) => e.user_id === currentUser.id)
                .slice(0, 8)
                .map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 px-4 text-[var(--ink)]">{entry.reason}</td>
                    <td className="py-3 px-4 text-xs text-[var(--ink-muted)] tabular-nums">{entry.event_id}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-[var(--success-ink)]">
                      +{entry.points}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}

export function StudentLeaderboardPage() {
  const { state, currentUser } = useApp();
  const [branchFilter, setBranchFilter] = useState('all');

  const rows = useMemo(() => {
    const students = state.profiles.filter((p) => p.role === 'student');
    return students
      .map((s) => {
        const seasonXp = getSeasonXp(state.xp_ledger, s.id, state.season);
        return {
          id: s.id,
          name: s.name,
          branch: s.branch || '-',
          level: getLevel(getTotalXp(state.xp_ledger, s.id)),
          seasonXp,
          isSelf: s.id === currentUser?.id,
        };
      })
      .filter((r) => branchFilter === 'all' || r.branch === branchFilter)
      .sort((a, b) => b.seasonXp - a.seasonXp || a.name.localeCompare(b.name))
      .map((r, i) => ({ ...r, rank: i + 1 }));
  }, [state, currentUser, branchFilter]);

  return (
    <AppShell>
      <PageHeader
        title="Season leaderboard"
        description={`Ranked by verified XP earned in season ${state.season}. All student accounts shown are fictional demo records.`}
        meta={<DemoBadge label="Sample standings" />}
        actions={
          <div className="w-52">
            <Select aria-label="Filter leaderboard by branch" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
              <option value="all">All branches</option>
              {BRANCHES.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </Select>
          </div>
        }
      />

      <div className="overflow-x-auto neu-panel-sm rounded-[12px]">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] w-20">Rank</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Student</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)]">Branch</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Level</th>
              <th className="py-3.5 px-4 font-medium text-[var(--ink-muted)] text-right">Season XP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {rows.map((r) => (
              <tr
                key={r.id}
                className={r.isSelf ? 'bg-[var(--accent-subtle)]/70' : ''}
              >
                <td className="py-3 px-4 tabular-nums font-medium text-[var(--ink)]">
                  <span className="inline-flex items-center gap-1.5">
                    {r.rank <= 3 ? <Trophy className="w-3.5 h-3.5 text-[var(--warning)]" aria-hidden="true" /> : null}
                    {r.rank}
                  </span>
                </td>
                <td className="py-3 px-4 text-[var(--ink)] font-medium">
                  {r.name} {r.isSelf ? <span className="text-xs text-[var(--ink-muted)] font-normal">(You)</span> : null}
                </td>
                <td className="py-3 px-4 text-[var(--ink-muted)]">{r.branch}</td>
                <td className="py-3 px-4 text-right tabular-nums text-[var(--ink)]">Level {r.level}</td>
                <td className="py-3 px-4 text-right tabular-nums font-semibold text-[var(--ink)]">{r.seasonXp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
