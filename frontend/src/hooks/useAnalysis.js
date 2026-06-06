import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

/**
 * Owns auth state + analysis fetching. Components stay dumb; this hook is the
 * single source of truth for "are we connected" and "what's the analysis".
 */
export function useAnalysis() {
  const [auth, setAuth] = useState({ loading: true, authenticated: false, user: null, demo: false });
  const [health, setHealth] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [error, setError] = useState(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => {});
    api.me().then((me) =>
      setAuth({
        loading: false,
        authenticated: Boolean(me.authenticated),
        user: me.user || null,
        demo: Boolean(me.demo),
      })
    );
  }, []);

  const run = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const data = await api.analyze();
      setAnalysis(data);
      setStatus('done');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    setAuth({ loading: false, authenticated: false, user: null, demo: false });
    setAnalysis(null);
    setStatus('idle');
  }, []);

  return { auth, health, analysis, status, error, run, logout };
}
