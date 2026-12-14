import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LatestObservationResult } from '../../../../app/(jury)/jury/ReadOnlyAccountCredentialForm';
import { serviceTabBadges } from '../../../../app/(jury)/jury/service-detail-tabs-model';
import { observationScopeHash } from './consent';
import { READONLY_ACCOUNT_CONSENT_VERSION } from './consent-text';
import { applyScreenActivations, describeScreenRow, type ScreenActivationDb } from './screen-activation';
import { listedScreenFollow, screenAuditLeads, screenCardPrimary, screenFollowLabel } from './screen-follow';
import { stopText } from '../screen-audit/view-model';

const now = '2026-11-13T04:00:00.000Z';
const scope = { allowedOrigins: ['https://app.example.com'], paths: ['/'] };
const consent = {
  version: READONLY_ACCOUNT_CONSENT_VERSION,
  scopeHash: observationScopeHash(scope),
  scope,
  loginSettings: {
    loginUrl: 'https://app.example.com/login',
    usernameSelector: '#user',
    passwordSelector: '#pass',
    submitSelector: '#go',
    successPathPrefix: '/',
  },
};

const ready = {
  accessMethod: 'READ_ONLY_ACCOUNT',
  status: 'DRAFT',
  accessUrl: 'https://app.example.com',
  consent,
  credentialId: 'cred-1',
  credentialExpiresAt: new Date('2026-12-01T00:00:00.000Z'),
  credentialRef: 'secret-store/account/cred-1',
  approvedScope: false,
  now: new Date(now),
};

test('a drafted screen connection with url, consent, login and a live account becomes connected', () => {
  const row = describeScreenRow(ready);
  assert.equal(row.ready, true);
  assert.deepEqual(row.plan, { connect: true, credentialRef: null, createScope: true });
});

test('disconnected, missing login, and stale consent stay unchanged', () => {
  assert.equal(describeScreenRow({ ...ready, status: 'DISCONNECTED' }).plan, null);
  assert.equal(describeScreenRow({ ...ready, status: 'ERROR' }).plan, null);
  assert.equal(describeScreenRow({ ...ready, consent: { ...consent, loginSettings: {} } }).ready, false);
  assert.equal(describeScreenRow({ ...ready, consent: { ...consent, scopeHash: 'nope' } }).ready, false);
  assert.equal(describeScreenRow({ ...ready, credentialExpiresAt: new Date('2020-01-01T00:00:00.000Z') }).ready, false);
});

test('an already connected screen connection only fills a missing read scope', () => {
  const row = describeScreenRow({ ...ready, status: 'CONNECTED', credentialRef: null, approvedScope: false });
  assert.equal(row.ready, true);
  assert.equal(row.plan?.connect, false);
  assert.equal(row.plan?.createScope, true);
  assert.equal(row.plan?.credentialRef, 'secret-store/account/cred-1');
  assert.equal(describeScreenRow({ ...ready, status: 'CONNECTED', approvedScope: true }).plan, null);
});

test('screen follow is the audit until a measured audit exists, then the committee review', () => {
  assert.equal(describeScreenRow(ready).follow, 'start-audit');
  assert.equal(describeScreenRow({ ...ready, auditState: 'DONE', auditStatus: 'PARTIAL' }).follow, 'jury-review');
  assert.equal(describeScreenRow({ ...ready, auditState: 'FAILED', auditStatus: 'ERROR' }).follow, 'start-audit');
  assert.equal(describeScreenRow({ ...ready, status: 'DISCONNECTED', auditState: 'DONE', auditStatus: 'PASS' }).follow, null);
});

test('activation writes only the caller tenant and skips viewers', async () => {
  const writes: string[] = [];
  const db: ScreenActivationDb = {
    async list() {
      return [{ ...describeScreenRow(ready), id: 'screen-1' }];
    },
    async connect(tenantId, connectionId) {
      writes.push(`${tenantId}:${connectionId}`);
    },
    async pointCredential() {
      writes.push('ref');
    },
    async ensureReadScope(tenantId, connectionId) {
      writes.push(`scope:${tenantId}:${connectionId}`);
    },
  };
  const owner = { ok: true as const, userId: 'u', tenantId: 't', role: 'OWNER' as const, membershipId: 'm' };
  const viewer = { ...owner, role: 'VIEWER' as const };
  assert.deepEqual(await applyScreenActivations(viewer, db, now), {});
  assert.deepEqual(writes, []);
  assert.deepEqual(await applyScreenActivations(owner, db, now), { 'screen-1': 'start-audit' });
  assert.deepEqual(writes, ['t:screen-1', 'scope:t:screen-1']);
});

test('the service list uses the screen follow of the same service', () => {
  const links = {
    g: { serviceId: 'svc', connectionKind: 'GITHUB' as const },
    s: { serviceId: 'svc', connectionKind: 'SCREEN' as const },
  };
  assert.equal(listedScreenFollow(['g'], links, { s: 'start-audit' }), 'start-audit');
  assert.equal(screenFollowLabel('start-audit'), '화면 심사 시작');
  assert.equal(screenFollowLabel('jury-review'), '위원 심사');
  assert.equal(screenCardPrimary('missing', null), 'register');
  assert.equal(screenCardPrimary('registered', null), 'register');
  assert.equal(screenCardPrimary('registered', 'start-audit'), 'audit');
  assert.equal(screenCardPrimary('registered', 'jury-review'), 'jury');
  assert.deepEqual(screenAuditLeads([{ id: 'screen-1', displayName: '매장' }], { 'screen-1': 'start-audit' }), [
    { id: 'screen-1', name: '매장', kind: 'start-audit' },
  ]);
  assert.equal(listedScreenFollow(['g'], links, {}), null);
});

test('a missing login plan tells the user the login address is missing', () => {
  const text = stopText({ stop: 'LOGIN_PLAN_INVALID' }) ?? '';
  assert.match(text, /로그인 주소/);
  assert.doesNotMatch(text, /관찰/);
});

test('an empty screen observation points at the screen audit', () => {
  const html = renderToStaticMarkup(createElement(LatestObservationResult, { run: null, emptyHref: '/jury/services/c1?tab=screen' }));
  assert.match(html, /화면 심사에서 이어서 확인합니다/);
  assert.match(html, /href="\/jury\/services\/c1\?tab=screen"/);
  assert.doesNotMatch(html, /아직 저장된 관찰 결과가 없어요/);
});

test('a ready screen connection does not keep the connect badge waiting on observation', () => {
  const badge = serviceTabBadges(
    { connectionStatus: 'DRAFT', onboarding: { discovery: 'NOT_STARTED' }, evidence: { empty: true, evidenceItemCount: 0 }, review: { empty: true }, improvement: { openCount: 0 }, activity: [] },
    true,
    true,
  );
  assert.equal(badge.connect?.text, '✓');
});

test('the service shell activates a ready screen connection before the page reads it', () => {
  const page = readFileSync('src/app/(jury)/jury/services/[connectionId]/page.tsx', 'utf8');
  const ops = readFileSync('src/app/(jury)/jury/service-operations-ui.tsx', 'utf8');
  const shell = readFileSync('src/app/(jury)/jury/load.ts', 'utf8');
  assert.match(shell, /applyScreenActivations/);
  assert.match(page, /screenFollow\[screenTarget\.id\]/);
  assert.match(page, /emptyHref=\{screenTarget \? serviceTabHref\(connectionId, 'screen'\) : undefined\}/);
  assert.match(ops, /screenFollow === 'start-audit'/);
  assert.match(ops, /listedScreenFollow/);
});
