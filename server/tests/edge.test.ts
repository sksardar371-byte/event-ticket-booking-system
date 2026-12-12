import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, concert } from './helpers.ts';

let t: Awaited<ReturnType<typeof setup>>;
let user: string;
beforeEach(async () => { t = await setup(); user = await t.register('u@x.io'); });
afterEach(() => t.close());

test('a forged or malformed token is rejected', async () => {
  assert.equal((await t.call('GET', '/events', undefined, 'garbage')).status, 401);
  assert.equal((await t.call('GET', '/bookings/me')).status, 401);
});

test('unknown events and bookings return 404', async () => {
  assert.equal((await t.call('POST', '/events/999/book', { tickets: 1 }, user)).status, 404);
  assert.equal((await t.call('PUT', '/events/999', { name: 'x' }, t.admin)).status, 404);
  assert.equal((await t.call('POST', '/events/999/add-seats', { seats: 1 }, t.admin)).status, 404);
  assert.equal((await t.call('POST', '/bookings/999/cancel', {}, user)).status, 404);
});

test('malformed search filters are rejected', async () => {
  for (const q of ['from=nonsense', 'minPrice=abc']) {
    assert.equal((await t.call('GET', `/events/search?${q}`, undefined, user)).status, 400);
  }
});

test('booking history survives event deletion and cannot be cancelled', async () => {
  const { body: event } = await t.call('POST', '/events', concert, t.admin);
  await t.call('POST', `/events/${event.id}/book`, { tickets: 1 }, user);
  await t.call('DELETE', `/events/${event.id}`, undefined, t.admin);
  const [booking] = (await t.call('GET', '/bookings/me', undefined, user)).body;
  assert.equal(booking.eventName, 'Rock Night');
  assert.equal(booking.cancellable, false);
});

test('event codes are case-insensitive duplicates', async () => {
  await t.call('POST', '/events', concert, t.admin);
  assert.equal((await t.call('POST', '/events', { ...concert, code: 'rock1' }, t.admin)).status, 409);
});
