import { homePulseSummary, type HomePulse } from '@/lib/home-pulse-format';
import styles from '@/app/(root)/page.module.css';

/** 홈 상단 "최근 24시간" 활동 요약 띠. 활동이 없으면 렌더하지 않는다. */
export function HomePulseStrip({ pulse }: { pulse: HomePulse | null }) {
  const text = homePulseSummary(pulse);
  if (!text) return null;
  return (
    <p className={styles.homePulseStrip} role="status">
      <span className={styles.homePulseDot} aria-hidden />
      {text}
    </p>
  );
}
