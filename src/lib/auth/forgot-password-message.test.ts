import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  FORGOT_INVALID_EMAIL,
  FORGOT_RATE,
  FORGOT_RETRY,
  FORGOT_SENT,
  forgotPasswordFailure,
  juryForgotPasswordMessage,
} from './forgot-password-message';

test('forgot-password responses use a fixed code and never echo the provider text', () => {
  assert.equal(forgotPasswordFailure('User not found').code, 'sent');
  assert.equal(forgotPasswordFailure('User not found').status, 200);
  assert.equal(forgotPasswordFailure('User not found').message, FORGOT_SENT);
  assert.equal(forgotPasswordFailure('email rate limit exceeded').message, FORGOT_RATE);
  assert.equal(forgotPasswordFailure('email rate limit exceeded').code, 'retry');
  const leaked = forgotPasswordFailure('database connection string leaked');
  assert.equal(leaked.code, 'retry');
  assert.equal(leaked.message, FORGOT_RETRY);
  assert.equal(leaked.message.includes('database'), false);
  assert.equal(juryForgotPasswordMessage('sent'), FORGOT_SENT);
  assert.equal(juryForgotPasswordMessage('invalid_email'), FORGOT_INVALID_EMAIL);
  assert.equal(juryForgotPasswordMessage('retry', FORGOT_RATE), FORGOT_RATE);
  assert.equal(juryForgotPasswordMessage('retry', 'database connection string leaked'), FORGOT_RETRY);
  assert.equal(juryForgotPasswordMessage(undefined, '<html>proxy</html>'), FORGOT_RETRY);
});

test('the forgot-password route and both login forms hide the response body', () => {
  const route = readFileSync('src/app/api/auth/forgot-password/route.ts', 'utf8');
  const modal = readFileSync('src/components/AuthModal.tsx', 'utf8');
  const login = readFileSync('src/components/jury/JuryLoginForm.tsx', 'utf8');
  assert.match(route, /forgotPasswordFailure/);
  assert.doesNotMatch(route, /error:\s*error\.message/);
  assert.doesNotMatch(route, /error\.message \|\|/);
  assert.match(modal, /juryForgotPasswordMessage/);
  assert.doesNotMatch(modal, /data\.error \|\| raw/);
  assert.doesNotMatch(modal, /raw\?\.slice/);
  assert.match(login, /juryForgotPasswordMessage/);
  assert.match(route, /입력한 주소로 재설정 안내를 보냈어요|FORGOT_SENT/);
});
