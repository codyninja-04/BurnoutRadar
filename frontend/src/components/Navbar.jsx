import styles from './Navbar.module.css';

export default function Navbar({ auth, health, onLogout }) {
  return (
    <header className={styles.nav}>
      <div className={styles.brand}>
        <span className={styles.dot} aria-hidden />
        <span className={styles.name}>Burnout Radar</span>
        {health?.demoMode && <span className={styles.demo}>DEMO</span>}
      </div>

      {auth.authenticated && (
        <div className={styles.right}>
          {auth.user?.avatar && <img src={auth.user.avatar} alt="" className={styles.avatar} />}
          <span className={styles.user}>{auth.user?.login}</span>
          <button className={styles.logout} onClick={onLogout}>
            Disconnect
          </button>
        </div>
      )}
    </header>
  );
}
