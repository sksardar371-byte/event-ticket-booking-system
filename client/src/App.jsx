import { useState } from 'react';
import Auth from './Auth.jsx';
import Events from './Events.jsx';
import Bookings from './Bookings.jsx';

export default function App() {
  const [role, setRole] = useState(localStorage.getItem('role'));
  const [page, setPage] = useState('events');
  const [notice, setNotice] = useState('');
  const [version, setVersion] = useState(0); // bumping this reloads the current list

  const login = (session) => {
    localStorage.setItem('token', session.token);
    localStorage.setItem('role', session.role);
    setRole(session.role);
  };
  const act = async (task, success) => {
    try { await task(); setNotice(success); return true; }
    catch (err) { setNotice(err.message); return false; }
    finally { setVersion((v) => v + 1); }
  };
  if (!role) return <main className="p-4"><Auth onLogin={login} /></main>;
  return (
    <>
      <header className="flex flex-wrap items-center gap-2 bg-ink p-4 text-white">
        <strong className="mr-auto text-3xl font-extrabold">Stub</strong>
        {[['events', 'Events'], ['bookings', 'My Bookings']].map(([id, label]) => (
          <button key={id} aria-current={page === id} onClick={() => { setPage(id); setNotice(''); }}
            className={page === id ? '!bg-marigold !text-ink' : ''}>{label}</button>
        ))}
        <button onClick={() => { localStorage.clear(); setRole(null); setPage('events'); setNotice(''); }}>Log out</button>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 p-4">
        <p role="status" className="min-h-6 font-semibold">{notice}</p>
        {page === 'events' ? <Events isAdmin={role === 'admin'} act={act} version={version} />
          : <Bookings act={act} version={version} />}
      </main>
    </>
  );
}
