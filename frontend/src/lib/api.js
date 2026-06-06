/**
 * Thin API client. Relies on the Vite dev proxy (vite.config.js) so /api and
 * /auth are same-origin in development and cookies just work.
 */

const json = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || `Request failed (${res.status})`);
  return data;
};

export const api = {
  health: () => fetch('/api/health', { credentials: 'include' }).then(json),

  me: () =>
    fetch('/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { authenticated: false }))
      .catch(() => ({ authenticated: false })),

  connectUrl: () => '/auth/github',

  logout: () => fetch('/auth/logout', { method: 'POST', credentials: 'include' }).then(json),

  analyze: () =>
    fetch('/api/analyze', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tzOffsetMinutes: new Date().getTimezoneOffset() }),
    }).then(json),
};
