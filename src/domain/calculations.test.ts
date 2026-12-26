import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardXpOnce,
  calculateEligibility,
  calculateReadinessScore,
  canApplyToDrive,
  getLevel,
  getStreak,
  toCsv,
} from './calculations';
import type { ActivityEvent, Application, Drive, Profile, XpLedgerEntry } from './types';

const sampleDrive: Drive = {
  id: 'drv-test',
  company_id: 'cmp-test',
  role_title: 'Software Engineer',
  package: 12.0,
  min_cgpa: 7.5,
  max_backlogs: 0,
  branches: ['Computer Science', 'Information Technology'],
  years: [4],
  deadline: '2027-01-15',
  status: 'Published',
  created_at: '2026-12-01T09:00:00Z',
  history: [],
};

const baseStudent: Profile = {
  id: 'stu-test',
  role: 'student',
  name: 'Test Student',
  email: 'test@example.edu',
  roll_no: '2023000001',
  branch: 'Computer Science',
  year: 4,
  cgpa: 8.2,
  active_backlogs: 0,
  resume_url: 'demo://resume.pdf',
};

test('eligibility passes when all 4 criteria meet thresholds', () => {
  const result = calculateEligibility(baseStudent, sampleDrive);
  assert.equal(result.eligible, true);
  assert.equal(result.status, 'Eligible');
  assert.equal(result.failedCriteria.length, 0);
  assert.equal(result.criteria.length, 4);
});

test('eligibility flags low CGPA only', () => {
  const result = calculateEligibility({ ...baseStudent, cgpa: 6.9 }, sampleDrive);
  assert.equal(result.eligible, false);
  assert.equal(result.status, 'Not eligible');
  assert.deepEqual(
    result.failedCriteria.map((c) => c.key),
    ['cgpa']
  );
  assert.match(result.failedCriteria[0].explanation, /7\.5 required/);
});

test('eligibility flags too many backlogs only', () => {
  const result = calculateEligibility({ ...baseStudent, active_backlogs: 1 }, sampleDrive);
  assert.equal(result.eligible, false);
  assert.deepEqual(
    result.failedCriteria.map((c) => c.key),
    ['backlogs']
  );
});

test('eligibility flags wrong branch only', () => {
  const result = calculateEligibility({ ...baseStudent, branch: 'Chemical Engineering' }, sampleDrive);
  assert.equal(result.eligible, false);
  assert.deepEqual(
    result.failedCriteria.map((c) => c.key),
    ['branch']
  );
});

test('eligibility flags wrong year only', () => {
  const result = calculateEligibility({ ...baseStudent, year: 3 }, sampleDrive);
  assert.equal(result.eligible, false);
  assert.deepEqual(
    result.failedCriteria.map((c) => c.key),
    ['year']
  );
});

test('eligibility returns EVERY failed condition when multiple fail', () => {
  const result = calculateEligibility(
    {
      ...baseStudent,
      cgpa: 6.4,
      active_backlogs: 2,
      branch: 'Civil Engineering',
      year: 3,
    },
    sampleDrive
  );
  assert.equal(result.eligible, false);
  assert.equal(result.status, 'Not eligible');
  assert.deepEqual(
    result.failedCriteria.map((c) => c.key),
    ['cgpa', 'backlogs', 'branch', 'year']
  );
});

test('eligibility reports pending profile information when fields are missing', () => {
  const result = calculateEligibility(
    { ...baseStudent, cgpa: null, active_backlogs: null },
    sampleDrive
  );
  assert.equal(result.eligible, false);
  assert.equal(result.status, 'Pending profile information');
  assert.deepEqual(result.missingFields, ['CGPA', 'Active backlogs']);
});

test('readiness score follows exact 40/20/25/15 weights', () => {
  const r = calculateReadinessScore({
    skillTree: 80,
    profileCompleteness: 100,
    mockInterviewAvg: 60,
    activityLast30Days: 40,
  });
  // 32 + 20 + 15 + 6 = 73
  assert.equal(r.total, 73);
  assert.equal(r.skillTree.weighted, 32);
  assert.equal(r.profileCompleteness.weighted, 20);
  assert.equal(r.mockInterviewAvg.weighted, 15);
  assert.equal(r.activityLast30Days.weighted, 6);
});

