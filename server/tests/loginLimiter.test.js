const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createLoginLimiter } = require('../utils/loginLimiter');

function limiterWithClock() {
  const clock = { time: 1_000_000 };
  const limiter = createLoginLimiter({ now: () => clock.time });
  return { clock, limiter };
}

test('AT-2: blocked at the 5th failure, with a Retry-After value', () => {
  const { limiter } = limiterWithClock();
  for (let i = 0; i < 4; i++) limiter.recordFailure('a@b.co');
  assert.equal(limiter.check('a@b.co').blocked, false);
  limiter.recordFailure('a@b.co');
  const result = limiter.check('a@b.co');
  assert.equal(result.blocked, true);
  assert.equal(result.retryAfterSeconds, 600);
});

test('AT-2: the block ends once the 10-minute window has passed', () => {
  const { clock, limiter } = limiterWithClock();
  for (let i = 0; i < 5; i++) limiter.recordFailure('a@b.co');
  clock.time += 9 * 60 * 1000;
  assert.equal(limiter.check('a@b.co').blocked, true);
  clock.time += 61 * 1000;
  assert.equal(limiter.check('a@b.co').blocked, false);
});

test('AT-2: another email is not affected and a success resets the counter', () => {
  const { limiter } = limiterWithClock();
  for (let i = 0; i < 5; i++) limiter.recordFailure('a@b.co');
  assert.equal(limiter.check('other@b.co').blocked, false);
  limiter.reset('a@b.co');
  assert.equal(limiter.check('a@b.co').blocked, false);
});