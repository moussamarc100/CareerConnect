const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const database = require('../utils/database');
let data;
database.readData = name => structuredClone(data[name]);
database.writeData = (name, value) => { data[name] = structuredClone(value); };
const applications = require('../routes/applications');
const { computeStats } = require('../utils/applicationStats');

function make(userId, statuses) {
  return statuses.map((status, index) => ({
    id: `${userId}-${index}`, userId, jobId: 'job', status,
    appliedAt: '2026-11-01T10:00:00.000Z', history: [],
  }));
}

const TEN = [
  ...Array(4).fill('Applied'),
  ...Array(3).fill('Under Review'),
  ...Array(2).fill('Interview'),
  'Rejected',
];

async function withServer(run) {
  data = {
    users: [
      { id: 'me', role: 'employee' },
      { id: 'other', role: 'employee' },
      { id: 'empty', role: 'employee' },
      { id: 'recruiter', role: 'employer' },
    ],
    jobs: [],
    // The other user's applications must never show up in my numbers.
    applications: [...make('me', TEN), ...make('other', ['Offered', 'Offered', 'Interview'])],
  };
  const app = express();
  app.use(express.json());
  // This header is only used in this isolated test server, never in the real app.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/applications', applications);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, user) => fetch(base + path, { headers: user ? { 'test-user': user } : {} });
  try {
    await run(request);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('AT-24.1: totals, interviews and rejections', async () => {
  await withServer(async request => {
    const res = await request('/api/applications/me/stats', 'me');
    assert.equal(res.status, 200);
    const { stats } = await res.json();
    assert.equal(stats.total, 10);
    assert.equal(stats.interviews, 2);
    assert.equal(stats.rejections, 1);
    assert.equal(stats.offers, 0);
  });
});

test('AT-24.2: response rate is 60% (6 of 10 moved past Applied)', async () => {
  await withServer(async request => {
    const { stats } = await (await request('/api/applications/me/stats', 'me')).json();
    assert.equal(stats.responseRate, 60);
  });
});

test('AT-24.3: no applications gives zeros', async () => {
  await withServer(async request => {
    const { stats } = await (await request('/api/applications/me/stats', 'empty')).json();
    assert.deepEqual(
      [stats.total, stats.interviews, stats.offers, stats.rejections, stats.responseRate],
      [0, 0, 0, 0, 0]
    );
  });
});

test('AT-24.4: other users\' applications and non job seekers', async () => {
  await withServer(async request => {
    // "other" has 3 applications, "me" has 10: numbers are never mixed.
    const other = (await (await request('/api/applications/me/stats', 'other')).json()).stats;
    assert.equal(other.total, 3);
    assert.equal(other.offers, 2);
    const me = (await (await request('/api/applications/me/stats', 'me')).json()).stats;
    assert.equal(me.offers, 0);

    // Recruiters have no stats.
    assert.equal((await request('/api/applications/me/stats', 'recruiter')).status, 403);
  });
});

test('withdrawn applications are excluded from every number', () => {
  const stats = computeStats(make('me', ['Applied', 'Interview', 'Withdrawn', 'Withdrawn']));
  assert.equal(stats.total, 2);
  assert.equal(stats.responseRate, 50);
});