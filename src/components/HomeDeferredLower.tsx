'use client';

import type { ReactNode } from 'react';
import type { Category } from '@prisma/client';
import type { FeedPostJson } from '@/lib/home-feed';
import type { FeedSort } from '@/lib/feed-sort';
import { AdBanner } from '@/components/AdBanner';
import { LaunchFeedSlider, type LaunchFeedSlide } from '@/components/LaunchFeedSlider';
import { TodaysBest } from '@/components/TodaysBest';
import { HomeAllFeed } from '@/components/HomeAllFeed';
import { useUiLabels } from '@/components/UiLabelsProvider';
import styles from '@/app/(root)/page.module.css';

export type HomeDeferredLowerProps = {
  heroColumn?: ReactNode;
  fortuneCard?: ReactNode;
  mainFeedPrefix?: ReactNode;
  layoutRowNoHero: boolean;
  recentAside: ReactNode;
  filterCategory: Category | null;
  launchSlides: LaunchFeedSlide[];
  /** 피드 바로 위 정렬 토글 등 */
  feedToolbar?: ReactNode;
  homeAllFeed: {
    feedKey: string;
    sort: FeedSort;
    category: Category | null;
    excludeIds: string[];
    initialPosts: FeedPostJson[];
    initialHasMore: boolean;
  };
};

/** 메인 하단: 서버가 보낸 initialPosts 16건을 HTML에 포함 (ssr:false 제거) */
export function HomeDeferredLower({
  heroColumn,
  fortuneCard,
  mainFeedPrefix,
  layoutRowNoHero,
  recentAside,
  filterCategory,
  launchSlides,
  feedToolbar,
  homeAllFeed,
}: HomeDeferredLowerProps) {
  const m = useUiLabels();
  const launchHeading = m?.['home.section.launch_heading'] ?? '';
  const allHeading = m?.['home.section.all_feed_heading'] ?? '';
  return (
    <div
      className={[
        styles.feedLayoutRow,
        layoutRowNoHero ? styles.feedLayoutRowNoHero : '',
        filterCategory ? styles.feedLayoutRowMobileCategory : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {heroColumn}
      <div className={styles.feedLayoutAside}>
        <div className={styles.feedAsideStack}>
          <TodaysBest />
          {recentAside}
          <div className={styles.sidebarAdWrap}>
            <AdBanner variant="kakao-infeed" />
          </div>
        </div>
      </div>
      <div className={styles.feedLayoutMainFeed}>
        {mainFeedPrefix}
        {fortuneCard}
        {!filterCategory ? (
          <div className={styles.launchBlockWrap}>
            <h2 className={styles.launchSectionHeading}>{launchHeading}</h2>
            {launchSlides.length > 0 ? <LaunchFeedSlider slides={launchSlides} /> : null}
          </div>
        ) : null}
        {!filterCategory ? <h2 className={styles.allFeedSectionHeading}>{allHeading}</h2> : null}
        {feedToolbar}
        <HomeAllFeed
          key={homeAllFeed.feedKey}
          sort={homeAllFeed.sort}
          category={homeAllFeed.category}
          excludeIds={homeAllFeed.excludeIds}
          initialPosts={homeAllFeed.initialPosts}
          initialHasMore={homeAllFeed.initialHasMore}
        />
      </div>
    </div>
  );
}
