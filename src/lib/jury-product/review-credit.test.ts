import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PRODUCT_NAV } from './product-nav';
import {
  DEPOSIT_ACCOUNT,
  DEFAULT_REVIEW_PLAN_ID,
  TRIAL_FREE_REVIEWS,
  describeReviewCredit,
  planChargeSettle,
  planConfirmedCredit,
  planCreditRequest,
  creditPurchaseOptions,
  planProductDeposit,
  planReviewCharge,
  reviewCreditSummary,
  type ReviewCreditInput,
  type ReviewCreditPass,
} from './review-credit';

const NOW = '2026-11-14T01:00:00.000Z';
const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8');

function pass(overrides: Partial<ReviewCreditPass> = {}): ReviewCreditPass {
  return {
    id: 'pass-1',
    status: 'ACTIVE',
    startsAt: '2026-11-01T00:00:00.000Z',
    endsAt: '2026-12-01T00:00:00.000Z',
    reviewQuota: 20,
    reviewUsed: 0,
    held: 0,
    planName: '스탠다드',
    planId: 'standard',
    ...overrides,
  };
}

function credit(overrides: Partial<ReviewCreditInput> = {}) {
  return describeReviewCredit({
    allowance: null,
    pass: null,
    hasPassRecord: false,
    now: NOW,
    ...overrides,
  });
}

test('catalog and account match the approved offer', () => {
  assert.equal(TRIAL_FREE_REVIEWS, 3);
  assert.equal(DEFAULT_REVIEW_PLAN_ID, 'standard');
  assert.deepEqual(DEPOSIT_ACCOUNT, {
    bankName: '우리은행',
    accountNumber: '1002-239-651264',
    holder: '함종두',
  });
  const standard = planProductDeposit({
    planId: 'standard',
    depositorName: ' 함종두 ',
    now: NOW,
    pending: false,
  });
  assert.equal(standard.ok, true);
  if (!standard.ok) return;
  assert.equal(standard.amountKrw, 240_000);
  assert.equal(standard.reviewQuota, 20);
  assert.equal(standard.depositorName, '함종두');
  assert.equal(standard.startsAt, NOW);
  assert.equal(standard.endsAt, null);
  const light = planProductDeposit({ planId: 'light', depositorName: '가', now: NOW, pending: false });
  const season = planProductDeposit({ planId: 'season', depositorName: '가', now: NOW, pending: false });
  assert.equal(light.ok && light.amountKrw, 90_000);
  assert.equal(light.ok && light.reviewQuota, 5);
  assert.equal(light.ok && light.endsAt, null);
  assert.equal(season.ok && season.amountKrw, 540_000);
  assert.equal(season.ok && season.reviewQuota, 60);
  assert.equal(season.ok && season.endsAt, null);
});

test('no allowance and no pass stays open', () => {
  const open = credit();
  assert.equal(open.mode, 'open');
  assert.equal(open.available, null);
  assert.equal(reviewCreditSummary(open), '위원 심사 횟수 제한 없음');
  assert.deepEqual(planReviewCharge({ credit: open, existing: null, passId: null }), { ok: true, effect: 'none' });
});

test('metered zero refuses before a review row would be created', () => {
  const none = credit({ allowance: { freeReviewQuota: 3, freeReviewUsed: 3, held: 0 }, hasPassRecord: false });
  assert.equal(none.mode, 'metered');
  assert.equal(none.available, 0);
  assert.deepEqual(planReviewCharge({ credit: none, existing: null, passId: null }), { ok: false, reason: 'PASS_REQUIRED' });
  const pastEnd = credit({ hasPassRecord: true, pass: pass({ endsAt: '2026-11-01T00:00:00.000Z', reviewUsed: 4 }) });
  assert.equal(pastEnd.available, 16);
  assert.equal(pastEnd.passActive, true);
  assert.deepEqual(planReviewCharge({ credit: pastEnd, existing: null, passId: pastEnd.passId }), {
    ok: true,
    effect: 'hold',
    source: 'PASS',
    passId: 'pass-1',
  });
  const revoked = credit({ hasPassRecord: true, pass: pass({ status: 'REVOKED' }) });
  assert.equal(revoked.available, 0);
  assert.equal(revoked.passActive, false);
  const exhausted = credit({ hasPassRecord: true, pass: pass({ reviewQuota: 20, reviewUsed: 20 }) });
  assert.equal(exhausted.available, 0);
  assert.deepEqual(planReviewCharge({ credit: exhausted, existing: null, passId: exhausted.passId }), { ok: false, reason: 'PASS_REQUIRED' });
});

