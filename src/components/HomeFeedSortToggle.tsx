'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { feedSortHref, type FeedSort } from '@/lib/feed-sort';
import styles from '@/app/(root)/page.module.css';

const OPTIONS: { id: FeedSort; label: string }[] = [
  { id: 'latest', label: '최신' },
  { id: 'popular', label: '인기' },
  { id: 'comments', label: '댓글순' },
];

/** 홈 피드 정렬 토글. 복도(category)는 유지하고 sort만 URL에 반영한다. */
export function HomeFeedSortToggle({ active }: { active: FeedSort }) {
  const search = useSearchParams()?.toString() ?? '';
  return (
    <nav className={styles.feedSortBar} aria-label="피드 정렬">
      <ul className={styles.feedSortList}>
        {OPTIONS.map((o) => {
          const isActive = o.id === active;
          return (
            <li key={o.id}>
              <Link
                href={feedSortHref(search, o.id)}
                scroll={false}
                replace
                className={isActive ? `${styles.feedSortBtn} ${styles.feedSortBtnActive}` : styles.feedSortBtn}
                aria-current={isActive ? 'true' : undefined}
              >
                {o.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
