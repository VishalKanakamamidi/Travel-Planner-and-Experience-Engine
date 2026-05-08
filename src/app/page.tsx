import Link from 'next/link';
import styles from './page.module.css';

export default function Home() {
  return (
    <div className={styles.pageWrapper}>
      <div className="container">
        <div className={`glass-panel ${styles.heroCard}`}>
          <h1 className={styles.title}>Travel & Experience Engine</h1>
          <p className={styles.subtitle}>
            Plan trips dynamically with preferences, constraints, and real-time updates. 
            Invite friends, split expenses, and adapt on the go.
          </p>
          <div className={styles.ctaGroup}>
            <Link href="/login" className="btn-primary">
              Start Planning
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
