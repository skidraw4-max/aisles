export const FORGOT_SENT = '입력한 주소로 재설정 안내를 보냈어요. 메일이 없으면 받은편지함과 스팸함을 확인해 주세요.';
export const FORGOT_INVALID_EMAIL = '비밀번호를 찾을 이메일을 입력해 주세요.';
export const FORGOT_RATE = '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.';
export const FORGOT_RETRY = '메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.';

export function isAuthRateLimitMessage(raw: string | null | undefined): boolean {
  return /rate limit|too many|over_email_send_rate_limit|only request this|once every/.test((raw ?? '').toLowerCase());
}

export function forgotPasswordFailure(raw: string | null | undefined): { code: 'sent' | 'retry'; message: string; status: number } {
  const text = (raw ?? '').toLowerCase();
  if (isAuthRateLimitMessage(text)) return { code: 'retry', message: FORGOT_RATE, status: 422 };
  if (/user not found|users not found|email not found/.test(text)) return { code: 'sent', message: FORGOT_SENT, status: 200 };
  return { code: 'retry', message: FORGOT_RETRY, status: 422 };
}

/** Shows a fixed sentence. A provider or HTML body never passes through. */
export function juryForgotPasswordMessage(code: unknown, message?: unknown): string {
  if (code === 'sent') return FORGOT_SENT;
  if (code === 'invalid_email') return FORGOT_INVALID_EMAIL;
  if (code === 'retry' && message === FORGOT_RATE) return FORGOT_RATE;
  return FORGOT_RETRY;
}
