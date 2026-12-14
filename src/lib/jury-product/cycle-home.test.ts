import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { projectCommitteeHome, projectCycleHome } from './cycle-home';

const result = {
  id: 'r2',
  reviewRequestId: 'q2',
  expectedDecision: 'VERIFY',
  completedAt: '2026-11-05T00:00:00.000Z',
  finalSurface: {
    statusSummary: '근거가 부족합니다.',
    topProblems: ['수익 모델이 구체적이지 않음', '리스크 설명이 빠짐'],
    boardConfidence: 0.9,
    previousComparison: {
      previousResultId: 'r1',
      previousCompletedAt: '2026-10-26T00:00:00.000Z',
      items: [{ label: '첫 화면 메시지', status: '남음' as const }, { label: '빈 화면 안내', status: '해결됨' as const }],
    },
  },
};

test('the home cycle uses stored decisions and never invents a score', () => {
  const home = projectCycleHome({
    connections: [{ id: 'c1', displayName: 'AIsles Jury', status: 'CONNECTED' }],
    requests: [{ id: 'q2', evidenceId: 'e2' }],
    evidence: [{ id: 'e2', purpose: '서비스 리뉴얼' }],
    results: [
      { ...result, id: 'r1', completedAt: '2026-10-26T00:00:00.000Z', expectedDecision: 'REWORD', finalSurface: { ...result.finalSurface, previousComparison: undefined } },
      result,
    ],
    tasks: [
      { id: 't1', diagnosis: '첫 화면 메시지를 구체화', status: 'OPEN' },
      { id: 't2', diagnosis: '끝난 작업', status: 'DONE' },
    ],
  });
  assert.equal(home.latest?.title, '서비스 리뉴얼');
  assert.equal(home.latest?.decision, 'VERIFY');
  assert.deepEqual(home.latest?.problems, ['수익 모델이 구체적이지 않음', '리스크 설명이 빠짐']);
  assert.equal(home.latest?.confidence, 0.9);
  assert.equal(home.comparison[0]?.status, '남음');
  assert.equal(home.tasks.length, 1);
  assert.equal(home.tasks[0]?.status, 'OPEN');
  assert.equal(home.projects[0]?.name, 'AIsles Jury');
  assert.equal(home.score, null);
  assert.deepEqual(home.trend.map((point) => point.problems), [2, 2]);
});

test('the trend keeps only the latest 10 reviews', () => {
  const results = Array.from({ length: 11 }, (_, index) => ({
    ...result,
    id: `r${index}`,
    completedAt: `2026-01-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`,
    finalSurface: {
      ...result.finalSurface,
      topProblems: index === 10 ? ['마지막'] : ['하나', '둘'],
      previousComparison: undefined,
    },
  }));
  const home = projectCycleHome({ connections: [], requests: [], evidence: [], results, tasks: [] });
  assert.equal(home.trend.length, 10);
  assert.equal(home.trend[0]?.at, '2026-01-02T00:00:00.000Z');
  assert.equal(home.trend[9]?.problems, 1);
});

test('the home no longer draws a trend chart on the dashboard', () => {
  const cycle = readFileSync('src/app/(jury)/jury/improvement-cycle.tsx', 'utf8');
  const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  assert.doesNotMatch(cycle, /TrendChart|trendDates/);
  assert.match(css, /\.trendPoint:hover \.trendTip/);
  assert.match(css, /\.trendPoint:focus \.trendTip/);
});

test('an empty catalog stays empty', () => {
  const home = projectCycleHome({ connections: [], requests: [], evidence: [], results: [], tasks: [] });
  assert.equal(home.latest, null);
  assert.deepEqual(home.tasks, []);
  assert.deepEqual(home.projects, []);
  assert.equal(home.score, null);
  assert.deepEqual(home.trend, []);
  assert.equal(home.memberNotice, null);
});

test('the home cycle keeps member opinions only when they are stored', () => {
  const without = projectCycleHome({
    connections: [],
    requests: [],
    evidence: [],
    results: [result],
    tasks: [],
  });
  assert.deepEqual(without.latest?.members, []);
  assert.equal(without.memberNotice, '저장된 위원 의견이 없어요.');
  const withMembers = projectCycleHome({
    connections: [],
    requests: [],
    evidence: [],
    results: [{
      ...result,
      finalSurface: {
        ...result.finalSurface,
        memberOpinions: [{ memberId: 'A', opinion: '첫 화면이 길다', basis: '화면 문구', problems: ['길이'], confidence: null, revised: false }],
      },
    }],
    tasks: [],
  });
  assert.equal(withMembers.latest?.members.length, 1);
  assert.equal(withMembers.latest?.members[0]?.memberId, 'A');
  assert.equal(withMembers.memberNotice, null);
  const cycle = readFileSync('src/app/(jury)/jury/improvement-cycle.tsx', 'utf8');
  assert.doesNotMatch(cycle, /home\.memberNotice|의견 없음/);
  assert.match(cycle, /의견 확인/);
  assert.match(cycle, /AI 심사위원회/);
  assert.doesNotMatch(cycle, /MemberOpinionCard/);
});

test('the home committee uses the five stored roles and only stored opinions', () => {
  const empty = projectCommitteeHome({ connections: [], requests: [], evidence: [], results: [], tasks: [] });
  assert.deepEqual(empty.roles.map((role) => role.id), ['A', 'B', 'C', 'D', 'E']);
  assert.equal(empty.roles.every((role) => role.opinionStored === null && role.reviewId === null), true);
  assert.equal(empty.verifyCount, 0);
  assert.deepEqual(empty.findings, []);
  const home = projectCommitteeHome({
    connections: [],
    requests: [],
    evidence: [],
    results: [{
      ...result,
      expectedDecision: 'VERIFY',
      finalSurface: {
        ...result.finalSurface,
        memberOpinions: [{ memberId: 'A', opinion: '첫 화면이 길다', basis: '화면 문구', problems: [], confidence: null, revised: false }],
        improvementProposals: [{
          problem: '안내가 길다',
          evidence: '첫 화면 문장',
          evidenceBasis: 'observed',
          steps: ['안내를 줄인다'],
          priority: '높음',
          expectedEffect: '읽기 쉬워진다',
          verification: [],
          unverified: false,
          dissent: '',
        }],
      },
    }],
    tasks: [],
  });
  assert.equal(home.verifyCount, 1);
  assert.equal(home.roles.find((role) => role.id === 'A')?.opinionStored, true);
  assert.equal(home.roles.find((role) => role.id === 'B')?.opinionStored, false);
  assert.equal(home.roles.find((role) => role.id === 'A')?.reviewId, 'r2');
  assert.equal(home.findings[0]?.problem, '안내가 길다');
  assert.equal(home.findings[0]?.priority, '높음');
  assert.equal(home.findings[0]?.status, '관찰됨');
  assert.equal(home.findings[0]?.reviewId, 'r2');
});

test('the dashboard shows the cycle and does not copy the sample score or sample roles', () => {
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const home = ui.slice(ui.indexOf('export function DashboardBody('), ui.indexOf('export function DiscoveryBody('));
  const cycle = readFileSync('src/app/(jury)/jury/improvement-cycle.tsx', 'utf8');
  assert.match(home, /ImprovementCycle/);
  assert.equal((home.match(/variant="primary"/g) ?? []).length, 1);
  assert.match(cycle, /AI 심사위원회/);
  assert.match(cycle, /최근 심사 결과/);
  assert.match(cycle, /심사 시작/);
  assert.doesNotMatch(cycle, /78\/100|전략위원|재무위원|종합 점수/);
});
