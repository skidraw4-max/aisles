import { Prisma } from '@prisma/client';
import type { Category } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { clipHomeFeedContent } from '@/lib/home-feed-resilience';
import {
  FEED_SORT_CANDIDATE_LIMIT,
  feedSortNeedsUnwindowedFallback,
  feedSortSince,
  paginateSorted,
  sortFeedPosts,
  type FeedSort,
} from '@/lib/feed-sort';

/** 피드·쇼케이스에 필요한 Post 스칼라만 조회 (aiFortunePayload·원문 URL 등 대용량 컬럼 제외) */
export const HOME_FEED_SELECT = {
  id: true,
  category: true,
  title: true,
  content: true,
  thumbnail: true,
  attachmentUrls: true,
  views: true,
  likeCount: true,
  isFeatured: true,
  featuredOnHome: true,
  launchBannerUntil: true,
  aiFortuneWeekKey: true,
  tags: true,
  createdAt: true,
  author: { select: { username: true } },
  launchInfo: { select: { serviceUrl: true, status: true } },
  _count: { select: { comments: true } },
  metadata: { select: { params: true } },
} as const satisfies Prisma.PostSelect;

/** @deprecated `select: HOME_FEED_SELECT` 사용 */
export const HOME_FEED_INCLUDE = HOME_FEED_SELECT;

export type HomeFeedPost = Prisma.PostGetPayload<{ select: typeof HOME_FEED_SELECT }>;

/** 클라이언트·JSON으로 넘길 때 `_count` 등이 누락되지 않도록 댓글 수를 평문 필드로 둡니다. */
export type FeedPostJson = Omit<HomeFeedPost, 'createdAt' | '_count'> & {
  createdAt: string;
  commentCount: number;
};

/** Prisma `Date` 또는 JSON/캐시에서 복원된 ISO 문자열 모두 처리 */
export function homeFeedCreatedAtToIso(createdAt: Date | string): string {
  if (createdAt instanceof Date) return createdAt.toISOString();
  if (typeof createdAt === 'string') return createdAt;
  return new Date(createdAt as unknown as string).toISOString();
}

function clipFeedPostContent<T extends { content: string | null }>(post: T): T {
  return { ...post, content: clipHomeFeedContent(post.content) };
}

export function serializeFeedPost(post: HomeFeedPost): FeedPostJson {
  const { createdAt, _count, content, ...rest } = post;
  return {
    ...rest,
    content: clipHomeFeedContent(content),
    createdAt: homeFeedCreatedAtToIso(createdAt as Date | string),
    commentCount: _count.comments,
  };
}

/** 에디터 픽 — 현재 필터(전체 또는 복도)에 맞는 featured 글 */
export async function fetchFeaturedForHome(category: Category | null): Promise<HomeFeedPost[]> {
  try {
    return await prisma.post.findMany({
      where: { isFeatured: true, ...(category ? { category } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 24,
      select: HOME_FEED_SELECT,
    });
  } catch (err) {
    console.error('[fetchFeaturedForHome]', { category, err });
    return [];
  }
}

export type FetchFeedPostsOptions = {
  /** 전체(ALL) 카드 피드에서 라운지·가십 글 제외 */
  excludeLoungeGossipFromAll?: boolean;
  /** 정렬. 기본 latest. AI_FORTUNE 복도는 항상 주차순(latest)으로 고정. */
  sort?: FeedSort;
};

/**
 * 메인 피드(비-featured만). 등록일 최신순.
 * `excludeIds`: 상단 쇼케이스에 이미 노출된 글 제외(중복 방지).
 */
export async function fetchFeedPosts(
  skip: number,
  take: number,
  category: Category | null,
  excludeIds: string[] = [],
  options: FetchFeedPostsOptions = {}
): Promise<{ posts: HomeFeedPost[]; hasMore: boolean }> {
  try {
    const excludeLoungeGossip = Boolean(
      !category && options.excludeLoungeGossipFromAll
    );
    const where = {
      isFeatured: false,
      ...(category
        ? { category }
        : excludeLoungeGossip
          ? { category: { notIn: ['LOUNGE', 'GOSSIP', 'AI_FORTUNE'] satisfies Category[] } }
          : {}),
      ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
    };

    const sort: FeedSort = category === 'AI_FORTUNE' ? 'latest' : (options.sort ?? 'latest');

    if (sort !== 'latest') {
      const now = new Date();
      let candidates = await prisma.post.findMany({
        where: { ...where, createdAt: { gte: feedSortSince(now) } },
        orderBy: { createdAt: 'desc' },
        take: FEED_SORT_CANDIDATE_LIMIT,
        select: HOME_FEED_SELECT,
      });
      if (feedSortNeedsUnwindowedFallback(candidates.length)) {
        candidates = await prisma.post.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: FEED_SORT_CANDIDATE_LIMIT,
          select: HOME_FEED_SELECT,
        });
      }
      const { posts: page, hasMore } = paginateSorted(
        sortFeedPosts(candidates, sort, now),
        skip,
        take
      );
      return { posts: page.map(clipFeedPostContent), hasMore };
    }

    const orderBy: Prisma.PostOrderByWithRelationInput | Prisma.PostOrderByWithRelationInput[] =
      category === 'AI_FORTUNE'
        ? [{ aiFortuneWeekKey: 'desc' }, { createdAt: 'desc' }]
        : { createdAt: 'desc' };

    const posts = await prisma.post.findMany({
      where,
      orderBy,
      skip,
      take: take + 1,
      select: HOME_FEED_SELECT,
    });
    const hasMore = posts.length > take;
    const sliced = hasMore ? posts.slice(0, take) : posts;
    // Clip before unstable_cache / RSC so LOUNGE bodies do not bloat the payload.
    return { posts: sliced.map(clipFeedPostContent), hasMore };
  } catch (err) {
    // Rethrow so unstable_cache does not store a poisoned empty success for 60s.
    // `/api/feed` catches and returns `{ posts: [], hasMore: false }` instead.
    console.error('[fetchFeedPosts]', { category, skip, take, err });
    throw err;
  }
}
