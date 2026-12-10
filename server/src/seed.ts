import { openDb } from './db.ts';
import { createUser } from './auth.ts';

// Creates the first admin; public registration can only create normal users.
createUser(openDb(process.env.DB_FILE ?? 'tickets.db'), process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'admin');
console.log('Admin created');
