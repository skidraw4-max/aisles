import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { juryLoginOutcome } from './jury-login-entry';
import { juryReturnQuery } from './jury-url';
import {
  decideSignupGate,
  initialSignupStatus,
  isJurySignupAdmin,
  planSignupDecision,
  SIGNUP_GATE_EPOCH,
  SIGNUP_REJECTION_REASON_MAX,
} from './signup-gate';

const BEFORE = new Date(Date.parse(SIGNUP_GATE_EPOCH) - 1000).toISOString();
const AFTER = SIGNUP_GATE_EPOCH;

test('only the configured admin email can open signup management', () => {
  assert.equal(isJurySignupAdmin(' skidraw4@gmail.com '), true);
  assert.equal(isJurySignupAdmin('SKIDRAW4@gmail.com'), true);
  assert.equal(isJurySignupAdmin('other@gmail.com'), false);
  assert.equal(isJurySignupAdmin(null), false);
});

test('an approved or missing grandfathered account can enter and a pending or rejected account cannot', () => {
  assert.deepEqual(decideSignupGate(null), { kind: 'approved' });
  assert.deepEqual(decideSignupGate({ status: 'APPROVED', rejectionReason: '이전 사유' }), { kind: 'approved' });
  assert.deepEqual(decideSignupGate({ status: 'PENDING', rejectionReason: null }), { kind: 'pending' });
  assert.deepEqual(decideSignupGate({ status: 'REJECTED', rejectionReason: '  운영 기준과 다릅니다.  ' }), {
    kind: 'rejected',
    reason: '운영 기준과 다릅니다.',
  });
});

test('accounts that already existed or already belong to an organization are approved', () => {
  assert.equal(initialSignupStatus({ createdAt: BEFORE, hasMembership: false }), 'APPROVED');
  assert.equal(initialSignupStatus({ createdAt: AFTER, hasMembership: true }), 'APPROVED');
  assert.equal(initialSignupStatus({ createdAt: AFTER, hasMembership: false }), 'PENDING');
});

test('signup decisions require the admin, and rejection requires a short reason that approval clears', () => {
  assert.deepEqual(planSignupDecision({ adminEmail: 'other@gmail.com', action: 'approve', reason: '' }), {
    ok: false,
    reason: 'forbidden',
  });
  assert.deepEqual(planSignupDecision({ adminEmail: 'skidraw4@gmail.com', action: 'reject', reason: '  ' }), {
    ok: false,
    reason: 'reason-required',
  });
  assert.deepEqual(
    planSignupDecision({
      adminEmail: 'skidraw4@gmail.com',
      action: 'reject',
      reason: '가'.repeat(SIGNUP_REJECTION_REASON_MAX + 1),
    }),
    { ok: false, reason: 'reason-too-long' },
  );
  assert.deepEqual(planSignupDecision({ adminEmail: 'skidraw4@gmail.com', action: 'approve', reason: '이전 사유' }), {
    ok: true,
    status: 'APPROVED',
    rejectionReason: null,
  });
  assert.deepEqual(planSignupDecision({ adminEmail: 'skidraw4@gmail.com', action: 'reject', reason: ' 자료가 부족합니다. ' }), {
    ok: true,
    status: 'REJECTED',
    rejectionReason: '자료가 부족합니다.',
  });
  assert.deepEqual(planSignupDecision({ adminEmail: null, action: 'approve', reason: '', operator: true }), {
    ok: true,
    status: 'APPROVED',
    rejectionReason: null,
  });
});

test('a held signup returns to the waiting screen instead of organization setup', () => {
  const invite = `/jury/invitation/${'a'.repeat(43)}`;
  assert.deepEqual(juryLoginOutcome({ ok: false, reason: 'SIGNUP_PENDING' }, null, null), {
    kind: 'redirect',
    href: '/jury/access',
  });
  assert.deepEqual(
    juryLoginOutcome({ ok: false, reason: 'SIGNUP_REJECTED', rejectionReason: '운영 기준과 다릅니다.' }, null, null),
    { kind: 'redirect', href: '/jury/access' },
  );
  assert.deepEqual(juryLoginOutcome({ ok: false, reason: 'SIGNUP_PENDING' }, juryReturnQuery(invite), null), {
    kind: 'redirect',
    href: invite,
  });
  assert.deepEqual(juryLoginOutcome({ ok: false, reason: 'NO_MEMBERSHIP' }, null, null), {
    kind: 'redirect',
    href: '/jury/organization/create',
  });
});

test('the waiting screen signs out before the public landing and invitation acceptance approves the account', () => {
  const access = readFileSync(new URL('../../app/(jury)/jury/access/page.tsx', import.meta.url), 'utf8');
  const hold = readFileSync(new URL('../../components/jury/JurySignupHold.tsx', import.meta.url), 'utf8');
  const invitation = readFileSync(new URL('./organization-invitation.ts', import.meta.url), 'utf8');
  const db = readFileSync(new URL('./jury-db.ts', import.meta.url), 'utf8');
  const organization = readFileSync(new URL('../../app/(jury)/jury/organization/actions.ts', import.meta.url), 'utf8');
  assert.match(access, /SIGNUP_PENDING/);
  assert.match(access, /rejectionReason/);
  assert.match(hold, /signOut/);
  assert.match(hold, /juryHref\('\/'\)/);
  assert.match(invitation, /approveSignup\(input\.userId\)/);
  assert.match(db, /status:\s*'APPROVED'/);
  assert.match(db, /rejectionReason:\s*null/);
  assert.match(organization, /decideSignupGate/);
});
