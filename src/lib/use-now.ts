'use client';

import { useEffect, useState } from 'react';

/**
 * 마운트 후에만 현재 시각을 제공한다(서버 렌더·하이드레이션 단계에서는 null).
 * ISR로 캐시된 HTML의 "방금" 같은 문구가 낡거나 하이드레이션 불일치가 나지 않도록,
 * 호출 측은 null일 때 절대 날짜를 그대로 렌더한다.
 */
export function useNow(tickMs = 60_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), tickMs);
    return () => window.clearInterval(id);
  }, [tickMs]);
  return now;
}
