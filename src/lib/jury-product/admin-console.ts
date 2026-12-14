/** Jury operator console rules. Authorization is a user id, never an email string. */

export const JURY_SUPER_ADMIN_USER_ID = '488be3d9-aaf6-45ec-8966-b07315570b13';

export type DepositStatus = 'REQUESTED' | 'CONFIRMED' | 'MISMATCH' | 'CANCELLED';

export function isJuryOperator(userId: string | null | undefined, operatorUserIds: readonly string[]): boolean {
  if (!userId) return false;
  return operatorUserIds.includes(userId);
}

/**
 * Signup approval stays separate. No allowance and no pass keeps today's signup-only access.
 * A stored allowance or pass then requires free reviews left or an active pass with remaining reviews.
 */
export function canUseJuryService(input: {
  signupApproved: boolean;
  allowance: { freeRemaining: number } | null;
  pass: { active: boolean; remaining: number } | null;
}): boolean {
  if (!input.signupApproved) return false;
  if (!input.allowance && !input.pass) return true;
  if (input.allowance && input.allowance.freeRemaining > 0) return true;
  return Boolean(input.pass?.active && input.pass.remaining > 0);
}

export function passRemaining(quota: number, used: number): number {
  return Math.max(0, quota - used);
}

export function passIsActive(input: {
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  startsAt: string;
  now: string;
  remaining: number;
}): boolean {
  if (input.status === 'REVOKED' || input.remaining <= 0) return false;
  if (input.status !== 'ACTIVE' && input.status !== 'EXPIRED') return false;
  return input.now >= input.startsAt;
}

export function planDepositDraft(input: {
  amountKrw: number;
  orgCode: string;
  depositorName: string;
  reviewQuota: number;
  startsAt: string;
}):
  | { ok: false; reason: 'invalid' }
  | {
      ok: true;
      amountKrw: number;
      orgCode: string;
      depositorName: string;
      reviewQuota: number;
      startsAt: string;
    } {
  const orgCode = input.orgCode.trim();
  const depositorName = input.depositorName.trim();
  const starts = Date.parse(input.startsAt);
  if (!Number.isInteger(input.amountKrw) || input.amountKrw < 1 || input.amountKrw > 100_000_000) {
    return { ok: false, reason: 'invalid' };
  }
  if (!Number.isInteger(input.reviewQuota) || input.reviewQuota < 1 || input.reviewQuota > 10_000) {
    return { ok: false, reason: 'invalid' };
  }
  if (!orgCode || orgCode.length > 40 || !depositorName || depositorName.length > 80) return { ok: false, reason: 'invalid' };
  if (!Number.isFinite(starts)) return { ok: false, reason: 'invalid' };
  return {
    ok: true,
    amountKrw: input.amountKrw,
    orgCode,
    depositorName,
    reviewQuota: input.reviewQuota,
    startsAt: new Date(starts).toISOString(),
  };
}

/** Confirm grants one pass. A settled deposit cannot be confirmed again. */
export function planDepositSettlement(
  status: DepositStatus,
  action: 'confirm' | 'mismatch' | 'cancel',
):
  | { ok: false; reason: 'settled' }
  | { ok: true; status: Exclude<DepositStatus, 'REQUESTED'>; grantPass: boolean } {
  if (status !== 'REQUESTED') return { ok: false, reason: 'settled' };
  if (action === 'confirm') return { ok: true, status: 'CONFIRMED', grantPass: true };
  if (action === 'mismatch') return { ok: true, status: 'MISMATCH', grantPass: false };
  return { ok: true, status: 'CANCELLED', grantPass: false };
}

export function planPassNumbers(
  quota: number,
  used: number,
): { ok: false; reason: 'invalid' } | { ok: true; quota: number; used: number } {
  if (!Number.isInteger(quota) || !Number.isInteger(used)) return { ok: false, reason: 'invalid' };
  if (quota < 1 || quota > 10_000 || used < 0 || used > quota) return { ok: false, reason: 'invalid' };
  return { ok: true, quota, used };
}

export function planFreeQuota(quota: number): { ok: false; reason: 'invalid' } | { ok: true; quota: number } {
  if (!Number.isInteger(quota) || quota < 0 || quota > 10_000) return { ok: false, reason: 'invalid' };
  return { ok: true, quota };
}

const AUDIT_STATUS: Record<string, string> = {
  PENDING: '승인 대기',
  APPROVED: '승인',
  REJECTED: '거절',
  REQUESTED: '확인 대기',
  CONFIRMED: '입금 확인',
  MISMATCH: '불일치',
  CANCELLED: '취소',
  ACTIVE: '이용 중',
  EXPIRED: '만료',
  REVOKED: '중지',
};

function auditRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function auditStatus(value: unknown): string {
  return typeof value === 'string' ? (AUDIT_STATUS[value] ?? value) : '없음';
}

/** Korean one-line summary of an admin audit before/after payload. */
export function formatAuditChange(before: unknown, after: unknown): string {
  const previous = auditRecord(before);
  const next = auditRecord(after);
  const lines: string[] = [];
  if (typeof previous.status === 'string' && typeof next.status === 'string' && previous.status !== next.status) {
    lines.push(`상태: ${auditStatus(previous.status)} → ${auditStatus(next.status)}`);
  } else if (typeof next.status === 'string') {
    lines.push(`상태: ${auditStatus(next.status)}`);
  }
  if (previous.freeReviewQuota != null || next.freeReviewQuota != null) {
    lines.push(`무료 횟수: ${previous.freeReviewQuota ?? '없음'} → ${next.freeReviewQuota ?? '없음'}`);
  }
  if (previous.reviewQuota != null || next.reviewQuota != null) {
    lines.push(`제공 횟수: ${previous.reviewQuota ?? '없음'} → ${next.reviewQuota ?? '없음'}`);
  }
  if (previous.reviewUsed != null || next.reviewUsed != null) {
    lines.push(`사용 횟수: ${previous.reviewUsed ?? '없음'} → ${next.reviewUsed ?? '없음'}`);
  }
  if (typeof next.amountKrw === 'number') lines.push(`금액: ${next.amountKrw}원`);
  if (typeof next.rejectionReason === 'string' && next.rejectionReason) lines.push(`사유: ${next.rejectionReason}`);
  return lines.join(' · ') || '변경 내용 없음';
}

/** Calendar date in KST for a date input. */
export function kstInputDate(iso: string): string {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return '';
  return new Date(time + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** End dates are stored as the next KST midnight. Show the selected end date. */
export function kstEndInputDate(exclusiveIso: string): string {
  const time = Date.parse(exclusiveIso);
  if (!Number.isFinite(time)) return '';
  return kstInputDate(new Date(time - 24 * 60 * 60 * 1000).toISOString());
}
