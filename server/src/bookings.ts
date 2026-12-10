import { Router } from 'express';
import type { Db } from './db.ts';
import { HttpError } from './errors.ts';
import { requireAdmin } from './auth.ts';
import { findEvent, positiveInt } from './events.ts';

const present = ({ totalCents, ...booking }: any) => ({ ...booking, total: totalCents / 100 });

/** Runs work atomically so seat counts and bookings never disagree. */
function transaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Routes under /events/:id that change seat counts. */
export function seatRouter(db: Db, now: () => Date) {
  return Router({ mergeParams: true })
    .post('/book', (req, res) => {
      const tickets = positiveInt(req.body?.tickets, 'tickets');
      const booking = transaction(db, () => {
        const event = findEvent(db, (req.params as any).id);
        if (event.startsAt <= now().toISOString()) throw new HttpError(400, 'This event has already started');
        if (tickets > event.seats) throw new HttpError(400, `Only ${event.seats} seats available`);
        db.prepare('UPDATE events SET seats = seats - ? WHERE id = ?').run(tickets, event.id);
        return db.prepare(`INSERT INTO bookings (userId, eventId, eventName, tickets, totalCents, bookedAt, status)
          VALUES (?,?,?,?,?,?,'confirmed') RETURNING *`).get(res.locals.user.id, event.id, event.name,
          tickets, event.priceCents * tickets, now().toISOString());
      });
      res.status(201).json(present(booking));
    })
    .post('/add-seats', requireAdmin, (req, res) => {
      const seats = positiveInt(req.body?.seats, 'seats');
      const event = findEvent(db, (req.params as any).id);
      db.prepare('UPDATE events SET seats = seats + ? WHERE id = ?').run(seats, event.id);
      res.json({ id: event.id, seats: event.seats + seats });
    });
}

export function bookingRouter(db: Db, now: () => Date) {
  return Router()
    .get('/me', (_req, res) => {
      const rows = db.prepare(`SELECT b.*, e.startsAt FROM bookings b LEFT JOIN events e ON e.id = b.eventId
        WHERE userId = ? ORDER BY b.id DESC`).all(res.locals.user.id) as any[];
      res.json(rows.map((row) => ({
        ...present(row),
        cancellable: row.status === 'confirmed' && row.startsAt > now().toISOString(),
      })));
    })
    .post('/:id/cancel', (req, res) => {
      const booking = transaction(db, () => {
        const found = db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(req.params.id)) as any;
        if (!found) throw new HttpError(404, 'Booking not found');
        if (found.userId !== res.locals.user.id) throw new HttpError(403, 'This is not your booking');
        if (found.status === 'cancelled') throw new HttpError(409, 'Booking is already cancelled');
        if (findEvent(db, found.eventId).startsAt <= now().toISOString()) {
          throw new HttpError(400, 'This event has already started');
        }
        db.prepare('UPDATE events SET seats = seats + ? WHERE id = ?').run(found.tickets, found.eventId);
        return db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? RETURNING *").get(found.id);
      });
      res.json(present(booking));
    });
}