test('the same request cannot take a second hold', () => {
  const row = credit({ allowance: { freeReviewQuota: 3, freeReviewUsed: 0, held: 1 } });
  assert.equal(row.available, 2);
  assert.deepEqual(planReviewCharge({ credit: row, existing: 'HELD', passId: null }), { ok: true, effect: 'none' });
  assert.deepEqual(planReviewCharge({ credit: row, existing: 'COMMITTED', passId: null }), { ok: true, effect: 'none' });
});

test('success commits once and failure releases without a second spend', () => {
  assert.equal(planChargeSettle('HELD', 'success'), 'commit');
  assert.equal(planChargeSettle('HELD', 'failure'), 'release');
  assert.equal(planChargeSettle('COMMITTED', 'success'), 'none');
  assert.equal(planChargeSettle('RELEASED', 'failure'), 'none');
  assert.equal(planChargeSettle(null, 'success'), 'none');
  const afterFailure = credit({ allowance: { freeReviewQuota: 3, freeReviewUsed: 0, held: 0 } });
  assert.deepEqual(planReviewCharge({ credit: afterFailure, existing: 'RELEASED', passId: null }), {
    ok: true,
    effect: 'hold',
    source: 'FREE',
    passId: null,
  });
  assert.equal(planChargeSettle('HELD', 'success'), 'commit');
});

test('free reviews are spent before the pass', () => {
  const both = credit({
    allowance: { freeReviewQuota: 3, freeReviewUsed: 1, held: 0 },
    hasPassRecord: true,
    pass: pass({ reviewUsed: 4, held: 1 }),
  });
  assert.equal(both.freeRemaining, 2);
  assert.equal(both.passRemaining, 15);
  assert.equal(both.available, 17);
  assert.equal(reviewCreditSummary(both), '위원 심사 잔여 17회 · 무료 2회 · 스탠다드 15회');
  assert.deepEqual(planReviewCharge({ credit: both, existing: null, passId: both.passId }), {
    ok: true,
    effect: 'hold',
    source: 'FREE',
    passId: null,
  });
  const passOnly = credit({
    allowance: { freeReviewQuota: 3, freeReviewUsed: 3, held: 0 },
    hasPassRecord: true,
    pass: pass(),
  });
  assert.deepEqual(planReviewCharge({ credit: passOnly, existing: null, passId: passOnly.passId }), {
    ok: true,
    effect: 'hold',
    source: 'PASS',
    passId: 'pass-1',
  });
});

test('a deposit uses the server plan and blocks a second open request', () => {
  assert.deepEqual(
    planProductDeposit({ planId: 'custom', depositorName: '가', now: NOW, pending: false }),
    { ok: false, reason: 'unknown-plan' },
  );
  assert.equal(planProductDeposit({ planId: 'light', depositorName: '  ', now: NOW, pending: false }).ok, false);
  assert.equal(planProductDeposit({ planId: 'light', depositorName: '가', now: NOW, pending: true }).ok, false);
  const fresh = planProductDeposit({ planId: 'standard', depositorName: '가', now: NOW, pending: false });
  assert.equal(fresh.ok, true);
  if (!fresh.ok) return;
  assert.equal(fresh.endsAt, null);
  assert.equal(fresh.amountKrw, 240_000);
});

test('the review claim reserves a charge before the request row and settles it with the result', () => {
  const review = read('src/lib/jury-product/connected-service-review.ts');
  const reserveAt = review.indexOf('reserveReviewCharge');
  const createAt = review.indexOf('tx.juryReviewRequest.create');
  assert.ok(reserveAt > 0 && createAt > reserveAt);
  assert.ok(review.includes('commitReviewCharge'));
  assert.ok(review.includes('releaseReviewCharge'));
  assert.ok(review.includes("reason: 'PASS_REQUIRED'"));
  const migration = read('prisma/migrations/20261114120000_jury_review_credit/migration.sql');
  assert.match(migration, /freeReviewUsed/);
  assert.match(migration, /JuryReviewCharge_reviewRequestId_key/);
  assert.match(migration, /WHERE status = 'REQUESTED'/);
  assert.match(read('src/lib/jury-product/admin-store.ts'), /loadTenantReviewCredit/);
  assert.match(read('src/app/(jury)/jury/ui.tsx'), /href=\{juryHref\('\/billing'\)\}/);
  assert.deepEqual(PRODUCT_NAV.map((item) => item.label), ['홈', '심사 요청', '결과', '서비스', '개선', '감사 이력', '관리']);
});

