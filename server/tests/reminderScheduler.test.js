// US#08-SP4: scheduled reminders for deadlines, follow-ups and interviews.
// One test per acceptance test (AT1 to AT7). Uses fake data and a fake clock only.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const database = require('../utils/database');

let data;
// Work only with fake data. Never touch the team's saved JSON files.
database.readData = (name) => structuredClone(data[name] || []);
database.writeData = (name, value) => { data[name] = structuredClone(value); };

const { runReminderChecks, startReminderScheduler, REMINDER_INTERVAL_MS } = require('../utils/reminderScheduler');

const NOW = new Date('2026-12-01T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const clock = () => NOW;
const quietLogger = { error: () => {} };

function resetData() {
  data = {
    users: [
      { id: 'seekerA', role: 'employee', fullName: 'Alex A' },
      { id: 'seekerB', role: 'employee', fullName: 'Blake B' },
      { id: 'owner', role: 'employer', fullName: 'Olive Owner' },
    ],
    jobs: [
      // Deadline in 2 days: inside the 3-day reminder window.
      { id: 'soon', recruiterId: 'owner', title: 'Web Developer', company: 'Acme', status: 'open', deadline: '2026-12-03' },
      // Deadline in 30 days: outside the window.
      { id: 'later', recruiterId: 'owner', title: 'QA Tester', company: 'Acme', status: 'open', deadline: '2026-12-31' },
      { id: 'closed', recruiterId: 'owner', title: 'Data Analyst', company: 'Acme', status: 'closed', deadline: '2026-12-02' },
    ],
    savedJobs: [],
    applications: [],
    notifications: [],
  };
}

const interviewApplication = (id, userId, hoursAhead, response = 'accepted', extra = {}) => ({
  id, userId, jobId: 'soon', status: 'Interview', appliedAt: new Date(NOW - 3 * DAY).toISOString(),
  interview: { scheduledAt: new Date(NOW.getTime() + hoursAhead * HOUR).toISOString(), response, location: 'Room 4' },
  ...extra,
});
const ofType = (type, userId) => data.notifications.filter((n) => n.type === type && (!userId || n.userId === userId));

test('AT1: a saved, unapplied job with a deadline in the window gets exactly one reminder when the scheduler runs', () => {
  resetData();
  data.savedJobs = [{ userId: 'seekerA', jobId: 'soon' }, { userId: 'seekerA', jobId: 'later' }];

  const results = runReminderChecks({ now: clock });

  assert.equal(results.deadlines, 1);
  const reminders = ofType('deadline', 'seekerA');
  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].jobId, 'soon');
  assert.match(reminders[0].message, /Web Developer/);
  assert.match(reminders[0].message, /in 2 days/);
});

test('AT1: an application still "Applied" after 14 days gets exactly one follow-up reminder', () => {
  resetData();
  data.applications = [
    { id: 'old', userId: 'seekerA', jobId: 'soon', status: 'Applied', appliedAt: new Date(NOW - 15 * DAY).toISOString() },
    { id: 'recent', userId: 'seekerA', jobId: 'later', status: 'Applied', appliedAt: new Date(NOW - 3 * DAY).toISOString() },
  ];

  assert.equal(runReminderChecks({ now: clock }).followUps, 1);
  assert.deepEqual(ofType('follow-up').map((n) => n.applicationId), ['old']);
});

test('AT2: running the scheduler twice, then opening the bell, creates no duplicate reminders', () => {
  resetData();
  data.savedJobs = [{ userId: 'seekerA', jobId: 'soon' }];
  data.applications = [
    { id: 'old', userId: 'seekerA', jobId: 'later', status: 'Applied', appliedAt: new Date(NOW - 15 * DAY).toISOString() },
    interviewApplication('int', 'seekerB', 5),
  ];

  const first = runReminderChecks({ now: clock });
  assert.deepEqual(first, { deadlines: 1, followUps: 1, interviews: 1 });
  const afterFirst = data.notifications.length;

  // Second scheduled run, then the route's check (it uses the real clock, an hour later is the same window).
  assert.deepEqual(runReminderChecks({ now: () => new Date(NOW.getTime() + HOUR) }), { deadlines: 0, followUps: 0, interviews: 0 });
  assert.equal(data.notifications.length, afterFirst);

  // A reminder the user deleted is not created again either (its key is kept).
  data.notifications = data.notifications.map((n) => ({ ...n, dismissed: true }));
  assert.deepEqual(runReminderChecks({ now: clock }), { deadlines: 0, followUps: 0, interviews: 0 });
});

test('AT3: an accepted interview starting within 24 hours gives the job seeker one reminder', () => {
  resetData();
  data.applications = [
    interviewApplication('accepted', 'seekerA', 6, 'accepted'),
    interviewApplication('tooFar', 'seekerA', 30, 'accepted'),
    interviewApplication('declined', 'seekerA', 6, 'declined'),
  ];

  assert.equal(runReminderChecks({ now: clock }).interviews, 1);
  const reminders = ofType('interview-reminder');
  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].userId, 'seekerA');
  assert.equal(reminders[0].applicationId, 'accepted');
  assert.equal(reminders[0].interviewAt, data.applications[0].interview.scheduledAt);
  // The recruiter is not sent the job seeker's reminder.
  assert.equal(ofType('interview-reminder', 'owner').length, 0);
});

