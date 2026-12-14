import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { juryEntrySurface } from './entry';

test('unauthenticated jury entry is the landing and every other actor stays on the console', () => {
  assert.equal(juryEntrySurface({ ok: false, reason: 'UNAUTHENTICATED' }), 'landing');
  assert.equal(juryEntrySurface({ ok: true }), 'console');
  assert.equal(juryEntrySurface({ ok: false, reason: 'NO_MEMBERSHIP' }), 'console');
  assert.equal(juryEntrySurface({ ok: false, reason: 'STORE_UNAVAILABLE' }), 'console');
  assert.equal(juryEntrySurface({ ok: false, reason: 'EMAIL_UNVERIFIED' }), 'console');
});

test('jury landing and login stay on the jury auth entry and the existing signup link', () => {
  const landing = readFileSync(new URL('./JuryLanding.tsx', import.meta.url), 'utf8');
  const login = readFileSync(new URL('./JuryLoginForm.tsx', import.meta.url), 'utf8');
  const loginPage = readFileSync(new URL('../../app/(jury)/jury/login/page.tsx', import.meta.url), 'utf8');
  assert.match(landing, /AIsles Jury/);
  assert.match(landing, /by AIsles Studio/);
  assert.match(landing, /AI 서비스 심사/);
  assert.match(landing, /서비스 검증이 필요하신가요\?/);
  assert.doesNotMatch(landing, /Verify\. Improve\. Review Again\./);
  assert.doesNotMatch(landing, /Sign In|Create account|How it works/);
  assert.match(landing, /근거/);
  assert.match(landing, /재검증/);
  assert.match(landing, /juryHref\('\/login'\)/);
  assert.match(landing, /jurySignupHref\(\)/);
  assert.match(landing, /JuryUserManualLinks/);
  assert.match(login, /signInWithPassword/);
  assert.match(login, /signInWithOAuth/);
  assert.match(login, /jurySignupHref\(\)/);
  assert.match(login, /juryHref\('\/'\)/);
  assert.match(login, /juryOAuthRedirect/);
  assert.match(login, /loginPrimary/);
  const entryCss = readFileSync(new URL('./jury-entry.module.css', import.meta.url), 'utf8');
  assert.match(entryCss, /\.loginPrimary\s*\{[^}]*background:\s*#0C4F56/);
  assert.match(entryCss, /\.primary\s*,\s*\.google\s*\{[^}]*background:\s*#0e7490/);
  assert.equal(login.includes('tenantId'), false);
  assert.match(loginPage, /getJuryEntry/);
  assert.equal(loginPage.includes('signInWithPassword'), false);
});
