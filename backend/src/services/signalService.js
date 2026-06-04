/**
 * signalService — turns a list of commits into the 8 burnout signals.
 *
 * Each signal returns a normalized 0–100 score (higher = more burnout risk),
 * plus a human-readable detail + baseline so the UI can explain itself.
 *
 * A commit is: { sha, message, date (ISO), repo }
 * Timestamps are assumed already normalized to the developer's local timezone
 * (the route normalizes via an offset before calling in).
 */

const NEGATIVE_WORDS = [
  'fix', 'hotfix', 'broken', 'ugh', 'finally', 'revert', 'temp',
  'hack', 'please', 'again', 'crash', 'urgent', 'wtf', 'argh',
];
const FIX_WORDS = ['fix', 'bug', 'patch', 'revert', 'repair', 'hotfix', 'crash'];
const FEATURE_WORDS = ['add', 'implement', 'create', 'build', 'feature', 'introduce', 'support', 'refactor', 'write'];

const LATE_HOURS = new Set([23, 0, 1, 2, 3]);

/** Linear ramp: <=good → 0..25, between good/bad → 25..100, >=bad → 100. */
function ramp(value, good, bad) {
  if (!isFinite(value)) return 0;
  if (value <= good) return Math.max(0, Math.min(25, (value / good) * 25 || 0));
  if (value >= bad) return 100;
  return 25 + ((value - good) / (bad - good)) * 75;
}

function hourOf(c) {
  return new Date(c.date).getHours();
}
function dayKey(c) {
  return new Date(c.date).toISOString().slice(0, 10);
}
function isWeekend(c) {
  const d = new Date(c.date).getDay();
  return d === 0 || d === 6;
}

function groupByDay(commits) {
  const map = new Map();
  for (const c of commits) {
    const k = dayKey(c);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(c);
  }
  return map;
}

