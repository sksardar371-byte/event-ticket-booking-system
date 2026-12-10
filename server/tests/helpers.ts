import { createApp } from '../src/app.ts';
import { openDb } from '../src/db.ts';
import { createUser } from '../src/auth.ts';

/** Boots the API on a random port with a throwaway database file and a controllable clock. */
export async function setup() {
  const clock = { now: new Date('2030-01-01T00:00:00Z') };
  const db = openDb(`/tmp/tix-${crypto.randomUUID()}.db`);
  const server = createApp(db, () => clock.now).listen(0);
  const base = `http://localhost:${(server.address() as { port: number }).port}/api`;

  const call = async (method: string, path: string, body?: unknown, token?: string) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: (await res.json().catch(() => null)) as any };
  };
  const login = async (email: string) =>
    (await call('POST', '/auth/login', { email, password: 'password123' })).body.token as string;

  createUser(db, 'admin@x.io', 'password123', 'admin');
  const admin = await login('admin@x.io');
  const register = async (email: string) => {
    await call('POST', '/auth/register', { email, password: 'password123' });
    return login(email);
  };
  return { call, admin, register, clock, close: () => server.close() };
}

export const concert = {
  code: 'ROCK1', name: 'Rock Night', venue: 'Gachibowli Stadium', category: 'concert',
  startsAt: '2030-06-01T18:00:00Z', price: 499.5, seats: 10,
};
