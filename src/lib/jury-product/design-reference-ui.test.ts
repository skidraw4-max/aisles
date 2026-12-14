import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('result summary shows stored facts and not the sample score', () => {
  const tabs = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const summary = tabs.slice(tabs.indexOf('export function ResultFixedSummary'), tabs.indexOf('export function ResultComparison'));
  assert.match(summary, /aria-label="결과 고정 요약"/);
  assert.match(summary, /view\.summary\.decision/);
  assert.match(summary, /근거 강도/);
  assert.match(summary, /위원 의견/);
  assert.match(tabs, /summary: '요약'/);
  assert.match(tabs, /members: '위원 의견'/);
  assert.match(tabs, /evidence: '심사 근거'/);
  assert.match(tabs, /history: '이력'/);
  assert.doesNotMatch(summary, /78\/100|16분|토론 시간|종합 점수/);
  assert.match(tabs, /UX\/UI|committeeRoleLabel/);
});
