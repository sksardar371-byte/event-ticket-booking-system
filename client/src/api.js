/** Calls the API with the stored token and throws the server's error message. */
export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json();
  if (res.status === 401 && token) { localStorage.clear(); location.reload(); }
  if (!res.ok) throw new Error(data.error);
  return data;
}
export const money = (n) => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
export const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
/** Reads a submitted form into a plain object. */
export const fields = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
