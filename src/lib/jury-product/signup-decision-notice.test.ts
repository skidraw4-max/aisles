import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  shouldNotifySignupDecision,
  signupDecisionLoginUrl,
  signupDecisionMessage,
} from './signup-decision-notice';

test('approval and rejection mails carry only the login link', () => {
  const approved = signupDecisionMessage('APPROVED', 'https://www.aisleshub.com/jury/login');
  const rejected = signupDecisionMessage('REJECTED', 'https://www.aisleshub.com/jury/login');
  assert.ok(approved && rejected);
  assert.equal(approved.subject, '가입이 승인됐어요');
  assert.equal(rejected.subject, '가입이 승인되지 않았어요');
  for (const message of [approved, rejected]) {
    assert.match(message.text, /https:\/\/www\.aisleshub\.com\/jury\/login/);
    assert.match(message.html, /href="https:\/\/www\.aisleshub\.com\/jury\/login"/);
  }
  assert.doesNotMatch(`${rejected.text}${rejected.html}`, /사유:/);
  assert.match(rejected.text, /로그인 후/);
});

test('jury host login URLs are accepted for outbound mail', () => {
  const message = signupDecisionMessage('APPROVED', 'https://jury.aisleshub.com/login');
  assert.ok(message);
  assert.match(message.text, /https:\/\/jury\.aisleshub\.com\/login/);
  assert.match(message.html, /href="https:\/\/jury\.aisleshub\.com\/login"/);
});

test('the mail link must be the https login page without query or credentials', () => {
  assert.equal(signupDecisionMessage('APPROVED', 'http://www.aisleshub.com/jury/login'), null);
  assert.equal(signupDecisionMessage('APPROVED', 'https://www.aisleshub.com/jury/login?next=/x'), null);
  assert.equal(signupDecisionMessage('APPROVED', 'https://user:pw@www.aisleshub.com/jury/login'), null);
  assert.equal(signupDecisionMessage('APPROVED', 'https://www.aisleshub.com/admin'), null);
  assert.equal(signupDecisionMessage('APPROVED', 'not a url'), null);
});

test('signupDecisionLoginUrl follows jury origin when configured', () => {
  assert.equal(signupDecisionLoginUrl('https://jury.aisleshub.com'), 'https://jury.aisleshub.com/login');
  assert.equal(signupDecisionLoginUrl(null), 'https://www.aisleshub.com/jury/login');
});

test('only a real status change sends a mail', () => {
  assert.equal(shouldNotifySignupDecision('PENDING', 'APPROVED'), true);
  assert.equal(shouldNotifySignupDecision('PENDING', 'REJECTED'), true);
  assert.equal(shouldNotifySignupDecision('REJECTED', 'APPROVED'), true);
  assert.equal(shouldNotifySignupDecision('APPROVED', 'APPROVED'), false);
  assert.equal(shouldNotifySignupDecision('REJECTED', 'REJECTED'), false);
  assert.equal(shouldNotifySignupDecision(null, 'APPROVED'), false);
});

test('both decision paths send the mail after saving and ignore mail failures', () => {
  const admin = readFileSync('src/lib/jury-product/admin-store.ts', 'utf8');
  const gate = readFileSync('src/lib/jury-product/signup-gate-store.ts', 'utf8');
  for (const source of [admin, gate]) {
    assert.match(source, /sendSignupDecisionNotice\(/);
    assert.match(source, /\.catch\(\(\) => undefined\)/);
  }
  const notice = readFileSync('src/lib/jury-product/signup-decision-notice.ts', 'utf8');
  assert.match(notice, /getLegalContactEmail\(\)/);
  assert.match(notice, /signupDecisionLoginUrl\(/);
  assert.doesNotMatch(notice, /rejectionReason/);
});

test('the waiting screen tells the truth about the mail', () => {
  const hold = readFileSync('src/components/jury/JurySignupHold.tsx', 'utf8');
  assert.match(hold, /안내 메일은/);
  assert.match(hold, /메일이 오지 않으면/);
});
