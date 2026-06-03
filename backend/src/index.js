import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';

import authRouter from './routes/auth.js';
import analyzeRouter from './routes/analyze.js';

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

export const DEMO_MODE = !process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET;

app.use(express.json());
app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_insecure_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // set true behind HTTPS in production
      maxAge: 1000 * 60 * 60 * 6, // 6h
    },
  })
);

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    demoMode: DEMO_MODE,
    aiEnabled: Boolean(process.env.OPENAI_API_KEY),
    authenticated: Boolean(req.session?.user),
  });
});

app.use('/auth', authRouter);
app.use('/api', analyzeRouter);

app.use((err, req, res, next) => {
  console.error('[unhandled]', err);
  res.status(500).json({ error: 'internal_error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`\n  Burnout Radar API → http://localhost:${PORT}`);
  console.log(`  Mode: ${DEMO_MODE ? 'DEMO (synthetic data, no GitHub creds)' : 'LIVE (GitHub OAuth)'}`);
  console.log(`  AI insight: ${process.env.OPENAI_API_KEY ? 'enabled' : 'disabled (no OPENAI_API_KEY)'}\n`);
});