/** ISO-week-ish bucket key: YYYY + week number based on days since epoch. */
function weekKey(date) {
  const d = new Date(date);
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

function groupByWeek(commits) {
  const map = new Map();
  for (const c of commits) {
    const k = weekKey(c.date);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(c);
  }
  return map;
}

// ---------------------------------------------------------------------------
// Individual signals. Each returns { score, raw, detail, baseline }.
// ---------------------------------------------------------------------------

function lateNightRate(commits) {
  if (!commits.length) return { score: 0, raw: 0, detail: 'No commits.', baseline: 'Healthy baseline is under 5%' };
  const late = commits.filter((c) => LATE_HOURS.has(hourOf(c))).length;
  const rate = late / commits.length;
  return {
    score: ramp(rate, 0.05, 0.3),
    raw: rate,
    detail: `${pct(rate)} of commits were pushed between 11pm and 4am`,
    baseline: 'Healthy baseline is under 5%',
  };
}

function weekendRate(commits) {
  if (!commits.length) return { score: 0, raw: 0, detail: 'No commits.', baseline: 'Healthy baseline is under 10%' };
  const wknd = commits.filter(isWeekend).length;
  const rate = wknd / commits.length;
  return {
    score: ramp(rate, 0.1, 0.4),
    raw: rate,
    detail: `${pct(rate)} of commits landed on Saturday or Sunday`,
    baseline: 'Healthy baseline is under 10%',
  };
}

function sentiment(commits) {
  if (!commits.length) return { score: 0, raw: 0, detail: 'No commits.', baseline: 'Healthy baseline is under 10% negative' };
  let neg = 0;
  for (const c of commits) {
    const m = c.message.toLowerCase();
    if (NEGATIVE_WORDS.some((w) => m.includes(w))) neg++;
  }
  const rate = neg / commits.length;
  return {
    score: ramp(rate, 0.1, 0.4),
    raw: rate,
    detail: `${pct(rate)} of commit messages contain frustration-correlated language`,
    baseline: 'Healthy baseline is under 10% negative sentiment',
  };
}

function frequencyDrop(commits) {
  const weeks = [...groupByWeek(commits).entries()].sort((a, b) => a[0].localeCompare(b[0]));
  if (weeks.length < 5) {
    return { score: 0, raw: 0, detail: 'Not enough history to detect a frequency drop.', baseline: 'Sudden drops vs the 4-week average are flagged' };
  }
  const counts = weeks.map(([, cs]) => cs.length);
  const last = counts[counts.length - 1];
  const prior4 = counts.slice(-5, -1);
  const avg = prior4.reduce((a, b) => a + b, 0) / prior4.length;
  const drop = avg > 0 ? Math.max(0, (avg - last) / avg) : 0;
  return {
    score: ramp(drop, 0.2, 0.7),
    raw: drop,
    detail:
      drop > 0
        ? `Last week's commits dropped ${pct(drop)} below the prior 4-week average`
        : 'No significant drop versus the 4-week average',
    baseline: 'Sudden drops vs the 4-week average are flagged',
  };
}

function fixToFeature(commits) {
  let fix = 0;
  let feat = 0;
  for (const c of commits) {
    const m = c.message.toLowerCase();
    if (FIX_WORDS.some((w) => m.includes(w))) fix++;
    else if (FEATURE_WORDS.some((w) => m.includes(w))) feat++;
  }
  const ratio = fix / (feat + 1);
  return {
    score: ramp(ratio, 0.5, 2.0),
    raw: ratio,
    detail: `${fix} fix-type vs ${feat} feature-type commits (ratio ${ratio.toFixed(2)})`,
    baseline: 'Healthy baseline keeps fixes below features',
  };
}

function burstPattern(commits) {
  const byDay = groupByDay(commits);
  const counts = [...byDay.values()].map((cs) => cs.length);
  if (counts.length < 3) {
    return { score: 0, raw: 0, detail: 'Not enough active days to detect bursts.', baseline: 'Steady cadence beats push-then-crash' };
  }
  const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
  const variance = counts.reduce((a, b) => a + (b - mean) ** 2, 0) / counts.length;
  const cv = mean > 0 ? Math.sqrt(variance) / mean : 0; // coefficient of variation
  return {
    score: ramp(cv, 0.8, 2.5),
    raw: cv,
    detail: `Day-to-day commit volume swings with a variability of ${cv.toFixed(2)}`,
    baseline: 'Steady cadence beats push-then-crash bursts',
  };
}

function sessionLength(commits) {
  const byDay = groupByDay(commits);
  const spans = [];
  for (const cs of byDay.values()) {
    if (cs.length < 2) continue;
    const times = cs.map((c) => new Date(c.date).getTime());
    const span = (Math.max(...times) - Math.min(...times)) / 3600000; // hours
    spans.push(span);
  }
  if (!spans.length) {
    return { score: 0, raw: 0, detail: 'Not enough multi-commit days to estimate session length.', baseline: 'Healthy sessions stay under ~8h' };
  }
  const avg = spans.reduce((a, b) => a + b, 0) / spans.length;
  return {
    score: ramp(avg, 8, 14),
    raw: avg,
    detail: `Average active-day commit span is ${avg.toFixed(1)} hours (first to last commit)`,
    baseline: 'Healthy sessions stay under ~8 hours',
  };
}

function repoBreadthSpike(commits) {
  const byWeek = groupByWeek(commits);
  const breadths = [...byWeek.values()].map((cs) => new Set(cs.map((c) => c.repo)).size);
  if (breadths.length < 2) {
    return { score: 0, raw: 0, detail: 'Not enough weeks to detect a context-switch spike.', baseline: 'Sudden jumps in repo count are flagged' };
  }
  const sorted = [...breadths].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] || 1;
  const peak = Math.max(...breadths);
  const spike = peak / Math.max(1, median);
  return {
    score: ramp(spike, 1.5, 4),
    raw: spike,
    detail: `Peaked at ${peak} repos in a week vs a typical ${median}`,
    baseline: 'Sudden jumps in simultaneous repos are flagged',
  };
}

// ---------------------------------------------------------------------------

const DEFINITIONS = [
  { id: 'late-night-rate', label: 'Late night commits', weight: 0.2, fn: lateNightRate },
  { id: 'weekend-rate', label: 'Weekend commits', weight: 0.15, fn: weekendRate },
  { id: 'sentiment', label: 'Commit message sentiment', weight: 0.15, fn: sentiment },
  { id: 'frequency-drop', label: 'Commit frequency drop', weight: 0.15, fn: frequencyDrop },
  { id: 'fix-to-feature', label: 'Fix-to-feature ratio', weight: 0.1, fn: fixToFeature },
  { id: 'burst-pattern', label: 'Commit burst pattern', weight: 0.1, fn: burstPattern },
  { id: 'session-length', label: 'Session length', weight: 0.1, fn: sessionLength },
  { id: 'repo-breadth', label: 'Repo breadth spike', weight: 0.05, fn: repoBreadthSpike },
];

function contributionLevel(score) {
  if (score >= 60) return 'high';
  if (score >= 35) return 'medium';
  return 'low';
}

function pct(x) {
  return `${Math.round(x * 100)}%`;
}

/** Compute all 8 signals for a set of commits. */
export function computeSignals(commits) {
  return DEFINITIONS.map((def) => {
    const result = def.fn(commits);
    const score = Math.round(result.score);
    return {
      id: def.id,
      label: def.label,
      weight: def.weight,
      score,
      raw: result.raw,
      contribution: contributionLevel(score),
      detail: result.detail,
      baseline: result.baseline,
    };
  });
}

export { groupByWeek, weekKey, DEFINITIONS };
