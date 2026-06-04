/**
 * scoringService — combines the 8 signals into a single weighted risk score,
 * builds a week-over-week trend line, and a commit-time heatmap.
 */

import { computeSignals, groupByWeek } from './signalService.js';

export function statusFor(score) {
  if (score <= 25) return 'healthy';
  if (score <= 50) return 'watch';
  if (score <= 75) return 'at-risk';
  return 'critical';
}

function weightedScore(signals) {
  const sum = signals.reduce((acc, s) => acc + s.score * s.weight, 0);
  return Math.round(sum);
}

/**
 * Build a trailing trend: for each ISO week in the window, score the commits
 * from that week plus the preceding 3 weeks (a 4-week rolling window) so the
 * line is smooth rather than spiky.
 */
function weeklyTrend(commits) {
  const byWeek = [...groupByWeek(commits).entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const weeks = byWeek.map(([k]) => k);
  const points = [];

  for (let i = 0; i < weeks.length; i++) {
    const windowWeeks = weeks.slice(Math.max(0, i - 3), i + 1);
    const windowCommits = byWeek
      .filter(([k]) => windowWeeks.includes(k))
      .flatMap(([, cs]) => cs);
    const signals = computeSignals(windowCommits);
    const startDate = startOfWeekDate(byWeek[i][1]);
    points.push({ week: startDate, score: weightedScore(signals) });
  }
  return points;
}

function startOfWeekDate(commitsInWeek) {
  const earliest = commitsInWeek.reduce(
    (min, c) => (new Date(c.date) < new Date(min) ? c.date : min),
    commitsInWeek[0].date
  );
  return new Date(earliest).toISOString().slice(0, 10);
}

function trendDirection(points) {
  if (points.length < 2) return 'stable';
  const recent = points.slice(-3).reduce((a, p) => a + p.score, 0) / Math.min(3, points.length);
  const earlier = points.slice(0, 3).reduce((a, p) => a + p.score, 0) / Math.min(3, points.length);
  const delta = recent - earlier;
  if (delta > 6) return 'worsening';
  if (delta < -6) return 'improving';
  return 'stable';
}

/** 7 (day) x 24 (hour) commit density grid. */
function buildHeatmap(commits) {
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const c of commits) {
    const d = new Date(c.date);
    grid[d.getDay()][d.getHours()]++;
  }
  const max = Math.max(1, ...grid.flat());
  return { max, grid };
}

export function buildAnalysis(commits, meta = {}) {
  const signals = computeSignals(commits);
  const score = weightedScore(signals);
  const trend = weeklyTrend(commits);
  const direction = trendDirection(trend);

  const dataConfidence =
    commits.length === 0
      ? 'none'
      : spanDays(commits) < 14
      ? 'low'
      : 'ok';

  return {
    username: meta.username || 'unknown',
    analyzedDays: 90,
    totalCommits: commits.length,
    score,
    status: statusFor(score),
    trend: direction,
    dataConfidence,
    weeklyScores: trend,
    signals: signals
      .slice()
      .sort((a, b) => b.score * b.weight - a.score * a.weight)
      .map(({ raw, weight, ...rest }) => ({ ...rest, weightPct: Math.round(weight * 100) })),
    heatmap: buildHeatmap(commits),
  };
}

function spanDays(commits) {
  if (commits.length < 2) return commits.length;
  const times = commits.map((c) => new Date(c.date).getTime());
  return (Math.max(...times) - Math.min(...times)) / 86400000;
}
