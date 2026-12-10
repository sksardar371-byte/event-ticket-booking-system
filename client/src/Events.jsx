import { useCallback, useEffect, useState } from 'react';
import { api, fields, money, when } from './api.js';
import EventForm from './EventForm.jsx';

/** One event drawn as a ticket: details on the left, tear-off stub on the right. */
function Ticket({ event, isAdmin, act, onEdit }) {
  const closed = event.seats === 0 ? 'Sold out' : new Date(event.startsAt) <= new Date() ? 'Started' : '';
  const send = (path) => (e) => {
    const data = fields(e);
    const key = path === 'book' ? 'tickets' : 'seats';
    act(() => api(`/events/${event.id}/${path}`, 'POST', { [key]: Number(data[key]) }),
      path === 'book' ? `Booked ${data[key]} for ${event.name}` : 'Seats added');
  };
  return (
    <article className="flex flex-col rounded-xl bg-white sm:flex-row">
      <div className="flex-1 p-5">
        <h2 className="text-2xl font-extrabold break-words">{event.name}</h2>
        <p>{event.venue}</p>
        <p>{when(event.startsAt)}</p>
        <p className="text-sm text-ink/60">{event.category}, code {event.code}</p>
        {isAdmin && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={onEdit}>Edit</button>
            <button onClick={() => window.confirm(`Delete ${event.name}?`) && act(() => api(`/events/${event.id}`, 'DELETE'), 'Event deleted')}>Delete</button>
            <form onSubmit={send('add-seats')} className="flex gap-2">
              <input name="seats" type="number" min="1" required aria-label="Seats to add" className="!w-24" /><button>Add seats</button>
            </form>
          </div>
        )}
      </div>
      <div className="space-y-2 rounded-b-xl border-t-4 border-dashed border-paper bg-marigold p-5 sm:w-48 sm:rounded-r-xl sm:rounded-bl-none sm:border-t-0 sm:border-l-4">
        <p className="text-2xl font-extrabold">{money(event.price)}</p>
        <p>{event.seats} seats left</p>
        <form onSubmit={send('book')} className="flex gap-2">
          <input name="tickets" type="number" min="1" max={event.seats} defaultValue="1" required disabled={!!closed} aria-label="Tickets" />
          <button disabled={!!closed}>{closed || 'Book'}</button>
        </form>
      </div>
    </article>
  );
}

export default function Events({ isAdmin, act, version }) {
  const [events, setEvents] = useState(null);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const load = useCallback(() => api(query ? `/events/search?${query}` : '/events').then(setEvents), [query]);
  useEffect(() => { load().catch(() => setEvents([])); }, [load, version]);

  const search = (e) => setQuery(new URLSearchParams(Object.entries(fields(e)).filter(([, v]) => v)).toString());
  const save = async (data) => {
    const ok = await act(() => api(editing.id ? `/events/${editing.id}` : '/events', editing.id ? 'PUT' : 'POST', data), 'Event saved');
    if (ok) setEditing(null);
  };
  return (
    <section className="space-y-4">
      <form onSubmit={search} onReset={() => setQuery('')} className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <input name="name" placeholder="Event name" aria-label="Event name" />
        <input name="venue" placeholder="Venue" aria-label="Venue" />
        <select name="category" aria-label="Category"><option value="">All categories</option>
          {['concert', 'conference', 'sports', 'theatre'].map((c) => <option key={c}>{c}</option>)}</select>
        <input name="minPrice" type="number" min="0" placeholder="Min price" aria-label="Min price" />
        <input name="maxPrice" type="number" min="0" placeholder="Max price" aria-label="Max price" />
        <label className="text-sm">From<input name="from" type="date" /></label>
        <label className="text-sm">To<input name="to" type="date" /></label>
        <div className="flex items-end gap-2"><button>Search</button><button type="reset">Clear</button></div>
      </form>
      {isAdmin && !editing && <button onClick={() => setEditing({})}>Add event</button>}
      {editing && <EventForm key={editing.id ?? 'new'} event={editing} onSave={save} onClose={() => setEditing(null)} />}
      {!events ? <p>Loading events…</p> : events.length === 0 ? <p>No upcoming events match. Clear the search to see all.</p>
        : events.map((e) => <Ticket key={e.id} event={e} isAdmin={isAdmin} act={act} onEdit={() => { setEditing(e); scrollTo(0, 0); }} />)}
    </section>
  );
}
