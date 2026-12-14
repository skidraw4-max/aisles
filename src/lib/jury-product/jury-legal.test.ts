import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { juryHref } from './jury-url';

const read = (file: string) => readFileSync(file, 'utf8');

test('jury legal routes stay on the jury host and the legacy prefix', () => {
  assert.equal(juryHref('/legal/terms', undefined, null), '/jury/legal/terms');
  assert.equal(juryHref('/legal/privacy', undefined, null), '/jury/legal/privacy');
  assert.equal(juryHref('/legal/terms', undefined, 'https://jury.aisleshub.com'), 'https://jury.aisleshub.com/legal/terms');
});

test('terms, privacy, and footers match the approved notice', () => {
  const terms = read('src/app/(jury)/jury/legal/terms/page.tsx');
  const privacy = read('src/app/(jury)/jury/legal/privacy/page.tsx');
  const footer = read('src/components/jury/JuryLegalFooter.tsx');
  const hub = read('src/components/SiteFooter.tsx');
  const signup = read('src/components/jury/JurySignupForm.tsx');
  const billing = read('src/app/(jury)/jury/billing/page.tsx');
  const action = read('src/app/(jury)/jury/billing/actions.ts');
  assert.equal(terms.includes('제9조 (청약철회와 반환)'), true);
  assert.equal(terms.includes('세금계산서를 발행하지 않습니다'), true);
  assert.equal(terms.includes('다섯 위원'), true);
  assert.equal(terms.includes('1002-239-651264'), false);
  assert.equal(terms.includes('DEPOSIT_ACCOUNT'), true);
  assert.equal(privacy.includes('Google Gemini'), true);
  assert.equal(privacy.includes('14일'), true);
  assert.equal(footer.includes('1002-239'), false);
  assert.equal(footer.includes('Jury 개인정보 안내'), true);
  assert.equal(footer.includes("juryHref('/legal/privacy')"), true);
  assert.equal(footer.includes('href="/legal/privacy"'), false);
  assert.equal(hub.includes('href="/legal/terms"'), true);
  assert.equal(hub.includes('href="/jury/legal/terms"'), false);
  assert.equal(read('src/components/jury/JuryLanding.tsx').includes('tone="landing"'), true);
  assert.equal(read('src/app/(jury)/jury/ui.tsx').includes('tone="console"'), true);
  assert.equal(signup.includes('termsAccepted'), true);
  assert.equal(billing.includes('serviceStart'), true);
  assert.equal(action.includes("formData.get('serviceStart') !== 'yes'"), true);
});
