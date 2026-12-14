'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useInView } from 'react-intersection-observer';
import { Image } from 'lucide-react';
import { MediaThumb } from '@/components/MediaThumb';
import {
  categoryToHomeQuery,
  isFeedBoardListCategory,
  shouldHideAuthorInFeedList,
} from '@/lib/post-categories';
import { formatAiFortuneWeekKeyLabel } from '@/lib/ai-fortune/kst-week';
import { fortuneSubtitleFromPost } from '@/lib/ai-fortune/latest-fortune.shared';
import { useCorridorLabel } from '@/components/UiLabelsProvider';
import { PostThumbnail } from '@/components/post/PostThumbnail';
import type { Category } from '@prisma/client';
import { ALL_CARD_FEED_INITIAL_COUNT } from '@/lib/home-all-card-feed';
import {
  interleaveFeedAdSlots,
  FEED_AD_INTERVAL,
  type FeedListItem,
} from '@/lib/feed-ad-slots';
import type { FeedPostJson } from '@/lib/home-feed';
import { tryCreateBrowserClient } from '@/lib/supabase/client';
import { isCapacitorNative } from '@/lib/capacitor-oauth';
import { AdBanner } from '@/components/AdBanner';
import { FeedPostLink } from '@/components/FeedPostLink';
import { homeFeedSurface } from '@/lib/ga4';
import { shouldClientRetryEmptyFeed } from '@/lib/home-feed-resilience';
import { formatRelativeKo, isNewPost } from '@/lib/relative-time';
import type { FeedSort } from '@/lib/feed-sort';
import { useNow } from '@/lib/use-now';
import styles from '@/app/(root)/page.module.css';

const PAGE_SIZE = 12;

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

