import { Router } from 'express';
import { fetchCommits } from '../services/githubService.js';
import { buildAnalysis } from '../services/scoringService.js';
import { generateInsight } from '../services/aiService.js';
import { generateDemoCommits } from '../services/demoData.js';

const router = Router();

/**
 * Normalize commit timestamps to the developer's local timezone before analysis,
 * so a UTC-stored history doesn't produce false "late night" signals.
 * tzOffsetMinutes is what the browser reports via Date.getTimezoneOffset()
 * (minutes to ADD to local to get UTC, i.e. positive west of UTC).
 */
function normalizeTimezone(commits, tzOffsetMinutes) {
  if (!tzOffsetMinutes) return commits;
  return commits.map((c) => {
    const shifted = new Date(new Date(c.date).getTime() - tzOffsetMinutes * 60000);
    return { ...c, date: shifted.toISOString() };
  });
}

/**
 * POST /api/analyze
 * Body: { tzOffsetMinutes?: number }
 * Runs the full pipeline for the logged-in user (or synthetic data in demo mode).
 */
router.post('/analyze', async (req, res, next) => {
  try {
    const user = req.session.user;
    if (!user) return res.status(401).json({ error: 'not_authenticated' });

    const tz = Number(req.body?.tzOffsetMinutes) || 0;

    let login = user.login;
    let commits;

    if (user.demo || !req.session.token) {
      commits = generateDemoCommits();
      login = 'demo-dev';
    } else {
      const result = await fetchCommits(req.session.token);
      login = result.login;
      commits = result.commits;
    }

    commits = normalizeTimezone(commits, tz);

    const analysis = buildAnalysis(commits, { username: login });
    const { insight, aiGenerated } = await generateInsight(analysis);

    res.json({ ...analysis, insight, aiGenerated, demo: Boolean(user.demo) });
  } catch (err) {
    next(err);
  }
});

export default router;
