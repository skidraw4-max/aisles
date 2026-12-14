/** Jury review allowance. Screen audit and observation do not spend a review. */

export const TRIAL_FREE_REVIEWS = 3;

export const DEPOSIT_ACCOUNT = {
  bankName: '우리은행',
  accountNumber: '1002-239-651264',
  holder: '함종두',
} as const;

export const REVIEW_PLANS = [
  { id: 'light', name: '라이트', amountKrw: 90_000, reviewQuota: 5 },
  { id: 'standard', name: '스탠다드', amountKrw: 240_000, reviewQuota: 20 },
  { id: 'season', name: '시즌', amountKrw: 540_000, reviewQuota: 60 },
] as const;

export type ReviewPlanId = (typeof REVIEW_PLANS)[number]['id'];
export const DEFAULT_REVIEW_PLAN_ID: ReviewPlanId = 'standard';

export function depositStatusSummary(rows: readonly { status: string }[]): string | null {
  if (rows.length === 0) return null;
  const waiting = rows.filter((row) => row.status === 'REQUESTED').length;
  const confirmed = rows.filter((row) => row.status === 'CONFIRMED').length;
  return `확인 대기 ${waiting}건, 입금 확인 ${confirmed}건`;
}

export const DEPOSIT_STATUS_LABEL = {
  REQUESTED: '확인 대기',
  CONFIRMED: '입금 확인',
  MISMATCH: '불일치',
  CANCELLED: '취소',
} as const;

export type ChargeStatus = 'HELD' | 'COMMITTED' | 'RELEASED';

export type ReviewCreditPass = {
  id: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  startsAt: string;
  endsAt: string | null;
  reviewQuota: number;
  reviewUsed: number;
  held: number;
  planName: string | null;
  planId: string | null;
};

export type ReviewCreditInput = {
  allowance: { freeReviewQuota: number; freeReviewUsed: number; held: number } | null;
  pass: ReviewCreditPass | null;
  hasPassRecord: boolean;
  hasFuturePass?: boolean;
  now: string;
};

export type ReviewCredit = {
  mode: 'open' | 'metered';
  available: number | null;
  freeRemaining: number | null;
  passRemaining: number | null;
  passActive: boolean;
  expiresAt: string | null;
  planName: string | null;
  passId: string | null;
  planId: string | null;
  passQuota: number | null;
  passUsed: number | null;
  passHeld: number | null;
  passStartsAt: string | null;
  futurePass: boolean;
};

function clampRemaining(quota: number, used: number, held: number): number {
  return Math.max(0, quota - used - held);
}

function inWindow(pass: ReviewCreditPass, now: string): boolean {
  if (pass.status === 'REVOKED') return false;
  if (pass.status !== 'ACTIVE' && pass.status !== 'EXPIRED') return false;
  return now >= pass.startsAt;
}

export function reviewPlanById(planId: string): (typeof REVIEW_PLANS)[number] | null {
  return REVIEW_PLANS.find((plan) => plan.id === planId) ?? null;
}

export function formatKrw(amount: number): string {
  return `${new Intl.NumberFormat('ko-KR').format(amount)}원`;
}

