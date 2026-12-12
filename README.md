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

## API
All routes except auth need `Authorization: Bearer <token>`.

| Method and path | Who | Purpose |
|---|---|---|
| `POST /api/auth/register`, `/login` | public | Create an account, get a token |
| `GET /api/events` | user | Upcoming events |
| `GET /api/events/search` | user | Filters: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST /api/events`, `PUT`/`DELETE /api/events/:id` | admin | Manage events (codes are unique) |
| `POST /api/events/:id/book` | user | Body `{ "tickets": 2 }` |
| `POST /api/events/:id/add-seats` | admin | Body `{ "seats": 50 }` |
| `GET /api/bookings/me` | user | Your bookings |
| `POST /api/bookings/:id/cancel` | owner | Cancel before the event starts |

Errors return `{ "error": "message" }` with 400, 401, 403, 404 or 409.

## Design notes
- Booking and cancelling run in a transaction, so seats and bookings stay consistent.
- Money is stored as integer paise to avoid rounding errors.
- Registration only creates normal users; admins come from the seed script.
- Deleting an event keeps its booking history.

## Tests
`cd server && npm test`. Results and coverage are in [TEST_REPORT.txt](TEST_REPORT.txt). The frontend has no automated tests yet; it was checked by running the full user and admin flow in a headless browser.

## Screenshots
| Login | Events and search |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Events](docs/screenshots/02-events.png) |

| Search results | My Bookings |
|---|---|
| ![Search](docs/screenshots/03-search.png) | ![Bookings](docs/screenshots/04-my-bookings.png) |

| Admin: add or edit events | Mobile |
|---|---|
| ![Admin](docs/screenshots/05-admin.png) | ![Mobile](docs/screenshots/06-mobile-login.png) |

The screenshots were taken from the running app with a headless browser. The custom font could not load in that sandbox, so they show the fallback font.

## My AI Usage
- **Tool:** Claude (Anthropic).
- **How:** Claude generated the initial backend tests and code, the React client and this README from the assignment brief. Tests were committed before the code they cover (see the red and green commits), and a refactor commit follows. Claude also drove a headless browser to capture the screenshots.
- **My review and changes:** _To be written by me._
- **Reflection:** _To be written by me._

The unedited chat history belongs in [prompts/](prompts/).