function formatDateYYMMDD(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--/--/--';
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yy}/${mm}/${dd}`;
}

function commentCount(post: FeedPostJson): number {
  return post.commentCount ?? 0;
}

function CardFooter({
  username,
  likeCount,
  commentCount: comments,
}: {
  username: string;
  likeCount: number;
  commentCount: number;
}) {
  return (
    <div className={styles.cardFooter}>
      <span className={styles.cardAuthor}>{username}</span>
      <span className={styles.feedCardStats}>
        <span className={styles.likeStamp} title="댓글">
          <span aria-hidden>💬</span>
          <span className={styles.likeNum}>{comments}</span>
        </span>
        <span className={styles.likeStamp} title="좋아요">
          <span className={styles.heartIcon} aria-hidden>
            ♡
          </span>
          <span className={styles.likeNum}>{likeCount}</span>
        </span>
      </span>
    </div>
  );
}

function FeedPostCard({
  post,
  imagePriority,
  surface,
  now,
}: {
  post: FeedPostJson;
  imagePriority?: boolean;
  surface: string;
  now: Date | null;
}) {
  const badge = useCorridorLabel(post.category);
  const relative = now ? formatRelativeKo(post.createdAt, now) : null;
  const showNew = now ? isNewPost(post.createdAt, now) : false;
  return (
    <div className={styles.feedCardWrap}>
      <FeedPostLink
        href={`/post/${post.id}`}
        className={styles.feedCard}
        postId={post.id}
        category={post.category}
        surface={surface}
      >
        <div className={styles.feedCardMedia}>
          <PostThumbnail
            thumbnail={post.thumbnail}
            category={post.category}
            alt=""
            layout="card"
            metadataParams={post.metadata?.params}
            priority={imagePriority}
            sizes="(max-width: 479px) 100vw, (max-width: 959px) 50vw, 25vw"
          />
          <span className={styles.feedCardBadge}>{badge}</span>
        </div>
        <div className={styles.feedCardBody}>
          <h3 className={styles.feedCardTitle}>{post.title}</h3>
          {post.content ? (
            <p className={styles.feedCardSnippet}>
              {post.content.length > 120 ? `${post.content.slice(0, 120)}…` : post.content}
            </p>
          ) : null}
          <p className={styles.feedCardDate}>
            {showNew ? <span className={styles.feedNewBadge}>NEW</span> : null}{' '}
            <time dateTime={post.createdAt} title={formatDate(post.createdAt)}>
              {relative ?? formatDate(post.createdAt)}
            </time>
          </p>
          <CardFooter
            username={post.author.username}
            likeCount={post.likeCount}
            commentCount={commentCount(post)}
          />
        </div>
      </FeedPostLink>
    </div>
  );
}

function fortuneBoardMeta(post: FeedPostJson): string | null {
  if (post.category !== 'AI_FORTUNE') return null;
  if (post.aiFortuneWeekKey) return formatAiFortuneWeekKeyLabel(post.aiFortuneWeekKey);
  return fortuneSubtitleFromPost({
    title: post.title,
    createdAt: new Date(post.createdAt),
    aiFortuneWeekKey: post.aiFortuneWeekKey ?? null,
    aiFortunePayload: null,
  });
}

function FeedBoardRow({
  post,
  gossipReportStyle,
  showDateInMeta,
  hideAuthor,
  showFortuneWeek,
  surface,
  now,
}: {
  post: FeedPostJson;
  gossipReportStyle: boolean;
  showDateInMeta: boolean;
  hideAuthor: boolean;
  showFortuneWeek?: boolean;
  surface: string;
  now: Date | null;
}) {
  const cc = commentCount(post);
  const showNew = now ? isNewPost(post.createdAt, now) : false;
  const hasMedia = Boolean(post.thumbnail?.trim());
  const weekMeta = showFortuneWeek ? fortuneBoardMeta(post) : null;

  return (
    <li className={styles.feedBoardRow}>
      <FeedPostLink
        href={`/post/${post.id}`}
        prefetch={showDateInMeta}
        className={styles.feedBoardFreeLink}
        postId={post.id}
        category={post.category}
        surface={surface}
      >
        <span className={styles.feedBoardFreeMain}>
          {gossipReportStyle ? (
            <span className={styles.feedBoardGossipThumb} aria-hidden>
              {hasMedia ? (
                <MediaThumb url={post.thumbnail!} alt="" objectFit="cover" />
              ) : (
                <span className={styles.feedBoardGossipThumbFallback} />
              )}
            </span>
          ) : hasMedia ? (
            <span className={styles.feedBoardMediaIconWrap} title="이미지·동영상 첨부">
              <Image className={styles.feedBoardMediaIcon} size={15} strokeWidth={2.25} aria-hidden />
            </span>
          ) : (
            <span className={styles.feedBoardMediaIconSpacer} aria-hidden />
          )}
          <span className={styles.feedBoardFreeTitleLine}>
            {weekMeta ? (
              <span className={styles.feedBoardFortuneWeek} title={weekMeta}>
                {weekMeta}
              </span>
            ) : null}
            <span className={styles.feedBoardTitleStr}>{post.title}</span>
            {showNew ? <span className={styles.feedNewBadge}>NEW</span> : null}
            <span className={styles.feedBoardCommentBadge} title={`댓글 ${cc}개`}>
              [{cc}]
            </span>
          </span>
        </span>
        <span className={styles.feedBoardFreeMeta}>
          {!hideAuthor &&
            (showDateInMeta ? (
              <span className={`${styles.feedBoardFreeAuthor} ${styles.feedBoardFreeDate}`} title={post.createdAt}>
                {formatDateYYMMDD(post.createdAt)}
              </span>
            ) : (
              <span className={styles.feedBoardFreeAuthor} title={post.author.username}>
                {post.author.username}
              </span>
            ))}
          <span className={styles.feedBoardFreeViews} title="조회수">
            {post.views.toLocaleString('ko-KR')}
          </span>
        </span>
      </FeedPostLink>
    </li>
  );
}

function LoungeSubscribeNoticeBar() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const supabase = tryCreateBrowserClient();
      if (!supabase) {
        if (!cancelled) {
          setLoggedIn(false);
          setSubscribed(false);
          setReady(true);
        }
        return;
      }
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        if (!cancelled) {
          setLoggedIn(false);
          setSubscribed(false);
          setReady(true);
        }
        return;
      }
      try {
        const res = await fetch('/api/news-subscription', {
          cache: 'no-store',
          credentials: 'include',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as { subscribed?: boolean };
        if (!cancelled) {
          setLoggedIn(true);
          setSubscribed(Boolean(data.subscribed));
          setReady(true);
        }
      } catch {
        if (!cancelled) {
          setLoggedIn(true);
          setSubscribed(false);
          setReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const runPatch = async (next: boolean) => {
    setBanner(null);
    const supabase = tryCreateBrowserClient();
    if (!supabase) return;
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      window.alert('회원가입후 구독이 가능합니다.');
      setLoggedIn(false);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/news-subscription', {
        method: 'PATCH',
        cache: 'no-store',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subscribed: next, digestFrequency: 'DAILY' }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; subscribed?: boolean };
      if (!res.ok) {
        setBanner(data.error ?? '구독 설정을 바꾸지 못했습니다.');
        return;
      }
      setSubscribed(Boolean(data.subscribed));
    } catch {
      setBanner('네트워크 오류로 저장하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const onClick = () => {
    setBanner(null);
    if (!loggedIn) {
      window.alert('회원가입후 구독이 가능합니다.');
      return;
    }
    void runPatch(!subscribed);
  };

  const label = subscribed ? '뉴스 구독 취소하기' : '뉴스 구독하기';

  return (
    <div className={styles.loungeSubscribeNoticeRow} role="note">
      <p className={styles.loungeSubscribeNoticeText}>
        회원가입 후 AI 트렌드 뉴스 구독을 켜면 새 글을 이메일 다이제스트로 받아볼 수 있어요.
      </p>
      <button
        type="button"
        className={styles.loungeSubscribeNoticeBtn}
        onClick={onClick}
        disabled={!ready || busy}
      >
        {label}
      </button>
      {banner ? (
        <p className={styles.loungeSubscribeNoticeBanner} role="status">
          {banner}
        </p>
      ) : null}
    </div>
  );
}

function FeedBoardTable({
  items,
  gossipReportStyle,
  showDateInMeta,
  hideAuthor,
  showFortuneWeek,
  surface,
  now,
}: {
  items: FeedListItem<FeedPostJson>[];
  gossipReportStyle: boolean;
  showDateInMeta: boolean;
  hideAuthor: boolean;
  showFortuneWeek?: boolean;
  surface: string;
  now: Date | null;
}) {
  return (
    <>
      <div className={`${styles.feedBoardSurface} ${gossipReportStyle ? styles.feedBoardSurfaceGossip : ''}`}>
        <div className={styles.feedBoardScroll}>
          <div className={styles.feedBoardFreeHead} role="row">
            <span className={styles.feedBoardFreeHeadMain} role="columnheader">
              제목
            </span>
            <span className={styles.feedBoardFreeHeadMeta} role="presentation">
              {!hideAuthor ? (
                <span role="columnheader" className={showDateInMeta ? styles.feedBoardHeadDateLabel : undefined}>
                  {showDateInMeta ? '등록일' : '글쓴이'}
                </span>
              ) : null}
              <span role="columnheader">조회</span>
            </span>
          </div>
          <ul className={styles.feedBoardList} role="list">
            {items.map((item) =>
              item.type === 'post' ? (
                <FeedBoardRow
                  key={item.post.id}
                  post={item.post}
                  gossipReportStyle={gossipReportStyle}
                  showDateInMeta={showDateInMeta}
                  hideAuthor={hideAuthor}
                  showFortuneWeek={showFortuneWeek}
                  surface={surface}
                  now={now}
                />
              ) : (
                <li key={`board-ad-${item.slotIndex}`} className={styles.feedBoardAdRow}>
                  <AdBanner variant="kakao-infeed" remountKey={`board-${item.slotIndex}`} />
                </li>
              )
            )}
          </ul>
        </div>
      </div>
    </>
  );
}

type Props = {
  sort?: FeedSort;
  category: Category | null;
  excludeIds: string[];
  initialPosts: FeedPostJson[];
  initialHasMore: boolean;
};

export function HomeAllFeed({
  sort = 'latest',
  category,
  excludeIds,
  initialPosts,
  initialHasMore,
}: Props) {
  const now = useNow();
  const [posts, setPosts] = useState<FeedPostJson[]>(initialPosts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  /** 빈 SSR이면 첫 페인트부터 로딩 표시 (잘못된 empty 메시지 깜빡임 방지) */
  const [loading, setLoading] = useState(() => initialPosts.length === 0);
  const abortRef = useRef<AbortController | null>(null);
  const wasLoadingRef = useRef(false);
  const emptyRetryRef = useRef(false);
  const excludeQs =
    excludeIds.length > 0 ? `&exclude=${excludeIds.map(encodeURIComponent).join('%2C')}` : '';
  const catQs = category
    ? `&category=${encodeURIComponent(categoryToHomeQuery(category))}`
    : '';
  const excludeCommunityQs = category === null ? '&excludeCommunity=1' : '';
  const sortQs = sort !== 'latest' ? `&sort=${sort}` : '';

  const boardList = isFeedBoardListCategory(category);
  const gossipReportStyle = category === 'GOSSIP';
  const loungeDateMeta = category === 'LOUNGE';
  const hideAuthor = category !== null && shouldHideAuthorInFeedList(category);
  const fortuneArchive = category === 'AI_FORTUNE' && boardList;
  const allCardFeed = category === null && !boardList;

  const [visibleCount, setVisibleCount] = useState(() =>
    Math.min(ALL_CARD_FEED_INITIAL_COUNT, initialPosts.length)
  );

  useEffect(() => {
    abortRef.current?.abort();
    emptyRetryRef.current = false;
    setPosts(initialPosts);
    setHasMore(initialHasMore);
    setVisibleCount(Math.min(ALL_CARD_FEED_INITIAL_COUNT, initialPosts.length));
    setLoading(initialPosts.length === 0);
  }, [category, initialPosts, initialHasMore]);

  const fetchJson = useCallback(
    async (url: string, signal: AbortSignal) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error('feed failed');
      return res.json() as Promise<{ posts: FeedPostJson[]; hasMore?: boolean }>;
    },
    []
  );

  const loadPage = useCallback(
    async (skip: number, replace: boolean) => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      const base = `/api/feed?skip=${skip}&limit=${PAGE_SIZE}${catQs}${excludeQs}${excludeCommunityQs}${sortQs}`;
      try {
        const data = await fetchJson(base, ac.signal);
        if (replace) {
          setPosts(data.posts);
        } else {
          setPosts((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const merged = [...prev];
            for (const p of data.posts) {
              if (!seen.has(p.id)) {
                seen.add(p.id);
                merged.push(p);
              }
            }
            return merged;
          });
        }
        setHasMore(Boolean(data.hasMore));
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return;
      } finally {
        if (!ac.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [fetchJson, excludeQs, catQs, excludeCommunityQs, sortQs]
  );

  /** SSR/캐시가 빈 피드를 내려줘도 /api/feed로 1회 복구 */
  useEffect(() => {
    if (
      !shouldClientRetryEmptyFeed({
        postsLength: posts.length,
        alreadyRetried: emptyRetryRef.current,
      })
    ) {
      return;
    }
    emptyRetryRef.current = true;
    setLoading(true);
    void loadPage(0, true);
  }, [posts.length, loadPage]);

  useEffect(() => {
    if (!allCardFeed || !wasLoadingRef.current || loading) {
      wasLoadingRef.current = loading;
      return;
    }
    wasLoadingRef.current = loading;
    setVisibleCount(posts.length);
  }, [allCardFeed, loading, posts.length]);

  const { ref: sentinelRef, inView } = useInView({
    rootMargin: '240px 0px',
    threshold: 0,
  });

  useEffect(() => {
    if (category === null) return;
    if (!inView || !hasMore || loading) return;
    setLoading(true);
    void loadPage(posts.length, false);
  }, [inView, hasMore, loading, posts.length, loadPage, category]);

  const handleAllCardLoadMore = useCallback(() => {
    if (!allCardFeed) return;
    if (visibleCount < posts.length) {
      setVisibleCount(posts.length);
      return;
    }
    if (!hasMore || loading) return;
    setLoading(true);
    void loadPage(posts.length, false);
  }, [allCardFeed, visibleCount, posts.length, hasMore, loading, loadPage]);

  const cardGridPosts = allCardFeed ? posts.slice(0, visibleCount) : posts;
  const includeFeedAds = isCapacitorNative();
  const cardGridWithAds =
    !boardList && !fortuneArchive
      ? interleaveFeedAdSlots(cardGridPosts, 'everyN', FEED_AD_INTERVAL, includeFeedAds)
      : null;
  const boardListWithAds =
    boardList && !fortuneArchive
      ? interleaveFeedAdSlots(posts, 'singlePerScreen', FEED_AD_INTERVAL, includeFeedAds)
      : null;
  const showAllCardMoreBtn =
    allCardFeed &&
    posts.length > 0 &&
    (visibleCount < posts.length || hasMore);

  const showLoungeSubscribeBar = category === 'LOUNGE' && boardList;
  const feedSurface = homeFeedSurface(category);

  return (
    <>
      {showLoungeSubscribeBar ? <LoungeSubscribeNoticeBar /> : null}
      {posts.length === 0 ? (
        loading ? (
          <p className={styles.emptySection} aria-live="polite">
            게시글을 불러오는 중…
          </p>
        ) : (
          <p className={styles.emptySection}>
            아직 게시글이 없습니다. 첫 번째 주인공이 되어보세요!{' '}
            <Link href="/upload">업로드 페이지로 이동</Link>
          </p>
        )
      ) : fortuneArchive ? (
        <>
          <h3 className={styles.fortuneArchiveHeading}>이번 주</h3>
          <FeedBoardTable
            items={[{ type: 'post', post: posts[0] }]}
            gossipReportStyle={gossipReportStyle}
            showDateInMeta={loungeDateMeta}
            hideAuthor={hideAuthor}
            showFortuneWeek
            surface={feedSurface}
            now={now}
          />
          {posts.length > 1 ? (
            <>
              <h3 className={styles.fortuneArchiveHeadingPast}>지난 주차</h3>
              <FeedBoardTable
                items={interleaveFeedAdSlots(posts.slice(1), 'singlePerScreen', FEED_AD_INTERVAL, includeFeedAds)}
                gossipReportStyle={gossipReportStyle}
                showDateInMeta={loungeDateMeta}
                hideAuthor={hideAuthor}
                showFortuneWeek
                surface={feedSurface}
                now={now}
              />
            </>
          ) : null}
        </>
      ) : boardList ? (
        <FeedBoardTable
          items={boardListWithAds!}
          gossipReportStyle={gossipReportStyle}
          showDateInMeta={loungeDateMeta}
          hideAuthor={hideAuthor}
          surface={feedSurface}
          now={now}
        />
      ) : (
        <ul className={styles.allFeed}>
          {cardGridWithAds!.map((item, i) =>
            item.type === 'post' ? (
              <li key={item.post.id}>
                <FeedPostCard post={item.post} imagePriority={i < 4} surface={feedSurface} now={now} />
              </li>
            ) : (
              <li key={`feed-ad-${item.slotIndex}`} className={styles.feedAdRow}>
                <AdBanner variant="kakao-infeed" remountKey={`feed-${item.slotIndex}`} />
              </li>
            )
          )}
        </ul>
      )}

      {showAllCardMoreBtn ? (
        <div className={styles.allFeedMoreWrap}>
          <button
            type="button"
            className={styles.allFeedMoreBtn}
            onClick={handleAllCardLoadMore}
            disabled={loading}
          >
            +더보기
          </button>
        </div>
      ) : null}

      {category !== null ? (
        <div ref={sentinelRef} className={styles.feedSentinel} aria-hidden />
      ) : null}

      {loading && posts.length > 0 ? (
        <p className={styles.feedLoadingMore} role="status">
          더 불러오는 중…
        </p>
      ) : null}

      {!hasMore && posts.length > 0 && (!allCardFeed || visibleCount >= posts.length) ? (
        <p className={styles.feedEndNote} role="status">
          모든 글을 불러왔습니다.
        </p>
      ) : null}
    </>
  );
}
