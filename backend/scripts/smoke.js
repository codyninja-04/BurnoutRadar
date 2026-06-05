/**
 * Pipeline smoke test — no server, no network. Runs demo commits through the
 * full signal + scoring stack and prints a summary. `npm run smoke`.
 */
import { generateDemoCommits } from '../src/services/demoData.js';
import { buildAnalysis, statusFor } from '../src/services/scoringService.js';

const commits = generateDemoCommits();
const analysis = buildAnalysis(commits, { username: 'demo-dev' });

console.log('--- Burnout Radar smoke test ---');
console.log('commits        :', analysis.totalCommits);
console.log('score / status :', analysis.score, '/', analysis.status);
console.log('trend          :', analysis.trend);
console.log('weekly points  :', analysis.weeklyScores.length);
console.log('\nsignals (sorted by contribution):');
for (const s of analysis.signals) {
  console.log(`  ${String(s.score).padStart(3)}  [${s.contribution.padEnd(6)}] ${s.label}`);
}

// Basic invariant checks.
const assert = (cond, msg) => {
  if (!cond) {
    console.error('\nFAIL:', msg);
    process.exit(1);
  }
};
assert(analysis.signals.length === 8, 'expected 8 signals');
assert(analysis.score >= 0 && analysis.score <= 100, 'score in range');
assert(statusFor(analysis.score) === analysis.status, 'status matches score');
assert(analysis.weeklyScores.every((p) => p.score >= 0 && p.score <= 100), 'weekly scores in range');
assert(analysis.heatmap.grid.length === 7, 'heatmap has 7 day rows');
assert(analysis.heatmap.grid.every((r) => r.length === 24), 'heatmap rows have 24 hours');

console.log('\nAll invariants passed.');
