import { useEffect, useState } from 'react';
import { api, money, when } from './api.js';

export default function Bookings({ act, version }) {
  const [bookings, setBookings] = useState(null);
  useEffect(() => { api('/bookings/me').then(setBookings).catch(() => setBookings([])); }, [version]);
  if (!bookings) return <p>Loading bookings…</p>;
  if (!bookings.length) return <p>No bookings yet. Pick an event to book your first ticket.</p>;
  return (
    <ul className="space-y-3">
      {bookings.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4">
          <div>
            <h2 className="text-xl font-extrabold">{b.eventName}</h2>
            <p>Tickets: {b.tickets}, total {money(b.total)}</p>
            <p className="text-sm text-ink/60">Booked {when(b.bookedAt)}, {b.status}</p>
          </div>
          {b.cancellable && <button onClick={() => act(() => api(`/bookings/${b.id}/cancel`, 'POST'), 'Booking cancelled')}>Cancel</button>}
        </li>
      ))}
    </ul>
  );
}
