/**
 * 목록·검색·스니펫용. 제한적 마크다운 기호만 제거해 raw `##`/`**` 노출을 막는다.
 * HTML로 변환하지 않으며, XSS 표면을 늘리지 않는다.
 */
export function stripMarkdownMarkers(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
