import { motion } from 'framer-motion';
import styles from './InsightPanel.module.css';

export default function InsightPanel({ insight, aiGenerated }) {
  if (!insight) return null;
  return (
    <motion.section
      className={`card ${styles.card}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className={styles.iconWrap} aria-hidden>
        <SparkIcon />
      </div>
      <div className={styles.body}>
        <div className={styles.head}>
          <span className="eyebrow">Insight</span>
          <span className={styles.tag}>{aiGenerated ? 'GPT-4o' : 'Heuristic'}</span>
        </div>
        <p className={styles.text}>{insight}</p>
      </div>
    </motion.section>
  );
}

function SparkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </svg>
  );
}
