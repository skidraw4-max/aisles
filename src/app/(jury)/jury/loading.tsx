import styles from './jury.module.css';

export default function JuryLoading() {
  return (
    <div className={styles.wrap} aria-busy="true" aria-live="polite">
      <p className={styles.muted}>AIsles Jury를 준비하고 있어요</p>
      <div className={styles.skeleton}>
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBar} />
      </div>
    </div>
  );
}
