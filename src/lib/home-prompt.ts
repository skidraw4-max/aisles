import { defaultUiLabelMap } from '@/lib/ui-config-defaults';

/** LOUNGE(AI 트렌드) 복도 글쓰기 진입. 비로그인 시 /upload 페이지가 로그인으로 보낸다. */
export const HOME_PROMPT_UPLOAD_HREF = '/upload?category=LOUNGE';

export type HomePromptCardData = {
  title: string;
  body: string;
  ctaLabel: string;
  href: string;
};

const DEFAULTS = defaultUiLabelMap();

function pick(ui: Record<string, string>, key: string): string {
  return (ui[key] ?? '').trim() || (DEFAULTS[key] ?? '').trim();
}

/**
 * "이번 주 질문" 카드 데이터. 운영자가 UI 설정(`home.prompt.*`)으로 문구를 교체하거나
 * `home.prompt.enabled = 0`으로 숨긴다. 본문이 비어 있으면 카드를 보여주지 않는다.
 */
export function homePromptCard(ui: Record<string, string>): HomePromptCardData | null {
  const enabled = (ui['home.prompt.enabled'] ?? DEFAULTS['home.prompt.enabled'] ?? '1').trim();
  if (enabled === '0') return null;
  // 본문은 비우면 숨김 의도이므로 기본값으로 대체하지 않는다. (키 자체가 없을 때만 기본값)
  const hasBodyKey = Object.prototype.hasOwnProperty.call(ui, 'home.prompt.body');
  const body = hasBodyKey ? (ui['home.prompt.body'] ?? '').trim() : (DEFAULTS['home.prompt.body'] ?? '').trim();
  if (!body) return null;
  return {
    title: pick(ui, 'home.prompt.title'),
    body,
    ctaLabel: pick(ui, 'home.prompt.cta'),
    href: HOME_PROMPT_UPLOAD_HREF,
  };
}
