// US#05-SP4: one test per acceptance test (AT1 to AT7) for job search and listings.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withWorld, getData, makeJob } = require('./testHelper');

async function search(request, query = '', as = 'seekerA') {
  const res = await request(`/api/jobs${query ? `?${query}` : ''}`, { as });
  return { status: res.status, body: await res.json() };
}

// Replaces the test world's jobs with `count` open jobs (job-01, job-02, ...).
function useOpenJobs(world, count) {
  getData().jobs = Array.from({ length: count }, (_, index) =>
    makeJob(world.recruiterA, { id: `job-${String(index + 1).padStart(2, '0')}` })
  );
}

test('AT1: 25 open jobs come back 10 per page, with the right total', async () => {
  await withWorld(async ({ world, request }) => {
    useOpenJobs(world, 25);

    const first = await search(request);
    assert.equal(first.status, 200);
    assert.equal(first.body.jobs.length, 10);
    assert.equal(first.body.total, 25);
    assert.equal(first.body.page, 1);
    assert.equal(first.body.totalPages, 3);
    assert.equal(first.body.jobs[0].id, 'job-01');

    const second = await search(request, 'page=2');
    assert.equal(second.body.jobs[0].id, 'job-11');

    const last = await search(request, 'page=3');
    assert.equal(last.body.jobs.length, 5);
    assert.equal(last.body.total, 25);
  });
});

test('AT2: searching a company name finds that company\'s jobs', async () => {
  await withWorld(async ({ world, request }) => {
    getData().jobs = [
      makeJob(world.recruiterA, { id: 'acme', title: 'Web Developer', company: 'Acme Tech', description: 'React work.' }),
      makeJob(world.recruiterA, { id: 'other', title: 'Data Analyst', company: 'Northwind', description: 'SQL work.' }),
    ];

    const { body } = await search(request, 'keyword=acme');
    assert.deepEqual(body.jobs.map((job) => job.id), ['acme']);
  });
});

test('AT3: keyword, location, type and minimum salary together only return jobs matching all four', async () => {
  await withWorld(async ({ world, request }) => {
    const base = { title: 'Frontend Developer', location: 'Montreal', type: 'Full-time', salaryRange: { min: 60000, max: 80000 } };
    getData().jobs = [
      makeJob(world.recruiterA, { id: 'match', ...base }),
      makeJob(world.recruiterA, { id: 'wrongKeyword', ...base, title: 'Accountant', description: 'Numbers.' }),
      makeJob(world.recruiterA, { id: 'wrongPlace', ...base, location: 'Toronto' }),
      makeJob(world.recruiterA, { id: 'wrongType', ...base, type: 'Contract' }),
      makeJob(world.recruiterA, { id: 'tooLow', ...base, salaryRange: { min: 30000, max: 40000 } }),
    ];

    const { body } = await search(request, 'keyword=frontend&location=montreal&type=Full-time&minSalary=70000');
    assert.deepEqual(body.jobs.map((job) => job.id), ['match']);
    assert.equal(body.total, 1);
  });
});

test('AT4: a search that matches nothing returns an empty list and a total of 0', async () => {
  await withWorld(async ({ request }) => {
    const { status, body } = await search(request, 'keyword=astronaut');
    assert.equal(status, 200);
    assert.deepEqual(body.jobs, []);
    assert.equal(body.total, 0);
  });
});

test('AT5: a job archived after the list loaded is gone from search and its link shows it is unavailable', async () => {
  await withWorld(async ({ request }) => {
    assert.ok((await search(request)).body.jobs.some((job) => job.id === 'jobA'));

    await request('/api/jobs/jobA/archive', { as: 'recruiterA', method: 'PATCH' });

    assert.ok(!(await search(request)).body.jobs.some((job) => job.id === 'jobA'));
    // The details page shows "This job is no longer available" for any job that is not open.
    const details = await request('/api/jobs/jobA', { as: 'seekerA' });
    assert.equal(details.status, 200);
    assert.equal((await details.json()).job.status, 'archived');
  });
});

test('AT6: invalid minSalary, page or pageSize gives 400 with a clear message', async () => {
  await withWorld(async ({ request }) => {
    for (const query of ['minSalary=abc', 'page=-1', 'page=0', 'page=abc', 'pageSize=0', 'pageSize=500']) {
      const { status, body } = await search(request, query);
      assert.equal(status, 400, query);
      assert.ok(body.message && body.message.length > 0, query);
    }
  });
});

test('AT7: very long or special-character keywords are handled normally', async () => {
  await withWorld(async ({ world, request }) => {
    getData().jobs.push(makeJob(world.recruiterA, { id: 'cpp', title: 'C++ Developer (100% remote)' }));

    for (const keyword of ['%', '.*', '(', '[a-z]+', '\\', 'x'.repeat(500)]) {
      const { status, body } = await search(request, `keyword=${encodeURIComponent(keyword)}`);
      assert.equal(status, 200, keyword);
      assert.ok(Array.isArray(body.jobs), keyword);
    }

    const symbols = await search(request, `keyword=${encodeURIComponent('C++')}`);
    assert.deepEqual(symbols.body.jobs.map((job) => job.id), ['cpp']);
  });
});
