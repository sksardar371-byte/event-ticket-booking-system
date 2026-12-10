import { Router, type RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Db } from './db.ts';
import { HttpError } from './errors.ts';

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
};
const hashPassword = (password: string, salt = randomBytes(16).toString('hex')) =>
  `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;

export function createUser(db: Db, email: unknown, password: unknown, role = 'user') {
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Enter a valid email');
  if (typeof password !== 'string' || password.length < 8) throw new HttpError(400, 'Password needs 8+ characters');
  const address = email.toLowerCase();
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(address)) throw new HttpError(409, 'Email already registered');
  db.prepare('INSERT INTO users (email, hash, role) VALUES (?, ?, ?)').run(address, hashPassword(password), role);
}

export function authRouter(db: Db) {
  return Router()
    .post('/register', (req, res) => {
      createUser(db, req.body?.email, req.body?.password); // role is never taken from the client
      res.status(201).json({ message: 'Registered' });
    })
    .post('/login', (req, res) => {
      const { email, password } = req.body ?? {};
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase()) as any;
      const ok = user && timingSafeEqual(
        Buffer.from(user.hash), Buffer.from(hashPassword(String(password), user.hash.split(':')[0])));
      if (!ok) throw new HttpError(401, 'Wrong email or password');
      const token = jwt.sign({ id: user.id, role: user.role }, secret(), { expiresIn: '8h' });
      res.json({ token, role: user.role });
    });
}

export const requireUser: RequestHandler = (req, res, next) => {
  try {
    res.locals.user = jwt.verify(req.headers.authorization?.replace('Bearer ', '') ?? '', secret());
  } catch {
    throw new HttpError(401, 'Please log in');
  }
  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== 'admin') throw new HttpError(403, 'Admins only');
  next();
};
