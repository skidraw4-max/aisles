import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { PAGE_GUIDES } from './page-guide';

test('menu guides explain the page and do not state a count or verdict', () => {
  assert.equal(PAGE_GUIDES.length, 7);
  const ids = PAGE_GUIDES.map((guide) => guide.id);
  assert.deepEqual(ids, ['home', 'evidence', 'reviews', 'services', 'improvements', 'audit', 'settings']);
  for (const guide of PAGE_GUIDES) {
    assert.equal(guide.width, 640);
    assert.equal(guide.height, 360);
    assert.match(guide.sentence, /화면입니다\.$/);
    assert.doesNotMatch(guide.sentence, /\d+건|ACCEPT|VERIFY|REWORD|수용|반려/);
    assert.equal(existsSync(`public${guide.src}`), true, guide.src);
  }

  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const services = readFileSync('src/app/(jury)/jury/service-operations-ui.tsx', 'utf8');
  const detail = ui.slice(ui.indexOf('export function ReviewDetailBody('), ui.indexOf('export function ReReviewAgentHandoffBody('));
  const home = ui.slice(ui.indexOf('export function DashboardBody('), ui.indexOf('export function DiscoveryBody('));
  assert.doesNotMatch(home, /guide="home"|<PageGuide/);
  for (const guide of PAGE_GUIDES) {
    if (guide.id === 'home') continue;
    const source = guide.id === 'services' ? services : ui;
    assert.match(source, new RegExp(`guide="${guide.id}"`));
  }
  assert.doesNotMatch(detail, /PageGuide|guide="reviews"/);
  const members = readFileSync('src/app/(jury)/jury/organization/members/page.tsx', 'utf8');
  assert.doesNotMatch(members, /PageGuide/);

  const layout = readFileSync('src/app/(jury)/jury/page-layout.tsx', 'utf8');
  assert.match(layout, /pageGuideById\(guide\)\.sentence/);
  assert.doesNotMatch(layout, /<PageGuide/);
  assert.match(services, /guide="services"/);
  const guideUi = readFileSync('src/app/(jury)/jury/page-guide.tsx', 'utf8');
  assert.match(guideUi, /onError/);
  assert.match(guideUi, /data-page-guide=\{failed \? 'empty' : guide\.id\}/);
  assert.match(guideUi, /alt=\{guide\.sentence\}/);
  const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  assert.match(css, /\.pageGuideRow \{ display: flex; align-items: center;/);
  assert.match(css, /\.pageGuide img[\s\S]*?height:\s*72px/);
  assert.match(
    css,
    /@media \(max-width: 720px\), \(max-height: 500px\) and \(max-width: 932px\) \{[^}]*\.pageGuideRow \{[^}]*flex-direction:\s*column/,
  );
  assert.match(
    css,
    /@media \(max-width: 720px\), \(max-height: 500px\) and \(max-width: 932px\) \{[\s\S]*?\.pageGuide img \{[^}]*height:\s*72px[^}]*max-height:\s*96px/,
  );
});
