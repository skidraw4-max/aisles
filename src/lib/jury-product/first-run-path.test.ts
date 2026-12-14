import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FIRST_RUN_STEPS, firstRunManualHref, MANUAL_PAGES, MANUAL_PAGES_VERSION } from './first-run-path';
import { JURY_USER_MANUAL_PDF, JURY_USER_MANUAL_VERSION } from './jury-user-manual';

const read = (file: string) => readFileSync(file, 'utf8');

test('the first review path keeps one current step and a manual page link', () => {
  assert.deepEqual(FIRST_RUN_STEPS.map((step) => step.title), [
    '이메일 인증',
    '가입 승인',
    '조직 만들기',
    '서비스 추가',
    '화면 접근 연결',
    '화면 심사',
    '위원 심사',
  ]);
  assert.equal(firstRunManualHref('signup'), `${JURY_USER_MANUAL_PDF}#page=3`);
  assert.equal(firstRunManualHref('organization'), `${JURY_USER_MANUAL_PDF}#page=3`);
  assert.equal(firstRunManualHref('service'), `${JURY_USER_MANUAL_PDF}#page=8`);
  assert.equal(firstRunManualHref('connect'), `${JURY_USER_MANUAL_PDF}#page=8`);
  assert.equal(firstRunManualHref('screen'), `${JURY_USER_MANUAL_PDF}#page=9`);
  assert.equal(firstRunManualHref('committee'), `${JURY_USER_MANUAL_PDF}#page=9`);
  assert.equal(firstRunManualHref('unknown'), JURY_USER_MANUAL_PDF);
  const path = read('src/components/jury/FirstRunPath.tsx');
  assert.match(path, /aria-current=\{step\.id === current \? 'step' : undefined\}/);
  assert.match(path, /step\.id === current \? action : null/);
  assert.match(path, /firstRunManualHref\(step\.manual\)/);
});

test('page numbers belong to one manual version and must be rechecked when it changes', () => {
  assert.equal(MANUAL_PAGES_VERSION, JURY_USER_MANUAL_VERSION);
  for (const step of FIRST_RUN_STEPS) assert.ok(MANUAL_PAGES[step.manual] >= 2, step.manual);
  assert.doesNotMatch(read('src/lib/jury-product/first-run-path.ts'), /#\$\{section\}/);
});

test('signup waiting and the first screens share that path', () => {
  const notice = read('src/components/jury/JuryEmailNotice.tsx');
  const hold = read('src/components/jury/JurySignupHold.tsx');
  const organization = read('src/components/jury/JuryOrganizationForm.tsx');
  assert.match(notice, /current="verify"/);
  assert.match(hold, /kind === 'pending'/);
  assert.match(hold, /current="approval"/);
  assert.match(hold, /승인 대기/);
  assert.match(hold, /getLegalContactEmail\(\)/);
  assert.match(hold, /안내 메일은/);
  assert.equal(hold.includes('current="approval"') && hold.slice(hold.indexOf("kind === 'rejected'")).includes('FirstRunPath'), false);
  assert.match(organization, /current="org"/);
  assert.match(organization, /firstRunManualHref\('organization'\)/);
  assert.equal((organization.match(/type="submit"/g) ?? []).length, 1);
});
