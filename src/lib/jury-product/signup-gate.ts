/** Jury signup approval. Organization OWNER is a different role and is not this admin. */

/** Fallback when `JURY_SIGNUP_ADMIN_EMAIL` env is unset. Prefer env in production. */
export const JURY_SIGNUP_ADMIN_EMAIL_DEFAULT = 'skidraw4@gmail.com';

export const JURY_SIGNUP_ADMIN_EMAIL =
  (typeof process !== 'undefined' && process.env.JURY_SIGNUP_ADMIN_EMAIL?.trim().toLowerCase()) ||
  JURY_SIGNUP_ADMIN_EMAIL_DEFAULT;

/** Accounts created before this instant, and every row backfilled by the migration, stay approved. */
export const SIGNUP_GATE_EPOCH = '2026-10-30T00:00:00.000Z';

export const SIGNUP_REJECTION_REASON_MAX = 500;

export type SignupGateStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type SignupGateRow = {
  status: SignupGateStatus;
  rejectionReason: string | null;
};

export type SignupDecision =
  | { kind: 'approved' }
  | { kind: 'pending' }
  | { kind: 'rejected'; reason: string };

function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

export function isJurySignupAdmin(email: string | null | undefined): boolean {
  return normalizeEmail(email) === normalizeEmail(JURY_SIGNUP_ADMIN_EMAIL);
}

/** A missing row is approved only as the grandfather fallback. New accounts persist PENDING first. */
export function decideSignupGate(row: SignupGateRow | null): SignupDecision {
  if (!row || row.status === 'APPROVED') return { kind: 'approved' };
  if (row.status === 'PENDING') return { kind: 'pending' };
  const reason = (row.rejectionReason ?? '').trim();
  return { kind: 'rejected', reason: reason || '가입이 승인되지 않았어요.' };
}

export function initialSignupStatus(input: { createdAt: string; hasMembership: boolean }): 'APPROVED' | 'PENDING' {
  if (input.hasMembership) return 'APPROVED';
  if (input.createdAt < SIGNUP_GATE_EPOCH) return 'APPROVED';
  return 'PENDING';
}

export function planSignupDecision(input: {
  adminEmail: string | null | undefined;
  action: 'approve' | 'reject';
  reason: string;
  /** Set only after JuryOperator has already been checked. Does not replace that check. */
  operator?: boolean;
}):
  | { ok: false; reason: 'forbidden' | 'reason-required' | 'reason-too-long' }
  | { ok: true; status: 'APPROVED' | 'REJECTED'; rejectionReason: string | null } {
  if (!input.operator && !isJurySignupAdmin(input.adminEmail)) return { ok: false, reason: 'forbidden' };
  if (input.action === 'approve') return { ok: true, status: 'APPROVED', rejectionReason: null };
  const reason = input.reason.trim();
  if (!reason) return { ok: false, reason: 'reason-required' };
  if (reason.length > SIGNUP_REJECTION_REASON_MAX) return { ok: false, reason: 'reason-too-long' };
  return { ok: true, status: 'REJECTED', rejectionReason: reason };
}
