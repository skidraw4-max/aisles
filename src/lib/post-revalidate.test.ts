/**
 * Run: node --import tsx --test src/lib/post-revalidate.test.ts
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  HOME_CACHE_TAGS,
  HOME_ACTIVITY_CACHE_TAGS,
  homePathsToRevalidate,
  revalidateHomeCaches,
} from './post-revalidate';

describe('post revalidate helpers', () => {
  it('includes home-page and home-quasar tags so new posts invalidate AI Work', () => {
    assert.ok(HOME_CACHE_TAGS.includes('home-page'));
    assert.ok(HOME_CACHE_TAGS.includes('home-quasar'));
  });

  it('revalidates home and post detail paths', () => {
    const paths = homePathsToRevalidate('abc-123');
    assert.ok(paths.includes('/'));
    assert.ok(paths.includes('/post/abc-123'));
  });

  it('activity tags (comments) cover the home feed and quasar board', () => {
    assert.ok(HOME_ACTIVITY_CACHE_TAGS.includes('home-page'));
    assert.ok(HOME_ACTIVITY_CACHE_TAGS.includes('home-quasar'));
  });

  it('revalidateHomeCaches clears activity tags and the home path only', () => {
    const tags: string[] = [];
    const paths: string[] = [];
    revalidateHomeCaches({
      tag: (t) => void tags.push(t),
      path: (p) => void paths.push(p),
    });
    assert.deepEqual(tags, [...HOME_ACTIVITY_CACHE_TAGS]);
    assert.deepEqual(paths, ['/']);
  });

  it('revalidateHomeCaches is a no-op outside a Next request', () => {
    assert.doesNotThrow(() =>
      revalidateHomeCaches({
        tag: () => {
          throw new Error('static generation store missing');
        },
        path: () => {},
      })
    );
  });

  it('revalidateHomeCaches rethrows unexpected errors', () => {
    assert.throws(
      () =>
        revalidateHomeCaches({
          tag: () => {
            throw new Error('boom');
          },
          path: () => {},
        }),
      /boom/
    );
  });
});
