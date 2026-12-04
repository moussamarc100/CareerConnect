// AT-5: with the real express-session, logout destroys the session and the old cookie stops working.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const argon2 = require('argon2');

const database = require('../utils/database');
let data = { users: [] };
database.readData = (name) => structuredClone(data[name] || []);
database.writeData = (name, value) => { data[name] = structuredClone(value); };

const authRoutes = require('../routes/auth');
const { loginLimiter } = require('../utils/loginLimiter');

async function withServer(run) {
  const app = express();
  app.use(express.json());
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 1000 },
  }));
  app.use('/api/auth', authRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = (urlPath, { method = 'GET', body, cookie } = {}) => fetch(base + urlPath, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });

  try {
    await run(call);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('AT-5: after logout, /me returns 401 and the old cookie no longer works', () => withServer(async (call) => {
  const passwordHash = await argon2.hash('correcthorse42', { type: argon2.argon2id });
  data = { users: [{ id: 'u1', fullName: 'Test Student', email: 'cookie@example.com', passwordHash, role: 'employee' }] };
  loginLimiter.reset('cookie@example.com');

  const login = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'cookie@example.com', password: 'correcthorse42' },
  });
  assert.equal(login.status, 200);

  const setCookie = login.headers.getSetCookie()[0];
  assert.match(setCookie, /HttpOnly/i, 'the session cookie is not readable by scripts');
  assert.match(setCookie, /SameSite=Lax/i);
  const oldCookie = setCookie.split(';')[0];

  assert.equal((await call('/api/auth/me', { cookie: oldCookie })).status, 200);

  const logout = await call('/api/auth/logout', { method: 'POST', cookie: oldCookie });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.getSetCookie().join(' '), /connect\.sid=;/, 'the cookie is cleared');

  const afterLogout = await call('/api/auth/me', { cookie: oldCookie });
  assert.equal(afterLogout.status, 401, 'the old cookie is rejected');
}));

