import { Router } from 'express';
import crypto from 'crypto';

const router = Router();

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const CALLBACK_URL = process.env.GITHUB_CALLBACK_URL || 'http://localhost:3001/auth/callback';
const SCOPES = ['read:user', 'repo']; // repo is read-only; we never request write

const DEMO_MODE = !CLIENT_ID || !CLIENT_SECRET;

/**
 * GET /auth/github
 * Kicks off the OAuth dance. In demo mode there is no real GitHub app, so we
 * mark the session as a demo user and bounce straight back to the frontend.
 */
router.get('/github', (req, res) => {
  if (DEMO_MODE) {
    req.session.user = { login: 'demo-dev', demo: true };
    req.session.token = null;
    return res.redirect(`${FRONTEND_URL}/?connected=demo`);
  }

  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: CALLBACK_URL,
    scope: SCOPES.join(' '),
    state,
    allow_signup: 'false',
  });

  res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

/**
 * GET /auth/callback
 * GitHub redirects here with ?code & ?state. We exchange the code for a token,
 * stash it server-side in the session, then send the user back to the frontend.
 */
router.get('/callback', async (req, res) => {
  const { code, state } = req.query;

  if (!code) {
    return res.redirect(`${FRONTEND_URL}/?error=missing_code`);
  }
  if (!state || state !== req.session.oauthState) {
    return res.redirect(`${FRONTEND_URL}/?error=bad_state`);
  }
  delete req.session.oauthState;

  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
        redirect_uri: CALLBACK_URL,
      }),
    });
    const tokenJson = await tokenRes.json();
    if (!tokenJson.access_token) {
      return res.redirect(`${FRONTEND_URL}/?error=token_exchange_failed`);
    }

    const token = tokenJson.access_token;

    const userRes = await fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'burnout-radar' },
    });
    const user = await userRes.json();

    req.session.token = token;
    req.session.user = { login: user.login, avatar: user.avatar_url, name: user.name, demo: false };

    res.redirect(`${FRONTEND_URL}/?connected=1`);
  } catch (err) {
    console.error('[auth/callback]', err);
    res.redirect(`${FRONTEND_URL}/?error=oauth_failed`);
  }
});

/** GET /auth/me — who is logged in (used by the frontend on load). */
router.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ authenticated: false });
  res.json({ authenticated: true, user: req.session.user, demo: Boolean(req.session.user.demo) });
});

/** POST /auth/logout — clear the session and the stored token. */
router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

export default router;
