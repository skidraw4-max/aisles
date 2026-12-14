import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file: string) => readFileSync(file, 'utf8');

test('console tokens use the confirmed palette and do not invent a score grade', () => {
  const css = read('src/app/(jury)/jury/jury.module.css');
  assert.match(css, /--jury-sidebar:\s*#1B2838/i);
  assert.match(css, /--jury-bg:\s*#F4EFE6/i);
  assert.match(css, /--jury-surface-1:\s*#FFFCF8/i);
  assert.match(css, /--jury-surface-2:\s*#E7DCCB/i);
  assert.match(css, /--jury-text:\s*#142033/i);
  assert.match(css, /--jury-accent:\s*#0C4F56/i);
  assert.match(css, /\.dashboardFrame \.panel\s*\{[^}]*background:\s*#FFFCF8/);
  assert.match(css, /\.dashboardFrame \.emptyState\s*\{[^}]*background:\s*#FFFCF8/);
  assert.match(css, /\.dashboardFrame \.pageTitle\s*\{[^}]*clamp\(1\.45rem, 2\.5vw, 2rem\)/);
  assert.match(css, /--jury-st-pass:\s*#168A78/i);
  assert.match(css, /--jury-st-partial:\s*#E89A35/i);
  assert.match(css, /--jury-st-fail:\s*#DC5656/i);
  const cycle = read('src/app/(jury)/jury/improvement-cycle.tsx');
  assert.match(cycle, /저장된 심사 결과/);
  assert.doesNotMatch(`${css}\n${cycle}`, /남은 개선|72\/100|등급 B|B등급/);
});

test('the result scene image stays secondary and keeps its ratio', () => {
  const css = read('src/app/(jury)/jury/jury.module.css');
  const rule = css.slice(css.indexOf('.committeeBanner img {'), css.indexOf('.committeeCaption'));
  assert.match(rule, /max-width:\s*420px/);
  assert.match(rule, /max-height:\s*240px/);
  assert.match(rule, /width:\s*100%/);
  assert.match(rule, /height:\s*auto/);
  assert.match(rule, /object-fit:\s*contain/);
  assert.doesNotMatch(rule, /object-fit:\s*cover/);
  const mobile = css.slice(css.lastIndexOf('.committeeBanner img'));
  assert.match(mobile, /max-height:\s*200px/);
  assert.match(mobile, /max-width:\s*100%/);
});

test('premium chrome tints the summary cards and gives the header an avatar', () => {
  const css = read('src/app/(jury)/jury/jury.module.css');
  for (const token of ['--jury-tint-purple', '--jury-tint-blue', '--jury-tint-green', '--jury-tint-orange', '--jury-tint-red']) {
    assert.match(css, new RegExp(`${token}:\\s*#`));
  }
  assert.match(css, /\.iconWell\s*\{[^}]*width:\s*40px/);
  assert.match(css, /\.iconWell\s*\{[^}]*height:\s*40px/);
  assert.match(css, /\.userAvatar\s*\{[^}]*border-radius:\s*50%/);
  assert.match(css, /\.jbSecondary\s*\{[^}]*background:\s*(?:#fff|#ffffff|var\(--jury-surface-1\))/);
  const cycle = read('src/app/(jury)/jury/improvement-cycle.tsx');
  assert.match(cycle, /iconWell/);
  assert.match(cycle, /data-tone=\{tone\}/);
  for (const tone of ['purple', 'orange', 'blue', 'green']) assert.match(cycle, new RegExp(`tone: '${tone}'`));
  assert.match(read('src/app/(jury)/jury/shell-menus.tsx'), /userAvatar/);
  assert.doesNotMatch(cycle, /72\/100|등급 B|B등급/);
});

test('sidebar groups the existing menus and does not add a debate item', () => {
  const shell = read('src/app/(jury)/jury/shell-client.tsx');
  for (const title of ['대시보드', '심사 업무', '개선 관리', '서비스 관리']) {
    assert.match(shell, new RegExp(title));
  }
  assert.doesNotMatch(shell, /위원회 토론|사이드 메뉴/);
});

test('header menus keep the role out of the closed account pill', () => {
  const menus = read('src/app/(jury)/jury/shell-menus.tsx');
  const org = menus.slice(menus.indexOf('export function OrgMenu'), menus.indexOf('export function UserMenu'));
  const user = menus.slice(menus.indexOf('export function UserMenu'));
  const summary = user.slice(user.indexOf('<summary>'), user.indexOf('</summary>'));
  assert.equal(summary.includes('StatusBadge'), false);
  assert.match(summary, /userAvatar/);
  assert.match(user, /menuProfileCopy/);
  assert.match(user, /LogoutButton/);
  assert.match(org, /현재 조직/);
  assert.match(org, /사용 중/);
  assert.match(org, /switchJuryOrganization/);
  assert.match(org, /조직 만들기/);
  assert.equal(org.includes('<select'), false);
});

test('the desktop header groups organization and the account slot stays free of org settings', () => {
  const ui = read('src/app/(jury)/jury/ui.tsx');
  const header = ui.slice(ui.indexOf('<header className={styles.header}>'), ui.indexOf('<ProductNav'));
  assert.match(header, /OrgMenu/);
  assert.match(header, /UserMenu/);
  assert.match(header, /조직 관리/);
  const start = ui.indexOf('<ProductNav');
  const account = ui.slice(start, ui.indexOf(') : null}', start));
  assert.equal(account.includes('조직 관리'), false);
  assert.match(account, /LogoutButton/);
});

test('the home cycle shows stored opinions only and does not invent empty filler', () => {
  const cycle = read('src/app/(jury)/jury/improvement-cycle.tsx');
  assert.match(cycle, /opinionStored === true/);
  assert.doesNotMatch(cycle, /첫 심사예요|저장된 종합 의견이 없어요|개선 과제가 없어요|points\.length/);
  assert.doesNotMatch(cycle, /DECISION_GUIDANCE/);
});

test('the evidence form keeps its fields and drops the browser fieldset border', () => {
  const ui = read('src/app/(jury)/jury/ui.tsx');
  const body = ui.slice(ui.indexOf('export function EvidenceBody'), ui.indexOf('export function ImprovementsBody'));
  assert.match(body, /name="periodStart"/);
  assert.match(body, /name="periodEnd"/);
  assert.match(body, /intakeForm/);
  assert.match(body, /periodRow/);
  assert.match(body, /<summary>1\. 기간<\/summary>/);
  const css = read('src/app/(jury)/jury/jury.module.css');
  assert.match(css, /\.intakeForm fieldset\s*\{[^}]*border:\s*0/);
  assert.match(css, /\.flowGuide\s*\{[^}]*max-width:\s*21rem/);
  assert.match(css, /\.flowGuide\s*\{[^}]*left:\s*auto/);
});
