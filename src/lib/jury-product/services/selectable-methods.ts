/**
 * I-071: connection methods a customer may pick for a NEW connection.
 * Only implemented methods are offered. The DB enum and CONNECTION_METHODS stay unchanged,
 * so existing connections stored with other methods keep loading and rendering.
 */
import type { JuryAccessMethod } from '../records';
import { READONLY_ACCOUNT_UI_ENABLED } from './readonly-account/flags';
import { ga4ViewerFlags } from './phase1-flags';

export type SelectableMethod = { value: JuryAccessMethod; label: string; description: string };

export type SelectableMethodFlags = { readonlyAccount: boolean; ga4Viewer?: boolean };

export function defaultSelectableMethodFlags(): SelectableMethodFlags {
  // I-075: GA4_VIEWER only when JURY_GA4_VIEWER_ENABLED and Jury service-account credentials are configured.
  return { readonlyAccount: READONLY_ACCOUNT_UI_ENABLED, ga4Viewer: ga4ViewerFlags().enabled };
}

const READONLY_ACCOUNT: SelectableMethod = {
  value: 'READ_ONLY_ACCOUNT',
  label: '읽기 전용 계정 로그인',
  description: '서비스에 로그인할 수 있는 읽기 전용 계정을 다음 화면에서 입력해요. Jury는 그 계정으로 화면만 관찰해요.',
};

export function selectableAccessMethods(flags: SelectableMethodFlags = defaultSelectableMethodFlags()): SelectableMethod[] {
  const out: SelectableMethod[] = [];
  if (flags.readonlyAccount) out.push(READONLY_ACCOUNT);
  if (flags.ga4Viewer) {
    out.push({ value: 'GA4_VIEWER', label: 'GA4 보기 권한 초대', description: 'GA4 속성에 Jury 서비스 계정을 보기 권한으로 초대해요.' });
  }
  return out;
}

export function isSelectableAccessMethod(value: string, flags: SelectableMethodFlags = defaultSelectableMethodFlags()): value is JuryAccessMethod {
  return selectableAccessMethods(flags).some((method) => method.value === value);
}
