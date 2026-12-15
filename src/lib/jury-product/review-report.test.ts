import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { juryHref, normalizeJuryRoute } from './jury-url';
import { jurySectionLabel, PRODUCT_NAV } from './product-nav';
import { reportDebateEmpty, reportMemberSlots, reportPriorityBand, reportStrengthFill, reportTitle, reviewServiceLabel } from './review-report';

test('the report route is one review id plus /report and stays under 결과', () => {
  assert.equal(normalizeJuryRoute('/reviews/abc123/report'), '/reviews/abc123/report');
  assert.equal(juryHref('/reviews/abc123/report', undefined, null), '/jury/reviews/abc123/report');
  assert.equal(normalizeJuryRoute('/reviews/abc123/report/extra'), null);
  assert.equal(juryHref('/reviews/../report', undefined, null), '/jury');
  assert.equal(jurySectionLabel('/jury/reviews/abc123/report'), '결과');
  assert.deepEqual(PRODUCT_NAV.map((item) => item.label), ['홈', '심사 요청', '결과', '서비스', '개선', '감사 이력', '관리']);
});

test('report heading uses the stored service name and does not invent a title', () => {
  assert.equal(reviewServiceLabel({ tenantId: 't1', displayName: ' 샵 ' }, 't1'), '샵');
  assert.equal(reviewServiceLabel({ tenantId: 'other', displayName: '샵' }, 't1'), null);
  assert.equal(reviewServiceLabel({ tenantId: 't1', displayName: '   ' }, 't1'), null);
  assert.deepEqual(reportTitle('  가입이 길다  ', '온보딩'), { title: '가입이 길다', purposeNote: '온보딩' });
  assert.deepEqual(reportTitle('  ', '온보딩'), { title: '온보딩', purposeNote: null });
  assert.deepEqual(reportTitle(null, null), { title: '심사 결과', purposeNote: null });
});

test('report members stay in console role order and debate can be empty', () => {
  const slots = reportMemberSlots([
    { memberId: 'E', opinion: 'e', basis: '', problems: [], confidence: null, revised: false },
    { memberId: 'A', opinion: 'a', basis: '', problems: [], confidence: 0.4, revised: true },
  ]);
  assert.deepEqual(slots.map((slot) => slot.id), ['A', 'B', 'C', 'D', 'E']);
  assert.equal(slots[0]?.member?.opinion, 'a');
  assert.equal(slots[1]?.member, null);
  assert.equal(reportDebateEmpty([], []), true);
  assert.equal(reportDebateEmpty(['다름'], []), false);
  assert.deepEqual(reportPriorityBand('높음'), { band: 'A', name: '필수 개선' });
  assert.deepEqual(reportPriorityBand('중간'), { band: 'B', name: '권장 개선' });
  assert.deepEqual(reportPriorityBand('낮음'), { band: 'C', name: '추가 검토' });
  assert.equal(reportPriorityBand('urgent'), null);
  assert.equal(reportStrengthFill('높음'), 4);
  assert.equal(reportStrengthFill('충분'), 4);
  assert.equal(reportStrengthFill('보통'), 3);
  assert.equal(reportStrengthFill('확인 불가'), 0);
});

test('home, the result list, and the summary header open the same report', () => {
  const home = readFileSync('src/app/(jury)/jury/improvement-cycle.tsx', 'utf8');
  const recent = home.slice(home.indexOf('최근 심사 결과'), home.indexOf('주요 발견 사항'));
  assert.match(recent, /href=\{juryHref\(`\/reviews\/\$\{row\.id\}`\)\}/);
  assert.match(recent, /className=\{styles\.homeReportLink\} href=\{juryHref\(`\/reviews\/\$\{row\.id\}\/report`\)\}>리포트</);
  const findings = home.slice(home.indexOf('주요 발견 사항'), home.indexOf('styles.homeCta'));
  assert.doesNotMatch(findings, /\/report/);
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const list = ui.slice(ui.indexOf('data-label="상세보기"'), ui.indexOf('data-label="완료일"'));
  assert.match(list, /href=\{juryHref\(`\/reviews\/\$\{row\.id\}\/report`\)\}>리포트</);
  const summary = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const mast = summary.slice(summary.indexOf('export function ResultFixedSummary'), summary.indexOf('export function ResultComparison'));
  assert.match(mast, /리포트 보기/);
  assert.match(mast, /\/reviews\/\$\{screen\.reviewId\}\/report/);
  assert.doesNotMatch(mast, /78\/100|종합 점수/);
});

test('the report page reads the stored review and does not start work', () => {
  const page = readFileSync('src/app/(jury)/jury/reviews/[reviewId]/report/page.tsx', 'utf8');
  const body = readFileSync('src/app/(jury)/jury/review-report-ui.tsx', 'utf8');
  const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  assert.match(page, /guardReviewFeature\(actor, reviewId, 'review\.read'\)/);
  assert.match(page, /restrictReviewConsoleScreen/);
  assert.match(page, /reviewServiceLabel/);
  assert.doesNotMatch(page, /개선 작업 만들기|새로 심사|재심사/);
  assert.match(body, /심사 보고서/);
  assert.match(body, /최종 판정/);
  assert.match(body, /DECISION_GUIDANCE\[screen\.decision\]/);
  assert.match(body, /위원별 심사 의견/);
  assert.match(body, /주요 쟁점 및 의견 차이/);
  assert.match(body, /주요 발견 문제/);
  assert.match(body, /개선 권고/);
  assert.match(body, /종합 의견/);
  assert.match(body, /저장된 토론 요약이 없어요/);
  assert.match(body, /권장 조치/);
  assert.match(body, /reportPriorityBand/);
  assert.match(body, /committeeRoleLabel/);
  assert.match(body, /MEMBER_OPINION_NOTICE\.SECRET/);
  assert.match(body, /인쇄/);
  assert.match(body, /PDF 다운로드/);
  assert.doesNotMatch(body, /개선 작업 만들기|새로 심사|재심사|compositeScore|78\/100|ATOMY|추가 조치 후 재검토 권장/);
  const header = body.indexOf('심사 보고서');
  const verdict = body.indexOf('최종 판정');
  const members = body.indexOf('위원별 심사 의견');
  const debate = body.indexOf('주요 쟁점 및 의견 차이');
  const found = body.indexOf('주요 발견 문제');
  const advice = body.indexOf('개선 권고');
  const close = body.indexOf('종합 의견');
  assert.ok(header >= 0 && verdict > header && members > verdict && debate > members && found > debate && advice > found && close > advice);
  assert.match(css, /@media print \{[^}]*\.navWrap[^}]*display:\s*none/);
  assert.match(css, /@media print \{[^}]*\.reportTools[^}]*display:\s*none/);
});
