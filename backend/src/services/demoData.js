/**
 * Synthetic commit generator for demo mode.
 *
 * Produces ~90 days of commits that deliberately tell a "slow burnout" story:
 * early weeks look healthy (daytime, weekday, calm messages), later weeks
 * drift into late-night + weekend work with more reactive commit messages.
 * This lets the whole pipeline be demonstrated without any GitHub credentials.
 */

const REPOS = ['core-api', 'web-app', 'infra', 'mobile', 'data-pipeline', 'docs'];

const CALM_MSGS = [
  'Add pagination to users endpoint',
  'Refactor auth middleware',
  'Implement dark mode toggle',
  'Write tests for billing service',
  'Update README with setup steps',
  'Add caching layer for feed',
  'Improve form validation',
  'Set up CI workflow',
];

const REACTIVE_MSGS = [
  'fix prod again',
  'hotfix: null check, ugh',
  'revert broken migration',
  'temp hack to unblock deploy',
  'please work',
  'fix the fix',
  'patch crash on login',
  'finally fixed it',
  'repair build',
  'quick fix before standup',
];

function pick(arr, rnd) {
  return arr[Math.floor(rnd() * arr.length)];
}

// Tiny seeded PRNG so the demo is stable between requests.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function generateDemoCommits() {
  const rnd = seeded(42);
  const commits = [];
  const now = new Date();
  const DAYS = 90;

  for (let d = DAYS; d >= 0; d--) {
    const day = new Date(now);
    day.setDate(now.getDate() - d);
    const dow = day.getDay(); // 0 Sun .. 6 Sat

    // burnout ramps up as d → 0 (more recent). 0 early, ~1 recent.
    const stress = 1 - d / DAYS;

    const isWeekend = dow === 0 || dow === 6;
    // Base commits per day climbs slightly with stress; weekends mostly quiet early on.
    let count = Math.round(1 + rnd() * 3 + stress * 3);
    if (isWeekend && rnd() > 0.2 + stress * 0.6) count = 0;
    // Occasional "crash" days with zero output (frequency drop signal).
    if (stress > 0.6 && rnd() < 0.12) count = 0;
    // Occasional burst day.
    if (stress > 0.5 && rnd() < 0.1) count += 6;

    for (let c = 0; c < count; c++) {
      let hour;
      const lateChance = 0.03 + stress * 0.4; // late-night creeps in with stress
      if (rnd() < lateChance) {
        hour = pick([23, 0, 1, 2, 3], rnd);
      } else {
        hour = 9 + Math.floor(rnd() * 11); // 9am–8pm
      }
      const minute = Math.floor(rnd() * 60);

      const ts = new Date(day);
      ts.setHours(hour, minute, 0, 0);

      const reactive = rnd() < 0.1 + stress * 0.5;
      const message = reactive ? pick(REACTIVE_MSGS, rnd) : pick(CALM_MSGS, rnd);

      // repo breadth widens under stress (context switching)
      const repoPool = stress > 0.6 ? REPOS : REPOS.slice(0, 3);
      const repo = pick(repoPool, rnd);

      commits.push({
        sha: `demo${commits.length}`,
        message,
        date: ts.toISOString(),
        repo,
      });
    }
  }

  return commits;
}

export const DEMO_USER = { login: 'demo-dev', name: 'Demo Developer', demo: true };