const activeLight = {
  id: 'pass-1',
  planId: 'light' as const,
  startsAt: '2026-11-01T00:00:00.000Z',
  endsAt: '2026-12-01T00:00:00.000Z',
  reviewQuota: 5,
  reviewUsed: 5,
  held: 0,
};

test('an upgrade charges the difference and keeps reviews already used', () => {
  const early = planCreditRequest({
    kind: 'UPGRADE',
    planId: 'standard',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: activeLight,
  });
  assert.equal(early.ok, true);
  if (!early.ok) return;
  assert.equal(early.kind, 'UPGRADE');
  assert.equal(early.amountKrw, 150_000);
  assert.equal(early.reviewQuota, 20);
  assert.equal(early.targetPassId, 'pass-1');
  assert.equal(early.endsAt, null);
  assert.equal(early.summary, '사용 5회는 유지되고 잔여는 15회가 됩니다.');
  const season = planCreditRequest({
    kind: 'UPGRADE',
    planId: 'season',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: { ...activeLight, planId: 'standard', reviewQuota: 20, reviewUsed: 1, held: 0 },
  });
  assert.equal(season.ok && season.amountKrw, 300_000);
  assert.equal(season.ok && season.reviewQuota, 60);
  assert.equal(planCreditRequest({
    kind: 'UPGRADE',
    planId: 'light',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: { ...activeLight, planId: 'standard', reviewQuota: 20 },
  }).ok, false);
});

test('a lower plan is not scheduled and a top-up ignores the old end date', () => {
  const scheduled = planCreditRequest({
    kind: 'SCHEDULE',
    planId: 'light',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: { ...activeLight, planId: 'season', reviewQuota: 60, reviewUsed: 10, endsAt: '2027-02-01T00:00:00.000Z' },
  });
  assert.deepEqual(scheduled, { ok: false, reason: 'not-downgrade' });
  const lowerWhileRemaining = planCreditRequest({
    kind: 'PLAN',
    planId: 'light',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: { ...activeLight, planId: 'season', reviewQuota: 60, reviewUsed: 10 },
  });
  assert.deepEqual(lowerWhileRemaining, { ok: false, reason: 'not-renewal' });
  const topup = planCreditRequest({
    kind: 'TOPUP',
    planId: 'standard',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: { ...activeLight, planId: 'standard', reviewQuota: 20, reviewUsed: 20, endsAt: '2026-11-01T00:00:00.000Z' },
  });
  assert.equal(topup.ok, true);
  if (!topup.ok) return;
  assert.equal(topup.amountKrw, 120_000);
  assert.equal(topup.reviewQuota, 10);
  assert.equal(topup.endsAt, null);
  assert.equal(topup.summary, '10회가 현재 이용권에 더해집니다.');
});

