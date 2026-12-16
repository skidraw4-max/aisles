export type HomePulse = { posts24h: number; comments24h: number };

const DAY_MS = 24 * 60 * 60 * 1000;

function safeCount(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

export function normalizeHomePulse(input: HomePulse): HomePulse {
  return { posts24h: safeCount(input.posts24h), comments24h: safeCount(input.comments24h) };
}

export function homePulseSince(now: Date): Date {
  return new Date(now.getTime() - DAY_MS);
}

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

/** 홈 상단 띠 문구(AI 뉴스/LOUNGE 기준). 데이터가 없거나 활동이 0이면 null(띠 숨김). */
export function homePulseSummary(pulse: HomePulse | null): string | null {
  if (!pulse) return null;
  const { posts24h, comments24h } = normalizeHomePulse(pulse);
  const parts: string[] = [];
  if (posts24h > 0) parts.push(`AI 뉴스 ${fmt(posts24h)}건`);
  if (comments24h > 0) parts.push(`댓글 ${fmt(comments24h)}개`);
  if (parts.length === 0) return null;
  return `최근 24시간 · ${parts.join(' · ')}`;
}
