/** 광고 미충전 시 빈 박스를 접기 전 대기(ms). */
export const AD_EMPTY_COLLAPSE_MS = 4500;

/**
 * Kakao AdFit 등이 슬롯을 채웠는지 DOM으로 판별.
 * iframe이 있거나 ins가 눈에 보이는 높이면 충전으로 본다.
 */
export function adSlotLooksFilled(root: Element | null): boolean {
  if (!root) return false;
  const iframe = root.querySelector('iframe');
  if (iframe && iframe.clientHeight > 0) return true;
  const ins = root.querySelector('ins.kakao_ad_area');
  if (ins instanceof HTMLElement) {
    const visible = ins.style.display !== 'none' && ins.clientHeight > 8;
    if (visible) return true;
  }
  return false;
}
