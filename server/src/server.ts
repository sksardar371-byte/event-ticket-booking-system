import { createApp } from './app.ts';
import { openDb } from './db.ts';

if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET before starting the server');
const port = Number(process.env.PORT ?? 3000);
createApp(openDb(process.env.DB_FILE ?? 'tickets.db')).listen(port, () => console.log(`API on :${port}`));
