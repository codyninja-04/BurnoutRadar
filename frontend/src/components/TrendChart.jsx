import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { TREND_META } from '../lib/status.js';
import styles from './TrendChart.module.css';

export default function TrendChart({ weeklyScores = [], trend }) {
  const data = weeklyScores.map((p) => ({
    ...p,
    label: new Date(p.week).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  }));
  const tmeta = TREND_META[trend] || TREND_META.stable;
  const latest = data[data.length - 1]?.score ?? 0;
  const first = data[0]?.score ?? 0;
  const delta = latest - first;

  return (
    <div className={`card ${styles.card}`}>
      <div className={styles.head}>
        <div>
          <div className="eyebrow">90-day trend</div>
          <div className={styles.subhead}>4-week rolling risk score</div>
        </div>
        <div className={`${styles.deltaTag} ${styles[tmeta.tone]}`}>
          {tmeta.symbol} {delta >= 0 ? '+' : ''}
          {delta} pts
        </div>
      </div>

      <ResponsiveContainer width="100%" height={210}>
        <AreaChart data={data} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <ReferenceLine y={25} stroke="var(--border-bright)" strokeDasharray="3 3" />
          <ReferenceLine y={50} stroke="var(--border-bright)" strokeDasharray="3 3" />
          <ReferenceLine y={75} stroke="var(--border-bright)" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--text-faint)', fontSize: 11, fontFamily: 'var(--mono)' }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tick={{ fill: 'var(--text-faint)', fontSize: 11, fontFamily: 'var(--mono)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<RiskTooltip />} cursor={{ stroke: 'var(--border-bright)' }} />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#ffffff"
            strokeWidth={2}
            fill="url(#riskFill)"
            dot={false}
            activeDot={{ r: 4, fill: '#fff', stroke: 'var(--bg)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function RiskTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tip}>
      <div className={styles.tipDate}>{label}</div>
      <div className={styles.tipScore}>{payload[0].value}</div>
      <div className={styles.tipLabel}>risk score</div>
    </div>
  );
}
