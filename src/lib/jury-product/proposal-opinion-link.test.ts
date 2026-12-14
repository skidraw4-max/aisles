import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseJuryProposals } from '../ai-review-board/jury-mode';

test('a stored improvement proposal keeps no member id even if the model sent one', () => {
  const [proposal] = parseJuryProposals([{
    problem: '안내가 길다',
    evidence: '화면 문구',
    evidenceBasis: 'observed',
    steps: ['안내를 줄인다'],
    memberId: 'A',
    dissent: 'B: 반대',
  }]);
  assert.ok(proposal);
  assert.equal(Object.hasOwn(proposal!, 'memberId'), false);
  assert.equal(proposal?.problem, '안내가 길다');
  assert.equal(proposal?.dissent, 'B: 반대');
});

test('the proposal panel does not invent a link from similar wording to a member', () => {
  const ui = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const panel = ui.slice(ui.indexOf('export function ImprovementProposalsPanel'), ui.indexOf('const PROPOSAL_LEGACY_SHORT'));
  assert.match(panel, /이견/);
  assert.doesNotMatch(panel, /committeeRoleLabel|MemberOpinionCard|memberId/);
  const core = readFileSync('src/lib/jury-product/review-core.ts', 'utf8');
  const stored = core.slice(core.indexOf('function proposalSurface'), core.indexOf('export async function callFrozenReviewPipeline'));
  assert.doesNotMatch(stored, /proposalReviews|memberId/);
});
