// US#08-SP4: the scheduler runs all three reminder checks, never creates duplicates, and survives errors.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { createWorld, getData } = require('./testHelper');
const notifications = require('../utils/notifications');
const { runReminderChecks, startReminderScheduler } = require('../utils/scheduler');

const NOW = new Date('2026-12-01T12:00:00.000Z');
const quiet = { error: () => {} };

function remindersFor(userId, type) {
  return getData().notifications.filter((item) => item.userId === userId && item.type === type);
}

test('AT1+AT2: a deadline inside the window gives exactly one reminder, however often the scheduler runs', () => {
  const world = createWorld();
  getData().jobs[0].deadline = '2026-12-03';
  getData().applications = [];
  getData().savedJobs = [{ userId: world.seekerA.id, jobId: world.jobA.id }];
  getData().notifications = [];

  runReminderChecks({ now: () => NOW });
  runReminderChecks({ now: () => NOW });
  notifications.checkDeadlines(NOW); // the same check the bell runs

  const found = remindersFor(world.seekerA.id, 'deadline');
  assert.equal(found.length, 1);
  assert.match(found[0].message, /in 2 days/);
});

test('AT5: no deadline reminder for an applied-to, closed or archived job, and none after a withdrawal is reapplied away', () => {
  const world = createWorld();
  getData().jobs[0].deadline = '2026-12-03';
  getData().savedJobs = [{ userId: world.seekerA.id, jobId: world.jobA.id }];
  getData().notifications = [];

  // seekerA already applied (appA1 is Applied) -> no reminder
  runReminderChecks({ now: () => NOW });
  assert.equal(remindersFor(world.seekerA.id, 'deadline').length, 0);

  // withdrawn application -> the reminder is allowed again (they may still want to apply)
  getData().applications[0].status = 'Withdrawn';
  getData().jobs[0].status = 'closed';
  runReminderChecks({ now: () => NOW });
  assert.equal(remindersFor(world.seekerA.id, 'deadline').length, 0, 'closed job');

  getData().jobs[0].status = 'archived';
  runReminderChecks({ now: () => NOW });
  assert.equal(remindersFor(world.seekerA.id, 'deadline').length, 0, 'archived job');
});

test('AT3: an interview starting within 24 hours gives the job seeker exactly one reminder', () => {
  const world = createWorld();
  const application = getData().applications[0];
  application.status = 'Interview';
  application.interview = { scheduledAt: '2026-12-02T09:00:00.000Z', response: 'accepted' };
  getData().notifications = [];

  runReminderChecks({ now: () => NOW });
  runReminderChecks({ now: () => NOW });

  assert.equal(remindersFor(world.seekerA.id, 'interview-reminder').length, 1);
  assert.equal(remindersFor(world.seekerB.id, 'interview-reminder').length, 0, 'AT6: only the owner is reminded');
});

test('AT3: an interview further than 24 hours away, in the past, or declined gets no reminder', () => {
  const world = createWorld();
  const application = getData().applications[0];
  application.status = 'Interview';
  getData().notifications = [];

  for (const [scheduledAt, response] of [
    ['2026-12-05T09:00:00.000Z', 'accepted'],
    ['2026-11-30T09:00:00.000Z', 'accepted'],
    ['2026-12-02T09:00:00.000Z', 'declined'],
  ]) {
    application.interview = { scheduledAt, response };
    runReminderChecks({ now: () => NOW });
  }
  assert.equal(remindersFor(world.seekerA.id, 'interview-reminder').length, 0);
});

test('AT4: a rescheduled interview gets a new reminder and the old one is not repeated', () => {
  const world = createWorld();
  const application = getData().applications[0];
  application.status = 'Interview';
  application.interview = { scheduledAt: '2026-12-02T09:00:00.000Z', response: 'accepted' };
  getData().notifications = [];

  runReminderChecks({ now: () => NOW });
  application.interview = { scheduledAt: '2026-12-02T11:00:00.000Z', response: 'accepted' };
  runReminderChecks({ now: () => NOW });
  runReminderChecks({ now: () => NOW });

  const found = remindersFor(world.seekerA.id, 'interview-reminder');
  assert.equal(found.length, 2);
  assert.deepEqual(found.map((item) => item.interviewAt).sort(), [
    '2026-12-02T09:00:00.000Z',
    '2026-12-02T11:00:00.000Z',
  ]);
});

test('a withdrawn application gets no interview or follow-up reminder', () => {
  const world = createWorld();
  const application = getData().applications[0];
  application.status = 'Withdrawn';
  application.appliedAt = '2026-10-01T00:00:00.000Z';
  application.interview = { scheduledAt: '2026-12-02T09:00:00.000Z', response: 'accepted' };
  getData().notifications = [];

  runReminderChecks({ now: () => NOW });

  assert.equal(remindersFor(world.seekerA.id, 'interview-reminder').length, 0);
  assert.equal(remindersFor(world.seekerA.id, 'follow-up').length, 0);
});

test('a follow-up reminder is created once for an application waiting 14+ days', () => {
  const world = createWorld();
  getData().applications[0].appliedAt = '2026-11-10T00:00:00.000Z';
  getData().notifications = [];

  runReminderChecks({ now: () => NOW });
  runReminderChecks({ now: () => NOW });

  assert.equal(remindersFor(world.seekerA.id, 'follow-up').length, 1);
});

test('AT7: when a check throws, the others still run, the error is logged and nothing is thrown', () => {
  const logged = [];
  const calls = [];
  const checks = {
    checkDeadlines: () => { calls.push('deadlines'); throw new Error('boom'); },
    checkFollowUps: () => { calls.push('followUps'); return 1; },
    checkInterviewReminders: () => { calls.push('interviews'); return 2; },
  };

  const result = runReminderChecks({ checks, logger: { error: (...args) => logged.push(args.join(' ')) } });

  assert.deepEqual(calls, ['deadlines', 'followUps', 'interviews']);
  assert.equal(result.checkDeadlines, null);
  assert.equal(result.checkFollowUps, 1);
  assert.equal(logged.length, 1);
  assert.match(logged[0], /checkDeadlines failed: boom/);
});

test('the scheduler runs once at start, then on every tick, and can be stopped', () => {
  let runs = 0;
  let tick;
  let cleared = null;
  const checks = {
    checkDeadlines: () => { runs += 1; },
    checkFollowUps: () => {},
    checkInterviewReminders: () => {},
  };

  const stop = startReminderScheduler({
    intervalMs: 1234,
    checks,
    logger: quiet,
    setIntervalFn: (fn, ms) => { tick = fn; assert.equal(ms, 1234); return { unref() {} }; },
    clearIntervalFn: (timer) => { cleared = timer; },
  });

  assert.equal(runs, 1);
  tick();
  tick();
  assert.equal(runs, 3);
  stop();
  assert.ok(cleared);
});

test('the clock can be injected, so a reminder appears only once time has moved forward', () => {
  const world = createWorld();
  getData().jobs[0].deadline = '2026-12-20';
  getData().applications = [];
  getData().savedJobs = [{ userId: world.seekerA.id, jobId: world.jobA.id }];
  getData().notifications = [];

  runReminderChecks({ now: () => NOW });
  assert.equal(remindersFor(world.seekerA.id, 'deadline').length, 0, 'too early');
  runReminderChecks({ now: () => new Date('2026-12-19T08:00:00.000Z') });
  assert.equal(remindersFor(world.seekerA.id, 'deadline').length, 1);
});
