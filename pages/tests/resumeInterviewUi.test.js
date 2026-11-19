import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

// Vite loads the real components; jsdom supplies a small browser-like document.
test('US-33 and US-32 interface acceptance tests', async (t) => {
  // The fake browser must exist BEFORE React is imported: React checks once, when it loads,
  // whether the browser supports "input" events (needed to see typing in text fields).
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { default: React, act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { MemoryRouter } = await import('react-router-dom');

  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  t.after(() => vite.close());
  const { default: InterviewCard } = await vite.ssrLoadModule('/src/InterviewCard.jsx');
  const { default: ScheduleInterview } = await vite.ssrLoadModule('/src/ScheduleInterview.jsx');
  const { default: ResumeManager } = await vite.ssrLoadModule('/src/ResumeManager.tsx');
  const { default: ApplyModal } = await vite.ssrLoadModule('/src/ApplyModal.jsx');

  const originalFetch = globalThis.fetch;
  const originalConfirm = dom.window.confirm;
  t.after(() => {
    globalThis.fetch = originalFetch;
    dom.window.confirm = originalConfirm;
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    dom.window.close();
  });

  async function render(element, run) {
    const root = createRoot(document.getElementById('root'));
    try {
      await act(async () => root.render(React.createElement(MemoryRouter, null, element)));
      await run();
    } finally {
      await act(async () => root.unmount());
    }
  }
  const click = async (selectorOrNode) => {
    const node = typeof selectorOrNode === 'string' ? document.querySelector(selectorOrNode) : selectorOrNode;
    assert.ok(node, `Missing ${selectorOrNode}`);
    await act(async () => node.click());
  };
  const type = async (node, value) => {
    const proto = Object.getPrototypeOf(node);
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    await act(async () => {
      setter.call(node, value);
      node.dispatchEvent(new dom.window.Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    });
  };
  const buttonByText = (text) => [...document.querySelectorAll('button, a')].find((item) => item.textContent.trim() === text);
  const future = () => new Date(Date.now() + 3 * 86400000).toISOString();

  await t.test('AT-32.2/28.3: the seeker sees the invitation, accepts, and the card reports the saved answer', async () => {
    const calls = [];
    const answered = [];
    const request = async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      return { ok: true, json: async () => ({ interview: { response: JSON.parse(options.body).response } }) };
    };
    const application = { id: 'app1', interview: { scheduledAt: future(), durationMinutes: 45, location: 'https://meet.example.com/x', message: 'Bring ID', response: 'pending' } };
    await render(React.createElement(InterviewCard, { application, request, onAnswered: (id, interview) => answered.push([id, interview.response]) }), async () => {
      const text = document.querySelector('[data-testid="interview-card"]').textContent;
      assert.match(text, /45 min/);
      assert.match(text, /Awaiting answer/);
      assert.match(text, /Bring ID/);
      assert.equal(document.querySelector('a[href="https://meet.example.com/x"]').textContent, 'https://meet.example.com/x');
      assert.equal(buttonByText('Add to calendar').getAttribute('href'), '/api/applications/app1/interview.ics');

      await click(buttonByText('Accept'));
      await click(buttonByText('Decline'));
      assert.deepEqual(calls.map((call) => [call.url, call.body.response]), [
        ['/api/applications/app1/interview/response', 'accepted'],
        ['/api/applications/app1/interview/response', 'declined'],
      ]);
      assert.deepEqual(answered, [['app1', 'accepted'], ['app1', 'declined']]);
    });
  });

  await t.test('an unreachable server or a past interview is handled', async () => {
    const failing = async () => ({ ok: false, json: async () => ({ message: 'This interview has already taken place.' }) });
    const application = { id: 'app1', interview: { scheduledAt: future(), durationMinutes: 60, location: 'Room 1', message: '', response: 'pending' } };
    await render(React.createElement(InterviewCard, { application, request: failing, onAnswered: () => assert.fail('must not be called') }), async () => {
      await click(buttonByText('Accept'));
      assert.match(document.querySelector('[role="alert"]').textContent, /already taken place/);
      assert.equal(buttonByText('Accept').disabled, false);
    });

    const past = { id: 'app2', interview: { scheduledAt: '2020-01-01T10:00:00Z', durationMinutes: 60, location: 'Room 1', message: '', response: 'pending' } };
    await render(React.createElement(InterviewCard, { application: past, onAnswered: () => {} }), async () => {
      assert.equal(buttonByText('Accept').disabled, true);
      assert.equal(buttonByText('Decline').disabled, true);
      assert.match(document.body.textContent, /already taken place/);
    });
  });

  await t.test('AT-32.1: the recruiter schedules an interview; bad input is caught before any request', async () => {
    const sent = [];
    const request = async (url, options) => {
      sent.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ message: 'Interview scheduled.', application: { status: 'Interview', history: [], interview: { response: 'pending' } } }) };
    };
    const updates = [];
    const application = { id: 'app1', status: 'Applied', interview: null };
    await render(React.createElement(ScheduleInterview, { application, request, onScheduled: (u) => updates.push(u) }), async () => {
      assert.match(document.body.textContent, /No interview scheduled yet/);
      await click(buttonByText('Schedule interview'));

      // Nothing typed: the form is refused locally.
      await act(async () => document.querySelector('.iv-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })));
      assert.match(document.querySelector('[role="alert"]').textContent, /date and time/);
      assert.equal(sent.length, 0);

      // A date in the past is refused locally.
      await type(document.getElementById('iv-when'), '2020-01-01T10:00');
      await type(document.getElementById('iv-location'), 'Zoom');
      await act(async () => document.querySelector('.iv-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })));
      assert.match(document.querySelector('[role="alert"]').textContent, /future/);
      assert.equal(sent.length, 0);

      // A valid form is sent once with an exact moment, and the parent gets the new status.
      const inThreeDays = new Date(Date.now() + 3 * 86400000);
      const pad = (n) => String(n).padStart(2, '0');
      await type(document.getElementById('iv-when'),
        `${inThreeDays.getFullYear()}-${pad(inThreeDays.getMonth() + 1)}-${pad(inThreeDays.getDate())}T10:00`);
      await type(document.getElementById('iv-duration'), '90');
      await type(document.getElementById('iv-message'), 'See you');
      await act(async () => document.querySelector('.iv-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })));
      assert.equal(sent.length, 1);
      assert.match(sent[0].scheduledAt, /^\d{4}-\d\d-\d\dT.*Z$/);
      assert.equal(sent[0].durationMinutes, 90);
      assert.equal(sent[0].location, 'Zoom');
      assert.equal(sent[0].message, 'See you');
      assert.equal(updates.length, 1);
      assert.equal(updates[0].status, 'Interview');
    });
  });

  await t.test('the schedule panel shows the answer and is locked for decided applications', async () => {
    const interview = { scheduledAt: future(), durationMinutes: 60, location: 'Room 4', message: '', response: 'accepted' };
    await render(React.createElement(ScheduleInterview, { application: { id: 'a', status: 'Interview', interview }, onScheduled: () => {} }), async () => {
      assert.match(document.body.textContent, /Accepted/);
      assert.ok(buttonByText('Reschedule interview'));
    });
    await render(React.createElement(ScheduleInterview, { application: { id: 'a', status: 'Rejected', interview: null }, onScheduled: () => {} }), async () => {
      assert.equal(buttonByText('Schedule interview'), undefined);
      assert.match(document.body.textContent, /cannot be scheduled/);
    });
  });

  await t.test('AT-33.1 to 13.3: the resume list shows the primary badge and sets another resume as primary', async () => {
    let resumes = [
      { id: 'r1', label: 'Dev CV', fileName: 'dev.pdf', uploadedAt: '2026-11-01T00:00:00Z', isPrimary: true },
      { id: 'r2', label: 'Data CV', fileName: 'data.pdf', uploadedAt: '2026-11-02T00:00:00Z', isPrimary: false },
    ];
    const calls = [];
    globalThis.fetch = async (url, options = {}) => {
      calls.push({ url, method: options.method || 'GET' });
      if (url.endsWith('/primary')) {
        const id = url.split('/')[4];
        resumes = resumes.map((item) => ({ ...item, isPrimary: item.id === id }));
      }
      return { ok: true, status: 200, json: async () => ({ resumes, max: 5 }) };
    };
    await render(React.createElement(ResumeManager), async () => {
      const items = () => [...document.querySelectorAll('.resume-item')];
      assert.equal(items().length, 2);
      assert.equal(document.querySelectorAll('.resume-primary-badge').length, 1);
      assert.match(items()[0].textContent, /Primary/);
      // Every resume has its own AI feedback button.
      assert.equal(document.querySelectorAll('.resume-feedback').length, 2);

      await click(buttonByText('Set as primary'));
      assert.ok(calls.some((call) => call.url === '/api/profile/resumes/r2/primary' && call.method === 'PATCH'));
      assert.match(items()[1].textContent, /Primary/);
      assert.doesNotMatch(items()[0].querySelector('.resume-item-name').textContent, /Primary/);
      assert.match(document.querySelector('[role="status"]').textContent, /Data CV.*primary/);
    });
  });

  await t.test('resume list: a wrong file type is refused locally, deleting asks first, and a full list blocks adding', async () => {
    let resumes = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, label: `CV ${i}`, fileName: `cv${i}.pdf`, uploadedAt: '2026-11-01T00:00:00Z', isPrimary: i === 0 }));
    const calls = [];
    globalThis.fetch = async (url, options = {}) => {
      calls.push({ url, method: options.method || 'GET' });
      if (options.method === 'DELETE') resumes = resumes.filter((item) => item.id !== url.split('/')[4]);
      return { ok: true, status: 200, json: async () => ({ resumes, max: 5 }) };
    };
    await render(React.createElement(ResumeManager), async () => {
      assert.match(document.body.textContent, /the maximum/);
      assert.equal(document.getElementById('resume-file').disabled, true);

      dom.window.confirm = () => false;
      await click([...document.querySelectorAll('button')].find((b) => b.textContent === 'Delete'));
      assert.equal(calls.filter((call) => call.method === 'DELETE').length, 0);

      dom.window.confirm = () => true;
      await click([...document.querySelectorAll('button')].find((b) => b.textContent === 'Delete'));
      assert.equal(calls.filter((call) => call.method === 'DELETE').length, 1);
      assert.equal(document.querySelectorAll('.resume-item').length, 4);
      assert.equal(document.getElementById('resume-file').disabled, false);
    });
  });

  await t.test('AT-33.7/13.8: the apply form preselects the primary resume and sends the chosen one', async () => {
    const resumes = [
      { id: 'r1', label: 'Dev CV', fileName: 'dev.pdf', uploadedAt: '', isPrimary: true },
      { id: 'r2', label: 'Data CV', fileName: 'data.pdf', uploadedAt: '', isPrimary: false },
    ];
    const posts = [];
    globalThis.fetch = async (url, options = {}) => {
      if (url === '/api/profile/resumes') return { ok: true, status: 200, json: async () => ({ resumes, max: 5 }) };
      if (url === '/api/applications') {
        posts.push(JSON.parse(options.body));
        return { ok: true, status: 201, json: async () => ({ application: { id: 'x' } }) };
      }
      throw new Error(`Unexpected request ${url}`);
    };
    const job = { id: 'job1', title: 'Dev', company: 'Acme' };
    await render(React.createElement(ApplyModal, { job, onClose: () => {}, onApplied: () => {} }), async () => {
      const select = document.getElementById('applyResume');
      assert.equal(select.value, 'r1');
      assert.match(select.options[0].textContent, /Dev CV \(Primary\)/);
      assert.match(document.body.textContent, /dev\.pdf/);

      await type(select, 'r2');
      assert.match(document.body.textContent, /data\.pdf/);
      await act(async () => document.querySelector('form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })));
      assert.equal(posts.length, 1);
      assert.equal(posts[0].resumeId, 'r2');
      assert.equal(posts[0].jobId, 'job1');
    });
  });

  await t.test('apply form: without any resume the job seeker is sent to the profile and cannot submit', async () => {
    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ resumes: [], max: 5 }) });
    await render(React.createElement(ApplyModal, { job: { id: 'j', title: 'Dev', company: 'Acme' }, onClose: () => {}, onApplied: () => {} }), async () => {
      assert.equal(document.getElementById('applyResume'), null);
      assert.equal(document.querySelector('button[type="submit"]').disabled, true);
    });
  });
});
