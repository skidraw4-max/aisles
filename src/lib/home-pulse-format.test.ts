import assert from 'node:assert/strict';
import { test } from 'node:test';
import { homePulseSince, homePulseSummary, normalizeHomePulse } from './home-pulse-format';

test('homePulseSummary: hidden when nothing happened or data is missing', () => {
  assert.equal(homePulseSummary(null), null);
  assert.equal(homePulseSummary({ posts24h: 0, comments24h: 0 }), null);
});

test('homePulseSummary: both counts (AI 뉴스 wording)', () => {
  assert.equal(
    homePulseSummary({ posts24h: 3, comments24h: 12 }),
    '최근 24시간 · AI 뉴스 3건 · 댓글 12개'
  );
});

test('homePulseSummary: only posts or only comments', () => {
  assert.equal(homePulseSummary({ posts24h: 2, comments24h: 0 }), '최근 24시간 · AI 뉴스 2건');
  assert.equal(homePulseSummary({ posts24h: 0, comments24h: 5 }), '최근 24시간 · 댓글 5개');
});

test('homePulseSummary: groups thousands with commas', () => {
  assert.equal(
    homePulseSummary({ posts24h: 1234, comments24h: 0 }),
    '최근 24시간 · AI 뉴스 1,234건'
  );
});

test('normalizeHomePulse: clamps negative, NaN, fractional and non-numeric to safe integers', () => {
  assert.deepEqual(normalizeHomePulse({ posts24h: -4, comments24h: Number.NaN }), {
    posts24h: 0,
    comments24h: 0,
  });
  assert.deepEqual(normalizeHomePulse({ posts24h: 2.9, comments24h: 7 }), {
    posts24h: 2,
    comments24h: 7,
  });
  assert.deepEqual(
    normalizeHomePulse({ posts24h: '5' as unknown as number, comments24h: undefined as unknown as number }),
    { posts24h: 0, comments24h: 0 }
  );
});

test('homePulseSince: exactly 24 hours before now', () => {
  const now = new Date('2026-12-14T12:00:00.000Z');
  assert.equal(homePulseSince(now).toISOString(), '2026-12-13T12:00:00.000Z');
});
