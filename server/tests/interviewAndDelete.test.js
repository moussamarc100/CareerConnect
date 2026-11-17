// Tests for US-28 (interview invitation notification) and US-29 (delete notifications).
// The helper replaces the JSON storage with in-memory fake data, so no real files are touched.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, makeNotification, getData, snapshot } = require('./testHelper');

const setStatus = (request, world, status, as = world.recruiterA.id) =>
  request(`/api/applications/${world.applicationA1.id}/status`, { as, method: 'PATCH', body: { status } });

const mine = async (request, userId) => (await request('/api/notifications', { as: userId })).json();

// ---------- US-28 ----------

test('AT-28.1: moving an application to Interview sends an "interview" notification', () =>
  withWorld(async ({ world, request }) => {
    assert.equal((await setStatus(request, world, 'Interview')).status, 200);
    const notices = getData().notifications.filter(
      (item) => item.userId === world.seekerA.id && item.applicationId === world.applicationA1.id
    );
    assert.equal(notices.length, 1);
    assert.equal(notices[0].type, 'interview');
    assert.equal(notices[0].read, false);
    assert.match(notices[0].message, /Interview invitation/);
    assert.match(notices[0].message, new RegExp(world.jobA.title));
    assert.match(notices[0].message, /Acme/);
  }));

test('AT-28.2: other status changes still create a normal "status" notification', () =>
  withWorld(async ({ world, request }) => {
    for (const status of ['Under Review', 'Offered', 'Rejected']) {
      assert.equal((await setStatus(request, world, status)).status, 200);
    }
    const notices = getData().notifications.filter((item) => item.applicationId === world.applicationA1.id);
    assert.deepEqual(notices.map((item) => item.type), ['status', 'status', 'status']);
    assert.ok(notices.every((item) => item.userId === world.seekerA.id));
  }));

test('AT-28.3: one Interview change creates exactly one notification (no generic duplicate)', () =>
  withWorld(async ({ world, request }) => {
    const before = (await mine(request, world.seekerA.id)).notifications.length;
    await setStatus(request, world, 'Interview');
    const after = await mine(request, world.seekerA.id);
    assert.equal(after.notifications.length, before + 1);
    assert.equal(after.notifications.filter((item) => item.type === 'interview').length, 1);
    assert.equal(after.notifications.filter((item) => item.type === 'status' && item.applicationId).length, 0);
  }));

test('US-28: only the applicant is notified, and a rejected status change creates nothing', () =>
  withWorld(async ({ world, request }) => {
    // A job seeker cannot trigger it, and nobody else receives it.
    const seekerTry = await setStatus(request, world, 'Interview', world.seekerA.id);
    assert.equal(seekerTry.status, 403);
    const otherRecruiter = await setStatus(request, world, 'Interview', world.recruiterB.id);
    assert.equal(otherRecruiter.status, 403);
    assert.equal(getData().notifications.filter((item) => item.type === 'interview').length, 0);

    await setStatus(request, world, 'Interview');
    assert.equal((await mine(request, world.seekerB.id)).notifications.filter((item) => item.type === 'interview').length, 0);
    assert.equal((await mine(request, world.recruiterA.id)).notifications.filter((item) => item.type === 'interview').length, 0);
  }));

// ---------- US-29 ----------

