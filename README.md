# Stub: Event Ticket Booking System

Users register, search upcoming events, book tickets and cancel bookings. Admins manage events and seats.

**Stack:** Node 22, TypeScript, Express, SQLite (`node:sqlite`), JWT, React, Tailwind, Vite.

## Run locally
Needs Node 22.13 or newer.

```bash
# Terminal 1: API on :3000
cd server && npm install
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=change-me-123 npm run seed   # once
JWT_SECRET=use-a-long-random-string npm start

# Terminal 2: web app on :5173
cd client && npm install && npm run dev
```
On PowerShell, set variables with `$env:JWT_SECRET="..."` before running the command. `npm test` assumes a Unix shell (use Git Bash or WSL on Windows).

## Design notes
- Booking and cancelling run in a transaction, so seats and bookings stay consistent.
- Money is stored as integer paise to avoid rounding errors.
- Registration only creates normal users; admins come from the seed script.
- Deleting an event keeps its booking history.

## Tests
`cd server && npm test`. Results and coverage are in [TEST_REPORT.txt](TEST_REPORT.txt). The frontend has no automated tests yet.

## Screenshots
_To be added._

## My AI Usage
- **Tool:** Claude (Anthropic).
- **How:** Claude generated the initial backend tests and code, the React client and this README from the assignment brief. Tests were committed before the backend code.
- **My review and changes:** _To be written by me._
- **Reflection:** _To be written by me._

The unedited chat history belongs in [prompts/](prompts/).
