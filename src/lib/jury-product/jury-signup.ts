/** Jury signup checks. Same email shape and minimum length as hub signup. */

import { isAuthRateLimitMessage } from '@/lib/auth/forgot-password-message';

export const JURY_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const JURY_MIN_PASSWORD = 6;

export type JurySignupIssue =
  | 'email_required'
  | 'email_invalid'
  | 'password_required'
  | 'password_short'
  | 'password_mismatch'
  | 'terms_required';

export type JurySignUpOutcome = 'verify' | 'enter' | 'existing' | 'failed';

const ISSUE_MESSAGE: Record<JurySignupIssue, string> = {
  email_required: '이메일을 입력해 주세요.',
  email_invalid: '올바른 이메일을 입력해 주세요.',
  password_required: '비밀번호를 입력해 주세요.',
  password_short: '비밀번호는 6자 이상이어야 해요.',
  password_mismatch: '비밀번호가 서로 달라요.',
  terms_required: 'Jury 이용약관과 개인정보 안내에 동의해 주세요.',
};

export function validateJurySignup(input: {
  email: string;
  password: string;
  confirmPassword: string;
  termsAccepted?: boolean;
}): JurySignupIssue | null {
  const email = input.email.trim();
  if (!email) return 'email_required';
  if (!JURY_EMAIL_RE.test(email)) return 'email_invalid';
  if (!input.password) return 'password_required';
  if (input.password.length < JURY_MIN_PASSWORD) return 'password_short';
  if (input.password !== input.confirmPassword) return 'password_mismatch';
  if (input.termsAccepted !== true) return 'terms_required';
  return null;
}

export function jurySignupIssueMessage(issue: JurySignupIssue): string {
  return ISSUE_MESSAGE[issue];
}

export function maskJuryEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0 || at !== email.lastIndexOf('@')) return '***';
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!domain) return '***';
  return `${local.slice(0, 1)}***@${domain}`;
}

const LOGIN_INVALID = '이메일 또는 비밀번호가 올바르지 않아요.';
const LOGIN_CONFIRM = '이메일 인증이 필요해요. 받은 편지함을 확인해 주세요.';
const LOGIN_RATE = '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.';
const LOGIN_GOOGLE = 'Google 계정으로 진행할 수 없어요.';
const LOGIN_GENERIC = '로그인에 실패했어요. 다시 시도해 주세요.';

/** Known login failures only. The return value is one of the fixed sentences. */
export function juryLoginErrorMessage(raw: string | null | undefined): string {
  const text = (raw ?? '').toLowerCase();
  if (isAuthRateLimitMessage(text)) return LOGIN_RATE;
  if (/email not confirmed|not confirmed/.test(text)) return LOGIN_CONFIRM;
  if (/invalid login|invalid credentials|invalid email or password/.test(text)) return LOGIN_INVALID;
  if (/google|oauth/.test(text)) return LOGIN_GOOGLE;
  return LOGIN_GENERIC;
}

/** Known auth failures only. Never return the provider's raw text. */
export function juryAuthErrorMessage(raw: string | null | undefined): string {
  const text = (raw ?? '').toLowerCase();
  if (/already been registered|already exists|already registered|duplicate/.test(text)) {
    return '이미 가입된 이메일이에요. 로그인해 주세요.';
  }
  if (/password/.test(text) && /weak|short|least|6|character/.test(text)) {
    return '비밀번호는 6자 이상이어야 해요.';
  }
  if (/invalid/.test(text) && /email/.test(text)) return '올바른 이메일을 입력하세요.';
  if (/rate limit|too many/.test(text)) return '시도가 너무 많어요. 잠시 후 다시 시도하세요.';
  return '계정을 만들 수 없어요. 다시 시도해 주세요.';
}

export function classifyJurySignUpResult(result: {
  errorMessage?: string | null;
  user?: { email_confirmed_at?: string | null; identities?: unknown[] | null } | null;
  session?: unknown | null;
}): JurySignUpOutcome {
  if (result.errorMessage && /already been registered|already exists|already registered|duplicate/i.test(result.errorMessage)) {
    return 'existing';
  }
  if (result.errorMessage) return 'failed';
  const identities = result.user?.identities;
  if (Array.isArray(identities) && identities.length === 0) return 'existing';
  if (result.user?.email_confirmed_at && result.session) return 'enter';
  if (result.user) return 'verify';
  return 'failed';
}