test('AT-29.1: deleting a notification removes it from my list and updates the unread count', () =>
  withWorld(async ({ world, request }) => {
    const extra = makeNotification(world.seekerA, { id: 'extra', read: false });
    getData().notifications.push(extra);
    assert.equal((await mine(request, world.seekerA.id)).unreadCount, 2);

    const response = await request(`/api/notifications/${world.notificationA.id}`, { as: world.seekerA.id, method: 'DELETE' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.removedId, world.notificationA.id);
    assert.equal(body.unreadCount, 1);

    const list = await mine(request, world.seekerA.id);
    assert.deepEqual(list.notifications.map((item) => item.id), ['extra']);
    assert.equal(list.unreadCount, 1);
  }));

test('AT-29.2: "Clear read" removes only the read notifications', () =>
  withWorld(async ({ world, request }) => {
    const data = getData();
    data.notifications = [
      makeNotification(world.seekerA, { id: 'read1', read: true }),
      makeNotification(world.seekerA, { id: 'read2', read: true }),
      makeNotification(world.seekerA, { id: 'unread', read: false }),
      makeNotification(world.seekerB, { id: 'other-read', read: true }),
    ];
    const response = await request('/api/notifications/read', { as: world.seekerA.id, method: 'DELETE' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.deepEqual(body.removedIds.sort(), ['read1', 'read2']);
    assert.equal(body.unreadCount, 1);

    assert.deepEqual((await mine(request, world.seekerA.id)).notifications.map((item) => item.id), ['unread']);
    // Another user's read notification is untouched.
    assert.deepEqual((await mine(request, world.seekerB.id)).notifications.map((item) => item.id), ['other-read']);
  }));

test('AT-29.2b: "Clear read" with nothing read succeeds and changes nothing', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();
    const response = await request('/api/notifications/read', { as: world.seekerA.id, method: 'DELETE' });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).removedIds, []);
    assert.deepEqual(getData(), before);
  }));

test("AT-29.3: another user's notification cannot be deleted (404) and still exists", () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();
    const response = await request(`/api/notifications/${world.notificationB.id}`, { as: world.seekerA.id, method: 'DELETE' });
    assert.equal(response.status, 404);
    assert.deepEqual(getData(), before);
    assert.equal((await mine(request, world.seekerB.id)).notifications.length, 1);
  }));

test('US-29: missing ids give 404, logged-out requests give 401, repeated deletes give 404', () =>
  withWorld(async ({ world, request }) => {
    assert.equal((await request('/api/notifications/missing', { as: world.seekerA.id, method: 'DELETE' })).status, 404);
    assert.equal((await request(`/api/notifications/${world.notificationA.id}`, { method: 'DELETE' })).status, 401);
    assert.equal((await request('/api/notifications/read', { method: 'DELETE' })).status, 401);

    const path = `/api/notifications/${world.notificationA.id}`;
    assert.equal((await request(path, { as: world.seekerA.id, method: 'DELETE' })).status, 200);
    assert.equal((await request(path, { as: world.seekerA.id, method: 'DELETE' })).status, 404);
    // A deleted notification can no longer be marked read.
    assert.equal((await request(`${path}/read`, { as: world.seekerA.id, method: 'PATCH' })).status, 404);
  }));

test('AT-29.4: a deleted deadline reminder is not created again on the next check', () =>
  withWorld(async ({ world, request }) => {
    const data = getData();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    data.jobs.find((job) => job.id === world.jobA.id).deadline = tomorrow;
    data.savedJobs.push({ userId: world.seekerB.id, jobId: world.jobA.id });
    data.applications = data.applications.filter((item) => item.userId !== world.seekerB.id || item.jobId !== world.jobA.id);

    // Loading the list creates the reminder.
    const first = await mine(request, world.seekerB.id);
    const reminder = first.notifications.find((item) => item.type === 'deadline');
    assert.ok(reminder, 'deadline reminder should be created');

    // Delete it, then check again: it must stay gone.
    assert.equal((await request(`/api/notifications/${reminder.id}`, { as: world.seekerB.id, method: 'DELETE' })).status, 200);
    const second = await mine(request, world.seekerB.id);
    assert.equal(second.notifications.some((item) => item.type === 'deadline'), false);
    assert.equal(getData().notifications.filter((item) => item.key === reminder.key).length, 1);
  }));

test('US-29: mark-all-read does not resurrect or touch deleted notifications', () =>
  withWorld(async ({ world, request }) => {
    await request(`/api/notifications/${world.notificationA.id}`, { as: world.seekerA.id, method: 'DELETE' });
    assert.equal((await request('/api/notifications/read-all', { as: world.seekerA.id, method: 'PATCH' })).status, 200);
    assert.equal((await mine(request, world.seekerA.id)).notifications.length, 0);
  }));
