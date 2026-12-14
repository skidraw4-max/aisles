import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { auditStopFocus, guidanceNeedsScope, serviceFocusHref, serviceNoticeFix } from './service-focus';

const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8');

test('service actions land on the screen connection step', () => {
  assert.equal(serviceFocusHref('screen-1', 'screen'), '/jury/services/screen-1?tab=screen#screen-audit-title');
  assert.equal(serviceFocusHref('screen-1', 'scope'), '/jury/services/screen-1?tab=connect#scope');
  assert.equal(serviceFocusHref('screen-1', 'account'), '/jury/services/screen-1?tab=connect#account');
  assert.equal(serviceFocusHref('screen-1', 'observe'), '/jury/services/screen-1?tab=connect#observe');
  assert.equal(serviceNoticeFix('OBSERVATION_REQUIRED', 'screen-1')?.href, '/jury/services/screen-1?tab=connect#observe');
  assert.equal(serviceNoticeFix('CONSENT_STALE', 'screen-1')?.label, '범위 설정으로 이동');
  assert.equal(serviceNoticeFix('CREDENTIAL_EXPIRED', 'screen-1')?.label, '계정 설정으로 이동');
  assert.equal(serviceNoticeFix('LOGIN_PLAN_INVALID', 'screen-1')?.href, '/jury/services/screen-1?tab=connect#account');
  assert.equal(serviceNoticeFix('OK', 'screen-1'), null);
  assert.equal(serviceNoticeFix('OBSERVATION_REQUIRED', null), null);
  assert.equal(auditStopFocus('CONSENT_REQUIRED'), 'scope');
  assert.equal(auditStopFocus('LOGIN_PLAN_INVALID'), 'account');
  assert.equal(auditStopFocus('CHALLENGE_REQUIRED'), null);
  assert.equal(guidanceNeedsScope({ mobileOriginsNotAllowed: ['https://m.example.com'] }), true);
  assert.equal(guidanceNeedsScope({}), false);
});

test('the service screen wires those destinations and does not move plain tabs', () => {
  const links = read('src/app/(jury)/jury/service-links-view.tsx');
  const ops = read('src/app/(jury)/jury/service-operations-ui.tsx');
  const form = read('src/app/(jury)/jury/ReadOnlyAccountCredentialForm.tsx');
  const page = read('src/app/(jury)/jury/services/[connectionId]/page.tsx');
  const tabs = read('src/app/(jury)/jury/service-detail-tabs.tsx');
  assert.equal(links.includes("serviceFocusHref(screen.id, 'screen')"), true);
  assert.equal(links.includes("serviceFocusHref(screen.id, 'account')"), true);
  assert.equal(ops.includes('observeHref'), true);
  assert.equal(ops.includes('model.connectionId}?tab=connect#observe'), false);
  assert.equal(form.includes('id={anchors ? \'scope\' : undefined}'), true);
  assert.equal(form.includes('id={anchors ? \'account\' : undefined}'), true);
  assert.equal(page.includes('serviceNoticeFix'), true);
  assert.equal(page.includes('FocusHash'), true);
  assert.equal(tabs.includes('#screen-audit-title'), false);
  assert.equal(tabs.includes('#observe'), false);
});
