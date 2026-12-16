import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RECIPE_PROMOTION_MIN_POSTS,
  RECIPE_PROMOTION_WINDOW_DAYS,
  recipePromotionEligible,
} from './recipe-promotion';

test('recipe promotion thresholds match B-first decision', () => {
  assert.equal(RECIPE_PROMOTION_WINDOW_DAYS, 30);
  assert.equal(RECIPE_PROMOTION_MIN_POSTS, 10);
});

test('recipePromotionEligible requires volume and a non-operator author', () => {
  assert.equal(
    recipePromotionEligible({ labGalleryPostsInWindow: 10, nonOperatorAuthorCount: 1 }),
    true
  );
  assert.equal(
    recipePromotionEligible({ labGalleryPostsInWindow: 9, nonOperatorAuthorCount: 2 }),
    false
  );
  assert.equal(
    recipePromotionEligible({ labGalleryPostsInWindow: 50, nonOperatorAuthorCount: 0 }),
    false
  );
});
