import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  classifyJurySignUpResult,
  juryAuthErrorMessage,
  juryLoginErrorMessage,
  jurySignupIssueMessage,
  maskJuryEmail,
  validateJurySignup,
} from './jury-signup';
import { juryEmailVerificationDestination, jurySignupHref, safeJuryNext } from './jury-url';

const blank = { email: '', password: '', confirmPassword: '' };

test('jury signup rejects empty and invalid fields before any auth call', () => {
  assert.equal(validateJurySignup(blank), 'email_required');
  assert.equal(validateJurySignup({ ...blank, email: 'not-an-email' }), 'email_invalid');
  assert.equal(validateJurySignup({ ...blank, email: 'person@example.com' }), 'password_required');
  assert.equal(
    validateJurySignup({ email: 'person@example.com', password: 'short', confirmPassword: 'short' }),
    'password_short',
  );
  assert.equal(
    validateJurySignup({ email: 'person@example.com', password: 'secret1', confirmPassword: 'secret2' }),
    'password_mismatch',
  );
  assert.equal(validateJurySignup({ email: ' person@example.com ', password: 'secret1', confirmPassword: 'secret1' }), 'terms_required');
  assert.equal(validateJurySignup({ email: ' person@example.com ', password: 'secret1', confirmPassword: 'secret1', termsAccepted: true }), null);
  assert.equal(jurySignupIssueMessage('password_short'), '비밀번호는 6자 이상이어야 해요.');
  assert.equal(jurySignupIssueMessage('password_mismatch'), '비밀번호가 서로 달라요.');
  assert.equal(jurySignupIssueMessage('terms_required'), 'Jury 이용약관과 개인정보 안내에 동의해 주세요.');
  assert.equal(jurySignupIssueMessage('email_invalid'), '올바른 이메일을 입력해 주세요.');
});

test('jury signup success asks for verification and an existing account stays a safe error', () => {
  assert.equal(
    classifyJurySignUpResult({
      user: { email_confirmed_at: null, identities: [{ id: 'new' }] },
      session: null,
    }),
    'verify',
  );
  assert.equal(
    classifyJurySignUpResult({
      user: { email_confirmed_at: '2026-10-08T00:00:00.000Z', identities: [{ id: 'verified' }] },
      session: { access_token: 'session' },
    }),
    'enter',
  );
  assert.equal(
    classifyJurySignUpResult({ errorMessage: 'User already registered' }),
    'existing',
  );
  assert.equal(
    classifyJurySignUpResult({ user: { identities: [] }, session: null }),
    'existing',
  );
  assert.equal(classifyJurySignUpResult({ errorMessage: 'database connection string leaked' }), 'failed');
  assert.equal(juryAuthErrorMessage('User already registered'), '이미 가입된 이메일이에요. 로그인해 주세요.');
  assert.equal(juryAuthErrorMessage('database connection string leaked'), '계정을 만들 수 없어요. 다시 시도해 주세요.');
  assert.equal(juryAuthErrorMessage('User already registered').includes('가입된'), true);
  assert.equal(juryAuthErrorMessage('secret internal host').includes('secret'), false);
  assert.equal(juryLoginErrorMessage('Invalid login credentials'), '이메일 또는 비밀번호가 올바르지 않아요.');
  assert.equal(juryLoginErrorMessage('Email not confirmed'), '이메일 인증이 필요해요. 받은 편지함을 확인해 주세요.');
  assert.equal(juryLoginErrorMessage('email rate limit exceeded'), '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.');
  assert.equal(juryLoginErrorMessage('Google 계정으로 진행할 수 없어요.'), 'Google 계정으로 진행할 수 없어요.');
  assert.equal(juryLoginErrorMessage('database connection string leaked'), '로그인에 실패했어요. 다시 시도해 주세요.');
  assert.equal(juryLoginErrorMessage('database connection string leaked').includes('database'), false);
  for (const sample of ['Invalid login credentials', 'Email not confirmed', 'email rate limit exceeded', 'oauth provider rejected', 'database connection string leaked', '']) {
    const out = juryLoginErrorMessage(sample);
    assert.equal(out.includes('database'), false);
    assert.equal(out.includes('provider'), false);
    assert.equal(out.includes('leaked'), false);
  }
  assert.equal(maskJuryEmail('jane@example.com'), 'j***@example.com');
});

test('verification callback destination and next stay inside Jury', () => {
  const destination = juryEmailVerificationDestination('https://www.aisleshub.com');
  assert.equal(destination, 'https://www.aisleshub.com/auth/callback?next=%2Fjury&flow=email');
  assert.equal(safeJuryNext('/jury'), '/jury');
  assert.equal(safeJuryNext('/jury/login'), '/jury/login');
  assert.equal(safeJuryNext('/reviews'), '/jury/reviews');
  assert.equal(safeJuryNext('https://evil.example.com'), '/jury');
  assert.equal(safeJuryNext('//evil.example.com'), '/jury');
  assert.equal(safeJuryNext('javascript:alert(1)'), '/jury');
  assert.equal(safeJuryNext('%2F%2Fevil.example.com'), '/jury');
  assert.equal(safeJuryNext('/jury/../../etc/passwd'), '/jury');
  assert.equal(jurySignupHref(), '/jury/signup');
  assert.equal(jurySignupHref('https://jury.aisleshub.com'), 'https://jury.aisleshub.com/signup');
});

test('jury signup uses Supabase signUp and leaves hub signup in place', () => {
  const form = readFileSync(new URL('../../components/jury/JurySignupForm.tsx', import.meta.url), 'utf8');
  const notice = readFileSync(new URL('../../components/jury/JuryEmailNotice.tsx', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../../app/(jury)/jury/signup/page.tsx', import.meta.url), 'utf8');
  const dashboard = readFileSync(new URL('../../app/(jury)/jury/page.tsx', import.meta.url), 'utf8');
  const callback = readFileSync(new URL('../supabase-auth-callback.ts', import.meta.url), 'utf8');
  const hubSignup = readFileSync(new URL('../../app/api/auth/signup/route.ts', import.meta.url), 'utf8');
  const hubLogin = readFileSync(new URL('../../app/(root)/login/LoginClient.tsx', import.meta.url), 'utf8');
  assert.match(form, /signUp\(/);
  assert.match(form, /juryEmailVerificationDestination/);
  assert.match(form, /classifyJurySignUpResult/);
  assert.match(form, /signInWithOAuth/);
  assert.equal(form.includes('/api/auth/signup'), false);
  assert.equal(form.includes('createJuryTenant'), false);
  assert.equal(form.includes('JuryMembership'), false);
  assert.match(notice, /이메일을 확인하세요/);
  assert.match(notice, /로그인으로 돌아가기/);
  assert.match(notice, /인증 메일 다시 보내기/);
  assert.match(notice, /juryHref\('\/login'\)/);
  assert.match(page, /getJuryEntry/);
  assert.match(page, /JurySignupForm/);
  assert.match(dashboard, /EMAIL_UNVERIFIED/);
  assert.match(dashboard, /JuryEmailNotice/);
  assert.match(callback, /safeRelativePath\(nextParam, '\/'\)/);
  assert.match(hubSignup, /email_confirm: true/);
  assert.match(hubLogin, /signupParam === '1'/);
});