test('level follows 1 + floor(totalXp / 200)', () => {
  assert.equal(getLevel(0), 1);
  assert.equal(getLevel(199), 1);
  assert.equal(getLevel(200), 2);
  assert.equal(getLevel(599), 3);
  assert.equal(getLevel(600), 4);
});

test('awardXpOnce prevents duplicates and enforces 150 XP daily cap', () => {
  const first = awardXpOnce({
    ledger: [],
    userId: 'u1',
    eventId: 'ev-1',
    points: 80,
    reason: 'Mock interview',
    createdAt: '2026-12-25T10:00:00Z',
  });
  assert.equal(first.awarded, true);
  assert.equal(first.pointsAwarded, 80);

  const dup = awardXpOnce({
    ledger: [first.entry!],
    userId: 'u1',
    eventId: 'ev-1',
    points: 80,
    reason: 'Mock interview',
    createdAt: '2026-12-25T11:00:00Z',
  });
  assert.equal(dup.awarded, false);
  assert.equal(dup.duplicateEvent, true);

  const partial = awardXpOnce({
    ledger: [first.entry!],
    userId: 'u1',
    eventId: 'ev-2',
    points: 80,
    reason: 'Second mock',
    createdAt: '2026-12-25T12:00:00Z',
  });
  assert.equal(partial.awarded, true);
  assert.equal(partial.pointsAwarded, 70);
  assert.equal(partial.cappedByDailyLimit, true);

  const capped = awardXpOnce({
    ledger: [first.entry!, partial.entry!] as XpLedgerEntry[],
    userId: 'u1',
    eventId: 'ev-3',
    points: 30,
    reason: 'Skill challenge',
    createdAt: '2026-12-25T13:00:00Z',
  });
  assert.equal(capped.awarded, false);
  assert.equal(capped.cappedByDailyLimit, true);
});

test('getStreak counts consecutive verified preparation days', () => {
  const events: ActivityEvent[] = [
    { id: '1', user_id: 'u1', type: 'daily_action_completed', ref_id: 'q1', summary: '', created_at: '2026-12-25T09:00:00Z', verified: true },
    { id: '2', user_id: 'u1', type: 'weekly_quest_completed', ref_id: 'q2', summary: '', created_at: '2026-12-24T09:00:00Z', verified: true },
    { id: '3', user_id: 'u1', type: 'skill_challenge_passed', ref_id: 's1', summary: '', created_at: '2026-12-23T09:00:00Z', verified: true },
    // gap on 2026-12-22
    { id: '4', user_id: 'u1', type: 'profile_completed', ref_id: 'u1', summary: '', created_at: '2026-12-21T09:00:00Z', verified: true },
  ];
  assert.equal(getStreak(events, '2026-12-25'), 3);
});

test('canApplyToDrive blocks duplicate applications and closed drives', () => {
  const existing: Application[] = [
    {
      id: 'app-1',
      drive_id: sampleDrive.id,
      student_id: baseStudent.id,
      status: 'Submitted',
      applied_at: '2026-12-20T09:00:00Z',
      updated_at: '2026-12-20T09:00:00Z',
    },
  ];
  const dup = canApplyToDrive(baseStudent, sampleDrive, existing, '2026-12-25');
  assert.equal(dup.allowed, false);
  assert.match(dup.reason, /already submitted/);

  const closed = canApplyToDrive(
    baseStudent,
    { ...sampleDrive, status: 'Applications closed' },
    [],
    '2026-12-25'
  );
  assert.equal(closed.allowed, false);
  assert.match(closed.reason, /closed/);
});

test('toCsv escapes commas and quotes properly', () => {
  const csv = toCsv(['Name', 'Note'], [['Aarav, K.', 'Said "ready"']]);
  assert.equal(csv, 'Name,Note\n"Aarav, K.","Said ""ready"""');
});
