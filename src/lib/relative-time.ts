const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** 시계 오차 허용: 이 값 이하의 미래 시각은 "방금"으로 처리 */
const FUTURE_SKEW_MS = 5 * MIN;

/** 이 일수 이상이면 상대시간을 쓰지 않고 호출 측이 절대 날짜를 유지 */
const RELATIVE_MAX_DAYS = 7;

function parseMs(iso: string): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * "방금 / N분 전 / N시간 전 / N일 전". 7일 이상·잘못된 입력·먼 미래는 null (절대 날짜 유지).
 */
export function formatRelativeKo(iso: string, now: Date): string | null {
  const t = parseMs(iso);
  if (t === null) return null;
  const diff = now.getTime() - t;
  if (diff < 0) return -diff <= FUTURE_SKEW_MS ? '방금' : null;
  if (diff < MIN) return '방금';
  if (diff < HOUR) return `${Math.floor(diff / MIN)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  const days = Math.floor(diff / DAY);
  if (days < RELATIVE_MAX_DAYS) return `${days}일 전`;
  return null;
}

/** 등록 후 `withinHours`(기본 24h) 미만이면 NEW. 미래·잘못된 날짜는 false. */
export function isNewPost(iso: string, now: Date, withinHours = 24): boolean {
  const t = parseMs(iso);
  if (t === null) return false;
  const diff = now.getTime() - t;
  if (diff < -FUTURE_SKEW_MS) return false;
  return diff < withinHours * HOUR;
}
