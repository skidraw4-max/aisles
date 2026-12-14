import { juryHref } from './jury-url';

/** Phone portrait, and short phone landscape. Desktop windows wider than 932px stay on the horizontal nav. */
export const MOBILE_NAV_QUERY = '(max-width: 720px), (max-height: 500px) and (max-width: 932px)';

export const PRODUCT_NAV = [
  { href: juryHref('/'), label: '홈' },
  { href: juryHref('/evidence'), label: '심사 요청' },
  { href: juryHref('/reviews'), label: '결과' },
  { href: juryHref('/services'), label: '서비스' },
  { href: juryHref('/improvements'), label: '개선' },
  { href: juryHref('/audit'), label: '감사 이력' },
  { href: juryHref('/settings'), label: '관리' },
] as const;

const EXTRA_SECTIONS: readonly [string, string][] = [
  ['/operations', '운영 지표'],
  ['/automation', '자동화'],
  ['/agents', '에이전트'],
  ['/discovery', '탐색'],
  ['/organization', '조직'],
  ['/signups', '가입 관리'],
  ['/access', '가입 확인'],
  ['/billing', '이용권'],
];

function sectionPath(pathname: string): string {
  const raw = pathname.trim();
  try {
    if (raw.startsWith('http://') || raw.startsWith('https://')) return new URL(raw).pathname;
  } catch {
    return raw;
  }
  return raw.length > 1 && raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

function pathMatches(path: string, href: string): boolean {
  const target = sectionPath(href);
  return path === target || path.startsWith(`${target}/`);
}

/** Section matching keeps an unregistered route off the `/jury` prefix. `juryHref('/organization')` is `/jury`. */
function sectionHref(route: string): string {
  const linked = sectionPath(juryHref(route));
  if (linked === '/jury' && route !== '/' && route !== '/dashboard') return `/jury${route}`;
  return linked;
}

/** Current section name for the one-line mobile bar. Unknown paths keep the product name. */
export function jurySectionLabel(pathname: string): string {
  const path = sectionPath(pathname);
  const home = sectionPath(juryHref('/'));
  if (path === '/' || path === '/jury' || path === home) return '홈';
  const ranked = [
    ...PRODUCT_NAV.filter((item) => item.label !== '홈').map((item) => ({ label: item.label, href: item.href })),
    ...EXTRA_SECTIONS.map(([href, label]) => ({ label, href: sectionHref(href) })),
  ].sort((a, b) => sectionPath(b.href).length - sectionPath(a.href).length);
  const match = ranked.find((item) => pathMatches(path, item.href));
  if (match) return match.label;
  const bare = EXTRA_SECTIONS.find(([href]) => pathMatches(path, href));
  return bare?.[1] ?? 'AIsles Jury';
}
