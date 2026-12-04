const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, snapshot } = require('./testHelper');

const validJob = {
  title: 'Zebra wrangler',
  company: 'Acme',
  location: 'Montreal',
  type: 'Full-time',
  salaryRange: { min: 50000, max: 70000 },
  description: 'Look after the zebras.',
  deadline: '2099-12-31',
};

test('AT-1: a valid posting appears in my list and in job search', () =>
  withWorld(async ({ world, request }) => {
    const created = await request('/api/jobs', { as: world.recruiterA.id, method: 'POST', body: validJob });
    assert.equal(created.status, 201);
    const { job } = await created.json();

    const mine = await (await request('/api/jobs/mine', { as: world.recruiterA.id })).json();
    assert.ok(mine.jobs.some((item) => item.id === job.id));

    const search = await (await request('/api/jobs?keyword=Zebra', { as: world.seekerA.id })).json();
    assert.deepEqual(search.jobs.map((item) => item.id), [job.id]);
  }));

test('AT-2: a missing field, salary max below min, or a bad deadline gives a message per field', () =>
  withWorld(async ({ world, request }) => {
    const before = snapshot();

    const cases = [
      [{ ...validJob, title: '' }, 'title'],
      [{ ...validJob, salaryRange: { min: 60000, max: 50000 } }, 'salaryMax'],
      [{ ...validJob, deadline: '2020-01-01' }, 'deadline'],
      [{ ...validJob, deadline: 'tomorrow' }, 'deadline'],
    ];

    for (const [body, field] of cases) {
      for (const method of ['POST', 'PUT']) {
        const path = method === 'POST' ? '/api/jobs' : `/api/jobs/${world.jobA.id}`;
        const res = await request(path, { as: world.recruiterA.id, method, body });
        assert.equal(res.status, 400, `${method} ${field}`);
        const data = await res.json();
        assert.equal(typeof data.errors[field], 'string', `${method} message for ${field}`);
      }
    }

    const empty = await request('/api/jobs', { as: world.recruiterA.id, method: 'POST', body: {} });
    const { errors } = await empty.json();
    for (const field of ['title', 'company', 'location', 'type', 'description', 'deadline', 'salaryMin', 'salaryMax']) {
      assert.ok(errors[field], `${field} is reported`);
    }

    assert.deepEqual(snapshot(), before, 'nothing is saved');
  }));

test('AT-3: editing the text updates job search and the applicants page, and keeps the applications', () =>
  withWorld(async ({ world, request }) => {
    const applicantsBefore = await (
      await request(`/api/jobs/${world.jobA.id}/applications`, { as: world.recruiterA.id })
    ).json();

    const edit = await request(`/api/jobs/${world.jobA.id}`, {
      as: world.recruiterA.id,
      method: 'PUT',
      body: { ...validJob, title: 'Quokka keeper', description: 'New description about quokkas.' },
    });
    assert.equal(edit.status, 200);

    const search = await (await request('/api/jobs?keyword=Quokka', { as: world.seekerA.id })).json();
    assert.deepEqual(search.jobs.map((item) => item.id), [world.jobA.id]);

    const applicantsAfter = await (
      await request(`/api/jobs/${world.jobA.id}/applications`, { as: world.recruiterA.id })
    ).json();
    assert.equal(applicantsAfter.job.title, 'Quokka keeper');
    assert.deepEqual(
      applicantsAfter.applications.map((item) => [item.id, item.status]),
      applicantsBefore.applications.map((item) => [item.id, item.status]),
      'the applications and their statuses are unchanged'
    );
  }));
  