export const MIN_SIGNUP_PASSWORD_LENGTH = 6;

export const SIGNUP_PASSWORD_RULE_HINT = `비밀번호는 ${MIN_SIGNUP_PASSWORD_LENGTH}자 이상이어야 합니다.`;

/** 서버·클라이언트 공통: 동의는 boolean true만 허용 (문자열 "true" 거부). */
export function parseSignupConsent(value: unknown): boolean {
  return value === true;
}

export function validateSignupPassword(password: unknown): boolean {
  return typeof password === 'string' && password.length >= MIN_SIGNUP_PASSWORD_LENGTH;
}
