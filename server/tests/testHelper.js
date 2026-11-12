const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');

process.env.RESUME_DIR =
  process.env.RESUME_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'careerconnect-resumes-'));

const database = require('../utils/database');

let data = {};
database.readData = (name) => structuredClone(data[name] || []);
database.writeData = (name, value) => { data[name] = structuredClone(value); };

const { saveResumeFile } = require('../utils/resumeStorage');
const routes = {
  jobs: require('../routes/jobs'),
  applications: require('../routes/applications'),
  notifications: require('../routes/notifications'),
  savedJobs: require('../routes/savedJobs'),
};

let counter = 0;
const nextId = (prefix) => `${prefix}-${++counter}`;

function makeUser(overrides = {}) {
  const id = overrides.id || nextId('user');
  return {
    id,
    fullName: `Test ${id}`,
    email: `${id}@example.com`,
    role: 'employee',
    ...overrides,
  };
}

function makeJob(recruiter, overrides = {}) {
  const id = overrides.id || nextId('job');
  return {
    id,
    recruiterId: recruiter.id,
    title: `Job ${id}`,
    company: 'Acme',
    location: 'Montreal',
    type: 'Full-time',
    salaryRange: { min: 50000, max: 70000 },
    description: 'A test job.',
    deadline: '2099-12-31',
    status: 'open',
    ...overrides,
  };
}

function makeApplication(seeker, job, overrides = {}) {
  const id = overrides.id || nextId('app');
  const appliedAt = new Date().toISOString();
  return {
    id,
    userId: seeker.id,
    jobId: job.id,
    resumeId: `resume-${id}`,
    resumeName: 'cv.pdf',
    coverNote: '',
    notes: '',
    shortlisted: false,
    recruiterNotes: '',
    status: 'Applied',
    history: [{ status: 'Applied', changedAt: appliedAt }],
    appliedAt,
    ...overrides,
  };
}

function makeNotification(user, overrides = {}) {
  return {
    id: overrides.id || nextId('notification'),
    userId: user.id,
    type: 'status',
    message: `Message for ${user.id}`,
    key: null,
    jobId: null,
    applicationId: null,
    read: false,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function createWorld() {
  const seekerA = makeUser({ id: 'seekerA', role: 'employee' });
  const seekerB = makeUser({ id: 'seekerB', role: 'employee' });
  const recruiterA = makeUser({ id: 'recruiterA', role: 'employer', companyName: 'Company A' });
  const recruiterB = makeUser({ id: 'recruiterB', role: 'employer', companyName: 'Company B' });

  const jobA = makeJob(recruiterA, { id: 'jobA' });
  const jobB = makeJob(recruiterB, { id: 'jobB' });

  const applicationA1 = makeApplication(seekerA, jobA, { id: 'appA1' });
  const applicationB1 = makeApplication(seekerB, jobA, { id: 'appB1' });
  const applicationB2 = makeApplication(seekerB, jobB, { id: 'appB2' });

  const notificationA = makeNotification(seekerA, { id: 'notificationA' });
  const notificationB = makeNotification(seekerB, { id: 'notificationB' });

  const applications = [applicationA1, applicationB1, applicationB2];
  applications.forEach((application) => {
    saveResumeFile(application.resumeId, Buffer.from(`resume of ${application.userId}`));
  });

  data = {
    users: [seekerA, seekerB, recruiterA, recruiterB],
    profiles: [],
    jobs: [jobA, jobB],
    applications,
    notifications: [notificationA, notificationB],
    savedJobs: [],
  };

  return {
    seekerA,
    seekerB,
    recruiterA,
    recruiterB,
    jobA,
    jobB,
    applicationA1,
    applicationB1,
    applicationB2,
    notificationA,
    notificationB,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.session = { userId: req.headers['test-user'] };
    next();
  });
  app.use('/api/jobs', routes.jobs);
  app.use('/api/applications', routes.applications);
  app.use('/api/notifications', routes.notifications);
  app.use('/api/saved-jobs', routes.savedJobs);

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const request = (urlPath, { as, method = 'GET', body } = {}) =>
    fetch(base + urlPath, {
      method,
      headers: {
        ...(as ? { 'test-user': as } : {}),
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  const close = () => new Promise((resolve) => server.close(resolve));

  return { request, close };
}

async function withWorld(run) {
  const world = createWorld();
  const server = await startServer();
  try {
    await run({ world, request: server.request });
  } finally {
    await server.close();
  }
}

const getData = () => data;
const snapshot = () => structuredClone(data);

module.exports = {
  makeUser,
  makeJob,
  makeApplication,
  makeNotification,
  createWorld,
  startServer,
  withWorld,
  getData,
  snapshot,
};