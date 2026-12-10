import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, concert } from './helpers.ts';

let t: Awaited<ReturnType<typeof setup>>;
let user: string;
let id: number;
beforeEach(async () => {
  t = await setup();
  user = await t.register('u@x.io');
  id = (await t.call('POST', '/events', concert, t.admin)).body.id;
});
afterEach(() => t.close());

const book = (tickets: unknown, token = user) => t.call('POST', `/events/${id}/book`, { tickets }, token);
const seats = async () => (await t.call('GET', '/events', undefined, user)).body[0].seats;
const cancel = (bookingId: number, token = user) => t.call('POST', `/bookings/${bookingId}/cancel`, {}, token);

test('booking stores the total at the current price and reduces seats', async () => {
  const { status, body } = await book(2);
  assert.equal(status, 201);
  assert.equal(body.total, 999);
  assert.equal(body.status, 'confirmed');
  assert.equal(body.bookedAt, '2030-01-01T00:00:00.000Z');
  assert.equal(await seats(), 8);
  await t.call('PUT', `/events/${id}`, { price: 1 }, t.admin);
  assert.equal((await t.call('GET', '/bookings/me', undefined, user)).body[0].total, 999);
});

test('invalid ticket counts are rejected and seats do not change', async () => {
  for (const bad of [0, -1, 1.5, '2', null, 11]) assert.equal((await book(bad)).status, 400);
  assert.equal(await seats(), 10);
});

test('started events cannot be booked or cancelled', async () => {
  const { body } = await book(1);
  t.clock.now = new Date(concert.startsAt);
  assert.equal((await book(1)).status, 400);
  assert.equal((await cancel(body.id)).status, 400);
});

test('only the owner cancels, only once, and seats return', async () => {
  const { body } = await book(3);
  assert.equal((await cancel(body.id, await t.register('v@x.io'))).status, 403);
  assert.equal((await cancel(body.id)).body.status, 'cancelled');
  assert.equal((await cancel(body.id)).status, 409);
  assert.equal(await seats(), 10);
});

test('only admins add seats, in positive whole numbers', async () => {
  const add = (n: unknown, token: string) => t.call('POST', `/events/${id}/add-seats`, { seats: n }, token);
  assert.equal((await add(5, user)).status, 403);
  assert.equal((await add(0, t.admin)).status, 400);
  assert.equal((await add(50, t.admin)).body.seats, 60);
});
