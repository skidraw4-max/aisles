import Link from 'next/link';
import type { HomePromptCardData } from '@/lib/home-prompt';
import styles from '@/app/(root)/page.module.css';

/** 홈 전체·AI 트렌드 복도 상단 "이번 주 질문" 카드. 문구는 UI 설정(home.prompt.*)으로 교체한다. */
export function HomePromptCard({ card }: { card: HomePromptCardData | null }) {
  if (!card) return null;
  return (
    <aside className={styles.homePromptCard} aria-label={card.title}>
      <div className={styles.homePromptText}>
        <p className={styles.homePromptTitle}>{card.title}</p>
        <p className={styles.homePromptBody}>{card.body}</p>
      </div>
      <Link href={card.href} className={styles.homePromptCta}>
        {card.ctaLabel}
      </Link>
    </aside>
  );
}
