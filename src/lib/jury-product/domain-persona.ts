/** Fixed domain opinions. Customers pick an id. They never write the prompt. */

export const DOMAIN_PERSONAS = [
  {
    id: 'commerce',
    name: '커머스',
    looksAt: '상품을 찾고 가격과 조건을 비교한 뒤 장바구니와 결제까지 이어지는 흐름',
    avoids: '매출이 늘거나 줄었다고 단정하지 않음',
  },
  {
    id: 'education',
    name: '교육',
    looksAt: '학습 목표가 보이는지, 진행이 이어지는지, 이해했는지 확인하는 단계가 있는지',
    avoids: '학습 효과를 수치 없이 단정하지 않음',
  },
  {
    id: 'healthcare',
    name: '의료',
    looksAt: '안내가 명확한지, 주의 문구가 있는지, 다음에 할 행동이 보이는지',
    avoids: '진단, 치료 효과, 의학적 안전을 단정하지 않음',
  },
  {
    id: 'finance',
    name: '금융',
    looksAt: '조건, 비용, 위험 고지, 신청 단계가 구분되는지',
    avoids: '수익, 손실, 원금 보장을 단정하지 않음',
  },
  {
    id: 'local',
    name: '지역 서비스',
    looksAt: '위치, 영업 시간, 방문, 연락으로 이어지는 정보',
    avoids: '지역 수요나 방문 증가를 단정하지 않음',
  },
  {
    id: 'content',
    name: '콘텐츠',
    looksAt: '제목, 읽는 순서, 다음 콘텐츠로 이어지는 흐름',
    avoids: '조회나 구독의 원인을 단정하지 않음',
  },
] as const;

export type DomainPersonaId = (typeof DOMAIN_PERSONAS)[number]['id'];
export type DomainPersona = (typeof DOMAIN_PERSONAS)[number];
export type DomainConnectionMode = 'INHERIT' | 'SET' | 'CLEAR';

export const DOMAIN_SETTING_NOTES = [
  '분야 위원은 다섯 위원의 점수와 토론을 바꾸지 않아요. 고른 분야의 독립 의견 하나만 더합니다.',
  '분야 의견은 근거가 아니에요. 종합 의견은 기존 근거로 결론을 유지하고, 분야 의견은 참고로만 봅니다.',
  '분야를 고르지 않으면 지금처럼 다섯 위원만 심사해요.',
  '문장은 직접 쓸 수 없어요. 아래 목록만 고를 수 있어요.',
  '분야를 고르면 심사 한 건의 모델 호출이 한 번 늘어요. 토론과 보정 단계는 늘지 않아요.',
] as const;

export const DOMAIN_CONNECTION_NOTES = [
  '조직에서 고른 분야가 이 서비스의 기본값이에요.',
  '이 서비스만 다른 분야를 고르거나, 이 서비스만 분야 없이 심사할 수 있어요.',
] as const;

export function domainNounEnding(name: string): '예요' | '이에요' {
  const last = Array.from(name).at(-1) ?? '';
  const code = last.codePointAt(0) ?? 0;
  if (code < 0xac00 || code > 0xd7a3) return '예요';
  return (code - 0xac00) % 28 === 0 ? '예요' : '이에요';
}

export function domainCurrentServiceText(name: string | null): string {
  return name ? `현재 이 서비스는 ${name}${domainNounEnding(name)}.` : '현재 이 서비스는 사용 안 함이에요.';
}

export function domainCurrentTenantText(name: string | null): string {
  return name ? `현재 조직 기본 분야는 ${name}${domainNounEnding(name)}.` : '현재 조직 기본 분야는 사용 안 함이에요.';
}

export function domainServiceOffText(): string {
  return '이 서비스는 다섯 위원만 심사해요.';
}

export function domainTenantOffText(): string {
  return '서비스에서 따로 고르지 않은 연결은 다섯 위원만 심사해요.';
}

export function domainInheritText(tenantName: string): string {
  if (tenantName === '없음') return '관리에 저장된 분야를 따라요. 현재는 없어요.';
  return `관리에 저장된 분야를 따라요. 현재는 ${tenantName}${domainNounEnding(tenantName)}.`;
}

export function domainPersonaById(id: string | null | undefined): DomainPersona | null {
  if (!id) return null;
  return DOMAIN_PERSONAS.find((persona) => persona.id === id) ?? null;
}

export function resolveDomainPersona(input: {
  tenantPersonaId: string | null;
  connectionMode: DomainConnectionMode;
  connectionPersonaId: string | null;
}): DomainPersona | null {
  if (input.connectionMode === 'CLEAR') return null;
  if (input.connectionMode === 'SET') return domainPersonaById(input.connectionPersonaId);
  return domainPersonaById(input.tenantPersonaId);
}

export function planDomainChoice(input: {
  scope: 'tenant' | 'connection';
  choice: string;
}):
  | { ok: false; reason: 'invalid' }
  | { ok: true; scope: 'tenant'; personaId: string | null }
  | { ok: true; scope: 'connection'; mode: DomainConnectionMode; personaId: string | null } {
  const choice = input.choice.trim();
  if (input.scope === 'tenant') {
    if (!choice || choice === 'none') return { ok: true, scope: 'tenant', personaId: null };
    if (!domainPersonaById(choice)) return { ok: false, reason: 'invalid' };
    return { ok: true, scope: 'tenant', personaId: choice };
  }
  if (choice === 'inherit') return { ok: true, scope: 'connection', mode: 'INHERIT', personaId: null };
  if (choice === 'clear') return { ok: true, scope: 'connection', mode: 'CLEAR', personaId: null };
  if (!domainPersonaById(choice)) return { ok: false, reason: 'invalid' };
  return { ok: true, scope: 'connection', mode: 'SET', personaId: choice };
}
