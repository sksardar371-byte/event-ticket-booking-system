import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, concert } from './helpers.ts';

let t: Awaited<ReturnType<typeof setup>>;
let user: string;
beforeEach(async () => { t = await setup(); user = await t.register('u@x.io'); });
afterEach(() => t.close());

test('register rejects duplicates and weak input; login rejects bad password', async () => {
  const dup = await t.call('POST', '/auth/register', { email: 'u@x.io', password: 'password123' });
  assert.equal(dup.status, 409);
  assert.equal((await t.call('POST', '/auth/register', { email: 'bad', password: '1' })).status, 400);
  assert.equal((await t.call('POST', '/auth/login', { email: 'u@x.io', password: 'nope' })).status, 401);
});

test('events need a token, and writes need an admin', async () => {
  assert.equal((await t.call('GET', '/events')).status, 401);
  assert.equal((await t.call('POST', '/events', concert, user)).status, 403);
});

test('admin creates, updates and deletes; codes stay unique', async () => {
  const { body, status } = await t.call('POST', '/events', concert, t.admin);
  assert.equal(status, 201);
  assert.equal((await t.call('POST', '/events', concert, t.admin)).status, 409);
  const other = await t.call('POST', '/events', { ...concert, code: 'B2' }, t.admin);
  assert.equal((await t.call('PUT', `/events/${other.body.id}`, { code: 'ROCK1' }, t.admin)).status, 409);
  const updated = await t.call('PUT', `/events/${body.id}`, { name: 'Jazz' }, t.admin);
  assert.equal(updated.body.name, 'Jazz');
  assert.equal((await t.call('DELETE', `/events/${body.id}`, undefined, t.admin)).status, 204);
  assert.equal((await t.call('DELETE', `/events/${body.id}`, undefined, t.admin)).status, 404);
});

test('invalid events are rejected', async () => {
  for (const bad of [{ price: -1 }, { seats: 1.5 }, { name: ' ' }, { startsAt: 'soon' }, { category: 'x' }]) {
    assert.equal((await t.call('POST', '/events', { ...concert, ...bad }, t.admin)).status, 400);
  }
});

test('lists upcoming events and searches them', async () => {
  await t.call('POST', '/events', concert, t.admin);
  await t.call('POST', '/events', { ...concert, code: 'OLD', startsAt: '2029-01-01T00:00:00Z' }, t.admin);
  assert.equal((await t.call('GET', '/events', undefined, user)).body.length, 1);
  const count = async (q: string) => (await t.call('GET', `/events/search?${q}`, undefined, user)).body.length;
  assert.equal(await count('name=rock&venue=gachi&category=concert'), 1);
  assert.equal(await count('from=2030-06-01&to=2030-06-01&minPrice=499&maxPrice=500'), 1);
  assert.equal(await count('maxPrice=100'), 0);
  assert.equal(await count('name=%25'), 0);
});
