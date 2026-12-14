import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { homeNextAction } from './home-next-action';
import { COMMITTEE_ROLE_LABELS } from './ui-labels';
import { improvementFlowLabel, parseImprovementWorkNote } from './improvement-work-note';

const landing = readFileSync('src/components/jury/JuryLanding.tsx', 'utf8');
const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');

test('landing follows the reference section order and keeps the five roles', () => {
  const intro = landing.indexOf('id="intro"');
  const topics = landing.indexOf('id="topics"');
  const reasons = landing.indexOf('id="reasons"');
  const how = landing.indexOf('id="how"');
  const start = landing.indexOf('id="start"');
  assert.ok(intro >= 0 && topics > intro && reasons > topics && how > reasons && start > how);
  assert.match(landing, /5명의 AI 전문가가/);
  assert.match(landing, /무료 위원 심사 3회로 시작/);
  assert.match(landing, /날짜로 만료되지 않음/);
  assert.doesNotMatch(landing, /status: '진행 중'/);
  assert.match(landing, /이런 주제를 심사해요/);
  assert.doesNotMatch(landing, /지금, AI 위원회가 논의 중인 주제/);
  assert.match(landing, /이메일 인증과 가입 승인, 조직 만들기 다음에 시작해요/);
  assert.doesNotMatch(landing, /예시입니다/);
  assert.doesNotMatch(landing, /실제 진행 중인 심사가 아닙니다/);
  assert.doesNotMatch(landing, /한 줄 결론/);
  assert.doesNotMatch(landing, /styles\.sample/);
  assert.doesNotMatch(landing, /방향과 우선순위/);
  assert.doesNotMatch(landing, /실행 가능한 결론/);
  assert.doesNotMatch(landing, /개선 리포트/);
  assert.doesNotMatch(landing, /variant="header"/);
  assert.match(landing, /다각도 검증/);
  assert.match(landing, /근거 기반 토론/);
  assert.match(landing, /개선 제안/);
  assert.match(landing, /AIsles Jury가 특별한 이유/);
  assert.doesNotMatch(landing, /화면 접근 연결 → 화면 심사 → 위원 심사/);
  assert.match(landing, /화면 접근 연결/);
  assert.match(landing, /위원 심사/);
  for (const role of Object.values(COMMITTEE_ROLE_LABELS)) {
    assert.match(landing, new RegExp(role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(landing, /기획·전략/);
  assert.match(landing, /예시 · /);
  assert.doesNotMatch(landing, /보상 구조를 학습 흐름/);
  assert.match(landing, /\/jury\/landing\/hero-ai-committee\.jpg/);
  assert.doesNotMatch(landing, /hero-robot-committee/);
  assert.equal(existsSync('public/jury/landing/hero-ai-committee.jpg'), true);
  assert.ok(statSync('public/jury/landing/hero-ai-committee.jpg').size <= 150 * 1024);
  assert.doesNotMatch(landing, /styles\.(callouts|pin|tag|seat\w+)|SEATS|place:/);
  assert.doesNotMatch(landing, /hero-committee\.webp/);
  assert.doesNotMatch(landing, /06-focused-debate\.webp/);
  assert.doesNotMatch(landing, /LIVE/);
  assert.doesNotMatch(landing, /78\/100/);
  const css = readFileSync('src/components/jury/jury-landing.module.css', 'utf8');
  assert.match(css, /#0C4F56/);
  assert.match(css, /#F4EFE6/);
  assert.match(css, /#1B2838/);
  assert.match(css, /#8C6A3E/);
  assert.doesNotMatch(css, /#D5DDE6/);
  assert.doesNotMatch(css, /topicDrift/);
  assert.doesNotMatch(css, /\.(callouts|pin|tag|seat\w+)\b/);
  assert.match(landing, /width=\{1024\} height=\{576\}/);
  assert.doesNotMatch(css, /#6258E8/);
  assert.match(readFileSync('src/app/(jury)/jury/loading.tsx', 'utf8'), /AIsles Jury를 준비하고 있어요/);
  assert.match(css, /@media \(max-width: 720px\)[\s\S]*grid-template-columns:\s*1fr/);
});

test('home without a service asks to connect one', () => {
  const next = homeNextAction({
    services: '0',
    connectedServices: '0',
    inFlightReviews: '0',
    reviews: '0',
    openImprovements: '0',
    remainingImprovements: '0',
  });
  assert.equal(next.title, '아직 연결된 서비스가 없습니다');
  assert.equal(next.label, '서비스 추가');
  assert.equal(next.href, '/services/new');
});

test('improvement status names stay separate from a running review', () => {
  assert.equal(improvementFlowLabel('OPEN'), '개선 예정');
  assert.equal(improvementFlowLabel('DONE'), '개선 완료');
  assert.equal(improvementFlowLabel('GATED'), '보류');
  assert.equal(improvementFlowLabel('RUNNING'), '진행 중');
  const detail = ui.slice(ui.indexOf('export function ReviewDetailBody('), ui.indexOf('const INTAKE_AVAILABILITY'));
  assert.match(detail, /개선안 확인/);
  const services = readFileSync('src/app/(jury)/jury/service-operations-ui.tsx', 'utf8');
  assert.match(services, /서비스 연결이 완료됐어요/);
  assert.match(services, /심사 요청하기/);
});

test('a user work note is separate from the suggested priority', () => {
  const parsed = parseImprovementWorkNote({
    priority: 'HIGH',
    changeNote: '버튼을 문의 앞으로 옮겼어요.',
    completedOn: '2026-11-03',
    referenceUrl: 'https://example.com/change',
    memo: '문의 전환을 다시 볼게요.',
  });
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.value.priority, 'HIGH');
    assert.equal(parsed.value.changeNote, '버튼을 문의 앞으로 옮겼어요.');
  }
  assert.equal(parseImprovementWorkNote({ priority: 'ACCEPT', changeNote: '', completedOn: '', referenceUrl: '', memo: '' }).ok, false);
});
