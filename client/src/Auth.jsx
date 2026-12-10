import { useState } from 'react';
import { api, fields } from './api.js';

export default function Auth({ onLogin }) {
  const [isNew, setNew] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    const data = fields(e);
    try {
      if (isNew) await api('/auth/register', 'POST', data);
      onLogin(await api('/auth/login', 'POST', data));
    } catch (err) { setError(err.message); }
  };
  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-3 rounded-xl bg-white p-6">
      <h1 className="text-3xl font-extrabold">{isNew ? 'Create your account' : 'Log in to book'}</h1>
      <input name="email" type="email" placeholder="Email" aria-label="Email" required />
      <input name="password" type="password" placeholder="Password (8+ characters)" aria-label="Password" minLength={8} required />
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="w-full">{isNew ? 'Register' : 'Log in'}</button>
      <p><a href="#" onClick={(e) => { e.preventDefault(); setNew(!isNew); setError(''); }} className="underline">
        {isNew ? 'I already have an account' : 'Create an account'}</a></p>
    </form>
  );
}
