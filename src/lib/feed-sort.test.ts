import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FEED_SORT_CANDIDATE_LIMIT,
  FEED_SORT_WINDOW_DAYS,
  feedPopularityScore,
  feedSortHref,
  feedSortNeedsUnwindowedFallback,
  feedSortSince,
  paginateSorted,
  parseFeedSort,
  sortFeedPosts,
  type SortablePost,
} from './feed-sort';

const NOW = new Date('2026-12-14T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const ago = (h: number) => new Date(NOW.getTime() - h * HOUR);

function post(
  id: string,
  hoursAgo: number,
  o: { views?: number; likeCount?: number; comments?: number } = {}
): SortablePost & { id: string } {
  return {
    id,
    createdAt: ago(hoursAgo),
    views: o.views ?? 0,
    likeCount: o.likeCount ?? 0,
    _count: { comments: o.comments ?? 0 },
  };
}

test('parseFeedSort: whitelist, anything else is latest', () => {
  assert.equal(parseFeedSort('popular'), 'popular');
  assert.equal(parseFeedSort('comments'), 'comments');
  assert.equal(parseFeedSort('latest'), 'latest');
  assert.equal(parseFeedSort('POPULAR'), 'latest');
  assert.equal(parseFeedSort("popular'; DROP TABLE posts;--"), 'latest');
  assert.equal(parseFeedSort(''), 'latest');
  assert.equal(parseFeedSort(null), 'latest');
  assert.equal(parseFeedSort(undefined), 'latest');
  assert.equal(parseFeedSort(['popular', 'comments']), 'popular');
});

test('feedPopularityScore: weights views, likes x3, comments x5 and decays with age', () => {
  const fresh = feedPopularityScore(post('a', 0, { views: 10, likeCount: 2, comments: 1 }), NOW);
  assert.equal(fresh, 10 + 6 + 5);
  const older = feedPopularityScore(post('b', 48, { views: 10, likeCount: 2, comments: 1 }), NOW);
  assert.ok(older < fresh);
  assert.equal(older, (10 + 6 + 5) / 2);
});

test('feedPopularityScore: invalid numbers never produce NaN', () => {
  const p = {
    id: 'x',
    createdAt: ago(1),
    views: Number.NaN,
    likeCount: -3,
    _count: { comments: Number.NaN },
  } as SortablePost;
  assert.equal(feedPopularityScore(p, NOW), 0);
});

test('sortFeedPosts latest keeps newest first and does not mutate input', () => {
  const input = [post('old', 10), post('new', 1), post('mid', 5)];
  const snapshot = input.map((p) => p.id);
  const out = sortFeedPosts(input, 'latest', NOW);
  assert.deepEqual(out.map((p) => p.id), ['new', 'mid', 'old']);
  assert.deepEqual(input.map((p) => p.id), snapshot);
});

test('sortFeedPosts popular orders by decayed score, ties fall back to newest then id', () => {
  const out = sortFeedPosts(
    [
      post('quiet-new', 1, { views: 1 }),
      post('hot-old', 40, { views: 400, likeCount: 20, comments: 10 }),
      post('hot-new', 2, { views: 100, likeCount: 10, comments: 5 }),
    ],
    'popular',
    NOW
  );
  assert.deepEqual(out.map((p) => p.id), ['hot-old', 'hot-new', 'quiet-new']);

  const ties = sortFeedPosts([post('b', 3), post('a', 3), post('c', 1)], 'popular', NOW);
  assert.deepEqual(ties.map((p) => p.id), ['c', 'a', 'b']);
});

test('sortFeedPosts comments orders by comment count, ties newest first', () => {
  const out = sortFeedPosts(
    [
      post('few', 1, { comments: 1 }),
      post('many-old', 30, { comments: 9 }),
      post('many-new', 2, { comments: 9 }),
    ],
    'comments',
    NOW
  );
  assert.deepEqual(out.map((p) => p.id), ['many-new', 'many-old', 'few']);
});

test('paginateSorted slices skip/take and reports hasMore', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(paginateSorted(list, 0, 2), { posts: ['a', 'b'], hasMore: true });
  assert.deepEqual(paginateSorted(list, 4, 2), { posts: ['e'], hasMore: false });
  assert.deepEqual(paginateSorted(list, 5, 2), { posts: [], hasMore: false });
  assert.deepEqual(paginateSorted(list, 3, 2), { posts: ['d', 'e'], hasMore: false });
});

test('feedSortSince: window is FEED_SORT_WINDOW_DAYS before now; limit is bounded', () => {
  assert.equal(
    feedSortSince(NOW).toISOString(),
    new Date(NOW.getTime() - FEED_SORT_WINDOW_DAYS * 24 * HOUR).toISOString()
  );
  assert.ok(FEED_SORT_CANDIDATE_LIMIT > 0 && FEED_SORT_CANDIDATE_LIMIT <= 200);
});

test('feedSortHref keeps the corridor, drops sort for latest, ignores unrelated params', () => {
  assert.equal(feedSortHref('category=LAB', 'popular'), '/?category=LAB&sort=popular');
  assert.equal(feedSortHref('category=LAB&sort=popular', 'latest'), '/?category=LAB');
  assert.equal(feedSortHref('', 'comments'), '/?sort=comments');
  assert.equal(feedSortHref('', 'latest'), '/');
  assert.equal(feedSortHref('category=GALLERY&sort=comments&utm=x', 'popular'), '/?category=GALLERY&sort=popular');
});

test('feedSortNeedsUnwindowedFallback: only when the 7-day window returned zero candidates', () => {
  assert.equal(feedSortNeedsUnwindowedFallback(0), true);
  assert.equal(feedSortNeedsUnwindowedFallback(1), false);
  assert.equal(feedSortNeedsUnwindowedFallback(12), false);
});
