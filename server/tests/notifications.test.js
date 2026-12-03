const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const database = require('../utils/database');
let data;
let failNotifications = false;
// Work only with fake data. Never touch the team's saved JSON files.
database.readData = name => structuredClone(data[name] || []);
database.writeData = (name, value) => {
  if (name === 'notifications' && failNotifications) throw new Error('Test storage failure');
  data[name] = structuredClone(value);
};
const applications = require('../routes/applications');
const notifications = require('../routes/notifications');
const { notifyNewApplication } = require('../utils/notifications');

function resetData() {
  failNotifications = false;
  data = {
    users: [{ id: 'seeker', role: 'employee', fullName: 'Test Student' },
      { id: 'owner', role: 'employer' }, { id: 'other', role: 'employer' }],
    profiles: [{ userId: 'seeker', resumeId: 'test-resume' }],
    jobs: [{ id: 'job1', recruiterId: 'owner', title: 'Web Developer', status: 'open', deadline: '2099-12-31' }],
    applications: [], notifications: [], savedJobs: [],
  };
}

async function startServer(t) {
  resetData();
  const app = express();
  app.use(express.json());
  // This fake session header exists only in this test server.
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/applications', applications);
  app.use('/api/notifications', notifications);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return (path, user, method = 'GET', body) => fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method, headers: { 'Content-Type': 'application/json', ...(user ? { 'test-user': user } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

test('US-26: applying notifies only the posting owner, with persisted unread count', async t => {
  const request = await startServer(t);
  assert.equal((await request('/api/applications', 'seeker', 'POST', { jobId: 'job1' })).status, 201);
  const result = await (await request('/api/notifications', 'owner')).json();
  assert.equal(result.unreadCount, 1);
  assert.equal(result.notifications.length, 1);
  const notification = result.notifications[0];
  assert.equal(notification.type, 'new-application');
  assert.equal(notification.jobId, 'job1');
  assert.equal(notification.applicationId, data.applications[0].id);
  assert.match(notification.message, /Test Student/);
  assert.match(notification.message, /Web Developer/);
  for (const user of ['other', 'seeker']) {
    assert.equal((await (await request('/api/notifications', user)).json()).notifications.length, 0);
  }
  // A duplicate application or repeated notification call must not send it twice.
  assert.equal((await request('/api/applications', 'seeker', 'POST', { jobId: 'job1' })).status, 409);
  notifyNewApplication(data.applications[0], data.jobs[0], data.users[0]);
  assert.equal(data.notifications.length, 1);
});

test('US-26: notification failure does not undo a saved application (AT-26.4)', async t => {
  const request = await startServer(t);
  failNotifications = true;
  assert.equal((await request('/api/applications', 'seeker', 'POST', { jobId: 'job1' })).status, 201);
  assert.equal(data.applications.length, 1);
  assert.equal(data.notifications.length, 0);
});

test('US-26: rejected applications do not create notifications', async t => {
  const request = await startServer(t);
  for (const user of [undefined, 'owner']) {
    assert.equal((await request('/api/applications', user, 'POST', { jobId: 'job1' })).status, user ? 403 : 401);
  }
  data.profiles = [];
  assert.equal((await request('/api/applications', 'seeker', 'POST', { jobId: 'job1' })).status, 400);
  assert.equal(data.notifications.length, 0);
});

test('US-27: one read persists, updates count and is safe to repeat (AT-27.1, AT-27.3)', async t => {
  const request = await startServer(t);
  data.notifications = ['one', 'two', 'three'].map(id => ({ id, userId: 'owner', read: false }));
  data.notifications.push({ id: 'private', userId: 'other', read: false });
  // Merely fetching the list must not mark it read.
  assert.equal((await (await request('/api/notifications', 'owner')).json()).unreadCount, 3);
  for (let click = 0; click < 2; click++) {
    const response = await request('/api/notifications/one/read', 'owner', 'PATCH');
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.notification.read, true);
    assert.equal(result.unreadCount, 2);
  }
  assert.deepEqual(data.notifications.map(item => item.read), [true, false, false, false]);
  assert.equal((await (await request('/api/notifications', 'owner')).json()).unreadCount, 2);
});

test('US-27: unknown ids, other owners and logged-out requests cannot change data', async t => {
  const request = await startServer(t);
  data.notifications = [{ id: 'one', userId: 'seeker', read: false }];
  const before = structuredClone(data);
  assert.equal((await request('/api/notifications/one/read', 'other', 'PATCH')).status, 404);
  assert.equal((await request('/api/notifications/missing/read', 'seeker', 'PATCH')).status, 404);
  assert.equal((await request('/api/notifications/one/read', undefined, 'PATCH')).status, 401);
  assert.deepEqual(data, before);
  // The same endpoint works for job seekers as well as recruiters.
  assert.equal((await request('/api/notifications/one/read', 'seeker', 'PATCH')).status, 200);
});

test('US-27: failed persistence returns an error and preserves unread state', async t => {
  const request = await startServer(t);
  data.notifications = [{ id: 'one', userId: 'seeker', read: false }];
  failNotifications = true;
  assert.equal((await request('/api/notifications/one/read', 'seeker', 'PATCH')).status, 500);
  assert.equal(data.notifications[0].read, false);
});
