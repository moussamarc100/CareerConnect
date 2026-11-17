import test from 'node:test';
import assert from 'node:assert/strict';
import { clearReadNotifications, deleteNotification, markNotificationRead, notificationPath } from '../src/utils/notificationActions.js';

test('US-26: new application notifications open the matching applicants page', () => {
  assert.equal(notificationPath({ type: 'new-application', jobId: 'job1' }), '/recruiter/jobs/job1/applicants');
  assert.equal(notificationPath({ type: 'new-application', jobId: 'job/2' }), '/recruiter/jobs/job%2F2/applicants');
  assert.equal(notificationPath({ type: 'status', jobId: 'job1' }), null);
  assert.equal(notificationPath({ type: 'new-application' }), null);
});

test('US-27: mark one notification through the authenticated PATCH endpoint', async () => {
  const result = { notification: { id: 'one', read: true }, unreadCount: 2 };
  const request = async (url, options) => {
    assert.equal(url, '/api/notifications/one/read');
    assert.deepEqual(options, { method: 'PATCH', credentials: 'same-origin' });
    return { ok: true, json: async () => result };
  };
  assert.deepEqual(await markNotificationRead('one', request), result);
});

test('US-27: failed requests report an error instead of pretending the update succeeded', async () => {
  for (const status of [401, 404, 500]) {
    await assert.rejects(markNotificationRead('one', async () => ({ ok: false, status })), /Please try again/);
  }
  await assert.rejects(markNotificationRead('one', async () => { throw new Error('Network offline'); }), /Network offline/);
});

test('US-28: interview notifications stay in the bell and do not navigate anywhere', () => {
  assert.equal(notificationPath({ type: 'interview', jobId: 'job1' }), null);
});

test('US-29: delete one notification through the authenticated DELETE endpoint', async () => {
  const result = { removedId: 'one', unreadCount: 1 };
  const request = async (url, options) => {
    assert.equal(url, '/api/notifications/one');
    assert.deepEqual(options, { method: 'DELETE', credentials: 'same-origin' });
    return { ok: true, json: async () => result };
  };
  assert.deepEqual(await deleteNotification('one', request), result);
});

test('US-29: "Clear read" calls the bulk DELETE endpoint', async () => {
  const result = { removedIds: ['a', 'b'], unreadCount: 1 };
  const request = async (url, options) => {
    assert.equal(url, '/api/notifications/read');
    assert.deepEqual(options, { method: 'DELETE', credentials: 'same-origin' });
    return { ok: true, json: async () => result };
  };
  assert.deepEqual(await clearReadNotifications(request), result);
});

test('US-29: failed delete requests report an error instead of pretending it worked', async () => {
  for (const status of [401, 404, 500]) {
    await assert.rejects(deleteNotification('one', async () => ({ ok: false, status })), /Please try again/);
    await assert.rejects(clearReadNotifications(async () => ({ ok: false, status })), /Please try again/);
  }
  await assert.rejects(deleteNotification('one', async () => { throw new Error('Network offline'); }), /Network offline/);
});
