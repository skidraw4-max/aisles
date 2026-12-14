import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatRelativeKo, isNewPost } from './relative-time';

const NOW = new Date('2026-12-14T12:00:00.000Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

test('formatRelativeKo: under a minute is 방금', () => {
  assert.equal(formatRelativeKo(ago(0), NOW), '방금');
  assert.equal(formatRelativeKo(ago(59 * SEC), NOW), '방금');
});

test('formatRelativeKo: minutes', () => {
  assert.equal(formatRelativeKo(ago(MIN), NOW), '1분 전');
  assert.equal(formatRelativeKo(ago(59 * MIN), NOW), '59분 전');
});

test('formatRelativeKo: hours', () => {
  assert.equal(formatRelativeKo(ago(HOUR), NOW), '1시간 전');
  assert.equal(formatRelativeKo(ago(23 * HOUR), NOW), '23시간 전');
});

test('formatRelativeKo: days up to 6', () => {
  assert.equal(formatRelativeKo(ago(DAY), NOW), '1일 전');
  assert.equal(formatRelativeKo(ago(6 * DAY), NOW), '6일 전');
});

test('formatRelativeKo: 7 days or more returns null so callers keep the absolute date', () => {
  assert.equal(formatRelativeKo(ago(7 * DAY), NOW), null);
  assert.equal(formatRelativeKo(ago(90 * DAY), NOW), null);
});

test('formatRelativeKo: small clock skew into the future is 방금, far future is null', () => {
  assert.equal(formatRelativeKo(new Date(NOW.getTime() + 30 * SEC).toISOString(), NOW), '방금');
  assert.equal(formatRelativeKo(new Date(NOW.getTime() + 10 * MIN).toISOString(), NOW), null);
});

test('formatRelativeKo: invalid input returns null', () => {
  assert.equal(formatRelativeKo('not-a-date', NOW), null);
  assert.equal(formatRelativeKo('', NOW), null);
});

test('isNewPost: true within 24h, false at or after 24h', () => {
  assert.equal(isNewPost(ago(0), NOW), true);
  assert.equal(isNewPost(ago(23 * HOUR + 59 * MIN), NOW), true);
  assert.equal(isNewPost(ago(24 * HOUR), NOW), false);
  assert.equal(isNewPost(ago(3 * DAY), NOW), false);
});

test('isNewPost: honors a custom window and rejects invalid or future-far dates', () => {
  assert.equal(isNewPost(ago(5 * HOUR), NOW, 6), true);
  assert.equal(isNewPost(ago(7 * HOUR), NOW, 6), false);
  assert.equal(isNewPost('nope', NOW), false);
  assert.equal(isNewPost(new Date(NOW.getTime() + HOUR).toISOString(), NOW), false);
});
