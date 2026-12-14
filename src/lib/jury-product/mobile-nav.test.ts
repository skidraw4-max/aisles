import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { juryHref } from './jury-url';
import { jurySectionLabel, MOBILE_NAV_QUERY } from './product-nav';

const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8');

test('mobile bar names the current section', () => {
  assert.equal(jurySectionLabel(juryHref('/')), '홈');
  assert.equal(jurySectionLabel(`${juryHref('/reviews')}/abc`), '결과');
  assert.equal(jurySectionLabel(juryHref('/services')), '서비스');
  assert.equal(jurySectionLabel(juryHref('/operations')), '운영 지표');
  assert.equal(jurySectionLabel('/jury/organization/members'), '조직');
  assert.equal(jurySectionLabel('/jury/dashboard-frame-preview'), 'AIsles Jury');
  assert.equal(jurySectionLabel('/jury/admin'), 'AIsles Jury');
  assert.equal(jurySectionLabel('/operations'), '운영 지표');
  assert.equal(jurySectionLabel('/unknown'), 'AIsles Jury');
});

test('mobile menu is an overlay with a full-row target and account details inside it', () => {
  const shell = read('src/app/(jury)/jury/shell-client.tsx');
  const css = read('src/app/(jury)/jury/jury.module.css');
  const ui = read('src/app/(jury)/jury/ui.tsx');
  assert.equal(MOBILE_NAV_QUERY, '(max-width: 720px), (max-height: 500px) and (max-width: 932px)');
  assert.match(shell, /닫기/);
  assert.match(shell, /Escape/);
  assert.match(shell, /메뉴 닫기/);
  assert.match(shell, /menuAccount/);
  assert.match(shell, /style\.overflow = media\.matches \? 'hidden'/);
  assert.match(shell, /jurySectionLabel/);
  assert.match(shell, /MOBILE_NAV_QUERY/);
  const queryAt = css.indexOf(MOBILE_NAV_QUERY);
  assert.ok(queryAt > 0, 'mobile query');
  const nextMedia = css.indexOf('@media', queryAt + MOBILE_NAV_QUERY.length);
  const block = css.slice(queryAt, nextMedia === -1 ? css.length : nextMedia);
  assert.match(block, /\.header\s*\{[^}]*display:\s*none/);
  assert.match(block, /\.menuButton\s*\{[^}]*min-height:\s*44px/);
  assert.match(block, /\.menuButton\s*\{[^}]*background:\s*#0C4F56/);
  assert.match(block, /\.menuButton\s*\{[^}]*color:\s*#ffffff/);
  assert.match(block, /\.menuButton:focus-visible\s*\{[^}]*outline:\s*2px solid #ffffff/);
  assert.match(block, /\.navWrap\s*\{[^}]*position:\s*fixed/);
  assert.match(block, /\.navPanel\.navOpen \.nav a\s*\{[^}]*width:\s*100%/);
  assert.match(block, /\.navPanel\.navOpen \.nav a\s*\{[^}]*min-height:\s*44px/);
  assert.match(block, /\.serviceTabBar\s*\{[^}]*top:\s*var\(--jury-mobile-bar/);
  assert.match(block, /env\(safe-area-inset-top\)/);
  assert.match(block, /env\(safe-area-inset-bottom\)/);
  assert.match(block, /100dvh/);
  assert.match(block, /\.stepper\s*,\s*\.adminGrid\s*,\s*\.cards\s*\{[^}]*grid-template-columns:\s*1fr/);
  assert.match(block, /\.pageIntro\s*,/);
  assert.match(block, /\.jb\s*\{[^}]*min-height:\s*44px/);
  assert.match(block, /\.segTab\s*\{[^}]*min-height:\s*44px/);
  assert.match(block, /\.segTabs\s*\{[^}]*linear-gradient/);
  assert.match(css, /\.reviewsTableWrap\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(block, /\.reviewsTableWrap \.table\.reviewsTable\s*\{[^}]*display:\s*table/);
  assert.match(block, /\.reviewsTableWrap \.table\.reviewsTable\s*\{[^}]*min-width:\s*1100px/);
  assert.match(ui, /data-label="결론"/);
  assert.match(ui, /data-label="심사 근거 · 기간"/);
  const inviteCss = read('src/components/jury/invitation.module.css');
  const inviteAt = inviteCss.indexOf(MOBILE_NAV_QUERY);
  assert.ok(inviteAt > 0, 'admin tables use the mobile query');
  const inviteBlock = inviteCss.slice(inviteAt);
  assert.match(inviteBlock, /\.tableWrap > \.table\s*\{[^}]*min-width:\s*0/);
  assert.match(inviteBlock, /\.tableWrap > \.table\s*\{[^}]*display:\s*block/);
  assert.match(inviteBlock, /attr\(data-label\)/);
  assert.match(inviteBlock, /min-height:\s*44px/);
  for (const file of [
    'src/app/(jury)/jury/organization/members/page.tsx',
    'src/app/(jury)/jury/organization/invitations/page.tsx',
    'src/app/(jury)/jury/organization/services/page.tsx',
    'src/app/(jury)/jury/signups/page.tsx',
  ]) {
    assert.match(read(file), /data-label="/, file);
  }
  const entryCss = read('src/components/jury/jury-entry.module.css');
  const entryAt = entryCss.indexOf(MOBILE_NAV_QUERY);
  assert.ok(entryAt > 0, 'waiting screen uses the mobile query');
  assert.match(entryCss.slice(entryAt), /\.textButton\s*\{[^}]*min-height:\s*44px/);
  const start = ui.indexOf('<ProductNav');
  const account = ui.slice(start, ui.indexOf(') : null}', start));
  assert.match(account, /account=/);
  assert.match(account, /LogoutButton/);
  assert.equal(account.includes('조직 관리'), false);
  assert.match(ui, /조직 관리/);
});
