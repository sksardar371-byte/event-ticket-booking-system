import { fields } from './api.js';

const toLocal = (iso) => iso && new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

/** Admin form used both to add and to edit an event. */
export default function EventForm({ event = {}, onSave, onClose }) {
  const input = (name, label, props) => (
    <label className="text-sm">{label}<input name={name} defaultValue={event[name]} required {...props} /></label>
  );
  const submit = (e) => {
    const data = fields(e);
    onSave({ ...data, price: Number(data.price), seats: Number(data.seats), startsAt: new Date(data.startsAt).toISOString() });
  };
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl bg-white p-4 sm:grid-cols-2">
      {input('code', 'Event code')}{input('name', 'Name')}{input('venue', 'Venue')}
      <label className="text-sm">Category<select name="category" defaultValue={event.category}>
        {['concert', 'conference', 'sports', 'theatre'].map((c) => <option key={c}>{c}</option>)}</select></label>
      {input('startsAt', 'Date and time', { type: 'datetime-local', defaultValue: toLocal(event.startsAt) })}
      {input('price', 'Ticket price (₹)', { type: 'number', min: 0, step: '0.01' })}
      {input('seats', 'Seats available', { type: 'number', min: 0 })}
      <div className="flex items-end gap-2"><button>Save event</button><button type="button" onClick={onClose}>Close</button></div>
    </form>
  );
}
