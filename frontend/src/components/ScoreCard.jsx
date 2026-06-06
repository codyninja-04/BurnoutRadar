import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect, useState } from 'react';
import { STATUS_META, scoreColor, TREND_META } from '../lib/status.js';
import styles from './ScoreCard.module.css';

export default function ScoreCard({ analysis }) {
  const { score, status, trend, totalCommits, analyzedDays, dataConfidence } = analysis;
  const meta = STATUS_META[status] || STATUS_META.watch;
  const color = scoreColor(score);
  const tmeta = TREND_META[trend] || TREND_META.stable;

  const display = useAnimatedNumber(score);

  const R = 78;
  const C = 2 * Math.PI * R;
  const pct = Math.max(0, Math.min(100, score)) / 100;

  return (
    <div className={`card ${styles.card}`}>
      <div className="eyebrow">Burnout risk score</div>

      <div className={styles.gaugeWrap}>
        <svg viewBox="0 0 200 200" className={styles.gauge}>
          <circle cx="100" cy="100" r={R} className={styles.track} />
          <motion.circle
            cx="100"
            cy="100"
            r={R}
            className={styles.value}
            stroke={color}
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - pct) }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
            transform="rotate(-90 100 100)"
          />
        </svg>
        <div className={styles.center}>
          <div className={styles.score} style={{ color }}>
            {display}
          </div>
          <div className={styles.outOf}>/ 100</div>
        </div>
      </div>

      <div className={styles.statusRow}>
        <span className={styles.pill} style={{ color, borderColor: color }}>
          {meta.label}
        </span>
        <span className={`${styles.trend} ${styles[tmeta.tone]}`}>
          {tmeta.symbol} {tmeta.label}
        </span>
      </div>
      <p className={styles.blurb}>{meta.blurb}</p>

      <div className={styles.meta}>
        <div>
          <span className={styles.metaNum}>{totalCommits.toLocaleString()}</span>
          <span className={styles.metaLabel}>commits</span>
        </div>
        <div>
          <span className={styles.metaNum}>{analyzedDays}</span>
          <span className={styles.metaLabel}>days</span>
        </div>
      </div>

      {dataConfidence === 'low' && (
        <div className={styles.warn}>
          Low data confidence — fewer than 14 days of history. Treat this as a partial read.
        </div>
      )}
    </div>
  );
}

function useAnimatedNumber(target) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v));
  const [val, setVal] = useState(0);
  useEffect(() => {
    const controls = animate(mv, target, { duration: 1.1, ease: 'easeOut' });
    const unsub = rounded.on('change', setVal);
    return () => {
      controls.stop();
      unsub();
    };
  }, [target]);
  return val;
}
