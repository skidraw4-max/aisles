/**
 * B-first 레시피 승격 조건 (운영·후속 UI용).
 * 최근 30일 LAB(RECIPE)+GALLERY 신규 ≥ minPosts 이고 운영자 외 작성자가 1명 이상.
 */
export const RECIPE_PROMOTION_WINDOW_DAYS = 30;
export const RECIPE_PROMOTION_MIN_POSTS = 10;

export type RecipePromotionInput = {
  labGalleryPostsInWindow: number;
  nonOperatorAuthorCount: number;
};

export function recipePromotionEligible(
  input: RecipePromotionInput,
  opts?: { minPosts?: number }
): boolean {
  const minPosts = opts?.minPosts ?? RECIPE_PROMOTION_MIN_POSTS;
  const posts =
    typeof input.labGalleryPostsInWindow === 'number' && Number.isFinite(input.labGalleryPostsInWindow)
      ? Math.floor(input.labGalleryPostsInWindow)
      : 0;
  const authors =
    typeof input.nonOperatorAuthorCount === 'number' && Number.isFinite(input.nonOperatorAuthorCount)
      ? Math.floor(input.nonOperatorAuthorCount)
      : 0;
  return posts >= minPosts && authors >= 1;
}
