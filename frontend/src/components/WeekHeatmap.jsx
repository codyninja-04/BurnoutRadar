import styles from './WeekHeatmap.module.css';

// Backend grid is indexed 0=Sun .. 6=Sat. Display Mon-first, which reads better.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_LABELS = { 0: 'Sun', 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };
const HOUR_TICKS = [0, 4, 8, 12, 16, 20];

export default function WeekHeatmap({ heatmap }) {
  if (!heatmap?.grid) return null;
  const { grid, max } = heatmap;

  return (
    <section className={`card ${styles.card}`}>
      <div className={styles.head}>
        <div className="eyebrow">Commit time heatmap</div>
        <div className={styles.subhead}>When your commits actually land, hour by hour</div>
      </div>

      <div className={styles.grid}>
        {DAY_ORDER.map((day) => {
          const isWeekend = day === 0 || day === 6;
          return (
            <div className={styles.dayRow} key={day}>
              <span className={`${styles.dayLabel} ${isWeekend ? styles.weekendLabel : ''}`}>
                {DAY_LABELS[day]}
              </span>
              <div className={styles.cells}>
                {grid[day].map((count, hour) => {
                  const intensity = count / max;
                  const lateHour = hour >= 23 || hour <= 3;
                  return (
                    <div
                      key={hour}
                      className={styles.cell}
                      title={`${DAY_LABELS[day]} ${formatHour(hour)} — ${count} commit${count === 1 ? '' : 's'}`}
                      style={{
                        background: cellColor(intensity, lateHour && count > 0),
                        outline: lateHour && count > 0 ? '1px solid rgba(224,99,90,0.45)' : 'none',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className={styles.axis}>
          <span className={styles.spacer} />
          <div className={styles.axisTicks}>
            {HOUR_TICKS.map((h) => (
              <span key={h} className={styles.tick} style={{ left: `${(h / 24) * 100}%` }}>
                {formatHour(h)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.legend}>
        <span className={styles.legendLabel}>Less</span>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <span key={v} className={styles.legendCell} style={{ background: cellColor(v, false) }} />
        ))}
        <span className={styles.legendLabel}>More</span>
        <span className={styles.lateNote}>
          <span className={styles.lateDot} /> 11pm–4am
        </span>
      </div>
    </section>
  );
}

function cellColor(intensity, late) {
  if (intensity <= 0) return 'var(--surface-2)';
  if (late) {
    // Late-night activity bleeds warm so it's visually distinct from healthy daytime work.
    return `rgba(224, 99, 90, ${0.2 + intensity * 0.7})`;
  }
  return `rgba(244, 244, 245, ${0.08 + intensity * 0.85})`;
}

function formatHour(h) {
  if (h === 0) return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
}
