import { motion } from 'framer-motion';
import { scoreColor } from '../lib/status.js';
import styles from './SignalBreakdown.module.css';

const CONTRIB_LABEL = { high: 'High impact', medium: 'Medium', low: 'Low' };

export default function SignalBreakdown({ signals = [] }) {
  return (
    <section className={`card ${styles.card}`}>
      <div className={styles.head}>
        <div className="eyebrow">Signal breakdown</div>
        <div className={styles.subhead}>Eight behavioral signals, ranked by contribution to your score</div>
      </div>

      <div className={styles.list}>
        {signals.map((s, i) => {
          const color = scoreColor(s.score);
          return (
            <motion.div
              key={s.id}
              className={styles.row}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className={styles.rowTop}>
                <div className={styles.label}>
                  <span className={styles.idx}>{String(i + 1).padStart(2, '0')}</span>
                  {s.label}
                  <span className={styles.weight}>weight {s.weightPct}%</span>
                </div>
                <div className={styles.scoreCol}>
                  <span className={`${styles.contrib} ${styles[s.contribution]}`}>
                    {CONTRIB_LABEL[s.contribution]}
                  </span>
                  <span className={styles.scoreNum} style={{ color }}>
                    {s.score}
                  </span>
                </div>
              </div>

              <div className={styles.bar}>
                <motion.div
                  className={styles.barFill}
                  style={{ background: color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${s.score}%` }}
                  transition={{ delay: i * 0.05 + 0.1, duration: 0.7, ease: 'easeOut' }}
                />
              </div>

              <div className={styles.detail}>{s.detail}</div>
              <div className={styles.baseline}>{s.baseline}</div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
