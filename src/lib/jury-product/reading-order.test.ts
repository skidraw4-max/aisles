import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { userLabel } from './ui-labels';

function slice(source: string, start: string, end: string): string {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `${start} .. ${end}`);
  return source.slice(from, to);
}

test('results lead with Korean guidance and keep the English original folded', () => {
  assert.equal(userLabel('SEMANTICALLY_AMBIGUOUS'), '의미 확인 필요');
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const home = slice(ui, 'export function DashboardBody(', 'export function DiscoveryBody(');
  const detail = slice(ui, 'export function ReviewDetailBody(', 'export function ReReviewAgentHandoffBody(');
  assert.doesNotMatch(home, /DECISION_GUIDANCE|원문 보기|summaryPreview/);
  assert.match(readFileSync('src/app/(jury)/jury/improvement-cycle.tsx', 'utf8'), /최근 심사 결과/);
  assert.match(detail, /<ReviewReportHero/);
  assert.match(detail, /원문 보기/);
  const hero = slice(readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8'), 'export function ReviewReportHero', 'export function ReviewMemberStrip');
  assert.match(hero, /DECISION_GUIDANCE\[screen\.decision\]/);
  assert.doesNotMatch(detail, /resultSummary" lang=\{screen\.summary \? 'en'/);
  const dialog = readFileSync('src/app/(jury)/jury/ReviewSummaryDialog.tsx', 'utf8');
  assert.match(dialog, /원문 보기/);
  assert.match(dialog, /심사 상세로 이동/);
});

test('activity and audit expose the raw code by tap and shorten the mobile list', () => {
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const home = slice(ui, 'export function DashboardBody(', 'export function DiscoveryBody(');
  const audit = slice(ui, 'export function AuditBody(', 'export function SettingsBody(');
  assert.doesNotMatch(home, /activityMobile|CopyIdButton/);
  assert.match(audit, /원래 값/);
  assert.match(audit, /auditMobile/);
  assert.doesNotMatch(audit, /마우스를 올리면/);
});

test('service cards name the connection and the next action before the other states', () => {
  const services = readFileSync('src/app/(jury)/jury/service-operations-ui.tsx', 'utf8');
  const card = slice(services, 'serviceMobileCards', 'servicesTableWrap');
  const nameAt = card.indexOf('data-label="서비스 이름"');
  const connectionAt = card.indexOf('data-label="연결 상태"');
  const nextAt = card.indexOf('data-label="다음 행동"');
  const otherAt = card.indexOf('다른 상태');
  assert.ok(nameAt >= 0 && connectionAt > nameAt && nextAt > connectionAt && otherAt > nextAt);
  const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  assert.match(css, /@media \(max-width: 720px\), \(max-height: 500px\) and \(max-width: 932px\) \{[\s\S]*?\.servicesTableWrap \{[^}]*display:\s*none/);
  assert.match(css, /\.serviceTabs \{[^}]*flex-wrap:\s*wrap/);
});

test('evidence separates an unmeasured value from zero and offers one next action', () => {
  const row = readFileSync('src/app/(jury)/jury/metric-intake-row.tsx', 'utf8');
  assert.match(row, /NOT_MEASURED/);
  assert.match(row, /disabled=\{!open\}/);
  assert.match(row, /아직 재지 않은 항목이라 숫자를 넣지 않아요/);
  assert.match(row, /0 이상의 정수만 입력하세요/);
  assert.match(row, /예: 12/);
  assert.match(row, /예: 1200/);
  assert.doesNotMatch(row, /측정값 \(선택\)/);
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const evidence = slice(ui, 'export function EvidenceBody(', 'export function ImprovementsBody(');
  assert.match(evidence, /빈칸은 0이 아니고/);
  assert.match(evidence, /<span>측정값<\/span>/);
  assert.match(evidence, /data-next-action="intake"/);
  assert.match(evidence, /data-next-action="service"/);
  assert.match(evidence, /<summary>1\. 기간<\/summary>/);
  assert.match(evidence, /<summary>2\. 지표<\/summary>/);
  assert.match(evidence, /<summary>3\. 제출 확인<\/summary>/);
});

test('desktop metric value keeps the unit beside a short input', () => {
  const css = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  const at = css.indexOf('@media (min-width: 721px)');
  const open = css.indexOf('{', at);
  let depth = 0;
  let end = -1;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const desktop = css.slice(open + 1, end);
  assert.doesNotMatch(desktop, /minmax\(8rem,\s*14rem\)/);
  const baseAt = css.search(/\.metricValue \{\s*display:\s*grid;\s*grid-template-columns:\s*minmax\(0,\s*1fr\) auto;/);
  const shortAt = css.search(/\.metricValue \{\s*grid-template-columns:\s*minmax\(8rem,\s*14rem\) auto;\s*justify-content:\s*start;/);
  assert.ok(baseAt >= 0 && shortAt > baseAt);
  const mediaAt = css.lastIndexOf('@media (min-width: 721px)', shortAt);
  assert.ok(mediaAt > baseAt);
});

test('improvements, settings, invites, and service setup stay in reading order', () => {
  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const improvements = slice(ui, 'export function ImprovementsBody(', 'export function ImprovementTraceBody(');
  const settings = slice(ui, 'export function SettingsBody(', 'export function ReReviewAgentRunBody(');
  assert.match(improvements, /막힌 이유/);
  assert.match(improvements, />상세</);
  assert.match(improvements, /기술 정보/);
  assert.match(settings, /조직·접근/);
  assert.match(settings, /운영·자동화/);
  const invite = readFileSync('src/components/jury/JuryInvitationForm.tsx', 'utf8');
  assert.match(invite, /이 화면에서는 초대를 취소할 수 없어요/);
  const org = readFileSync('src/components/jury/JuryOrganizationForm.tsx', 'utf8');
  assert.match(org, /새 조직은 지금 조직의 심사와 서비스를 옮기지 않아요/);
  const security = readFileSync('src/app/(jury)/jury/organization/security/page.tsx', 'utf8');
  assert.match(security, /읽는 화면/);
  const add = readFileSync('src/app/(jury)/jury/service-onboarding-ui.tsx', 'utf8');
  const methodAt = add.indexOf('1. 연결 방식');
  const nameAt = add.indexOf('2. 서비스 이름');
  const submitAt = add.indexOf('연결 만들기');
  const githubAt = add.indexOf('저장소는 이 양식이 아니라');
  assert.ok(methodAt >= 0 && nameAt > methodAt && submitAt > nameAt && githubAt > submitAt);
  assert.equal(add.includes('MockDiscoveryAdapter만 사용합니다'), false);
  const methods = readFileSync('src/lib/jury-product/services/selectable-methods.ts', 'utf8');
  assert.ok(methods.includes('읽기 전용 계정을 다음 화면에서 입력해요'));
  assert.ok(add.includes('{method.description}'));
  assert.ok(add.includes('확인, 접근 범위, 자료 수집 순서로 이어져요'));
  const signups = readFileSync('src/app/(jury)/jury/signups/page.tsx', 'utf8');
  assert.match(signups, /대기 중인 가입 신청이 없어요/);
  assert.match(signups, /다음 상태/);
  const access = readFileSync('src/app/(jury)/jury/organization/services/page.tsx', 'utf8');
  assert.match(access, /저장하면 이 서비스의 권한 칸이 바뀐 값으로 보여요/);
});
