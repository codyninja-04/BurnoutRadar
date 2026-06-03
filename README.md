# Burnout Radar

> Your GitHub history knows when you're burning out before you do.

Burnout Radar reads 90 days of your commit history and scores **eight behavioral
signals** correlated with developer burnout into a single risk score (0–100),
with a rolling 90-day trend, a per-signal breakdown, a commit-time heatmap, and a
plain-English insight.

This is a portfolio-grade build: real GitHub OAuth, a weighted scoring engine, an
optional GPT-4o insight layer, and a privacy-first architecture (no commit content
is ever stored — analysis runs in memory per request).

> **Honest framing:** GitHub-history wellbeing analytics isn't a brand-new idea
> (there's prior art in research and a few dev-analytics tools). What makes this a
> strong piece is the end-to-end execution: signal design, calibrated baselines,
> trend modeling, and a clean monochrome UI.

---

## Quick start (zero credentials)

The app ships with a **demo mode**. With no GitHub or OpenAI credentials it serves
synthetic-but-realistic data so you can see the entire product working.

```bash
# Backend
cd backend
npm install
cp .env.example .env     # optional — demo mode works without editing it
npm run dev              # http://localhost:3001

# Frontend (new terminal)
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Open http://localhost:5173 and click **Try the live demo**.

Verify the engine without even starting a server:

```bash
cd backend && npm run smoke
```

---

## Going live (real GitHub data)

1. Create an OAuth App at https://github.com/settings/developers
   - Homepage URL: `http://localhost:5173`
   - Authorization callback URL: `http://localhost:3001/auth/callback`
2. Put the Client ID/Secret in `backend/.env` (see `.env.example`).
3. (Optional) add `OPENAI_API_KEY` to enable the GPT-4o insight; without it you
   get a deterministic fallback insight.
4. Restart the backend — it auto-detects credentials and switches to LIVE mode.

The token scope requested is `read:user` + `repo` (read-only). No write access is
ever requested or used.

---

## The eight signals

| # | Signal | Weight | What it measures |
|---|--------|--------|------------------|
| 1 | Late night commits | 20% | % of commits between 11pm–4am |
| 2 | Weekend commits | 15% | % of commits on Sat/Sun |
| 3 | Message sentiment | 15% | frustration-correlated language frequency |
| 4 | Frequency drop | 15% | last week vs 4-week rolling average |
| 5 | Fix-to-feature ratio | 10% | fix-type vs feature-type commits |
| 6 | Burst pattern | 10% | day-to-day volume variability (push/crash) |
| 7 | Session length | 10% | first→last commit span per active day |
| 8 | Repo breadth spike | 5% | sudden jump in simultaneous repos |

Each signal is normalized to 0–100 against calibrated healthy baselines, then the
final score is a weighted sum. Status bands: **0–25 Healthy · 26–50 Watch ·
51–75 At Risk · 76–100 Critical**.

---

## Architecture

```
backend/   Express API
  routes/auth.js        GitHub OAuth (+ demo bypass)
  routes/analyze.js     POST /api/analyze — orchestrates the pipeline
  services/
    githubService.js    fetch commits across repos (paginated, rate-limit aware)
    signalService.js    the 8 signals + normalization
    scoringService.js   weighted score, rolling trend, heatmap
    aiService.js        GPT-4o insight (graceful fallback)
    demoData.js         synthetic "slow burnout" history

frontend/  React + Vite
  components/  ScoreCard, TrendChart (Recharts), SignalBreakdown,
               WeekHeatmap, InsightPanel, GitHubConnect, Navbar
  hooks/useAnalysis.js  auth + analysis state
  lib/api.js            API client (uses Vite dev proxy)
```

## Privacy

No commit content is stored — only first-line messages, timestamps, and repo names
are read, analyzed in memory, and discarded when the request finishes. The OAuth
token lives only in the server-side session and dies when the session ends.

## License

MIT
