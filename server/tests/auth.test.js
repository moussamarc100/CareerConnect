// Tests for routes/auth.js: signup, login, /me and logout.
// The JSON database is replaced with an in-memory object and the session
// is a tiny fake, so no file and no real cookie is touched.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const argon2 = require('argon2');

const database = require('../utils/database');
let data = { users: [] };
database.readData = (name) => structuredClone(data[name] || []);
database.writeData = (name, value) => { data[name] = structuredClone(value); };

const authRoutes = require('../routes/auth');
const { loginLimiter } = require('../utils/loginLimiter');

// A minimal stand-in for express-session: regenerate/save/destroy call back
// right away, and the test can read req.session afterwards through lastSession.
let lastSession;
function fakeSession(req, res, next) {
  req.session = {
    userId: req.headers['test-user'] || undefined,
    regenerate(callback) { callback(); },
    save(callback) { callback(); },
    destroy(callback) { this.userId = undefined; callback(); },
  };
  lastSession = req.session;
  next();
}

async function withServer(run) {
  const app = express();
  app.use(express.json());
  app.use(fakeSession);
  app.use('/api/auth', authRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const post = (urlPath, body, user) => fetch(base + urlPath, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(user ? { 'test-user': user } : {}) },
    body: JSON.stringify(body),
  });
  const get = (urlPath, user) => fetch(base + urlPath, { headers: user ? { 'test-user': user } : {} });

  try {
    await run({ post, get });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const VALID_SIGNUP = {
  fullName: 'Test Student',
  email: 'Test.Student@Example.com',
  password: 'correcthorse42',
  confirmPassword: 'correcthorse42',
  role: 'employee',
};

test('US-01: signup stores a hashed password, never the plain text', () => withServer(async ({ post }) => {
  data = { users: [] };

  const response = await post('/api/auth/signup', VALID_SIGNUP);
  assert.equal(response.status, 201);

  const [user] = data.users;
  assert.equal(user.email, 'test.student@example.com', 'email is trimmed and lower-cased');
  assert.equal(user.fullName, 'Test Student');
  assert.equal(user.role, 'employee');
  assert.equal(user.password, undefined, 'the plain password is not stored');
  assert.match(user.passwordHash, /^\$argon2id\$/, 'the hash uses Argon2id');
  assert.equal(await argon2.verify(user.passwordHash, VALID_SIGNUP.password), true);
}));

test('US-01: signup rejects bad input with a clear 400 and stores nothing', () => withServer(async ({ post }) => {
  data = { users: [] };

  const cases = [
    [{ ...VALID_SIGNUP, email: 'not-an-email' }, /valid email/],
    [{ ...VALID_SIGNUP, password: 'short', confirmPassword: 'short' }, /between 8 and 128/],
    [{ ...VALID_SIGNUP, confirmPassword: 'different password' }, /do not match/],
    [{ ...VALID_SIGNUP, role: 'admin' }, /valid account type/],
    [{ ...VALID_SIGNUP, role: 'employer' }, /company name/],
    [{ email: 'a@b.co' }, /fill in all required fields/],
  ];

  for (const [body, expected] of cases) {
    const response = await post('/api/auth/signup', body);
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.match((await response.json()).message, expected);
  }

  assert.equal(data.users.length, 0);
}));

test('US-01: the same email cannot register twice, whatever the letter case', () => withServer(async ({ post }) => {
  data = { users: [] };

  assert.equal((await post('/api/auth/signup', VALID_SIGNUP)).status, 201);
  const again = await post('/api/auth/signup', { ...VALID_SIGNUP, email: 'TEST.STUDENT@example.com' });
  assert.equal(again.status, 409);
  assert.equal(data.users.length, 1);
}));

test('US-11: an employer signup keeps the company name', () => withServer(async ({ post }) => {
  data = { users: [] };

  const response = await post('/api/auth/signup', {
    ...VALID_SIGNUP,
    email: 'hr@acme.com',
    role: 'employer',
    companyName: '  Acme Tech  ',
  });
  assert.equal(response.status, 201);
  assert.equal(data.users[0].companyName, 'Acme Tech');
}));

test('US-13: login succeeds with the right password and returns the public user fields only', () => withServer(async ({ post }) => {
  const passwordHash = await argon2.hash('correct horse battery', { type: argon2.argon2id });
  data = { users: [{ id: 'u1', fullName: 'Test Student', email: 'test@example.com', passwordHash, role: 'employee' }] };

  const response = await post('/api/auth/login', { email: ' TEST@example.com ', password: 'correct horse battery' });
  assert.equal(response.status, 200);

  const body = await response.json();
  assert.deepEqual(body.user, { id: 'u1', fullName: 'Test Student', email: 'test@example.com', role: 'employee' });
  assert.equal(body.user.passwordHash, undefined);
  assert.equal(lastSession.userId, 'u1', 'the session now holds the user id');
}));

test('US-13: a wrong password or unknown email gives the same 401 message', () => withServer(async ({ post }) => {
  const passwordHash = await argon2.hash('correct horse battery', { type: argon2.argon2id });
  data = { users: [{ id: 'u1', fullName: 'Test Student', email: 'test@example.com', passwordHash, role: 'employee' }] };

  const wrongPassword = await post('/api/auth/login', { email: 'test@example.com', password: 'nope nope nope' });
  const unknownEmail = await post('/api/auth/login', { email: 'nobody@example.com', password: 'correct horse battery' });

  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.equal((await wrongPassword.json()).message, (await unknownEmail.json()).message,
    'the message does not reveal whether the email exists');
  assert.equal(lastSession.userId, undefined);
}));

test('US-13: login without email or password gives 400', () => withServer(async ({ post }) => {
  data = { users: [] };
  assert.equal((await post('/api/auth/login', { email: 'a@b.co' })).status, 400);
  assert.equal((await post('/api/auth/login', { password: 'x' })).status, 400);
}));

test('US-15: /me needs a session and logout clears it', () => withServer(async ({ post, get }) => {
  data = { users: [] };

  assert.equal((await get('/api/auth/me')).status, 401, 'logged-out users get 401');

  const me = await get('/api/auth/me', 'u1');
  assert.equal(me.status, 200);
  assert.equal((await me.json()).userId, 'u1');

  const logout = await post('/api/auth/logout', {}, 'u1');
  assert.equal(logout.status, 200);
  assert.equal(lastSession.userId, undefined, 'destroy() removed the user from the session');
}));


test('AT-2: after 5 failed logins for one email, even the correct password gets 429', () => withServer(async ({ post }) => {
  const passwordHash = await argon2.hash('correcthorse42', { type: argon2.argon2id });
  data = { users: [{ id: 'u9', fullName: 'Limit Test', email: 'limit@example.com', passwordHash, role: 'employee' }] };
  loginLimiter.reset('limit@example.com');

  for (let i = 0; i < 5; i++) {
    const failed = await post('/api/auth/login', { email: 'limit@example.com', password: 'wrongpass1' });
    assert.equal(failed.status, 401);
  }

  const blocked = await post('/api/auth/login', { email: 'limit@example.com', password: 'correcthorse42' });
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  assert.equal(lastSession.userId, undefined, 'no session is created while blocked');

  const other = await post('/api/auth/login', { email: 'other@example.com', password: 'wrongpass1' });
  assert.equal(other.status, 401, 'another email is still allowed to try');

  loginLimiter.reset('limit@example.com');
}));

test('AT-3: passwords without a letter or without a number are rejected with a clear message', () => withServer(async ({ post }) => {
  data = { users: [] };

  for (const weak of ['12345678', 'password']) {
    const response = await post('/api/auth/signup', { ...VALID_SIGNUP, password: weak, confirmPassword: weak });
    assert.equal(response.status, 400, weak);
    assert.match((await response.json()).message, /at least one letter and one number/);
  }

  const tooShort = await post('/api/auth/signup', { ...VALID_SIGNUP, password: 'Ab1', confirmPassword: 'Ab1' });
  assert.equal(tooShort.status, 400);
  assert.match((await tooShort.json()).message, /between 8 and 128/);
  assert.equal(data.users.length, 0, 'nothing is stored for a rejected password');

  const strong = await post('/api/auth/signup', { ...VALID_SIGNUP, password: 'abcdefg1', confirmPassword: 'abcdefg1' });
  assert.equal(strong.status, 201);
}));

test('AT-7: a duplicate email gets 409 and the response reveals nothing else', () => withServer(async ({ post }) => {
  data = { users: [] };

  assert.equal((await post('/api/auth/signup', VALID_SIGNUP)).status, 201);
  const again = await post('/api/auth/signup', { ...VALID_SIGNUP, fullName: 'Someone Else' });
  assert.equal(again.status, 409);

  const body = await again.json();
  assert.deepEqual(Object.keys(body), ['message']);
  assert.doesNotMatch(JSON.stringify(body), /Test Student|employee|argon2/);
  assert.equal(data.users.length, 1);
  assert.equal(data.users[0].fullName, 'Test Student', 'the existing account is not changed');
}));