import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

function slice(source: string, start: string, end: string): string {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `${start} .. ${end}`);
  return source.slice(from, to);
}

test('member tab reads stored differences, disputes, revised roles, then cards', () => {
  const ui = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const tab = slice(ui, 'export function ReviewMembersTab', 'export function ReviewEvidenceTab');
  const diff = tab.indexOf('의견 차이');
  const dispute = tab.indexOf('주요 쟁점');
  const revised = tab.indexOf('토론 후 의견을 고친 위원');
  const cards = tab.indexOf('위원별 의견');
  assert.ok(diff >= 0 && dispute > diff && revised > dispute && cards > revised);
  assert.match(tab, /<ol/);
  assert.match(tab, /committeeRoleLabel\(member\.memberId\)/);
  assert.match(tab, /member\.revised === true/);
});

test('summary leads with the stored verdict, members, findings, debate, then proposals', () => {
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const detail = slice(ui, 'export function ReviewDetailBody(', 'export function ReReviewAgentHandoffBody(');
  const tabs = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const hero = slice(tabs, 'export function ReviewReportHero', 'export function ReviewMemberStrip');
  assert.doesNotMatch(detail, /\[\.\.\.\(screen\.opinionDifferences/);
  assert.match(hero, /DECISION_GUIDANCE\[screen\.decision\]/);
  assert.match(hero, /관찰됨/);
  assert.match(hero, /미검증/);
  assert.doesNotMatch(hero, /종합 점수|72\/100/);
  const report = detail.indexOf('<ReviewReportHero');
  const members = detail.indexOf('<ReviewMemberStrip');
  const findings = detail.indexOf('part="findings"');
  const debate = detail.indexOf('id="debate-core"');
  const cards = detail.indexOf('<MemberOpinionCard');
  const proposals = detail.indexOf('part="proposals"');
  const action = detail.indexOf('>권장 조치<');
  const evidence = detail.indexOf('>근거 요약<');
  const next = detail.indexOf('>다음 행동<');
  assert.ok(report >= 0 && members > report && debate > members && findings > debate && proposals > findings && cards > proposals && action > cards && evidence > action && next > evidence);
  const debateBlock = detail.slice(debate, cards);
  assert.match(debateBlock, /의견 차이 \{differenceCount\}건/);
  assert.match(debateBlock, /주요 쟁점 \{disputeCount\}건/);
  assert.match(debateBlock, /토론을 하지 않았다는 뜻은 아니에요/);
  assert.doesNotMatch(debateBlock, /lang="en"/);
  assert.match(detail, /opinionDifferences\?\.\[0\] \?\? screen\.disputedPoints\?\.\[0\]/);
});

test('each improvement proposal leads with the suggestion, then evidence, dissent, and checks', () => {
  const ui = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const panel = slice(ui, 'export function ImprovementProposalsPanel', 'const PROPOSAL_LEGACY_SHORT');
  const proposal = slice(panel, 'id="improvement-proposals"', 'id="previous-comparison"');
  const suggestion = proposal.indexOf('>제안<');
  const evidence = proposal.indexOf('>근거<');
  const dissent = proposal.indexOf('>토론에서 남은 이견<');
  const check = proposal.indexOf('>확인<');
  assert.ok(suggestion >= 0 && evidence > suggestion && dissent > evidence && check > dissent);
  assert.match(proposal, /p\.goal \|\| p\.steps\[0\]/);
  assert.match(proposal, /\{p\.evidence/);
  assert.match(proposal, /p\.basisLabel/);
  assert.match(proposal, /p\.statusLabel/);
  assert.match(proposal, /p\.dissent \?/);
  assert.match(proposal, /p\.verification\.length > 0/);
  assert.doesNotMatch(proposal, />문제<|>개선 절차<|>우선순위</);
  assert.doesNotMatch(proposal, /memberId|committeeRoleLabel|MemberOpinionCard/);
  const findings = slice(panel, 'id="found-problems"', 'id="improvement-proposals"');
  assert.match(findings, /findingCard/);
  assert.doesNotMatch(findings, /<table|steps\[0\]|>우선순위</);
  assert.doesNotMatch(panel, /id="verification-checklist"/);
  const report = readFileSync('src/app/(jury)/jury/review-report-ui.tsx', 'utf8');
  const advice = slice(report, '개선 권고', '종합 의견');
  assert.match(advice, /item\.goal \|\| item\.steps\[0\]/);
  assert.match(advice, />제안</);
  assert.match(advice, />토론에서 남은 이견</);
  assert.match(advice, />확인</);
  assert.doesNotMatch(advice, /item\.goal \|\| item\.problem|>문제점<|>개선 대상</);
  const card = slice(ui, 'export function MemberOpinionCard', 'function storedStrength');
  assert.match(card, /memberMark/);
});
