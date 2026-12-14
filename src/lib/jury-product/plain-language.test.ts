import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { auditActionLabel } from './ui-labels';

const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');

function slice(source: string, start: string, end: string): string {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `${start} → ${end}`);
  return source.slice(from, to);
}

test('result screens do not ask for a right-click translation', () => {
  const reviews = slice(ui, 'export function ReviewsBody(', 'export function ReviewDetailBody(');
  const detail = slice(ui, 'export function ReviewDetailBody(', 'const INTAKE_AVAILABILITY');
  const service = readFileSync('src/app/(jury)/jury/service-operations-ui.tsx', 'utf8');
  const tabs = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  for (const source of [reviews, detail, service, tabs]) {
    assert.equal(source.includes('TranslationHint'), false);
    assert.equal(source.includes('마우스 오른쪽 클릭'), false);
  }
  assert.match(detail, /원문 보기/);
});

test('home activity default line hides copy buttons and raw status codes', () => {
  const home = slice(ui, 'export function DashboardBody(', 'export function DiscoveryBody(');
  assert.equal(home.includes('CopyIdButton'), false);
  assert.equal(home.includes('activityMobile'), false);
  assert.equal(home.includes('최근 활동'), false);
  assert.equal(auditActionLabel('ACCEPT'), '확인 완료');
  assert.equal(auditActionLabel('SEMANTICALLY_AMBIGUOUS'), '의미 확인 필요');
  assert.equal(auditActionLabel('SOME_NEW_EVENT'), '기타 활동');
});

test('narrow service tabs are a select and evidence names the three steps', () => {
  const tabs = readFileSync('src/app/(jury)/jury/service-detail-tabs.tsx', 'utf8');
  const select = readFileSync('src/app/(jury)/jury/service-tab-select.tsx', 'utf8');
  assert.match(tabs, /ServiceTabSelect/);
  assert.match(select, /<select/);
  assert.match(select, /serviceTabSelect/);
  const mobile = css.slice(css.indexOf('@media (max-width: 720px), (max-height: 500px) and (max-width: 932px)'));
  assert.match(mobile, /\.serviceTabs \{[^}]*display:\s*none/);
  assert.match(mobile, /\.serviceTabSelect \{[^}]*display:\s*grid/);
  const evidence = slice(ui, 'export function EvidenceBody(', 'export function ImprovementsBody(');
  assert.match(evidence, /1 기간 · 2 지표 · 3 제출/);
  const trace = slice(ui, 'export function ImprovementTraceBody(', 'export function AgentsBody(');
  assert.match(trace, /개선 목록에서 작업 이어가기/);
  assert.match(trace, /juryHref\('\/improvements'\)/);
  assert.equal(trace.includes('상태예요. 아래 진행 경로'), false);
});
