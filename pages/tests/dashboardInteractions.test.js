import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { createServer } from 'vite';

// Vite loads the real JSX component; jsdom supplies a small browser-like document.
test('Sprint 3 dashboard interaction acceptance tests', async t => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  t.after(() => vite.close());
  const { default: NotificationBell } = await vite.ssrLoadModule('/src/NotificationBell.jsx');
  const { default: RecruiterLayout } = await vite.ssrLoadModule('/src/RecruiterLayout.jsx');
  const { default: ApplicationActivity } = await vite.ssrLoadModule('/src/ApplicationActivity.jsx');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    dom.window.close();
  });
  function Location() {
    return React.createElement('output', { id: 'location' }, useLocation().pathname);
  }
  async function scenario(run, { fail = false, recruiter = false, types = [], reads = [] } = {}) {
    let items = [1, 2, 3].map((id, index) => ({ id: String(id), message: `Notice ${id}`, read: Boolean(reads[index]),
      type: recruiter ? 'new-application' : (types[index] || 'status'), jobId: 'job1', createdAt: '2026-11-15T12:00:00Z' }));
    const calls = [];
    globalThis.fetch = async (url, options = {}) => {
      calls.push({ url, method: options.method || 'GET' });
      if (options.method === 'DELETE') {
        if (fail) return { ok: false, status: 500 };
        const unread = () => items.filter(item => !item.read).length;
        if (url === '/api/notifications/read') {
          const removedIds = items.filter(item => item.read).map(item => item.id);
          items = items.filter(item => !item.read);
          return { ok: true, json: async () => ({ removedIds, unreadCount: unread() }) };
        }
        const id = url.split('/')[3];
        items = items.filter(item => item.id !== id);
        return { ok: true, json: async () => ({ removedId: id, unreadCount: unread() }) };
      }
      if (options.method === 'PATCH') {
        if (fail) return { ok: false, status: 500 };
        const id = url.split('/')[3];
        items = items.map(item => item.id === id ? { ...item, read: true } : item);
        return { ok: true, json: async () => ({ notification: items.find(item => item.id === id), unreadCount: items.filter(item => !item.read).length }) };
      }
      return { ok: true, json: async () => ({ notifications: items, unreadCount: items.filter(item => !item.read).length }) };
    };
    const root = createRoot(document.getElementById('root'));
    try {
      await act(async () => root.render(React.createElement(MemoryRouter, null,
        React.createElement(recruiter ? RecruiterLayout : NotificationBell), React.createElement(Location))));
      const click = async selector => {
        const button = document.querySelector(selector);
        assert.ok(button, `Missing ${selector}`);
        await act(async () => button.click());
      };
      await run({ click, calls });
    } finally {
      await act(async () => root.unmount());
    }
  }

  await t.test('AT-27.1: opening preserves unread items; clicking one changes badge from 3 to 2', async () => {
    await scenario(async ({ click, calls }) => {
      assert.equal(document.querySelector('.bell-count').textContent, '3');
      await click('.bell-button');
      assert.equal(calls.filter(call => call.method === 'PATCH').length, 0);
      assert.equal(document.querySelectorAll('.bell-item.unread').length, 3);
      await click('.bell-item-button');
      assert.equal(document.querySelector('.bell-count').textContent, '2');
      assert.equal(document.querySelectorAll('.bell-item.unread').length, 2);
      assert.equal(document.querySelector('.bell-read-state').textContent, 'Read');
      // An already-read item can be clicked again without lowering the count.
      await click('.bell-item-button');
      assert.equal(document.querySelector('.bell-count').textContent, '2');
    });
  });
  await t.test('a failed update keeps the badge and unread styling and shows a retry message', async () => {
    await scenario(async ({ click }) => {
      await click('.bell-button');
      await click('.bell-item-button');
      assert.equal(document.querySelector('.bell-count').textContent, '3');
      assert.equal(document.querySelectorAll('.bell-item.unread').length, 3);
      assert.match(document.querySelector('[role="alert"]').textContent, /try again/);
      assert.equal(document.querySelector('.bell-item-button').disabled, false);
    }, { fail: true });
  });
  await t.test('AT-26.3: recruiter layout shows the bell and clicking opens the correct applicants page', async () => {
    await scenario(async ({ click, calls }) => {
      await click('.bell-button');
      await click('.bell-item-button');
      assert.equal(document.getElementById('location').textContent, '/recruiter/jobs/job1/applicants');
      assert.ok(calls.some(call => call.url === '/api/notifications/1/read' && call.method === 'PATCH'));
      assert.equal(document.querySelector('.bell-panel'), null);
    }, { recruiter: true });
  });
  await t.test('AT-28.4: an interview notification is highlighted in the bell', async () => {
    await scenario(async ({ click }) => {
      await click('.bell-button');
      const interview = document.querySelector('.bell-item.bell-interview');
      assert.ok(interview, 'interview item should have the highlight class');
      assert.match(interview.querySelector('.bell-badge').textContent, /Interview invitation/);
      // Normal status notifications do not get the highlight or the badge.
      assert.equal(document.querySelectorAll('.bell-item.bell-status').length, 2);
      assert.equal(document.querySelectorAll('.bell-badge').length, 1);
    }, { types: ['interview', 'status', 'status'] });
  });
  await t.test('AT-29.1: deleting one notification removes it and lowers the unread badge', async () => {
    await scenario(async ({ click, calls }) => {
      await click('.bell-button');
      assert.equal(document.querySelectorAll('.bell-item').length, 3);
      await click('.bell-delete');
      assert.ok(calls.some(call => call.url === '/api/notifications/1' && call.method === 'DELETE'));
      assert.equal(document.querySelectorAll('.bell-item').length, 2);
      assert.equal(document.querySelector('.bell-count').textContent, '2');
      assert.ok(![...document.querySelectorAll('.bell-message')].some(item => item.textContent === 'Notice 1'));
    });
  });
  await t.test('AT-29.2: "Clear read" removes only read notifications and keeps the unread ones', async () => {
    await scenario(async ({ click, calls }) => {
      await click('.bell-button');
      await click('.bell-clear');
      assert.ok(calls.some(call => call.url === '/api/notifications/read' && call.method === 'DELETE'));
      assert.equal(document.querySelectorAll('.bell-item').length, 1);
      assert.equal(document.querySelectorAll('.bell-item.unread').length, 1);
      assert.equal(document.querySelector('.bell-count').textContent, '1');
      // Nothing read is left, so the button is hidden.
      assert.equal(document.querySelector('.bell-clear'), null);
    }, { reads: [true, true, false] });
  });
  await t.test('US-29: "Clear read" is hidden while every notification is unread', async () => {
    await scenario(async ({ click }) => {
      await click('.bell-button');
      assert.equal(document.querySelector('.bell-clear'), null);
    });
  });
  await t.test('US-29: a failed delete keeps the notification and shows a retry message', async () => {
    await scenario(async ({ click }) => {
      await click('.bell-button');
      await click('.bell-delete');
      assert.equal(document.querySelectorAll('.bell-item').length, 3);
      assert.equal(document.querySelector('.bell-count').textContent, '3');
      assert.match(document.querySelector('[role="alert"]').textContent, /try again/);
      assert.equal(document.querySelector('.bell-delete').disabled, false);
    }, { fail: true });
  });
  await t.test('US-25: chart includes withdrawn submissions, zero weeks, and switches from 4 to 12 bars', async () => {
    const root = createRoot(document.getElementById('root'));
    const applications = [
      { appliedAt: new Date().toISOString(), status: 'Applied' },
      { appliedAt: new Date().toISOString(), status: 'Withdrawn' },
    ];
    try {
      await act(async () => root.render(React.createElement(ApplicationActivity, { applications })));
      assert.equal(document.querySelectorAll('.activity-week').length, 4);
      assert.deepEqual([...document.querySelectorAll('.activity-count')].map(item => item.textContent), ['0', '0', '0', '2']);
      const select = document.querySelector('select');
      await act(async () => {
        select.value = '12';
        select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      });
      assert.equal(document.querySelectorAll('.activity-week').length, 12);
      await act(async () => {
        select.value = '4';
        select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      });
      assert.equal(document.querySelectorAll('.activity-week').length, 4);
    } finally { await act(async () => root.unmount()); }
  });
  await t.test('US-25: an account with no applications sees an empty message', async () => {
    const root = createRoot(document.getElementById('root'));
    try {
      await act(async () => root.render(React.createElement(ApplicationActivity, { applications: [] })));
      assert.match(document.querySelector('.applications-empty').textContent, /No applications yet/);
      assert.equal(document.querySelector('.activity-chart'), null);
    } finally { await act(async () => root.unmount()); }
  });

});
