import { JURY_USER_MANUAL_PDF, JURY_USER_MANUAL_VERSION } from './jury-user-manual';

export const FIRST_RUN_STEPS = [
  { id: 'verify', title: '이메일 인증', detail: '인증 메일의 링크를 연 뒤 로그인해요.', manual: 'signup' },
  { id: 'approval', title: '가입 승인', detail: '승인 대기예요. 안내 메일을 기다린 뒤 다시 확인해요.', manual: 'signup' },
  { id: 'org', title: '조직 만들기', detail: '조직을 만들면 서비스를 추가할 수 있어요.', manual: 'organization' },
  { id: 'service', title: '서비스 추가', detail: '검증할 서비스를 추가해요.', manual: 'service' },
  { id: 'connect', title: '화면 접근 연결', detail: '접속 URL과 읽기 전용 계정을 저장해요.', manual: 'connect' },
  { id: 'screen', title: '화면 심사', detail: '화면을 심사해요. 이 단계는 횟수를 쓰지 않아요.', manual: 'screen' },
  { id: 'committee', title: '위원 심사', detail: '끝난 화면 심사로 위원 심사를 진행해요.', manual: 'committee' },
] as const;

export type FirstRunStepId = (typeof FIRST_RUN_STEPS)[number]['id'];

/**
 * The manual PDF has no named destinations, so a section link opens its page by number.
 * These numbers were read from the v1.4 PDF. When the manual version changes, check them again.
 */
export const MANUAL_PAGES_VERSION = '1.4';
export const MANUAL_PAGES: Record<(typeof FIRST_RUN_STEPS)[number]['manual'], number> = {
  signup: 3,
  organization: 3,
  service: 8,
  connect: 8,
  screen: 9,
  committee: 9,
};

export function firstRunManualHref(section: string): string {
  if (MANUAL_PAGES_VERSION !== JURY_USER_MANUAL_VERSION) return JURY_USER_MANUAL_PDF;
  const page = (MANUAL_PAGES as Record<string, number | undefined>)[section];
  return page ? `${JURY_USER_MANUAL_PDF}#page=${page}` : JURY_USER_MANUAL_PDF;
}
