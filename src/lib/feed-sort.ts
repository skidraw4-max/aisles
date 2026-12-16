export type FeedSort = 'latest' | 'popular' | 'comments';

export const FEED_SORT_WINDOW_DAYS = 7;
/** 인기/댓글순은 최근 N일 글 중 상위 후보만 앱에서 정렬 (본문 포함 행 수 상한) */
export const FEED_SORT_CANDIDATE_LIMIT = 120;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** 인기 점수 반감기(시간): 이 시간만큼 지나면 점수가 절반 */
const POPULARITY_HALF_LIFE_H = 48;

export type SortablePost = {
  createdAt: Date | string;
  views: number;
  likeCount: number;
  _count: { comments: number };
};

/** URL·쿼리 입력은 화이트리스트만 허용, 그 외는 latest */
export function parseFeedSort(v: string | string[] | null | undefined): FeedSort {
  const raw = Array.isArray(v) ? v[0] : v;
  return raw === 'popular' || raw === 'comments' ? raw : 'latest';
}

export function feedSortSince(now: Date): Date {
  return new Date(now.getTime() - FEED_SORT_WINDOW_DAYS * DAY_MS);
}

/**
 * 인기/댓글순 1차 조회(최근 N일)가 0건이면 윈도우 없이 재조회한다.
 * LAB 등 오래된 글만 있는 복도에서 빈 상태로 오인되는 것을 막는다.
 */
export function feedSortNeedsUnwindowedFallback(windowedCandidateCount: number): boolean {
  return windowedCandidateCount === 0;
}

function num(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0;
}

function createdMs(p: { createdAt: Date | string }): number {
  const t = (p.createdAt instanceof Date ? p.createdAt : new Date(p.createdAt)).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/** (조회 + 좋아요×3 + 댓글×5) / (1 + 경과시간/48h) */
export function feedPopularityScore(p: SortablePost, now: Date): number {
  const raw = num(p.views) + num(p.likeCount) * 3 + num(p._count?.comments) * 5;
  const ageH = Math.max(0, (now.getTime() - createdMs(p)) / HOUR_MS);
  return raw / (1 + ageH / POPULARITY_HALF_LIFE_H);
}

/** 입력을 변경하지 않고 정렬본 반환. 동점은 최신순 → id 오름차순. */
export function sortFeedPosts<T extends SortablePost & { id?: string }>(
  posts: readonly T[],
  sort: FeedSort,
  now: Date
): T[] {
  const byNewest = (a: T, b: T) =>
    createdMs(b) - createdMs(a) || String(a.id ?? '').localeCompare(String(b.id ?? ''));
  const out = [...posts];
  if (sort === 'latest') return out.sort(byNewest);
  if (sort === 'comments') {
    return out.sort((a, b) => num(b._count?.comments) - num(a._count?.comments) || byNewest(a, b));
  }
  const score = new Map(out.map((p) => [p, feedPopularityScore(p, now)] as const));
  return out.sort((a, b) => (score.get(b)! - score.get(a)!) || byNewest(a, b));
}

export function paginateSorted<T>(
  sorted: readonly T[],
  skip: number,
  take: number
): { posts: T[]; hasMore: boolean } {
  const start = Math.max(0, skip);
  const end = start + Math.max(0, take);
  return { posts: sorted.slice(start, end), hasMore: sorted.length > end };
}

/** 복도(category)만 유지하고 sort를 교체한 홈 URL. latest는 sort 파라미터 생략. */
export function feedSortHref(currentSearch: string, sort: FeedSort): string {
  const cur = new URLSearchParams(currentSearch);
  const next = new URLSearchParams();
  const category = cur.get('category');
  if (category) next.set('category', category);
  if (sort !== 'latest') next.set('sort', sort);
  const qs = next.toString();
  return qs ? `/?${qs}` : '/';
}
