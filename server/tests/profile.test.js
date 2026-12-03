// Tests for utils/profileValidation.js and the GET/PUT part of routes/profile.js
// (US-02 job seeker profile, US-11 employer profile).
// Resume upload on this route is covered in resume.test.js.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const database = require('../utils/database');
let data;
database.readData = (name) => structuredClone(data[name] || []);
database.writeData = (name, value) => { data[name] = structuredClone(value); };

const { validateProfileUpdate, USER_FIELDS } = require('../utils/profileValidation');
const profileRoutes = require('../routes/profile');

function seed() {
  data = {
    users: [
      { id: 'seeker', fullName: 'Test Student', email: 'seeker@example.com', role: 'employee', passwordHash: 'secret-hash' },
      { id: 'recruiter', fullName: 'Pat Hire', email: 'pat@acme.com', role: 'employer', companyName: 'Acme', passwordHash: 'secret-hash' },
    ],
    profiles: [
      { userId: 'seeker', headline: 'Student', skills: ['JavaScript'] },
    ],
  };
}

async function withServer(run) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => { req.session = { userId: req.headers['test-user'] }; next(); });
  app.use('/api/profile', profileRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const get = (user) => fetch(`${base}/api/profile`, { headers: user ? { 'test-user': user } : {} });
  const put = (user, body) => fetch(`${base}/api/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(user ? { 'test-user': user } : {}) },
    body: JSON.stringify(body),
  });

  try {
    await run({ get, put });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

// ---------- validateProfileUpdate (pure function) ----------

test('profileValidation: valid employee changes are trimmed and de-duplicated', () => {
  const { errors, clean } = validateProfileUpdate('employee', {
    fullName: '  Test Student ',
    phone: '+1 (514) 555-0100',
    skills: [' React ', 'React', 'Node.js'],
    linkedinUrl: 'https://linkedin.com/in/test',
  });

  assert.deepEqual(errors, {});
  assert.deepEqual(clean, {
    fullName: 'Test Student',
    phone: '+1 (514) 555-0100',
    skills: ['React', 'Node.js'],
    linkedinUrl: 'https://linkedin.com/in/test',
  });
});

test('profileValidation: protected and unknown fields cannot be edited', () => {
  const { errors } = validateProfileUpdate('employee', {
    fullName: 'Test Student',
    email: 'new@example.com',
    role: 'employer',
    passwordHash: 'x',
    id: 'other',
  });

  for (const field of ['email', 'role', 'passwordHash', 'id']) {
    assert.equal(errors[field], `${field} cannot be edited.`);
  }
  assert.equal(errors.fullName, undefined);
});

test('profileValidation: each rule reports a clear message', () => {
  const { errors } = validateProfileUpdate('employee', {
    fullName: '',
    phone: 'call me',
    headline: 'x'.repeat(121),
    skills: 'React',
    linkedinUrl: 'linkedin.com/in/test',
    bio: 42,
  });

  assert.equal(errors.fullName, 'fullName is required.');
  assert.equal(errors.phone, 'Please enter a valid phone number.');
  assert.equal(errors.headline, 'headline must be at most 120 characters.');
  assert.equal(errors.skills, 'skills must be a list.');
  assert.equal(errors.linkedinUrl, 'LinkedIn URL must start with http:// or https://');
  assert.equal(errors.bio, 'bio must be text.');
});

test('profileValidation: skills list limits are enforced', () => {
  const tooMany = validateProfileUpdate('employee', { fullName: 'A', skills: Array.from({ length: 31 }, (_, i) => `s${i}`) });
  assert.equal(tooMany.errors.skills, 'skills can have at most 30 items.');

  const emptyItem = validateProfileUpdate('employee', { fullName: 'A', skills: ['React', '  '] });
  assert.equal(emptyItem.errors.skills, 'Each item in skills must be non-empty text.');

  const longItem = validateProfileUpdate('employee', { fullName: 'A', skills: ['x'.repeat(41)] });
  assert.equal(longItem.errors.skills, 'Each item in skills must be at most 40 characters.');
});

test('profileValidation: required fields may be omitted when a saved value exists', () => {
  const current = { fullName: 'Pat Hire', companyName: 'Acme' };

  const partial = validateProfileUpdate('employer', { website: 'https://acme.com' }, current);
  assert.deepEqual(partial.errors, {});
  assert.deepEqual(partial.clean, { website: 'https://acme.com' }, 'only the sent field is returned');

  const missing = validateProfileUpdate('employer', { website: 'https://acme.com' }, {});
  assert.equal(missing.errors.fullName, 'fullName is required.');
  assert.equal(missing.errors.companyName, 'companyName is required.');
});

test('profileValidation: employee-only fields are refused for employers and vice versa', () => {
  const employer = validateProfileUpdate('employer', { fullName: 'P', companyName: 'A', skills: ['x'] });
  assert.equal(employer.errors.skills, 'skills cannot be edited.');

  const employee = validateProfileUpdate('employee', { fullName: 'T', companyName: 'A' });
  assert.equal(employee.errors.companyName, 'companyName cannot be edited.');
});

test('profileValidation: an unknown role or a non-object body is refused', () => {
  assert.deepEqual(validateProfileUpdate('admin', {}).errors, { role: 'Unknown account type.' });
  assert.deepEqual(validateProfileUpdate('employee', ['x']).errors, { body: 'Please send the profile as a JSON object.' });
  assert.deepEqual(validateProfileUpdate('employee', null).errors, { body: 'Please send the profile as a JSON object.' });
});

test('profileValidation: USER_FIELDS names the fields stored on the account', () => {
  assert.deepEqual(USER_FIELDS, ['fullName', 'companyName']);
});

// ---------- GET /api/profile and PUT /api/profile ----------

test('US-02: GET returns account + profile fields and never the password hash', () => withServer(async ({ get }) => {
  seed();

  const response = await get('seeker');
  assert.equal(response.status, 200);
  const { profile } = await response.json();

  assert.equal(profile.id, 'seeker');
  assert.equal(profile.email, 'seeker@example.com');
  assert.equal(profile.headline, 'Student');
  assert.deepEqual(profile.skills, ['JavaScript']);
  assert.equal(profile.passwordHash, undefined);
  assert.equal(profile.userId, undefined, 'the internal join key is not exposed');
}));

test('US-11: GET for an employer includes the company name', () => withServer(async ({ get }) => {
  seed();
  const { profile } = await (await get('recruiter')).json();
  assert.equal(profile.companyName, 'Acme');
  assert.equal(profile.role, 'employer');
}));

test('US-02: GET needs a login and an existing account', () => withServer(async ({ get }) => {
  seed();
  assert.equal((await get()).status, 401);
  assert.equal((await get('ghost')).status, 404);
}));

test('US-02: PUT saves name on the account and the rest on the profile', () => withServer(async ({ put }) => {
  seed();

  const response = await put('seeker', {
    fullName: '  New Name ',
    headline: 'Software Engineering student',
    skills: ['JavaScript', 'SQL'],
  });
  assert.equal(response.status, 200);

  const { profile } = await response.json();
  assert.equal(profile.fullName, 'New Name');
  assert.equal(profile.headline, 'Software Engineering student');

  const user = data.users.find((account) => account.id === 'seeker');
  assert.equal(user.fullName, 'New Name', 'users.json got the name');
  assert.equal(user.passwordHash, 'secret-hash', 'the hash is untouched');

  const saved = data.profiles.find((entry) => entry.userId === 'seeker');
  assert.deepEqual(saved.skills, ['JavaScript', 'SQL'], 'profiles.json got the skills');
  assert.equal(saved.fullName, undefined, 'the name is not duplicated into the profile');
  assert.ok(saved.updatedAt);
}));

test('US-02: PUT with invalid fields gives 400 with per-field errors and saves nothing', () => withServer(async ({ put }) => {
  seed();
  const before = structuredClone(data);

  const response = await put('seeker', { email: 'hacker@example.com', phone: 'abc' });
  assert.equal(response.status, 400);

  const body = await response.json();
  assert.equal(body.errors.email, 'email cannot be edited.');
  assert.equal(body.errors.phone, 'Please enter a valid phone number.');
  assert.deepEqual(data, before, 'nothing changed');
}));

test('US-02: PUT creates the profile row the first time', () => withServer(async ({ put }) => {
  seed();
  data.profiles = [];

  const response = await put('seeker', { location: 'Montreal' });
  assert.equal(response.status, 200);
  assert.equal(data.profiles.length, 1);
  assert.equal(data.profiles[0].location, 'Montreal');
}));
