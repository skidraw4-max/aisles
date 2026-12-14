import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { JURY_USER_MANUAL_FILE, JURY_USER_MANUAL_PDF, JURY_USER_MANUAL_VERSION } from './jury-user-manual';

test('user manual public path matches shipped asset', () => {
  assert.equal(JURY_USER_MANUAL_PDF, `/jury/manual/${JURY_USER_MANUAL_FILE}`);
  const asset = path.join(process.cwd(), 'public', 'jury', 'manual', JURY_USER_MANUAL_FILE);
  assert.equal(existsSync(asset), true, `missing ${asset} — run npm run docs:manual-pdf`);
});

test('manual links appear on landing, auth, home, and settings', () => {
  const landing = readFileSync('src/components/jury/JuryLanding.tsx', 'utf8');
  const login = readFileSync('src/components/jury/JuryLoginForm.tsx', 'utf8');
  const signup = readFileSync('src/components/jury/JurySignupForm.tsx', 'utf8');
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  assert.match(landing, /JuryUserManualLinks variant="footer"/);
  assert.doesNotMatch(landing, /variant="header"/);
  assert.match(login, /JuryUserManualLinks/);
  assert.match(signup, /JuryUserManualLinks/);
  assert.match(ui, /JuryUserManualLinks variant="header"/);
  assert.match(ui, /사용자 매뉴얼/);
  const manual = readFileSync('src/components/jury/JuryUserManualLinks.tsx', 'utf8');
  assert.match(manual, /사용자 매뉴얼 보기/);
  assert.match(manual, /사용자 매뉴얼 다운로드/);
  assert.doesNotMatch(manual, /User manual/);
});

test('manual text matches the current result, improvement, and guide screens', () => {
  assert.equal(JURY_USER_MANUAL_VERSION, '1.4');
  const doc = readFileSync('docs/aisles-jury-user-manual.md', 'utf8');
  assert.match(doc, /확인 완료/);
  assert.match(doc, /검증 필요/);
  assert.match(doc, /이용 흐름/);
  assert.match(doc, /작업 기록 저장/);
  assert.match(doc, /데이터베이스와 GA4/);
  assert.match(doc, /검증 리포트/);
  assert.match(doc, /리포트 보기/);
  assert.match(doc, /화면 접근 연결/);
  assert.match(doc, /A 필수 개선/);
  assert.match(doc, /처음부터 한글/);
  assert.match(doc, /서비스 추가/);
  assert.match(doc, /서비스에서 화면 심사하기/);
  assert.match(doc, /토론에서 남은 이견/);
  assert.match(doc, /비밀번호 찾기/);
  assert.match(doc, /계좌이체만/);
  assert.match(doc, /날짜로 사라지지 않습니다/);
  assert.doesNotMatch(doc, /새로운 심사 요청/);
  assert.doesNotMatch(doc, /서비스 연결하기/);
  assert.doesNotMatch(doc, /승인 \/ 수정 필요 \/ 보류/);
  assert.doesNotMatch(doc, /한글 번역 보기/);
  assert.doesNotMatch(doc, /\| \*\*리포트\*\* \|/);
});