test('AT4: a rescheduled interview gets a new reminder for the new time and the old one is not repeated', () => {
  resetData();
  data.applications = [interviewApplication('int', 'seekerA', 6)];
  runReminderChecks({ now: clock });
  const oldTime = data.applications[0].interview.scheduledAt;

  // The recruiter moves the interview to a new time, still within 24 hours.
  const newTime = new Date(NOW.getTime() + 10 * HOUR).toISOString();
  data.applications[0].interview.scheduledAt = newTime;

  assert.equal(runReminderChecks({ now: clock }).interviews, 1);
  assert.equal(runReminderChecks({ now: clock }).interviews, 0);
  const reminders = ofType('interview-reminder');
  assert.deepEqual(reminders.map((n) => n.interviewAt).sort(), [oldTime, newTime].sort());
});

test('AT5: a withdrawn application or a closed job gets no reminder', () => {
  resetData();
  // Saved job whose posting is closed: no deadline reminder.
  // Saved job the user applied to and then withdrew: no "you haven't applied yet" reminder.
  data.savedJobs = [{ userId: 'seekerA', jobId: 'closed' }, { userId: 'seekerA', jobId: 'soon' }];
  data.applications = [
    { id: 'withdrawn', userId: 'seekerA', jobId: 'soon', status: 'Withdrawn', appliedAt: new Date(NOW - 20 * DAY).toISOString() },
    // Waiting 20 days, but the posting is closed: no follow-up.
    { id: 'onClosedJob', userId: 'seekerB', jobId: 'closed', status: 'Applied', appliedAt: new Date(NOW - 20 * DAY).toISOString() },
    // Interview within 24 hours, but the application was withdrawn: no interview reminder.
    interviewApplication('withdrawnInterview', 'seekerB', 5, 'accepted', { status: 'Withdrawn' }),
  ];

  assert.deepEqual(runReminderChecks({ now: clock }), { deadlines: 0, followUps: 0, interviews: 0 });
  assert.equal(data.notifications.length, 0);
});

test('AT6: reminders are only addressed to their own user', () => {
  resetData();
  // Both users saved the same job and both have an interview soon for another job.
  data.savedJobs = [{ userId: 'seekerA', jobId: 'soon' }, { userId: 'seekerB', jobId: 'soon' }];
  data.applications = [
    interviewApplication('intA', 'seekerA', 5, 'accepted', { jobId: 'later' }),
    interviewApplication('intB', 'seekerB', 7, 'accepted', { jobId: 'later' }),
  ];

  runReminderChecks({ now: clock });

  // The bell only lists notifications whose userId is the logged-in user,
  // so each user must get their own copy and never one addressed to the other user.
  for (const [user, application] of [['seekerA', 'intA'], ['seekerB', 'intB']]) {
    assert.equal(ofType('deadline', user).length, 1);
    assert.deepEqual(ofType('interview-reminder', user).map((n) => n.applicationId), [application]);
  }
  assert.equal(data.notifications.filter((n) => !['seekerA', 'seekerB'].includes(n.userId)).length, 0);
});

test('AT7: a check that throws is logged, the other checks still run and nothing crashes', () => {
  resetData();
  data.savedJobs = [{ userId: 'seekerA', jobId: 'soon' }];
  const logged = [];
  const logger = { error: (...args) => logged.push(args.join(' ')) };
  const { checkDeadlines, checkInterviewReminders } = require('../utils/notifications');

  const results = runReminderChecks({
    now: clock,
    logger,
    checks: {
      followUps: () => { throw new Error('Disk is full'); },
      deadlines: checkDeadlines,
      interviews: checkInterviewReminders,
    },
  });

  assert.deepEqual(results, { followUps: null, deadlines: 1, interviews: 0 });
  assert.equal(logged.length, 1);
  assert.match(logged[0], /followUps/);
  assert.match(logged[0], /Disk is full/);
});

test('scheduler: runs once at start, then every hour, and can be stopped', () => {
  resetData();
  let scheduled = null;
  let cleared = null;
  let runs = 0;
  const countingCheck = () => { runs += 1; return 0; };

  const scheduler = startReminderScheduler({
    now: clock,
    logger: quietLogger,
    checks: { counting: countingCheck },
    setIntervalFn: (fn, ms) => { scheduled = { fn, ms }; return 'timer-1'; },
    clearIntervalFn: (timer) => { cleared = timer; },
  });

  assert.equal(runs, 1, 'checks run immediately at startup');
  assert.equal(scheduled.ms, REMINDER_INTERVAL_MS);
  assert.equal(REMINDER_INTERVAL_MS, HOUR);

  // Simulate two hourly ticks.
  scheduled.fn();
  scheduled.fn();
  assert.equal(runs, 3);

  scheduler.stop();
  assert.equal(cleared, 'timer-1');
});

test('scheduler: a deadline that enters the window later is picked up by the next hourly run', () => {
  resetData();
  data.savedJobs = [{ userId: 'seekerA', jobId: 'later' }];
  let tick;
  let now = NOW;

  startReminderScheduler({
    now: () => now,
    logger: quietLogger,
    setIntervalFn: (fn) => { tick = fn; return 1; },
    clearIntervalFn: () => {},
  });
  assert.equal(ofType('deadline').length, 0);

  // 28 days later the deadline (Dec 31) is 2 days away.
  now = new Date(NOW.getTime() + 28 * DAY);
  tick();
  assert.equal(ofType('deadline', 'seekerA').length, 1);
});
