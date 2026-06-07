import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAnalysis } from './hooks/useAnalysis.js';
import Navbar from './components/Navbar.jsx';
import GitHubConnect from './components/GitHubConnect.jsx';
import ScoreCard from './components/ScoreCard.jsx';
import TrendChart from './components/TrendChart.jsx';
import SignalBreakdown from './components/SignalBreakdown.jsx';
import WeekHeatmap from './components/WeekHeatmap.jsx';
import InsightPanel from './components/InsightPanel.jsx';

export default function App() {
  const { auth, health, analysis, status, error, run, logout } = useAnalysis();

  // Auto-run the analysis once we know the user is connected.
  useEffect(() => {
    if (auth.authenticated && !analysis && status === 'idle') run();
  }, [auth.authenticated, analysis, status, run]);

  // Clean the ?connected / ?error params off the URL after load.
  useEffect(() => {
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  return (
    <div className="app-shell">
      <Navbar auth={auth} health={health} onLogout={logout} />

      <AnimatePresence mode="wait">
        {!auth.authenticated ? (
          <motion.div
            key="connect"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <GitHubConnect demoMode={health?.demoMode} />
          </motion.div>
        ) : (
          <motion.main
            key="dash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 28 }}
          >
            {status === 'loading' && <LoadingState />}
            {status === 'error' && <ErrorState message={error} onRetry={run} />}

            {analysis && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 360px) 1fr', gap: 20 }} className="dash-top">
                  <ScoreCard analysis={analysis} />
                  <TrendChart weeklyScores={analysis.weeklyScores} trend={analysis.trend} />
                </div>
                <InsightPanel insight={analysis.insight} aiGenerated={analysis.aiGenerated} />
                <SignalBreakdown signals={analysis.signals} />
                <WeekHeatmap heatmap={analysis.heatmap} />
              </>
            )}
          </motion.main>
        )}
      </AnimatePresence>

      <style>{`
        @media (max-width: 820px) {
          .dash-top { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
      <div className="mono" style={{ fontSize: 13, letterSpacing: '0.1em' }}>
        READING 90 DAYS OF HISTORY…
      </div>
      <motion.div
        style={{ height: 2, background: 'var(--border-bright)', marginTop: 20, borderRadius: 2, overflow: 'hidden' }}
      >
        <motion.div
          style={{ height: '100%', width: '40%', background: 'var(--text)' }}
          animate={{ x: ['-100%', '260%'] }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
        />
      </motion.div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="card" style={{ padding: 32 }}>
      <div className="eyebrow" style={{ color: 'var(--critical)' }}>Analysis failed</div>
      <p style={{ color: 'var(--text-dim)', marginTop: 10 }}>{message}</p>
      <button
        onClick={onRetry}
        style={{
          marginTop: 8,
          background: 'var(--text)',
          color: 'var(--bg)',
          border: 'none',
          padding: '10px 18px',
          borderRadius: 9,
          fontWeight: 600,
        }}
      >
        Retry
      </button>
    </div>
  );
}
