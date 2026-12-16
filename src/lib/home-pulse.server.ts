import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import {
  homePulseSince,
  normalizeHomePulse,
  type HomePulse,
} from '@/lib/home-pulse-format';

const HOME_PULSE_REVALIDATE_SEC = 60;

async function fetchHomePulseUncached(): Promise<HomePulse> {
  const since = homePulseSince(new Date());
  /** B-first: AI 뉴스(LOUNGE)만 집계해 홈 활성도 문구와 실제 물량을 맞춘다. */
  const [posts24h, comments24h] = await Promise.all([
    prisma.post.count({ where: { category: 'LOUNGE', createdAt: { gte: since } } }),
    prisma.comment.count({
      where: { createdAt: { gte: since }, post: { category: 'LOUNGE' } },
    }),
  ]);
  return normalizeHomePulse({ posts24h, comments24h });
}

/**
 * 최근 24시간 LOUNGE(AI 뉴스) 신규 글·댓글 수.
 * 장식 요소이므로 조회 실패 시 null(띠 숨김) — 홈 렌더를 막지 않는다.
 * 태그 `home-page`로 글·댓글 변경 시 함께 무효화된다.
 */
export async function getHomePulse(): Promise<HomePulse | null> {
  try {
    return await unstable_cache(fetchHomePulseUncached, ['home-pulse-v2-lounge'], {
      revalidate: HOME_PULSE_REVALIDATE_SEC,
      tags: ['home-page', 'home-pulse'],
    })();
  } catch (err) {
    console.error('[getHomePulse]', err);
    return null;
  }
}
