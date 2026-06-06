export const STATUS_META = {
  healthy: { label: 'Healthy', color: 'var(--healthy)', blurb: 'Patterns look sustainable.' },
  watch: { label: 'Watch', color: 'var(--watch)', blurb: 'Some signals worth monitoring.' },
  'at-risk': { label: 'At Risk', color: 'var(--at-risk)', blurb: 'Multiple signals elevated.' },
  critical: { label: 'Critical', color: 'var(--critical)', blurb: 'Strong burnout indicators present.' },
};

export function statusColor(status) {
  return (STATUS_META[status] || STATUS_META.watch).color;
}

export function scoreColor(score) {
  if (score <= 25) return 'var(--healthy)';
  if (score <= 50) return 'var(--watch)';
  if (score <= 75) return 'var(--at-risk)';
  return 'var(--critical)';
}

export const TREND_META = {
  worsening: { label: 'Worsening', symbol: '▲', tone: 'bad' },
  improving: { label: 'Improving', symbol: '▼', tone: 'good' },
  stable: { label: 'Stable', symbol: '▶', tone: 'neutral' },
};
