import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  JURY_SUPER_ADMIN_USER_ID,
  canUseJuryService,
  formatAuditChange,
  isJuryOperator,
  kstEndInputDate,
  kstInputDate,
  passIsActive,
  planDepositDraft,
  planDepositSettlement,
  planFreeQuota,
  planPassNumbers,
} from './admin-console';
import { juryHref } from './jury-url';

const UID = JURY_SUPER_ADMIN_USER_ID;

test('operator access matches a stored user id and ignores the admin email', () => {
  assert.equal(isJuryOperator(UID, [UID]), true);
  assert.equal(isJuryOperator('skidraw4@gmail.com', [UID]), false);
  assert.equal(isJuryOperator('other-user', [UID]), false);
  assert.equal(isJuryOperator(null, [UID]), false);
});

test('service access keeps signup approval and does not lock an organization that has no pass yet', () => {
  assert.equal(canUseJuryService({ signupApproved: false, allowance: null, pass: null }), false);
  assert.equal(canUseJuryService({ signupApproved: true, allowance: null, pass: null }), true);
  assert.equal(canUseJuryService({ signupApproved: true, allowance: { freeRemaining: 1 }, pass: null }), true);
  assert.equal(canUseJuryService({ signupApproved: true, allowance: { freeRemaining: 0 }, pass: null }), false);
  assert.equal(
    canUseJuryService({ signupApproved: true, allowance: { freeRemaining: 0 }, pass: { active: true, remaining: 2 } }),
    true,
  );
  assert.equal(
    canUseJuryService({ signupApproved: true, allowance: null, pass: { active: false, remaining: 2 } }),
    false,
  );
});

test('a deposit grants one pass and a second confirm does not', () => {
  assert.deepEqual(planDepositSettlement('REQUESTED', 'confirm'), { ok: true, status: 'CONFIRMED', grantPass: true });
  assert.deepEqual(planDepositSettlement('CONFIRMED', 'confirm'), { ok: false, reason: 'settled' });
  assert.deepEqual(planDepositSettlement('REQUESTED', 'mismatch'), { ok: true, status: 'MISMATCH', grantPass: false });
  assert.deepEqual(planDepositSettlement('REQUESTED', 'cancel'), { ok: true, status: 'CANCELLED', grantPass: false });
  const draft = planDepositDraft({
    amountKrw: 10000,
    orgCode: ' org-1 ',
    depositorName: ' 홍길동 ',
    reviewQuota: 5,
    startsAt: '2026-11-01T00:00:00.000Z',
  });
  assert.equal(draft.ok, true);
  if (draft.ok) assert.equal(draft.startsAt, '2026-11-01T00:00:00.000Z');
  assert.equal(planDepositDraft({
    amountKrw: 0,
    orgCode: 'org-1',
    depositorName: '홍길동',
    reviewQuota: 5,
    startsAt: '2026-11-01T00:00:00.000Z',
  }).ok, false);
});

test('pass numbers stay non-negative and a started pass with remaining stays active after the old end', () => {
  assert.deepEqual(planPassNumbers(10, 3), { ok: true, quota: 10, used: 3 });
  assert.equal(planPassNumbers(3, 4).ok, false);
  assert.equal(planFreeQuota(0).ok, true);
  assert.equal(planFreeQuota(-1).ok, false);
  assert.equal(passIsActive({
    status: 'EXPIRED',
    startsAt: '2026-11-01T00:00:00.000Z',
    now: '2026-12-20T00:00:00.000Z',
    remaining: 1,
  }), true);
  assert.equal(passIsActive({
    status: 'REVOKED',
    startsAt: '2026-11-01T00:00:00.000Z',
    now: '2026-11-11T00:00:00.000Z',
    remaining: 1,
  }), false);
  assert.equal(passIsActive({
    status: 'ACTIVE',
    startsAt: '2026-11-01T00:00:00.000Z',
    now: '2026-11-11T00:00:00.000Z',
    remaining: 0,
  }), false);
});

test('audit changes read as Korean status lines', () => {
  assert.equal(
    formatAuditChange({ status: 'PENDING' }, { status: 'APPROVED' }),
    '상태: 승인 대기 → 승인',
  );
  assert.equal(formatAuditChange(null, { status: 'REQUESTED', amountKrw: 10000 }), '상태: 확인 대기 · 금액: 10000원');
  assert.equal(kstInputDate('2026-10-31T15:00:00.000Z'), '2026-11-01');
  assert.equal(kstEndInputDate('2026-11-30T15:00:00.000Z'), '2026-11-30');
});

test('the jury admin route is /admin and the product menu is unchanged', () => {
  assert.equal(juryHref('/admin', undefined, null), '/jury/admin');
  assert.equal(juryHref('/admin/deposits', undefined, 'https://jury.aisleshub.com'), 'https://jury.aisleshub.com/admin/deposits');
  const nav = readFileSync('src/lib/jury-product/product-nav.ts', 'utf8');
  const session = readFileSync('src/lib/jury-product/session.ts', 'utf8');
  const migration = readFileSync('prisma/migrations/20261111160000_jury_admin_console/migration.sql', 'utf8');
  const page = readFileSync('src/app/(jury)/jury/admin/page.tsx', 'utf8');
  const actions = readFileSync('src/app/(jury)/jury/admin/actions.ts', 'utf8');
  assert.doesNotMatch(nav, /\/admin/);
  assert.match(actions, /planSignupDecision/);
  assert.match(actions, /operator: true/);
  assert.doesNotMatch(actions, /isJurySignupAdmin/);
  assert.match(session, /decideSignupGate/);
  assert.doesNotMatch(session, /admin-console/);
  assert.match(migration, /488be3d9-aaf6-45ec-8966-b07315570b13/);
  assert.match(migration, /ENABLE ROW LEVEL SECURITY/);
  assert.doesNotMatch(migration, /ALTER TABLE "JurySignupGate"/);
  assert.match(page, /requireJuryOperator/);
  assert.doesNotMatch(page, /isJurySignupAdmin/);
  const signups = readFileSync('src/app/(jury)/jury/admin/signups/page.tsx', 'utf8');
  const passes = readFileSync('src/app/(jury)/jury/admin/passes/page.tsx', 'utf8');
  const audit = readFileSync('src/app/(jury)/jury/admin/audit/page.tsx', 'utf8');
  const layout = readFileSync('src/app/(jury)/jury/admin/layout.tsx', 'utf8');
  assert.doesNotMatch(signups, /<textarea/);
  assert.doesNotMatch(passes, /비우면 새로/);
  assert.match(audit, /formatAuditChange/);
  assert.doesNotMatch(audit, /JSON\.stringify/);
  assert.match(layout, /AIsles Jury 운영/);
});