test('a priced change waits for a clear current pass and confirm applies once', () => {
  assert.equal(planCreditRequest({
    kind: 'UPGRADE',
    planId: 'standard',
    depositorName: '가',
    now: NOW,
    pending: true,
    futurePass: false,
    mode: 'metered',
    activePass: activeLight,
  }).ok, false);
  assert.equal(planCreditRequest({
    kind: 'SCHEDULE',
    planId: 'light',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: true,
    mode: 'metered',
    activePass: { ...activeLight, planId: 'season', reviewQuota: 60 },
  }).ok, false);
  const samePlan = planCreditRequest({
    kind: 'PLAN',
    planId: 'light',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: { ...activeLight, reviewUsed: 1 },
  });
  assert.equal(samePlan.ok && samePlan.amountKrw, 90_000);
  assert.equal(samePlan.ok && samePlan.reviewQuota, 5);
  assert.equal(samePlan.ok && samePlan.targetPassId, 'pass-1');
  assert.equal(samePlan.ok && samePlan.endsAt, null);
  const freshAfterUse = planCreditRequest({
    kind: 'PLAN',
    planId: 'season',
    depositorName: '가',
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: activeLight,
  });
  assert.equal(freshAfterUse.ok && freshAfterUse.targetPassId, null);
  assert.equal(freshAfterUse.ok && freshAfterUse.reviewQuota, 60);
  assert.equal(freshAfterUse.ok && freshAfterUse.endsAt, null);
  const upgraded = planConfirmedCredit({
    kind: 'UPGRADE',
    planId: 'standard',
    reviewQuota: 20,
    startsAt: NOW,
    endsAt: null,
    decidedAt: '2026-11-20T00:00:00.000Z',
    target: { reviewQuota: 5, reviewUsed: 5, held: 0 },
  });
  assert.deepEqual(upgraded, { ok: true, action: 'upgrade', planId: 'standard', reviewQuota: 20 });
  const added = planConfirmedCredit({
    kind: 'TOPUP',
    planId: 'standard',
    reviewQuota: 10,
    startsAt: NOW,
    endsAt: null,
    decidedAt: '2026-11-20T00:00:00.000Z',
    target: { reviewQuota: 20, reviewUsed: 20, held: 0 },
  });
  assert.deepEqual(added, { ok: true, action: 'topup', addQuota: 10 });
  const sameConfirmed = planConfirmedCredit({
    kind: 'PLAN',
    planId: 'light',
    reviewQuota: 5,
    startsAt: NOW,
    endsAt: null,
    decidedAt: NOW,
    target: { reviewQuota: 5, reviewUsed: 1, held: 0 },
  });
  assert.deepEqual(sameConfirmed, { ok: true, action: 'topup', addQuota: 5 });
  const created = planConfirmedCredit({
    kind: 'SCHEDULE',
    planId: 'light',
    reviewQuota: 5,
    startsAt: '2027-02-01T00:00:00.000Z',
    endsAt: '2027-03-03T00:00:00.000Z',
    decidedAt: NOW,
    target: null,
  });
  assert.equal(created.ok && created.action, 'create');
  if (created.ok && created.action === 'create') assert.equal(created.endsAt, '2027-03-03T00:00:00.000Z');
  const openEnded = planConfirmedCredit({
    kind: 'PLAN',
    planId: 'light',
    reviewQuota: 5,
    startsAt: NOW,
    endsAt: null,
    decidedAt: NOW,
    target: null,
  });
  assert.equal(openEnded.ok && openEnded.action === 'create' && openEnded.endsAt, null);
  const migration = read('prisma/migrations/20261114143000_jury_plan_change/migration.sql');
  assert.match(migration, /JuryDepositKind/);
  assert.match(migration, /targetPassId/);
  assert.match(migration, /"planId" VARCHAR\(20\)/);
  assert.match(read('src/app/(jury)/jury/billing/page.tsx'), /상위 상품/);
  assert.match(read('src/app/(jury)/jury/billing/page.tsx'), /횟수 충전/);
  assert.equal(read('src/app/(jury)/jury/billing/page.tsx').includes('만료 후 낮은 상품'), false);
  assert.equal(read('src/app/(jury)/jury/billing/page.tsx').includes('확인 시각부터'), false);
  assert.equal(read('src/components/jury/JuryLanding.tsx').includes('확인 시각부터'), false);
  assert.equal(read('src/app/(jury)/jury/legal/terms/page.tsx').includes('periodDays'), false);
  assert.match(read('src/lib/jury-product/admin-store.ts'), /planConfirmedCredit/);
  const offers = creditPurchaseOptions({
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: { ...activeLight, reviewUsed: 1 },
    unpricedPass: false,
  });
  assert.equal(offers.offers.some((offer) => offer.kind === 'SCHEDULE'), false);
  assert.equal(offers.offers.some((offer) => offer.label.includes('일')), false);
  assert.equal(offers.offers.some((offer) => offer.planId === 'light' && offer.kind === 'PLAN'), true);
  const afterUse = creditPurchaseOptions({
    now: NOW,
    pending: false,
    futurePass: false,
    mode: 'metered',
    activePass: activeLight,
    unpricedPass: false,
  });
  assert.equal(afterUse.offers.some((offer) => offer.kind === 'UPGRADE' && offer.planId === 'standard'), true);
  assert.equal(afterUse.offers.some((offer) => offer.kind === 'PLAN' && offer.planId === 'light'), true);
  assert.equal(afterUse.offers.some((offer) => offer.kind === 'PLAN' && offer.planId === 'standard'), false);
});
