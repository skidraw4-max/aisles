import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MIN_SIGNUP_PASSWORD_LENGTH,
  SIGNUP_PASSWORD_RULE_HINT,
  parseSignupConsent,
  validateSignupPassword,
} from './signup-consent';

test('parseSignupConsent requires explicit true', () => {
  assert.equal(parseSignupConsent(true), true);
  assert.equal(parseSignupConsent(false), false);
  assert.equal(parseSignupConsent('true'), false);
  assert.equal(parseSignupConsent(1), false);
  assert.equal(parseSignupConsent(null), false);
  assert.equal(parseSignupConsent(undefined), false);
});

test('validateSignupPassword enforces minimum length before submit', () => {
  assert.equal(MIN_SIGNUP_PASSWORD_LENGTH, 6);
  assert.equal(validateSignupPassword('12345'), false);
  assert.equal(validateSignupPassword('123456'), true);
  assert.ok(SIGNUP_PASSWORD_RULE_HINT.includes(String(MIN_SIGNUP_PASSWORD_LENGTH)));
});
