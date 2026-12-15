import type { Metadata } from 'next';
import { SEO_ROBOTS_PRIVATE, SEO_ROBOTS_PUBLIC } from '@/lib/seo-robots';
import { isJuryHost } from './jury-host';
import { juryAppOrigin } from './jury-url';

export const JURY_OG_IMAGE_PATH = '/jury/og-image.png';

export const JURY_OG_IMAGE_ALT =
  'AIsles Jury — AI 서비스를 근거 기반으로 심사·개선·재심사하는 플랫폼 미리보기 이미지';

/** Match middleware host resolution for metadata. */
export function requestHostname(hostHeader: string | null, forwardedHost: string | null): string {
  const host = forwardedHost?.split(',')[0]?.trim() || hostHeader || '';
  return host.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
}

/**
 * Public marketing/legal surfaces on the Jury host may be indexed.
 * Console routes stay noindex.
 */
export function isJuryPublicPath(pathname: string | null | undefined): boolean {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) return false;
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const internal = path === '/jury' ? '/' : path.startsWith('/jury/') ? path.slice('/jury'.length) : path;
  if (internal === '/' || internal === '') return true;
  if (internal === '/login' || internal === '/signup') return true;
  if (internal === '/legal/terms' || internal === '/legal/privacy') return true;
  return false;
}

/** Open Graph for jury.aisleshub.com only; hub /jury paths keep the root AIsle preview. */
export function juryHostOpenGraphMetadata(
  hostname: string,
  pathname: string | null = '/',
): Metadata | null {
  if (!isJuryHost(hostname)) return null;
  const origin = juryAppOrigin() ?? `https://${hostname}`;
  const title = 'AIsles Jury';
  const description =
    '연결한 서비스 근거로 AI 심사를 실행하고, 개선과 재심사까지 품질 결정을 기록합니다.';
  const image = {
    url: JURY_OG_IMAGE_PATH,
    width: 1200,
    height: 630,
    alt: JURY_OG_IMAGE_ALT,
  };
  const publicPath = isJuryPublicPath(pathname);
  return {
    metadataBase: new URL(origin),
    title,
    description,
    applicationName: 'AIsles Jury',
    robots: publicPath ? SEO_ROBOTS_PUBLIC : SEO_ROBOTS_PRIVATE,
    openGraph: {
      type: 'website',
      locale: 'ko_KR',
      url: origin,
      siteName: 'AIsles Jury',
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    alternates: {
      canonical: publicPath ? origin : undefined,
    },
  };
}
