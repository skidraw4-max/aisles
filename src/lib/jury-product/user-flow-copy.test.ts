import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file: string) => readFileSync(file, 'utf8');

test('evidence leads with a screen audit and keeps metric intake collapsed', () => {
  const ui = read('src/app/(jury)/jury/ui.tsx');
  const evidence = ui.slice(ui.indexOf('export function EvidenceBody('), ui.indexOf('const criteriaDialogClasses'));
  assert.match(evidence, /서비스 화면에서 화면 심사를 먼저 진행하고, 끝난 결과로 위원 심사를 요청하세요/);
  assert.match(evidence, /서비스에서 화면 심사하기/);
  assert.match(evidence, /<details className=\{styles\.technicalDetails\}>\s*<summary>지표로 심사 근거 입력<\/summary>/);
  assert.match(evidence, /한국 시간 기준 · 최대 92일 · 기본값은 어제까지 7일/);
  assert.match(evidence, /심사 근거 입력: 현재 역할에는 이 변경 권한이 없어요/);
  assert.doesNotMatch(evidence, /Asia\/Seoul 기준/);
  assert.doesNotMatch(evidence, /Evidence 입력/);
  assert.doesNotMatch(evidence, /<details[^>]*\sopen[\s\S]*지표로 심사 근거 입력/);
});

test('results split service and period and keep the attention tab', () => {
  const ui = read('src/app/(jury)/jury/ui.tsx');
  const reviews = ui.slice(ui.indexOf('export function ReviewsBody('), ui.indexOf('export function RequestStatusSection('));
  const page = read('src/app/(jury)/jury/reviews/page.tsx');
  assert.match(reviews, />서비스</);
  assert.match(reviews, /전체 서비스/);
  assert.match(reviews, />기간</);
  assert.match(reviews, /전체 기간/);
  assert.match(reviews, /name="service"/);
  assert.match(reviews, /name="period"/);
  assert.match(reviews, /filter === 'attention'/);
  assert.match(reviews, /reviewMatchesSelection/);
  assert.doesNotMatch(reviews, /서비스·기간/);
  assert.match(page, /service\?:/);
  assert.match(page, /period\?:/);
});

test('login can request a password reset without showing provider errors', () => {
  const login = read('src/components/jury/JuryLoginForm.tsx');
  const reset = read('src/app/auth/reset-password/page.tsx');
  assert.match(login, /비밀번호 찾기/);
  assert.match(login, /\/api\/auth\/forgot-password/);
  assert.match(login, /juryForgotPasswordMessage/);
  assert.doesNotMatch(login, /res\.status === 422/);
  assert.match(login, /juryLoginErrorMessage/);
  assert.doesNotMatch(login, /err\.message/);
  assert.match(reset, /Jury 로그인/);
  assert.match(reset, /juryHref\('\/login'\)/);
});

test('signup shows the password rule and both legal notices on one consent', () => {
  const form = read('src/components/jury/JurySignupForm.tsx');
  assert.match(form, /6자 이상/);
  assert.match(form, /juryHref\('\/legal\/terms'\)/);
  assert.match(form, /juryHref\('\/legal\/privacy'\)/);
  assert.match(form, /개인정보 안내/);
  assert.match(form, /termsAccepted/);
});

test('example cards and manual links use visitor-facing names', () => {
  const landing = read('src/components/jury/JuryLanding.tsx');
  const manual = read('src/components/jury/JuryUserManualLinks.tsx');
  assert.equal(landing.includes("status: '진행 중'"), false);
  assert.equal(landing.includes("status: '검증 필요'"), false);
  assert.equal(landing.includes("status: '확인 완료'"), false);
  assert.equal(landing.includes("status: '수정 필요'"), false);
  assert.match(landing, /계좌이체만/);
  assert.match(manual, /사용자 매뉴얼 보기/);
  assert.match(manual, /사용자 매뉴얼 다운로드/);
});
