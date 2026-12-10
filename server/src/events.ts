import { Router } from 'express';
import type { Db } from './db.ts';
import { HttpError } from './errors.ts';
import { requireAdmin } from './auth.ts';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const positiveInt = (value: unknown, label: string, min = 1): number => {
  if (!Number.isSafeInteger(value) || (value as number) < min) {
    throw new HttpError(400, `${label} must be a whole number of at least ${min}`);
  }
  return value as number;
};

export function findEvent(db: Db, id: unknown) {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(Number(id)) as any;
  if (!event) throw new HttpError(404, 'Event not found');
  return event;
}

const present = ({ priceCents, ...event }: any) => ({ ...event, price: priceCents / 100 });

/** Validates a complete event and converts it to column values. */
function toColumns(input: any) {
  const text = (key: string) => {
    const value = input[key];
    if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `${key} is required`);
    return value.trim();
  };
  const category = text('category');
  if (!CATEGORIES.includes(category)) throw new HttpError(400, `category must be one of ${CATEGORIES}`);
  const date = new Date(text('startsAt'));
  if (Number.isNaN(date.getTime())) throw new HttpError(400, 'startsAt must be a valid date and time');
  if (!Number.isFinite(input.price) || input.price < 0) throw new HttpError(400, 'price must be 0 or more');
  return [text('code').toUpperCase(), text('name'), text('venue'), category, date.toISOString(),
    Math.round(input.price * 100), positiveInt(input.seats, 'seats', 0)];
}

export function eventRouter(db: Db, now: () => Date) {
  const save = (input: any, id?: number) => {
    const values = toColumns(input);
    if (db.prepare('SELECT 1 FROM events WHERE code = ? AND id != ?').get(values[0], id ?? 0)) {
      throw new HttpError(409, `Event code ${values[0]} already exists`);
    }
    const columns = 'code, name, venue, category, startsAt, priceCents, seats';
    const row = id
      ? db.prepare(`UPDATE events SET (${columns}) = (?,?,?,?,?,?,?) WHERE id = ? RETURNING *`).get(...values, id)
      : db.prepare(`INSERT INTO events (${columns}) VALUES (?,?,?,?,?,?,?) RETURNING *`).get(...values);
    return present(row);
  };

  /** Upcoming events matching the optional filters. */
  const search = (query: Record<string, unknown>) => {
    const where = ['startsAt > ?'];
    const args: (string | number)[] = [now().toISOString()];
    const add = (key: string, clause: string, parse: (v: string) => string | number) => {
      if (!query[key]) return;
      const value = parse(String(query[key]));
      if (Number.isNaN(value)) throw new HttpError(400, `Invalid ${key}`);
      where.push(clause);
      args.push(value);
    };
    const date = (suffix: string) => (v: string) => {
      const d = new Date(v.length === 10 ? v + suffix : v);
      return Number.isNaN(d.getTime()) ? NaN : d.toISOString();
    };
    add('name', 'instr(lower(name), lower(?)) > 0', String);
    add('venue', 'instr(lower(venue), lower(?)) > 0', String);
    add('category', 'category = ?', String);
    add('from', 'startsAt >= ?', date('T00:00:00Z'));
    add('to', 'startsAt <= ?', date('T23:59:59.999Z'));
    add('minPrice', 'priceCents >= ?', (v) => Number(v) * 100);
    add('maxPrice', 'priceCents <= ?', (v) => Number(v) * 100);
    return db.prepare(`SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY startsAt`).all(...args).map(present);
  };

  return Router()
    .get('/', (_req, res) => { res.json(search({})); })
    .get('/search', (req, res) => { res.json(search(req.query)); })
    .post('/', requireAdmin, (req, res) => { res.status(201).json(save(req.body ?? {})); })
    .put('/:id', requireAdmin, (req, res) => {
      const current = present(findEvent(db, req.params.id));
      res.json(save({ ...current, ...req.body }, current.id));
    })
    .delete('/:id', requireAdmin, (req, res) => {
      db.prepare('DELETE FROM events WHERE id = ?').run(findEvent(db, req.params.id).id);
      res.status(204).end();
    });
}
