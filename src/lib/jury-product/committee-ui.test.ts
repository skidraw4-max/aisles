import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readJuryConsole } from './console-view';
import { JURY_CONSOLE_FIXTURE } from './console-fixture';
import { countReviewRequests, projectDashboard } from './product-shell';
import { statusTone } from './status-tone';
import type { JuryActor } from './access';

const owner: JuryActor = { ok: true, userId: 'user-owner', tenantId: 'tenant-a', role: 'OWNER', membershipId: 'm-owner' };

test('in-progress reviews count only RUNNING requests', () => {
  const counts = countReviewRequests([
    { status: 'RUNNING' },
    { status: 'QUEUED' },
    { status: 'COMPLETED' },
    { status: 'FAILED' },
  ]);
  assert.deepEqual(counts, { total: 4, completed: 1, running: 1 });
  const view = readJuryConsole(owner, JURY_CONSOLE_FIXTURE);
  assert.ok(view);
  if (!view) return;
  const requests = view.requests.map((row, index) => ({
    ...row,
    status: (['RUNNING', 'QUEUED', 'FAILED', 'COMPLETED'] as const)[index] ?? 'COMPLETED',
  }));
  const board = projectDashboard({ ...view, requests });
  assert.equal(board.available, true);
  if (!board.available) return;
  assert.equal(board.reviewCounts.running, 1);
  assert.equal(board.reviewCounts.completed, requests.filter((row) => row.status === 'COMPLETED').length);
  assert.equal(board.reviewCounts.total, requests.length);
  assert.equal(board.inFlightReviews, '1');
});

test('decision badges use result colors and the light theme stays on existing screens', () => {
  assert.equal(statusTone('ACCEPT'), 'pass');
  assert.equal(statusTone('VERIFY'), 'partial');
  assert.equal(statusTone('REWORD'), 'fail');
  assert.equal(statusTone('RUNNING'), 'running');

  const consoleCss = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  const shellCss = readFileSync('src/app/(jury)/jury/shell.module.css', 'utf8');
  const landingCss = readFileSync('src/components/jury/jury-landing.module.css', 'utf8');
  const entryCss = readFileSync('src/components/jury/jury-entry.module.css', 'utf8');
  assert.match(consoleCss, /--jury-bg:\s*#F4EFE6/);
  assert.match(consoleCss, /--jury-text:\s*#142033/);
  assert.match(consoleCss, /color-scheme:\s*light/);
  assert.match(shellCss, /background:\s*#F4EFE6/);
  assert.match(landingCss, /background:\s*var\(--paper\)/);
  assert.match(entryCss, /color:\s*#10233f/);

  const ui = readFileSync('src/app/(jury)/jury/ui.tsx', 'utf8');
  const home = ui.slice(ui.indexOf('export function DashboardBody('), ui.indexOf('export function DiscoveryBody('));
  assert.match(home, /homeNextAction\(/);
  assert.match(home, /\{next\.label\}/);
  assert.doesNotMatch(home, /새로운 심사 요청/);
  assert.match(readFileSync('src/app/(jury)/jury/improvement-cycle.tsx', 'utf8'), /최근 심사 결과/);
  assert.doesNotMatch(home, /kind="reviewTotal"/);
  assert.match(ui, /CommitteeBanner/);
  assert.match(ui, /selectCommitteeScene/);
  const banner = readFileSync('src/app/(jury)/jury/committee-banner.tsx', 'utf8');
  assert.match(banner, /data-committee-banner="empty"/);
  assert.match(ui, /상세 토론 보기/);
  assert.doesNotMatch(ui, /사이드 메뉴/);

  const members = readFileSync('src/app/(jury)/jury/review-tabs-ui.tsx', 'utf8');
  const membersTab = members.slice(members.indexOf('export function ReviewMembersTab'), members.indexOf('export function ReviewEvidenceTab'));
  assert.match(membersTab, /토론 핵심/);
  assert.match(membersTab, /MemberOpinionCard/);
  const card = members.slice(members.indexOf('export function MemberOpinionCard'), members.indexOf('export function ReviewMembersTab'));
  assert.match(card, /<details/);
  assert.match(card, /member\.opinion/);
  assert.match(card, /판단 근거/);
  assert.match(card, /문제점/);
  assert.doesNotMatch(card, /원문 보기/);
  const page = readFileSync('src/app/(jury)/jury/reviews/[reviewId]/page.tsx', 'utf8');
  assert.match(page, /reviewDetailLayout/);
  assert.match(page, /ReviewResultAside/);
  const aside = members.slice(members.indexOf('export function ReviewResultAside'), members.indexOf('export function ReviewMembersTab'));
  assert.match(aside, /최종 판정/);
  assert.match(aside, /근거 강도/);
  assert.match(aside, /참여 위원/);
  assert.match(aside, /위원 의견 보기/);
  assert.doesNotMatch(aside, /종합 점수|72\/100/);
  const intake = readFileSync('src/app/(jury)/jury/intake-confirm-button.tsx', 'utf8');
  assert.match(intake, /window\.confirm/);
  assert.match(ui, /IntakeConfirmButton/);
});

test('jury chrome copy and light accents stay readable outside the console wrap', () => {
  const landingCss = readFileSync('src/components/jury/jury-landing.module.css', 'utf8');
  assert.match(landingCss, /--paper:\s*#F4EFE6/);
  assert.match(landingCss, /--ink:\s*#142033/);
  assert.doesNotMatch(landingCss, /#9fc0ff|#5fe0a8|#c9b6ff|#D5DDE6/);

  const entryCss = readFileSync('src/components/jury/jury-entry.module.css', 'utf8');
  assert.match(entryCss, /\.agent \{\s*color: #5b21b6;/);
  assert.doesNotMatch(entryCss, /#c4b5fd/);

  const invitation = readFileSync('src/components/jury/invitation.module.css', 'utf8');
  assert.match(invitation, /\.confirm \{[\s\S]*?color: #24344d;/);
  assert.doesNotMatch(invitation, /#c5d4e8|#24364f|#132238|#0e1a2c|#a8b5c9/);

  const manual = readFileSync('src/components/jury/jury-user-manual.module.css', 'utf8');
  assert.doesNotMatch(manual, /#a8b5c9|#94a3b8|#9fd0c8/);

  const shell = readFileSync('src/app/(jury)/jury/shell.module.css', 'utf8');
  assert.match(shell, /:global\(html\):has\(\.shell\)/);
  assert.match(shell, /background-color:\s*#F4EFE6/);

  const consoleCss = readFileSync('src/app/(jury)/jury/jury.module.css', 'utf8');
  assert.match(consoleCss, /--jury-c-cbd5e1:\s*#4d627d/);
  assert.match(consoleCss, /\.stepPillCurrent \{[^}]*background:\s*var\(--jury-accent\);/);
  assert.doesNotMatch(consoleCss, /#2563eb/);

  const access = readFileSync('src/components/jury/JuryServiceAccess.tsx', 'utf8');
  assert.match(access, /이름 또는 이메일/);
  assert.doesNotMatch(access, /Name or email/);
  const invite = readFileSync('src/components/jury/JuryInvitationForm.tsx', 'utf8');
  assert.match(invite, /aria-label="초대 링크"/);

  const og = readFileSync('src/lib/jury-product/jury-open-graph.ts', 'utf8');
  assert.doesNotMatch(og, /Verify\. Improve/);
});
