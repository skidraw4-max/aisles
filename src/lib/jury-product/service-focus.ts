import { juryHref } from './jury-url';

export type ServiceFocus = 'screen' | 'scope' | 'account' | 'observe';

const HASH: Record<ServiceFocus, string> = {
  screen: 'screen-audit-title',
  scope: 'scope',
  account: 'account',
  observe: 'observe',
};

const LABEL: Record<Exclude<ServiceFocus, 'screen'>, string> = {
  scope: '범위 설정으로 이동',
  account: '계정 설정으로 이동',
  observe: '관찰 단계로 이동',
};

/** Page location for a service action. The fragment is the step, not a new route. */
export function serviceFocusHref(connectionId: string, focus: ServiceFocus): string {
  const tab = focus === 'screen' ? 'screen' : 'connect';
  return `${juryHref(`/services/${connectionId}`, { tab })}#${HASH[focus]}`;
}

const SCOPE_CODES = new Set(['CONSENT_REQUIRED', 'CONSENT_STALE']);
const ACCOUNT_CODES = new Set(['CREDENTIAL_UNAVAILABLE', 'CREDENTIAL_EXPIRED', 'CREDENTIAL_INVALID', 'DECRYPT_FAILED', 'LOGIN_PLAN_INVALID']);

/** A page-level failure that can be fixed on one screen-connection step. */
export function serviceNoticeFix(code: string | null | undefined, screenConnectionId: string | null): { href: string; label: string } | null {
  if (!code || !screenConnectionId) return null;
  if (code === 'OBSERVATION_REQUIRED') return { href: serviceFocusHref(screenConnectionId, 'observe'), label: LABEL.observe };
  if (SCOPE_CODES.has(code)) return { href: serviceFocusHref(screenConnectionId, 'scope'), label: LABEL.scope };
  if (ACCOUNT_CODES.has(code)) return { href: serviceFocusHref(screenConnectionId, 'account'), label: LABEL.account };
  return null;
}

export function auditStopFocus(stop: string | null | undefined): 'scope' | 'account' | null {
  if (!stop) return null;
  if (SCOPE_CODES.has(stop)) return 'scope';
  if (stop === 'CREDENTIAL_UNAVAILABLE' || stop === 'CREDENTIAL_EXPIRED' || stop === 'LOGIN_PLAN_INVALID') return 'account';
  return null;
}

export function guidanceNeedsScope(summary: unknown): boolean {
  const origins = summary && typeof summary === 'object' ? (summary as { mobileOriginsNotAllowed?: unknown }).mobileOriginsNotAllowed : null;
  return Array.isArray(origins) && origins.some((origin) => typeof origin === 'string');
}

export function summaryStop(summary: unknown): string | null {
  const stop = summary && typeof summary === 'object' ? (summary as { stop?: unknown }).stop : null;
  return typeof stop === 'string' ? stop : null;
}