export function formatCreditDay(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

/** One function for the operator screen and the member screen. */
export function describeReviewCredit(input: ReviewCreditInput): ReviewCredit {
  const metered = input.allowance !== null || input.hasPassRecord;
  const pass = input.pass && inWindow(input.pass, input.now) ? input.pass : null;
  const freeRemaining = input.allowance
    ? clampRemaining(input.allowance.freeReviewQuota, input.allowance.freeReviewUsed, input.allowance.held)
    : null;
  const passRemaining = pass ? clampRemaining(pass.reviewQuota, pass.reviewUsed, pass.held) : null;
  if (!metered) {
    return {
      mode: 'open',
      available: null,
      freeRemaining: null,
      passRemaining: null,
      passActive: false,
      expiresAt: null,
      planName: null,
      passId: null,
      planId: null,
      passQuota: null,
      passUsed: null,
      passHeld: null,
      passStartsAt: null,
      futurePass: false,
    };
  }
  return {
    mode: 'metered',
    available: (freeRemaining ?? 0) + (passRemaining ?? 0),
    freeRemaining,
    passRemaining,
    passActive: Boolean(pass),
    expiresAt: null,
    planName: pass?.planName ?? null,
    passId: pass?.id ?? null,
    planId: pass?.planId ?? null,
    passQuota: pass?.reviewQuota ?? null,
    passUsed: pass?.reviewUsed ?? null,
    passHeld: pass?.held ?? null,
    passStartsAt: pass?.startsAt ?? null,
    futurePass: input.hasFuturePass ?? false,
  };
}

export function reviewCreditSummary(credit: ReviewCredit): string {
  if (credit.mode === 'open') return '위원 심사 횟수 제한 없음';
  const parts = [`위원 심사 잔여 ${credit.available ?? 0}회`];
  if (credit.freeRemaining != null) parts.push(`무료 ${credit.freeRemaining}회`);
  if (credit.passRemaining != null) parts.push(`${credit.planName ?? '이용권'} ${credit.passRemaining}회`);
  return parts.join(' · ');
}

/**
 * Hold when a new or retried committee review is claimed.
 * HELD and COMMITTED stay as they are, so a refresh does not spend another review.
 */
export function planReviewCharge(input: {
  credit: ReviewCredit;
  existing: ChargeStatus | null;
  passId: string | null;
}):
  | { ok: true; effect: 'none' }
  | { ok: true; effect: 'hold'; source: 'FREE' | 'PASS'; passId: string | null }
  | { ok: false; reason: 'PASS_REQUIRED' } {
  if (input.existing === 'HELD' || input.existing === 'COMMITTED') return { ok: true, effect: 'none' };
  if (input.credit.mode === 'open') return { ok: true, effect: 'none' };
  const free = input.credit.freeRemaining ?? 0;
  if (free > 0) return { ok: true, effect: 'hold', source: 'FREE', passId: null };
  const pass = input.credit.passRemaining ?? 0;
  if (pass > 0 && input.passId) return { ok: true, effect: 'hold', source: 'PASS', passId: input.passId };
  return { ok: false, reason: 'PASS_REQUIRED' };
}

/** Usage increases only when a held review succeeds. Failure releases the hold. */
export function planChargeSettle(existing: ChargeStatus | null, outcome: 'success' | 'failure'): 'commit' | 'release' | 'none' {
  if (existing !== 'HELD') return 'none';
  return outcome === 'success' ? 'commit' : 'release';
}

export function planProductDeposit(input: {
  planId: string;
  depositorName: string;
  now: string;
  pending: boolean;
}):
  | { ok: false; reason: 'unknown-plan' | 'invalid-name' | 'pending' }
  | {
      ok: true;
      planId: ReviewPlanId;
      amountKrw: number;
      reviewQuota: number;
      startsAt: string;
      endsAt: null;
      depositorName: string;
    } {
  const plan = reviewPlanById(input.planId);
  if (!plan) return { ok: false, reason: 'unknown-plan' };
  const depositorName = input.depositorName.trim();
  if (!depositorName || depositorName.length > 80 || /[\r\n]/.test(depositorName)) {
    return { ok: false, reason: 'invalid-name' };
  }
  if (input.pending) return { ok: false, reason: 'pending' };
  const now = Date.parse(input.now);
  if (!Number.isFinite(now)) return { ok: false, reason: 'unknown-plan' };
  return {
    ok: true,
    planId: plan.id,
    amountKrw: plan.amountKrw,
    reviewQuota: plan.reviewQuota,
    startsAt: new Date(now).toISOString(),
    endsAt: null,
    depositorName,
  };
}

export type CreditRequestKind = 'PLAN' | 'UPGRADE' | 'SCHEDULE' | 'TOPUP';

export const DEPOSIT_KIND_LABEL: Record<CreditRequestKind, string> = {
  PLAN: '상품',
  UPGRADE: '업그레이드',
  SCHEDULE: '예약',
  TOPUP: '충전',
};

export const TOPUP_PACKS: Record<ReviewPlanId, { reviewQuota: number; amountKrw: number }> = {
  light: { reviewQuota: 5, amountKrw: 90_000 },
  standard: { reviewQuota: 10, amountKrw: 120_000 },
  season: { reviewQuota: 20, amountKrw: 180_000 },
};

export type ActiveCreditPass = {
  id: string;
  planId: ReviewPlanId;
  startsAt: string;
  endsAt: string | null;
  reviewQuota: number;
  reviewUsed: number;
  held: number;
};

const CREDIT_KINDS: readonly CreditRequestKind[] = ['PLAN', 'UPGRADE', 'SCHEDULE', 'TOPUP'];

function planRank(planId: ReviewPlanId): number {
  return REVIEW_PLANS.findIndex((plan) => plan.id === planId);
}

function cleanDepositorName(name: string): string | null {
  const depositorName = name.trim();
  if (!depositorName || depositorName.length > 80 || /[\r\n]/.test(depositorName)) return null;
  return depositorName;
}

function isCreditKind(kind: string): kind is CreditRequestKind {
  return (CREDIT_KINDS as readonly string[]).includes(kind);
}

export type CreditRequestResult =
  | {
      ok: false;
      reason:
        | 'unknown-kind'
        | 'unknown-plan'
        | 'invalid-name'
        | 'pending'
        | 'future'
        | 'open'
        | 'no-pass'
        | 'not-upgrade'
        | 'not-downgrade'
        | 'not-renewal'
        | 'pass-active'
        | 'too-soon'
        | 'over-used';
    }
  | {
      ok: true;
      kind: CreditRequestKind;
      planId: ReviewPlanId;
      amountKrw: number;
      reviewQuota: number;
      startsAt: string;
      endsAt: string | null;
      depositorName: string;
      targetPassId: string | null;
      summary: string;
    };

function passCreditRemaining(pass: ActiveCreditPass): number {
  return pass.reviewQuota - pass.reviewUsed - pass.held;
}

/** Server-priced plan purchase, upgrade, or fixed top-up. A lower plan is not scheduled. */
export function planCreditRequest(input: {
  kind: string;
  planId: string;
  depositorName: string;
  now: string;
  pending: boolean;
  futurePass: boolean;
  mode: 'open' | 'metered';
  activePass: ActiveCreditPass | null;
}): CreditRequestResult {
  if (!isCreditKind(input.kind)) return { ok: false, reason: 'unknown-kind' };
  const depositorName = cleanDepositorName(input.depositorName);
  if (!depositorName) return { ok: false, reason: 'invalid-name' };
  if (input.pending) return { ok: false, reason: 'pending' };
  if (input.futurePass) return { ok: false, reason: 'future' };
  if (input.kind === 'SCHEDULE') return { ok: false, reason: 'not-downgrade' };
  if (input.kind !== 'PLAN' && input.mode === 'open') return { ok: false, reason: 'open' };
  const now = Date.parse(input.now);
  if (!Number.isFinite(now)) return { ok: false, reason: 'unknown-plan' };
  const nowIso = new Date(now).toISOString();
  const openPass = input.activePass && passCreditRemaining(input.activePass) > 0 ? input.activePass : null;

  if (input.kind === 'PLAN' && !openPass) {
    const created = planProductDeposit({
      planId: input.planId,
      depositorName,
      now: input.now,
      pending: false,
    });
    if (!created.ok) return created;
    return {
      ok: true,
      kind: 'PLAN',
      planId: created.planId,
      amountKrw: created.amountKrw,
      reviewQuota: created.reviewQuota,
      startsAt: created.startsAt,
      endsAt: null,
      depositorName,
      targetPassId: null,
      summary: `${reviewPlanById(created.planId)?.name ?? '이용권'} ${created.reviewQuota}회를 새 이용권으로 신청합니다.`,
    };
  }
  if (!input.activePass) return { ok: false, reason: 'no-pass' };
  const current = reviewPlanById(input.activePass.planId);
  if (!current) return { ok: false, reason: 'unknown-plan' };

  if (input.kind === 'TOPUP') {
    const pack = TOPUP_PACKS[current.id];
    return {
      ok: true,
      kind: 'TOPUP',
      planId: current.id,
      amountKrw: pack.amountKrw,
      reviewQuota: pack.reviewQuota,
      startsAt: nowIso,
      endsAt: null,
      depositorName,
      targetPassId: input.activePass.id,
      summary: `${pack.reviewQuota}회가 현재 이용권에 더해집니다.`,
    };
  }

  const target = reviewPlanById(input.planId);
  if (!target) return { ok: false, reason: 'unknown-plan' };
  if (input.kind === 'PLAN') {
    if (!openPass || target.id !== current.id) return { ok: false, reason: 'not-renewal' };
    return {
      ok: true,
      kind: 'PLAN',
      planId: target.id,
      amountKrw: target.amountKrw,
      reviewQuota: target.reviewQuota,
      startsAt: nowIso,
      endsAt: null,
      depositorName,
      targetPassId: openPass.id,
      summary: `${target.name} ${target.reviewQuota}회가 현재 이용권에 더해집니다.`,
    };
  }
  if (planRank(target.id) <= planRank(current.id)) return { ok: false, reason: 'not-upgrade' };
  const remaining = target.reviewQuota - input.activePass.reviewUsed - input.activePass.held;
  if (remaining < 0) return { ok: false, reason: 'over-used' };
  return {
    ok: true,
    kind: 'UPGRADE',
    planId: target.id,
    amountKrw: target.amountKrw - current.amountKrw,
    reviewQuota: target.reviewQuota,
    startsAt: nowIso,
    endsAt: null,
    depositorName,
    targetPassId: input.activePass.id,
    summary: `사용 ${input.activePass.reviewUsed}회는 유지되고 잔여는 ${remaining}회가 됩니다.`,
  };
}

export type CreditOffer = {
  kind: CreditRequestKind;
  planId: ReviewPlanId;
  choice: string;
  label: string;
  summary: string;
};

/** Offers the billing screen can show. Amounts come from planCreditRequest. */
export function creditPurchaseOptions(input: {
  now: string;
  pending: boolean;
  futurePass: boolean;
  mode: 'open' | 'metered';
  activePass: ActiveCreditPass | null;
  unpricedPass: boolean;
}): { offers: CreditOffer[]; blocked: 'pending' | 'future' | 'unpriced' | null } {
  if (input.mode !== 'metered') return { offers: [], blocked: null };
  if (input.pending) return { offers: [], blocked: 'pending' };
  if (input.futurePass) return { offers: [], blocked: 'future' };
  if (input.unpricedPass) return { offers: [], blocked: 'unpriced' };
  const pass = input.activePass;
  const remaining = pass ? pass.reviewQuota - pass.reviewUsed - pass.held : 0;
  const candidates: Array<{ kind: CreditRequestKind; planId: string }> = !pass
    ? REVIEW_PLANS.map((plan) => ({ kind: 'PLAN' as const, planId: plan.id }))
    : [
        ...REVIEW_PLANS.filter((plan) => planRank(plan.id) > planRank(pass.planId)).map((plan) => ({ kind: 'UPGRADE' as const, planId: plan.id })),
        { kind: 'TOPUP' as const, planId: pass.planId },
        ...(remaining > 0
          ? [{ kind: 'PLAN' as const, planId: pass.planId }]
          : REVIEW_PLANS.filter((plan) => planRank(plan.id) <= planRank(pass.planId)).map((plan) => ({ kind: 'PLAN' as const, planId: plan.id }))),
      ];
  const offers: CreditOffer[] = [];
  for (const candidate of candidates) {
    const draft = planCreditRequest({
      kind: candidate.kind,
      planId: candidate.planId,
      depositorName: '확인',
      now: input.now,
      pending: false,
      futurePass: false,
      mode: input.mode,
      activePass: input.activePass,
    });
    if (!draft.ok) continue;
    const plan = reviewPlanById(draft.planId);
    const label = draft.kind === 'TOPUP'
      ? `횟수 충전 ${draft.reviewQuota}회 · ${formatKrw(draft.amountKrw)}`
      : draft.kind === 'UPGRADE'
        ? `${plan?.name ?? '이용권'}으로 변경 · ${formatKrw(draft.amountKrw)} · 제공 ${draft.reviewQuota}회`
        : `${plan?.name ?? '이용권'} · ${formatKrw(draft.amountKrw)} · 위원 심사 ${draft.reviewQuota}회`;
    offers.push({
      kind: draft.kind,
      planId: draft.planId,
      choice: `${draft.kind}:${draft.planId}`,
      label,
      summary: draft.summary,
    });
  }
  return { offers, blocked: null };
}

export function activeCreditPass(credit: ReviewCredit): ActiveCreditPass | null {
  if (!credit.passActive || !credit.passId || !credit.planId || !credit.passStartsAt) return null;
  if (credit.passQuota == null || credit.passUsed == null || credit.passHeld == null) return null;
  const plan = reviewPlanById(credit.planId);
  if (!plan) return null;
  return {
    id: credit.passId,
    planId: plan.id,
    startsAt: credit.passStartsAt,
    endsAt: null,
    reviewQuota: credit.passQuota,
    reviewUsed: credit.passUsed,
    held: credit.passHeld,
  };
}

export function parseCreditChoice(choice: string): { kind: CreditRequestKind; planId: string } | null {
  const match = /^(PLAN|UPGRADE|SCHEDULE|TOPUP):([a-z]+)$/.exec(choice);
  if (!match) return null;
  return { kind: match[1] as CreditRequestKind, planId: match[2] };
}

/** Confirm changes one pass or creates the next one. A second call never arrives here. */
export function planConfirmedCredit(input: {
  kind: string;
  planId: string | null;
  reviewQuota: number;
  startsAt: string;
  endsAt: string | null;
  decidedAt: string;
  target: { reviewQuota: number; reviewUsed: number; held: number } | null;
}):
  | { ok: false; reason: 'unknown-kind' | 'missing-target' | 'over-used' | 'invalid-window' }
  | { ok: true; action: 'create'; planId: string | null; reviewQuota: number; startsAt: string; endsAt: string | null }
  | { ok: true; action: 'upgrade'; planId: string; reviewQuota: number }
  | { ok: true; action: 'topup'; addQuota: number } {
  if (!isCreditKind(input.kind)) return { ok: false, reason: 'unknown-kind' };
  if (input.kind === 'TOPUP' || (input.kind === 'PLAN' && input.target)) {
    if (!input.target || !Number.isInteger(input.reviewQuota) || input.reviewQuota < 1) return { ok: false, reason: 'missing-target' };
    if (input.target.reviewQuota + input.reviewQuota > 10_000) return { ok: false, reason: 'over-used' };
    return { ok: true, action: 'topup', addQuota: input.reviewQuota };
  }
  if (input.kind === 'UPGRADE') {
    if (!input.target || !input.planId || !reviewPlanById(input.planId)) return { ok: false, reason: 'missing-target' };
    if (input.target.reviewUsed + input.target.held > input.reviewQuota) return { ok: false, reason: 'over-used' };
    return { ok: true, action: 'upgrade', planId: input.planId, reviewQuota: input.reviewQuota };
  }
  if (!Number.isFinite(Date.parse(input.startsAt))) return { ok: false, reason: 'invalid-window' };
  const ends = input.endsAt ? Date.parse(input.endsAt) : Number.NaN;
  return {
    ok: true,
    action: 'create',
    planId: input.planId,
    reviewQuota: input.reviewQuota,
    startsAt: input.startsAt,
    endsAt: Number.isFinite(ends) ? new Date(ends).toISOString() : null,
  };
}
