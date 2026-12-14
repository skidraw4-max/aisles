import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JURY_MEMBER_SCOPE } from '@/lib/ai-review-board/jury-mode';

const landing = readFileSync('src/components/jury/JuryLanding.tsx', 'utf8');

// Every keyword used in a landing role line must exist in what that member really reviews.
const GROUNDING: Record<'A' | 'B' | 'C' | 'D' | 'E', string[]> = {
  A: ['정보 위계', '모바일 레이아웃'],
  B: ['검색 노출', '첫 화면 메시지', '유입 동선'],
  C: ['핵심 가치', '기능 흐름', '빠진 기능'],
  D: ['접근성', '반응형', '성능', '오류 처리', '보안 노출'],
  E: ['재방문', '빈 상태'],
};

test('landing role lines come from the committee scope, not from the short home labels', () => {
  assert.doesNotMatch(landing, /COMMITTEE_ROLE_FOCUS/);
  for (const [id, words] of Object.entries(GROUNDING)) {
    const scope = JURY_MEMBER_SCOPE[id as keyof typeof GROUNDING];
    for (const word of words) assert.ok(scope.includes(word), `${id} scope has ${word}`);
    const block = landing.match(new RegExp(`id: '${id}',[^\\n]*`))?.[0] ?? '';
    for (const word of words) assert.ok(block.includes(word), `landing ${id} line has ${word}`);
  }
});

test('landing role lines do not claim comparisons, market facts, scores or results', () => {
  const lines = (landing.match(/id: '[A-E]',[^\n]*/g) ?? []).join('\n');
  assert.equal((landing.match(/id: '[A-E]',[^\n]*/g) ?? []).length, 5);
  assert.doesNotMatch(lines, /점수|등급|순위|시장 점유|경쟁사와 비교|비교해/);
});

test('topic cards ask a review question and never read like a result', () => {
  const topics = landing.slice(landing.indexOf('const TOPICS'), landing.indexOf('const STEPS'));
  const asks = [...topics.matchAll(/ask: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(asks.length, 4);
  for (const ask of asks) {
    assert.match(ask, /\?$/);
    assert.doesNotMatch(ask, /점수|등급|개선했|문제가 있|발견|%/);
  }
  assert.match(landing, /topic\.ask/);
  assert.doesNotMatch(landing, /예시입니다|실제 진행 중인 심사가 아닙니다/);
});
