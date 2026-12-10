import express, { type ErrorRequestHandler } from 'express';
import type { Db } from './db.ts';
import { authRouter, requireUser } from './auth.ts';
import { eventRouter } from './events.ts';
import { HttpError } from './errors.ts';
import { bookingRouter, seatRouter } from './bookings.ts';

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = error instanceof HttpError ? error.status : (error.status ?? 500);
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : error.message });
};

/** Dependencies are injected so tests can control the database and the clock. */
export function createApp(db: Db, now: () => Date = () => new Date()) {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter(db));
  app.use('/api/events', requireUser, eventRouter(db, now));
  app.use('/api/events/:id', requireUser, seatRouter(db, now));
  app.use('/api/bookings', requireUser, bookingRouter(db, now));
  app.use(onError);
  return app;
}
