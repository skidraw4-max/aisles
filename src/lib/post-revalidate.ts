import { revalidatePath, revalidateTag } from 'next/cache';

/** Tags cleared when a post is created/updated/deleted — home AI Work + feed. */
export const HOME_CACHE_TAGS = [
  'post-sidebar',
  'ai-fortune-latest',
  'home-page',
  'home-quasar',
] as const;

/** 댓글 등 "활동" 변경 시 홈 피드(댓글 수·pulse)·퀘이사 보드만 갱신 */
export const HOME_ACTIVITY_CACHE_TAGS = ['home-page', 'home-quasar'] as const;

export function homePathsToRevalidate(postId: string): string[] {
  return ['/', `/post/${postId}`];
}

type HomeRevalidateDeps = {
  tag: (tag: string) => void;
  path: (path: string) => void;
};

/**
 * 댓글 작성/삭제 후 홈 캐시 즉시 무효화. 게시글 상세(`post-*` 태그)는 호출 측이 별도로 처리한다.
 * Next 요청 밖(스크립트 등)에서는 no-op.
 */
export function revalidateHomeCaches(
  deps: HomeRevalidateDeps = { tag: (t) => revalidateTag(t), path: (p) => revalidatePath(p) }
) {
  try {
    for (const tag of HOME_ACTIVITY_CACHE_TAGS) deps.tag(tag);
    deps.path('/');
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('static generation store missing') || msg.includes('revalidate')) {
      console.warn('[revalidateHomeCaches] skipped outside Next request', { msg });
      return;
    }
    throw e;
  }
}

/** 게시글 본문·사이드바·OG·홈(퀘이사) 캐시 무효화 — CLI/스크립트 등 Next 요청 밖에서는 no-op */
export function revalidatePostCaches(postId: string) {
  try {
    revalidateTag(`post-${postId}`);
    for (const tag of HOME_CACHE_TAGS) {
      revalidateTag(tag);
    }
    for (const path of homePathsToRevalidate(postId)) {
      revalidatePath(path);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('static generation store missing') || msg.includes('revalidate')) {
      console.warn('[revalidatePostCaches] skipped outside Next request', { postId, msg });
      return;
    }
    throw e;
  }
}
