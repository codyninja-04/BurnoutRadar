import { motion } from 'framer-motion';
import { api } from '../lib/api.js';
import styles from './GitHubConnect.module.css';

const SIGNALS = [
  'Late night commits',
  'Weekend work',
  'Message sentiment',
  'Frequency drops',
  'Fix-to-feature ratio',
  'Commit bursts',
  'Session length',
  'Repo breadth',
];

export default function GitHubConnect({ demoMode }) {
  return (
    <section className={styles.hero}>
      <motion.div
        className={styles.copy}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="eyebrow">Developer wellbeing analytics</div>
        <h1 className={styles.headline}>
          Your GitHub history knows when you're<br />burning out before you do.
        </h1>
        <p className={styles.sub}>
          Burnout builds over weeks through patterns invisible until you're past the point of
          recovery. Burnout Radar reads 90 days of your commit history and scores eight behavioral
          signals into a single risk number — with the trend that matters most.
        </p>

        <a className={styles.cta} href={api.connectUrl()}>
          <GitHubMark />
          {demoMode ? 'Try the live demo' : 'Connect GitHub'}
          <span className={styles.arrow}>→</span>
        </a>

        <p className={styles.privacy}>
          {demoMode
            ? 'No credentials configured — running on synthetic data so you can see the whole product.'
            : 'Read-only access. No commit content is stored. Analysis runs in memory and is discarded with your session.'}
        </p>
      </motion.div>

      <motion.div
        className={styles.signalGrid}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.6 }}
      >
        {SIGNALS.map((s, i) => (
          <motion.div
            key={s}
            className={styles.signalChip}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.05 }}
          >
            <span className={styles.idx}>{String(i + 1).padStart(2, '0')}</span>
            {s}
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

function GitHubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
