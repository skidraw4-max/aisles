/**
 * Static role illustrations for the seven main menus.
 * They describe the page, not the current counts or a review verdict.
 */
export const PAGE_GUIDES = [
  { id: 'home', sentence: '오늘 할 일과 최근 심사를 보는 화면입니다.', src: '/jury/guides/home.webp', width: 640, height: 360 },
  { id: 'evidence', sentence: '심사에 쓸 근거를 만들고 심사를 요청하는 화면입니다.', src: '/jury/guides/evidence.webp', width: 640, height: 360 },
  { id: 'reviews', sentence: '끝난 심사의 결론과 요약을 비교하는 화면입니다.', src: '/jury/guides/reviews.webp', width: 640, height: 360 },
  { id: 'services', sentence: '심사가 바라보는 서비스 연결을 보는 화면입니다.', src: '/jury/guides/services.webp', width: 640, height: 360 },
  { id: 'improvements', sentence: '심사에서 나온 개선 작업의 진행을 보는 화면입니다.', src: '/jury/guides/improvements.webp', width: 640, height: 360 },
  { id: 'audit', sentence: '누가 언제 무엇을 했는지 보는 화면입니다.', src: '/jury/guides/audit.webp', width: 640, height: 360 },
  { id: 'settings', sentence: '조직, 구성원, 연결을 관리하는 화면입니다.', src: '/jury/guides/settings.webp', width: 640, height: 360 },
] as const;

export type PageGuideId = (typeof PAGE_GUIDES)[number]['id'];

export function pageGuideById(id: PageGuideId) {
  const guide = PAGE_GUIDES.find((item) => item.id === id);
  if (!guide) throw new Error(`unknown page guide: ${id}`);
  return guide;
}
