import Link from 'next/link';
import { DASHBOARD_STAT_HREFS, dashboardStatAriaLabel } from '@/lib/jury-product/dashboard-stat-hrefs';
import { improvementFlowLabel, userPriorityLabel, type ImprovementWorkNote } from '@/lib/jury-product/improvement-work-note';
import { juryDevUi } from '@/lib/jury-product/dev-ui';
import { listHref, pageList, type ListQuery } from '@/lib/jury-product/list-paging';
import type { ReactNode } from 'react';
import { DISPLAY_FLAG_LABELS, cycleStatusLabel, displayModelForCatalogRow, displayNeedsAttention } from '@/lib/jury-product/review-display-model';
import { buildRequestStatusRows } from '@/lib/jury-product/review-request-status';
import { redirect } from 'next/navigation';
import { juryEntrySurface } from '@/components/jury/entry';
import { JuryUserManualLinks } from '@/components/jury/JuryUserManualLinks';
import { OrganizationSwitcher } from '@/components/jury/OrganizationSwitcher';
import { JURY_USER_MANUAL_PDF } from '@/lib/jury-product/jury-user-manual';
import { listOrganizationsForUser } from '@/lib/jury-product/jury-db';
import { juryHref } from '@/lib/jury-product/jury-url';
import {
  JURY_GA4_EVENT_PREFIX,
  JURY_PROJECTABLE_DB_METRICS,
  JURY_PROJECTABLE_GA4_METRICS,
} from '@/lib/jury-product';
import { decideJuryMutation, JURY_ACTIONS, type JuryAction, type JuryActor } from '@/lib/jury-product/access';
import type { JuryConsoleView } from '@/lib/jury-product/console-view';
import { projectImprovementTrace } from '@/lib/jury-product/improvement-trace-console';
import type { ImprovementTrace } from '@/lib/jury-product/improvement-trace';
import type { ConsoleLoopScreen } from '@/lib/jury-product/console-loop-operations';
import { projectCatalogScopeForm, scopeForDiscovery } from '@/lib/jury-product/console-catalog-scope';
import { projectConsoleEvidence, projectConsoleIntakeForm } from '@/lib/jury-product/console-evidence-intake';
import { intakePeriodDefaults } from '@/lib/jury-product/evidence-period';
import type { ReviewConsoleScreen } from '@/lib/jury-product/review-console';
import { projectImprovementRows } from '@/lib/jury-product/product-improvement';
import { homeNextAction } from '@/lib/jury-product/home-next-action';
import { formatMeasuredValue, projectAudit, projectDashboard, projectTraceLineage, SHELL_EMPTY, SHELL_UNAVAILABLE } from '@/lib/jury-product/product-shell';
import { reviewMatchesSelection } from '@/lib/jury-product/review-list-filter';
import { createHumanImprovementTask, createJuryTenant, decideCatalogScope, decideJuryScope, handoffHumanImprovement, proposeCatalogScope, runHumanAgentExecution, runHumanChangeGate, runProductChangeGate, runProductChangeGateReReview, runHumanReReview, createReReviewImprovementTask, approveReReviewAgentAction, handoffReReviewImprovement, runReReviewAgentExecution, runReReviewChangeGate, runSecondReReview, createSecondReReviewImprovementTask, approveSecondImprovementTask, handoffSecondImprovementTask, runSecondChangeGate, runLaterReReview, createLaterReReviewImprovementTask, approveLaterImprovementTask, handoffLaterImprovementTask, runLaterAgentExecution, runLaterChangeGate, runFollowingReReview, runJuryDiscovery, stopJuryAutoLoop, submitJuryAction, submitTenantEvidenceIntake, submitTenantReview, saveImprovementWorkNote } from './actions';
import type { ProductReReviewState } from '@/lib/jury-product/product-change-gate-rereview';
import { JuryLegalFooter } from '@/components/jury/JuryLegalFooter';
import { isJurySignupAdmin } from '@/lib/jury-product/signup-gate';
import { loadShellIdentity, readJurySessionEmail } from './load';
import { LogoutButton, ProductNav } from './shell-client';
import { OrgMenu, UserMenu } from './shell-menus';
import { FlowGuide } from './flow-guide';
import { DesktopOpen, EvidenceList } from './narrow-flow';
import { CopyIdButton, ReviewSummaryDialog } from './ReviewSummaryDialog';
import { HumanChoiceForm } from './human-choice-form';
import { AcceptanceCriteriaDialog } from './AcceptanceCriteriaDialog';
import { formatKstFull, formatKstShort, shortId } from './review-summary-format';
import { CommitteeBanner } from './committee-banner';
import { selectCommitteeScene } from '@/lib/jury-product/committee-scene';
import { ConfidenceLine, DomainOpinionBlock, ImprovementProposalsPanel, MemberOpinionCard, ResultComparison, ReviewMemberStrip, ReviewReportHero, reviewTabHref } from './review-tabs-ui';
import type { JuryMembership } from '@/lib/jury-product/records';
import { JURY_CLAIM_MAX_LENGTH } from '@/lib/jury-product/records';
import { ReviewRequestFields } from './review-request-fields';
import { CONNECTED_EVIDENCE_REVIEW_NOTICE, evidenceReviewPath } from '@/lib/jury-product/evidence-review-path';
import { IntakeConfirmButton } from './intake-confirm-button';
import { ReviewSubmitButton } from './review-submit-button';
import { evidenceReviewStatus } from '@/lib/jury-product/evidence-review-status';
import { evidenceServiceFilter, evidenceServiceInfo } from '@/lib/jury-product/evidence-service';
import { auditActionLabel, automationStatusSentence, COMMITTEE_ROLE_LABELS, DECISION_GUIDANCE, displayText, metricLabel, traceLabel, userLabel } from '@/lib/jury-product/ui-labels';
import styles from './jury.module.css';
import { Button, ButtonLink, StatusBadge, buttonClass } from './jury-controls';
import { EmptyState, PageHeader } from './page-layout';
import { ImprovementCycle } from './improvement-cycle';
import { MetricIntakeRow } from './metric-intake-row';
import { ArrowRight, Check, FileText, Lightbulb, Play, Plus, Send, Square, X } from 'lucide-react';

const GATE_COPY: Record<Exclude<JuryActor, { ok: true }>['reason'], string> = {
  UNAUTHENTICATED: '로그인한 뒤 Jury membership이 있는 계정으로 다시 열어야 해요.',
  NO_MEMBERSHIP: '이 계정은 아직 어느 조직에도 속해 있지 않아요. 조직을 만들거나 초대를 받아 주세요.',
  AMBIGUOUS_MEMBERSHIP: '속한 조직이 여러 개라 화면을 열 수 없어요. 관리자에게 조직 정리를 요청해 주세요.',
  STORE_UNAVAILABLE: 'Jury 저장소가 아직 준비되지 않았어요. 잠시 후 다시 시도해 주세요.',
};

function compactIdentifier(value: string, start = 10, end = 8): string {
  if (value.length <= start + end + 1) return value;
  return `${value.slice(0, start)}…${value.slice(-end)}`;
}

function personName(id: string, labels: Readonly<Record<string, string>>): string {
  const name = labels[id];
  return name && name !== id ? name : '사용자';
}

function serviceStatusLine(counts: readonly { status: string; count: number }[]): string {
  if (counts.length === 0) return '연결 없음';
  return counts.map(({ status, count }) => `${status === 'CONNECTED' ? '정상' : userLabel(status)} ${count}`).join(' · ');
}

export async function JuryChrome({
  actor,
  notice,
  noticeLink,
  children,
}: {
  actor: JuryActor;
  notice?: string;
  noticeLink?: { href: string; label: string } | null;
  children: React.ReactNode;
}) {
  if (juryEntrySurface(actor) === 'landing') redirect(juryHref('/'));
  if (!actor.ok && actor.reason === 'NO_MEMBERSHIP') redirect(juryHref('/organization/create'));
  const identity = actor.ok ? await loadShellIdentity(actor) : null;
  const signupAdmin = actor.ok && isJurySignupAdmin(await readJurySessionEmail());
  const listed = actor.ok ? await listOrganizationsForUser(actor.userId).catch(() => []) : [];
  const organizations = listed.length > 0
    ? listed
    : actor.ok && identity?.tenantName
      ? [{ tenantId: actor.tenantId, name: identity.tenantName, role: actor.role }]
      : [];
  return (
    <div className={styles.wrap}>
      <header className={styles.header}>
        {actor.ok ? (
          <div className={styles.headerBar}>
            <OrgMenu organizations={organizations} activeTenantId={actor.tenantId}>
              <Link className={styles.inline} href={juryHref('/settings')}>조직 관리</Link>
            </OrgMenu>
            <UserMenu
              userLabel={identity?.userLabel ?? displayText(SHELL_UNAVAILABLE)}
              role={actor.role}
              roleLabel={userLabel(actor.role)}
            />
          </div>
        ) : null}
      </header>
      {actor.ok ? <FlowGuide userId={actor.userId} /> : null}
      <ProductNav
        signupAdmin={signupAdmin}
        viewOnly={actor.ok && actor.role === 'VIEWER'}
        account={actor.ok ? (
          <>
            <OrganizationSwitcher organizations={organizations} activeTenantId={actor.tenantId} />
            <p className={styles.muted}>
              사용자 <strong>{identity?.userLabel ?? displayText(SHELL_UNAVAILABLE)}</strong>
              {' · '}
              역할 <StatusBadge status={actor.role} title={actor.role}>{userLabel(actor.role)}</StatusBadge>
            </p>
            <LogoutButton />
          </>
        ) : null}
      />
      <main>
      {notice ? <p className={styles.notice} role="status">{noticeText(notice)}{noticeLink ? <> <Link className={styles.inline} href={noticeLink.href}>{noticeLink.label}</Link></> : null}</p> : null}
      {actor.ok ? (
        children
      ) : (
        <section className={styles.panel} role="alert">
          <h2>접근할 수 없어요</h2>
          <p>{GATE_COPY[actor.reason]}</p>
          {actor.reason === 'UNAUTHENTICATED' ? (
            <p>
              <Link className={styles.inline} href={juryHref('/login')}>
                로그인
              </Link>
            </p>
          ) : null}
          {actor.reason === 'NO_MEMBERSHIP' ? <CreateTenantForm /> : null}
        </section>
      )}
      </main>
      <JuryLegalFooter tone="console" />
    </div>
  );
}

function noticeText(code: string): string {
  if (code === 'FORBIDDEN') return '이 역할에는 해당 변경 권한이 없어요.';
  if (code === 'KIND_TAKEN') return '같은 종류의 연결이 이미 있어요.';
  if (code === 'INVALID_URL') return '화면 주소는 http 또는 https만 저장할 수 있어요. 계정 정보와 쿼리는 빼 주세요.';
  if (code === 'NOT_FOUND') return '서비스를 찾지 못했어요.';
  if (code === 'NAME_MISMATCH') return '입력한 이름이 서비스 이름과 같지 않아요.';
  if (code === 'PARTIAL') return '일부 연결만 삭제됐어요. 남은 연결을 다시 삭제할 수 있어요.';
  if (code === 'TENANT_MISMATCH') return '다른 조직의 데이터는 변경할 수 없어요.';
  if (code === 'NOT_IMPLEMENTED') return '권한은 확인됐지만, 이 단계에는 저장소가 없어 변경을 기록하지 않아요.';
  if (code === 'NO_MEMBERSHIP') return 'membership이 없는 계정이에요.';
  if (code === 'UNAUTHENTICATED') return '로그인이 필요해요.';
  if (code === 'EMAIL_UNVERIFIED') return '이메일 인증이 필요해요.';
  if (code === 'AMBIGUOUS_MEMBERSHIP') return '속한 조직이 여러 개라 조직을 정할 수 없어요. 관리자에게 문의해 주세요.';
  if (code === 'STORE_UNAVAILABLE') return 'Jury 저장소가 아직 준비되지 않았어요.';
  if (code === 'LAST_OWNER') return '마지막 OWNER는 제거하거나 내릴 수 없어요.';
  if (code === 'ALREADY_HAS_MEMBERSHIP') return '이 사용자는 이미 Jury membership이 있어요.';
  if (code === 'TARGET_NOT_IN_TENANT') return '현재 조직의 구성원만 바꿀 수 있어요.';
  if (code === 'NAME_REQUIRED') return '조직 이름이 필요해요.';
  if (code === 'USER_NOT_FOUND') return '대상 사용자 계정을 찾을 수 없어요.';
  if (code === 'OK') return 'membership 변경을 저장했어요.';
  if (code === 'SERVICE_REGISTERED') return '탐색 대상을 등록했어요. 자격 증명은 저장하지 않아요.';
  if (code === 'DISCOVERY_RECORDED') return 'Discovery 제안과 PROPOSED scope를 기록했어요. 측정값은 없어요.';
  if (code === 'CATALOG_SCOPE_PROPOSED') return 'Catalog metric scope를 제안했어요. OWNER 승인 후 Evidence를 만들 수 있어요.';
  if (code === 'CATALOG_SCOPE_REUSED') return '같은 Catalog metric scope가 이미 있어요.';
  if (code === 'SCOPE_APPROVED') return 'AccessScope를 승인했어요. 승인되지 않은 scope가 남아 있으면 연결은 활성화되지 않아요.';
  if (code === 'SERVICE_CONNECTED') return '필요한 scope가 승인되어 연결이 CONNECTED가 되었어요. 수치 수집은 시작하지 않아요.';
  if (code === 'SCOPE_REVOKED') return 'AccessScope를 거부했어요.';
  if (code === 'SCOPE_NOT_APPROVED') return '승인된 scope에서만 Evidence를 만들 수 있어요.';
  if (code === 'SCOPE_CONNECTION_MISMATCH') return 'scope와 connection이 일치하지 않아요.';
  if (code === 'CONNECTION_WRITE_REQUIRED') return 'connection 쓰기 권한이 필요해요.';
  if (code === 'METRIC_NOT_IN_CATALOG') return 'Catalog에 없는 metric이에요.';
  if (code === 'METRIC_NOT_IN_SCOPE') return '승인된 scope가 허용하지 않은 metric이에요.';
  if (code === 'INVALID_TIMEZONE') return '시간대는 Asia/Seoul만 사용할 수 있어요.';
  if (code === 'INVALID_VALUE') return '입력값이 올바르지 않아요.';
  if (code === 'INVALID_PERIOD') return '기간이 올바르지 않아요. 시작일 ≤ 종료일 ≤ 오늘(KST), 최대 92일이에요.';
  if (code === 'PERSISTENCE_FAILED') return '심사 근거를 저장하지 못했어요. Review는 실행하지 않아요.';
  if (code === 'EVIDENCE_CREATED') return 'Evidence를 만들었어요.';
  if (code === 'EVIDENCE_REUSED') return '같은 Evidence가 이미 있어요.';
  if (code === 'EVIDENCE_CONNECTION_MISMATCH') return 'Evidence와 connection이 일치하지 않아요.';
  if (code === 'PROJECTION_FAILED') return 'Evidence를 Review 입력으로 만들지 못했어요. Review는 실행하지 않아요.';
  if (code === 'REVIEW_NOT_EXECUTED') return 'Review를 실행하지 못했어요.';
  if (code === 'REVIEW_ALREADY_EXISTS') return '진행 중인 심사가 있어요. 잠시 후 결과를 확인하세요.';
  if (code === 'CLAIM_REQUIRED') return '이 Review에는 claim이 필요해요.';
  if (code === 'CLAIM_TOO_LONG') return `주장은 ${JURY_CLAIM_MAX_LENGTH}자 이하로 입력하세요.`;
  if (code === 'ALREADY_DECIDED') return '이미 결정된 scope이에요.';
  if (code === 'INVALID_ACTION') return '허용되지 않은 Human Decision이에요.';
  if (code === 'DECISION_LOCKED') return '이미 저장된 Human Decision은 바꾸지 않아요.';
  if (code === 'HUMAN_DECISION_REQUIRED') return '저장된 Human Decision이 있어야 개선 작업을 만들 수 있어요.';
  if (code === 'REVIEW_NOT_COMPLETED') return '완료된 Review에서만 Improvement Task를 만들 수 있어요.';
  if (code === 'HUMAN_APPROVAL_REQUIRED') return '사람이 VERIFY 또는 REWORD로 승인한 개선 작업만 Agent에 넘길 수 있어요.';
  if (code === 'ALREADY_RUNNING') return 'Agent 실행이 이미 진행 중이에요.';
  if (code === 'EXECUTION_NOT_COMPLETED') return 'Agent 실행이 완료된 뒤에만 Change Gate를 실행할 수 있어요.';
  if (code === 'RE-REVIEW_NOT_APPROVED') return 'Change Gate가 APPROVED일 때만 Re-review를 실행할 수 있어요.';
  if (code === 'NOT_REREVIEW_RESULT') return 'Re-review 결과에서만 다음 Improvement Task를 만들 수 있어요.';
  if (code === 'NOT_REREVIEW_IMPROVEMENT_TASK') return 'Re-review에서 만든 Improvement Task만 Agent에 넘길 수 있어요.';
  if (code === 'SNAPSHOT_UNSAFE') return '자격 증명으로 보이는 값은 저장하거나 전달하지 않아요.';
  if (code === 'CREDENTIAL_REF_REQUIRED') return 'Credential reference가 없어 연결을 활성화하지 않았어요.';
  if (code === 'CONNECTION_NOT_APPROVED') return 'CONNECTED가 아닌 서비스에서는 Evidence를 수집하지 않아요.';
  if (code === 'EVIDENCE_RECORDED') return 'Evidence를 저장했어요. Credential은 포함하지 않아요.';
  if (code === 'COLLECTION_FAILED') return 'Evidence 수집에 실패했어요. Review는 실행하지 않아요.';
  if (code === 'EVIDENCE_UNAVAILABLE') return '사용할 수 있는 Evidence가 없어 Review를 실행하지 않아요.';
  if (code === 'TIMEZONE_UNSUPPORTED') return '시간대는 Asia/Seoul만 사용할 수 있어요.';
  if (code === 'DECISION_NOT_IN_CONTRACT') return 'Core decision이 기존 contract 밖에 있어 성공 결과로 저장하지 않았어요.';
  if (code === 'CORE_READING_REJECTED') return 'Core 결과를 저장하지 않았어요.';
  if (code === 'OBSERVATION_REQUIRED') return '읽기 전용 계정 관찰을 먼저 성공적으로 실행해야 심사 근거를 수집할 수 있어요.';
  if (code === 'PACK_NOT_READ_ONLY') return 'read-only Evidence만 Review할 수 있어요.';
  if (code === 'NOT_FOUND') return '현재 조직에서 대상을 찾을 수 없어요.';
  if (code === 'KEY_REQUIRED') return '서비스 키와 이름이 필요해요.';
  if (code === 'LOOP_STOPPED') return '자동 Loop를 중지했어요. Agent는 실행하지 않아요.';
  if (code === 'LOOP_ALREADY_STOPPED') return '자동 Loop는 이미 중지 상태예요.';
  if (code === 'INVALID_TRANSITION') return '이 화면에서는 중지만 할 수 있어요.';
  if (code === 'CREDENTIAL_IN_REASON') return '자격 증명이 포함된 요청은 기록하지 않아요.';
  return '요청을 처리하지 않았어요.';
}

function CreateTenantForm() {
  return (
    <form action={createJuryTenant}>
      <p className={styles.muted}>조직 이름만 입력하면 돼요. 이미 속한 조직이 있어도 새 조직을 만들 수 있고, 기존 조직의 서비스와 심사 결과는 바뀌지 않아요.</p>
      <input className={styles.field} name="tenantName" placeholder="조직 이름" required />
      <input type="hidden" name="tenantId" value="client-supplied-tenant" />
      <button className={buttonClass('secondary')} type="submit">
        내 조직 만들기
      </button>
    </form>
  );
}

export function canShowWrite(actor: JuryActor, action: JuryAction): boolean {
  if (!actor.ok) return false;
  return decideJuryMutation({ actor, action, resourceTenantId: actor.tenantId }).ok;
}

/** RM-05 (D-11): re-review chains run with the mock review-board LLM (change-gate-rereview-store defaultCore). */
export const MOCK_RE_REVIEW_NOTICE = 'Mock AI 응답으로 만든 결과이며 실제 심사가 아니에요.';

export function WriteControl({
  actor,
  action,
  label,
  returnTo,
  resourceId,
  disabledHint,
}: {
  actor: JuryActor;
  action: JuryAction;
  label: string;
  returnTo: string;
  resourceId?: string;
  /** RM-05 (I-006): server action not implemented yet (planJuryCommand -> NOT_IMPLEMENTED); render disabled '준비 중' instead of a submit. */
  disabledHint?: ReactNode;
}) {
  if (!canShowWrite(actor, action)) {
    return <p className={styles.muted}>{label}: 현재 역할에는 이 변경 권한이 없어요.</p>;
  }
  if (disabledHint !== undefined) {
    if (!juryDevUi()) return null;
    return (
      <div>
        <button className={buttonClass('secondary')} type="button" disabled aria-disabled="true">
          {label} (준비 중)
        </button>
        <p className={styles.muted}>{disabledHint}</p>
      </div>
    );
  }
  return (
    <form action={submitJuryAction}>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="tenantId" value="client-supplied-tenant" />
      <input type="hidden" name="resourceId" value={resourceId ?? ''} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <Button variant="secondary" type="submit">{label}</Button>
    </form>
  );
}

function metricLine(metric: string, value: number | null, availability: string): string {
  const shown = formatMeasuredValue(value, availability);
  const scored =
    (JURY_PROJECTABLE_DB_METRICS as readonly string[]).includes(metric) ||
    (JURY_PROJECTABLE_GA4_METRICS as readonly string[]).includes(metric) ||
    metric.startsWith(JURY_GA4_EVENT_PREFIX);
  return `${metric}: ${displayText(shown)} (${availability})${scored ? '' : ' · v9.x 품질 결론 밖'}`;
}

function DashboardStatCard({
  kind,
  title,
  metric,
  footer,
  extra,
}: {
  kind: keyof typeof DASHBOARD_STAT_HREFS;
  title: string;
  metric: string;
  footer: ReactNode;
  extra?: ReactNode;
}) {
  const href = DASHBOARD_STAT_HREFS[kind];
  return (
    <section className={extra ? `${styles.panel} ${styles.statCardPanel}` : styles.panel}>
      <Link
        className={styles.statCardHit}
        href={juryHref(href)}
        aria-label={dashboardStatAriaLabel(kind, metric, title)}
      >
        <h2>{title}</h2>
        <p className={styles.metric}>{metric}</p>
        {footer}
      </Link>
      {extra ? <div className={styles.statCardExtra}>{extra}</div> : null}
    </section>
  );
}

export function DashboardBody({ view, labels = {} }: { view: JuryConsoleView; labels?: Readonly<Record<string, string>> }) {
  const board = projectDashboard(view);
  if (!board.available) {
    return (
      <section className={styles.panel} role="alert">
        <h2>홈</h2>
        <p>{displayText(SHELL_UNAVAILABLE)}</p>
      </section>
    );
  }
  const next = homeNextAction(board);
  return (
    <div className={styles.dashboardFrame}>
      <PageHeader
        crumbs={[{ label: 'AI 심사위원회' }]}
        title="AI 심사위원회"
        description="다섯 명의 AI 전문가가 서로 다른 관점에서 서비스를 심사하고 개선 방향을 제시해요."
        actions={
          <>
            <ButtonLink variant="primary" icon={Plus} href={juryHref(next.href)}>{next.label}</ButtonLink>
            <JuryUserManualLinks variant="header" />
          </>
        }
      />
      <ImprovementCycle view={view} />
    </div>
  );
}

export function DiscoveryBody({ actor, view }: { actor: JuryActor; view: JuryConsoleView }) {
  const discovered = new Set(view.discoveries.map((row) => row.connectionId));
  return (
    <section className={styles.panel}>
      <h2>서비스 확인</h2>
      <p className={styles.muted}>제안만 표시해요. 측정값은 없고, scope가 승인되기 전에는 수집하지 않아요.</p>
      {view.connections.filter((row) => !discovered.has(row.id)).map((row) => (
        <form action={runJuryDiscovery} key={row.id}>
          <p>{row.displayName}</p>
          <input type="hidden" name="connectionId" value={row.id} />
          <input type="hidden" name="tenantId" value="client-supplied-tenant" />
          {canShowWrite(actor, 'discovery.approve') ? (
            <Button variant="secondary" icon={Play} type="submit">Mock Discovery 실행</Button>
          ) : (
            <p className={styles.muted}>Discovery 실행: 현재 역할에는 이 변경 권한이 없어요.</p>
          )}
        </form>
      ))}
      {view.discoveries.map((row) => {
        const scope = scopeForDiscovery(row, view.scopes);
        return (
          <article key={row.id}>
            <div className={styles.row}>
              <span>{row.surfaces.join(', ')}</span>
              <span>{row.feasibility} · {row.approval} · scope {scope?.status ?? '없음'}</span>
            </div>
            <p className={styles.muted}>{row.menus.join(', ')} · {row.dataSources.join(', ')}</p>
            {row.proposedMetrics.map((item) => (
              <p key={item.metric}>{item.metric}: {item.reason}</p>
            ))}
            {scope && scope.status === 'PROPOSED' && canShowWrite(actor, 'scope.write') ? (
              <form action={decideJuryScope}>
                <input type="hidden" name="scopeId" value={scope.id} />
                <input type="hidden" name="tenantId" value="client-supplied-tenant" />
                <Button variant="secondary" icon={Check} name="decision" value="APPROVE" type="submit">승인</Button>
                <Button variant="secondary" icon={X} name="decision" value="REJECT" type="submit">거부</Button>
              </form>
            ) : null}
            {scope && scope.status === 'PROPOSED' && !canShowWrite(actor, 'scope.write') ? (
              <p className={styles.muted}>scope 승인: 현재 역할에는 이 변경 권한이 없어요.</p>
            ) : null}
          </article>
        );
      })}
      <CatalogScopeForm actor={actor} view={view} />
    </section>
  );
}

function CatalogScopeForm({ actor, view }: { actor: JuryActor; view: JuryConsoleView }) {
  const form = projectCatalogScopeForm(actor, view);
  if (!form.visible) {
    return (
      <>
        <h2>카탈로그 지표 범위</h2>
        <p className={styles.muted}>Catalog scope 승인: 현재 역할에는 이 변경 권한이 없어요.</p>
      </>
    );
  }
  return (
    <>
      <h2>카탈로그 지표 범위</h2>
      <p className={styles.muted}>Catalog metric만 선택해요. Discovery placeholder는 승인 대상이 아니에요.</p>
      {form.connections.map((connection) => (
        <form action={proposeCatalogScope} key={connection.id}>
          <p>{connection.label}</p>
          <input type="hidden" name="connectionId" value={connection.id} />
          <label>
            지표
            <select className={styles.field} name="metric" defaultValue={form.metrics[0]}>
              {form.metrics.map((metric) => (
                <option key={metric} value={metric}>{metric}</option>
              ))}
            </select>
          </label>
          <Button variant="secondary" icon={Lightbulb} type="submit">Catalog Scope 제안</Button>
        </form>
      ))}
      {form.pending.map((scope) => (
        <form action={decideCatalogScope} key={scope.scopeId}>
          <p>{scope.label}</p>
          <input type="hidden" name="scopeId" value={scope.scopeId} />
          <Button variant="secondary" icon={Check} name="decision" value="APPROVE" type="submit">Catalog 승인</Button>
          <Button variant="secondary" icon={X} name="decision" value="REJECT" type="submit">Catalog 거부</Button>
        </form>
      ))}
    </>
  );
}

export function ReviewsBody({ view, filter = '', service = '', period = '' }: { view: JuryConsoleView; filter?: string; service?: string; period?: string }) {
  return (
    <div className={styles.dashboardFrame}>
      <PageHeader
        crumbs={[{ label: '홈', href: juryHref('/') }, { label: '결과' }]}
        title="결과"
        guide="reviews"
        description="심사 이력이에요. 결론, 요청 상태, 요약을 비교하고 상세 결과로 이동하세요."
        actions={<ButtonLink variant="secondary" icon={Plus} href={juryHref('/evidence')}>새 심사 요청</ButtonLink>}
      />
      <div className={styles.segTabs} role="tablist" aria-label="결과 범위">
        <Link role="tab" aria-selected={!filter} className={!filter ? `${styles.segTab} ${styles.segTabActive}` : styles.segTab} href={juryHref('/reviews')}>전체</Link>
        <Link role="tab" aria-selected={filter === 'attention'} className={filter === 'attention' ? `${styles.segTab} ${styles.segTabActive}` : styles.segTab} href={juryHref('/reviews', { filter: 'attention' })}>확인 필요</Link>
      </div>
      <form className={styles.listControls} method="get" action={juryHref('/reviews')}>
        {filter === 'attention' ? <input type="hidden" name="filter" value="attention" /> : null}
        <label>
          <span>서비스</span>
          <select className={styles.field} name="service" defaultValue={service}>
            <option value="">전체 서비스</option>
            {view.connections.map((row) => (
              <option key={row.id} value={row.id}>{row.displayName}</option>
            ))}
          </select>
        </label>
        <label>
          <span>기간</span>
          <select className={styles.field} name="period" defaultValue={period}>
            <option value="">전체 기간</option>
            {[...new Map(view.evidence.map((row) => [`${row.periodStart}|${row.periodEnd}`, row])).values()].map((row) => (
              <option key={`${row.periodStart}|${row.periodEnd}`} value={`${row.periodStart}|${row.periodEnd}`}>{row.periodStart} – {row.periodEnd}</option>
            ))}
          </select>
        </label>
        <Button variant="secondary" icon={Check} type="submit">적용</Button>
      </form>
      <RequestStatusSection view={view} />
      {view.results.length === 0 ? <EmptyState action={<ButtonLink variant="primary" icon={Plus} href={juryHref('/evidence')}>심사 요청</ButtonLink>}>{displayText(SHELL_EMPTY.reviews)}</EmptyState> : (
      <section className={styles.panel}>
        <div className={styles.reviewsTableWrap}>
        <table className={`${styles.table} ${styles.reviewsTable}`}>
          <colgroup>
            <col style={{ width: '9%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '28%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '21%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>상태</th>
              <th>결론</th>
              <th>한 줄 결론</th>
              <th>상세보기</th>
              <th>완료일</th>
              <th>심사 유형</th>
              <th>심사 근거 · 기간</th>
            </tr>
          </thead>
          <tbody>
            {view.results.filter((row) => {
              const request = view.requests.find((item) => item.id === row.reviewRequestId) ?? null;
              const evidenceId = request?.evidenceId ?? null;
              const evidenceRow = evidenceId ? view.evidence.find((item) => item.id === evidenceId) ?? null : null;
              return reviewMatchesSelection({
                connectionId: evidenceRow?.connectionId ?? null,
                periodStart: evidenceRow?.periodStart ?? null,
                periodEnd: evidenceRow?.periodEnd ?? null,
                needsAttention: filter === 'attention' && displayNeedsAttention(displayModelForCatalogRow(row, request, view.evidence).flags),
              }, { attention: filter === 'attention', serviceId: service, period });
            }).map((row) => {
              const request = view.requests.find((item) => item.id === row.reviewRequestId) ?? null;
              const statusLabel = request?.status ? userLabel(request.status) : displayText(SHELL_UNAVAILABLE);
              const display = displayModelForCatalogRow(row, request, view.evidence);
              const decisionLabel = display.decision.withheld ? display.decision.label : userLabel(row.expectedDecision);
              const detailHref = juryHref(`/reviews/${row.id}`);
              const evidenceId = request?.evidenceId ?? null;
              const summary = row.finalSurface.statusSummary;
              const evidenceRow = evidenceId ? view.evidence.find((item) => item.id === evidenceId) ?? null : null;
              const conclusion = DECISION_GUIDANCE[row.expectedDecision] ?? '상세에서 결과를 확인하세요.';
              return (
                <tr key={row.id}>
                  <td data-label="상태" title={request?.status}><StatusBadge status={request?.status}>{statusLabel}</StatusBadge></td>
                  <td data-label="결론" title={row.expectedDecision}>
                    <Link className={styles.inline} href={detailHref}><StatusBadge>{decisionLabel}</StatusBadge></Link>
                    <StatusBadge status={display.source.value} title={display.source.value}>{display.source.label}</StatusBadge>
                  </td>
                  <td data-label="한 줄 결론">
                    <span className={styles.summaryPreview}>{conclusion}</span>
                  </td>
                  <td data-label="상세보기">
                    <div className={styles.reviewEntry}>
                      <ReviewSummaryDialog
                        summary={summary}
                        decisionLabel={decisionLabel}
                        statusLabel={statusLabel}
                        completedAtFull={formatKstFull(row.completedAt)}
                        evidenceId={evidenceId}
                        detailHref={detailHref}
                      />
                      <Link className={styles.reviewReportLink} href={juryHref(`/reviews/${row.id}/report`)}>리포트</Link>
                    </div>
                  </td>
                  <td data-label="완료일" title={formatKstFull(row.completedAt)}>{formatKstShort(row.completedAt)}</td>
                  <td data-label="심사 유형" title={request?.reviewType}>{request?.reviewType ? userLabel(request.reviewType) : displayText(SHELL_UNAVAILABLE)}</td>
                  <td data-label="심사 근거 · 기간">
                    {evidenceRow ? (
                      <span>
                        <span className={styles.ellipsisText} title={evidenceRow.purpose}>{evidenceRow.purpose}</span>
                        <br />
                        <span className={styles.muted}>{evidenceRow.periodStart} – {evidenceRow.periodEnd}</span>
                      </span>
                    ) : null}
                    {evidenceId ? (
                      <span className={styles.evidenceCell}>
                        <span className={styles.evidenceId} title={evidenceId}>{shortId(evidenceId)}</span>
                        <CopyIdButton value={evidenceId} />
                      </span>
                    ) : displayText(SHELL_UNAVAILABLE)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </section>
      )}
    </div>
  );
}

export function ReviewDetailBody({ screen, noted }: { screen: ReviewConsoleScreen; noted: boolean }) {
  // AGG-01: counts, flags and source come only from screen.display (buildReviewDisplayModel).
  const display = screen.display;
  // RM-04: no UI-side fallback recount. Without the display model every count is "집계 불가".
  const missing = display ? display.missingEvidenceCount : null;
  const supportedCount = display ? display.claims.counts?.supported ?? null : null;
  const noActionAllowed = !display || (display.decision.raw === 'ACCEPT' && display.flags.length === 0);
  // UX stage 3: exactly one recommended next action is the primary button (implemented actions only).
  const primaryNext: 'choice' | 'improvement' | 'handoff' | 'none' = screen.humanChoices.length > 0 ? 'choice'
    : screen.canCreateImprovement ? 'improvement'
    : screen.canHandoff && screen.improvementTask ? 'handoff'
    : 'none';
  const fallbackAction = noActionAllowed ? '추가 조치가 필요하지 않아요.' : '권장 조치 기록 없음';
  const differenceCount = screen.opinionDifferences?.length ?? 0;
  const disputeCount = screen.disputedPoints?.length ?? 0;
  const revisedCount = screen.memberOpinions?.filter((member) => member.revised === true).length ?? 0;
  const sceneId = selectCommitteeScene({
    opinionDifferenceCount: screen.opinionDifferences?.length ?? 0,
    disputedPointCount: screen.disputedPoints?.length ?? 0,
    revisedMemberCount: screen.memberOpinions?.filter((member) => member.revised === true).length ?? 0,
    missingEvidenceCount: display?.missingEvidenceCount ?? null,
    partialClaimCount: display?.claims.counts?.partial ?? null,
    unverifiedClaimCount: display?.claims.counts?.unverified ?? null,
    problemCount: display?.problems.count ?? null,
    uncheckedCount: display?.scope.uncheckedCount ?? null,
    scopeMetricCount: display?.scope.metricCount ?? null,
    memberCount: screen.memberOpinions ? screen.memberOpinions.length : null,
    conflictDetected: display?.committee.conflictDetected ?? null,
    partialConfirmation: display?.flags.includes('PARTIAL_CONFIRMATION') ?? false,
    status: screen.status,
  });
  return (
    <>
      <CommitteeBanner sceneId={sceneId} quote={screen.opinionDifferences?.[0] ?? screen.disputedPoints?.[0] ?? null} />
      <ReviewReportHero screen={screen} />
      <ReviewMemberStrip screen={screen} />
      <section id="debate-core" className={styles.panel}>
        <h2>토론 핵심</h2>
        <ul className={styles.debateCounts}>
          <li>의견 차이 {differenceCount}건</li>
          <li>주요 쟁점 {disputeCount}건</li>
          {revisedCount > 0 ? <li>토론 후 의견을 고친 위원 {revisedCount}명</li> : null}
        </ul>
        {differenceCount + disputeCount === 0 ? (
          <p className={`${styles.muted} ${styles.reportEmpty}`}>저장된 토론 요약이 없어요. 토론을 하지 않았다는 뜻은 아니에요.</p>
        ) : null}
        <p><Link className={styles.inline} href={reviewTabHref(screen.reviewId, 'members')}>상세 토론 보기</Link></p>
      </section>
      <ImprovementProposalsPanel screen={screen} part="findings" />
      <ImprovementProposalsPanel screen={screen} part="proposals" />
      {screen.memberOpinions && screen.memberOpinions.length > 0 ? (
        <section className={styles.panel}>
          <DomainOpinionBlock screen={screen} />
          <h2>위원별 의견</h2>
          <div className={styles.memberCardList}>
            {screen.memberOpinions.map((member) => <MemberOpinionCard key={member.memberId} member={member} />)}
          </div>
        </section>
      ) : null}
      <section className={styles.panel}>
        <div className={styles.actionPanel}>
          <div>
            <h2>권장 조치</h2>
            {screen.expectedUserEffect || screen.risk ? <StatusBadge>AI 추정</StatusBadge> : null}
            <p>{fallbackAction}</p>
            {screen.expectedUserEffect || screen.risk ? (
              <details className={styles.technicalDetails}>
                <summary>원문 보기</summary>
                {screen.expectedUserEffect ? <p lang="en">{screen.expectedUserEffect}</p> : null}
                {screen.risk ? <p lang="en">{screen.risk}</p> : null}
              </details>
            ) : null}
          </div>
          {screen.humanChoices.length > 0 ? <StatusBadge>확인 필요</StatusBadge> : null}
        </div>
        <p className={styles.muted}>위험도: {screen.risk ? '원문 보기에 적혀 있어요.' : '기록 없음'}</p>
      </section>
      <section className={styles.panel}>
        <h2>근거 요약</h2>
        <div className={styles.row}>
          <span className={styles.label}>핵심 근거</span>
          <span>{supportedCount === null ? (display?.claims.state === 'NONE_RECORDED' ? '주장 기록 없음' : '확인된 주장 집계 불가') : `확인된 주장 ${supportedCount}개`} · <Link className={styles.inline} href={reviewTabHref(screen.reviewId, 'evidence')}>심사 근거 탭에서 보기</Link></span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>검증 상태</span>
          <span>{missing === null ? '부족한 근거 집계 불가' : `부족한 근거 ${missing}개`} · <Link className={styles.inline} href={reviewTabHref(screen.reviewId, 'evidence')}>부족한 근거 보기</Link></span>
        </div>
        <p className={styles.muted}>미검사 지표는 아직 측정하지 않은 항목이에요. 근거 강도는 이미 확인한 자료가 충분한지를 말해요. 둘은 다른 기준이라, 미검사가 있으면 심사 근거 탭의 미검사 목록을 먼저 보세요.</p>
        <div className={styles.row}>
          <span className={styles.label}>위원 의견</span>
          <span><Link className={styles.inline} href={reviewTabHref(screen.reviewId, 'members')}>위원 의견 탭에서 보기</Link></span>
        </div>
      </section>
      <section className={styles.panel} id="next-action">
        <h2>다음 행동</h2>
        {noted && screen.humanDecision ? <p className={styles.muted}>선택을 저장했어요.</p> : null}
        {screen.humanDecision ? <p>선택 완료</p> : null}
        {screen.humanChoices.length > 0 ? (
          <HumanChoiceForm
            reviewId={screen.reviewId}
            primaryFirst={primaryNext === 'choice'}
            choices={screen.humanChoices}
          />
        ) : null}
        {!screen.humanDecision && screen.humanChoices.length === 0 ? (
          <p className={styles.muted}>다음 행동 선택: 현재 역할에는 이 변경 권한이 없어요.</p>
        ) : null}
        {primaryNext === 'none' ? (
          <p><ButtonLink variant="primary" icon={Play} href={juryHref('/services')}>서비스에서 새로 심사하기</ButtonLink></p>
        ) : null}
        {screen.improvementTask ? <p>개선 작업을 만들었어요</p> : null}
        {screen.canCreateImprovement ? (
          <form action={createHumanImprovementTask}>
            <input type="hidden" name="reviewId" value={screen.reviewId} />
            <Button variant={primaryNext === 'improvement' ? 'primary' : 'secondary'} icon={Plus} type="submit">개선 작업 만들기</Button>
          </form>
        ) : null}
        <p><Link className={styles.inline} href={juryHref('/improvements')}>개선안 확인</Link></p>
        {screen.improvementTask ? <p><Link className={styles.inline} href={juryHref(`/improvements/${screen.improvementTask.id}`)}>이 심사의 개선 작업</Link></p> : null}
        {screen.agentExecution ? (
          <>
            <p>에이전트 작업</p>
            <p>상태: {userLabel(screen.agentExecution.status)}</p>
            <p>제공자: {screen.agentExecution.agent}</p>
            {screen.agentExecution.status === 'RUNNING' ? <p>진행 중</p> : null}
            {screen.agentExecution.status === 'COMPLETED' ? <p>완료</p> : null}
            {screen.agentExecution.status === 'BLOCKED' ? <p>중단됨</p> : null}
            {screen.agentExecution.startedAt ? <p>시작: {formatKstFull(screen.agentExecution.startedAt)}</p> : null}
            {screen.agentExecution.finishedAt ? <p>종료: {formatKstFull(screen.agentExecution.finishedAt)}</p> : null}
            {screen.agentExecution.summary ? <p>결과 요약: {screen.agentExecution.summary}</p> : null}
            {screen.agentExecution.changedFiles.map((file) => <p key={file}>변경 파일: {file}</p>)}
            {screen.agentExecution.testsRun.map((testName) => <p key={testName}>테스트: {testName}</p>)}
            {screen.agentExecution.testsPassed == null ? null : <p>테스트 통과: {screen.agentExecution.testsPassed ? '예' : '아니오'}</p>}
          </>
        ) : null}
        {screen.canRun && screen.agentExecution ? (
          <form action={runHumanAgentExecution}>
            <input type="hidden" name="agentExecutionId" value={screen.agentExecution.id} />
            <Button variant="secondary" icon={Play} type="submit">에이전트 작업 시작</Button>
          </form>
        ) : null}
        {screen.canHandoff && screen.improvementTask ? (
          <form action={handoffHumanImprovement}>
            <input type="hidden" name="improvementTaskId" value={screen.improvementTask.id} />
            <Button variant={primaryNext === 'handoff' ? 'primary' : 'secondary'} icon={Send} type="submit">에이전트에 전달</Button>
          </form>
        ) : null}
      </section>
      <section className={styles.panel}>
        <h2>주요 검토 관점</h2>
        {display && display.flags.length > 0 ? (
          <ul>{display.flags.map((flag) => <li key={flag}>{DISPLAY_FLAG_LABELS[flag]}</li>)}</ul>
        ) : <p className={styles.muted}>저장된 검토 관점이 없어요.</p>}
        <ConfidenceLine screen={screen} />
      </section>
      <section className={styles.panel}>
        <p className={styles.eyebrow}>현재 메뉴 · 결과 · 요약</p>
        <h2 className={styles.pageTitle}>심사 결과</h2>
        <p>왜: {screen.decisionMeaning}</p>
        {screen.requestInput ? (
          <p className={styles.muted}>
            {screen.requestInput.reviewType === 'CLAIM_VALIDATION' ? '주장 검증' : '전체 심사'} · 검증한 주장: {screen.requestInput.claim ?? '주장 입력 없음'}
          </p>
        ) : null}
        {screen.summary ? (
          <details className={styles.technicalDetails}>
            <summary>원문 보기</summary>
            <p lang="en">{screen.summary}</p>
          </details>
        ) : <p className={styles.muted}>요약이 없어요.</p>}
        {screen.humanDecision ? <p className={styles.muted}>사용자 확인: {userLabel(screen.humanDecision)}</p> : null}
        <details className={styles.technicalDetails}>
          <summary>기술 정보 보기</summary>
          <div className={styles.row}><span className={styles.label}>심사 ID</span><span>{screen.reviewId}</span></div>
          <div className={styles.row}><span className={styles.label}>상태</span><span>{userLabel(screen.status)}</span></div>
          <div className={styles.row}><span className={styles.label}>완료일</span><span>{formatKstFull(screen.completedAt)}</span></div>
        </details>
      </section>
      <ResultComparison screen={screen} />
    </>
  );
}

const INTAKE_AVAILABILITY = ['AVAILABLE', 'NOT_MEASURED', 'NOT_AVAILABLE', 'PERMISSION_DENIED', 'COLLECTION_FAILED'] as const;

export function ReReviewAgentHandoffBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextAgentExecution;
  return (
    <section className={styles.panel}>
      <h2>에이전트 전달</h2>
      {screen.nextApproval ? <p>담당자 승인: {screen.nextApproval}</p> : null}
      {screen.canApproveReReviewAgent && screen.nextImprovement ? (
        <form action={approveReReviewAgentAction}>
          <input type="hidden" name="improvementTaskId" value={screen.nextImprovement.id} />
          <Button variant="secondary" icon={Check} type="submit">에이전트 작업 승인</Button>
        </form>
      ) : null}
      {screen.canHandoffReReviewAgent && screen.nextImprovement ? (
        <form action={handoffReReviewImprovement}>
          <input type="hidden" name="improvementTaskId" value={screen.nextImprovement.id} />
          <Button variant="secondary" icon={Send} type="submit">에이전트에 전달</Button>
        </form>
      ) : null}
      {execution?.status === 'PENDING' ? <p>에이전트 대기 중</p> : null}
      {execution && execution.status !== 'PENDING' ? <p>상태: {userLabel(execution.status)}</p> : null}
    </section>
  );
}

export function HumanReReviewBody({ screen }: { screen: ReviewConsoleScreen }) {
  return (
    <section className={styles.panel}>
      <h2>재심사</h2>
      <p>원래 심사: {screen.reviewId}</p>
      {screen.reReview ? (
        <>
          <p>재심사: {userLabel(screen.reReview.status)}</p>
          {screen.reReview.reviewResultId ? <p>심사 결과: {screen.reReview.reviewResultId}</p> : null}
          {screen.reReview.decision ? <p>결론: {userLabel(screen.reReview.decision)}</p> : null}
          {screen.reReview.completedAt ? <p>완료 시각: {formatKstFull(screen.reReview.completedAt)}</p> : null}
        </>
      ) : null}
      {screen.canRunReReview && screen.agentExecution ? (
        <form action={runHumanReReview}>
          <input type="hidden" name="agentExecutionId" value={screen.agentExecution.id} />
          {juryDevUi() ? (<><Button variant="secondary" icon={Play} type="submit">재심사 실행 (Mock)</Button>
          <p className={styles.muted}>{MOCK_RE_REVIEW_NOTICE}</p></>) : null}
        </form>
      ) : null}
      {screen.reReview?.decision === 'ACCEPT' ? <p>개선이 필요하지 않아요</p> : null}
      {screen.nextImprovement ? (
        <>
          <p>다음 개선 작업</p>
          <p>작업: {screen.nextImprovement.id}</p>
          <p>유형: {userLabel(screen.nextImprovement.taskType)}</p>
          <p>상태: {userLabel(screen.nextImprovement.status)}</p>
        </>
      ) : null}
      {screen.canCreateReReviewImprovement && screen.reReview?.reviewResultId ? (
        <form action={createReReviewImprovementTask}>
          <input type="hidden" name="reReviewResultId" value={screen.reReview.reviewResultId} />
          <Button variant="secondary" icon={Plus} type="submit">개선 작업 만들기</Button>
        </form>
      ) : null}
    </section>
  );
}

/** Track B: the next improvement task for improvement.read without agent.execute. Task id, type, and status only. */
export function ReReviewNextImprovementBody({ screen }: { screen: ReviewConsoleScreen }) {
  const task = screen.nextImprovement;
  if (!task) return null;
  return (
    <section className={styles.panel}>
      <h2>다음 개선 작업</h2>
      <p>작업: {task.id}</p>
      <p>유형: {userLabel(task.taskType)}</p>
      <p>상태: {userLabel(task.status)}</p>
    </section>
  );
}

export function HumanChangeGateBody({ screen }: { screen: ReviewConsoleScreen }) {
  return (
    <section className={styles.panel}>
      <h2>변경 검사</h2>
      {screen.changeGate ? (
        <>
          <p>변경 검사: {userLabel(screen.changeGate.status)}</p>
          {screen.changeGate.errorCode ? <p>사유: {userLabel(screen.changeGate.errorCode)}</p> : null}
          {screen.changeGate.discrepancy ? <p>불일치</p> : null}
          {screen.changeGate.reasons.map((reason) => <p key={reason}>{reason}</p>)}
        </>
      ) : null}
      {screen.canRunChangeGate && screen.agentExecution ? (
        <form action={runHumanChangeGate}>
          <input type="hidden" name="agentExecutionId" value={screen.agentExecution.id} />
          <Button variant="secondary" icon={Play} type="submit">변경 검사 실행</Button>
        </form>
      ) : null}
    </section>
  );
}

export function EvidenceBody({ actor, view, query = { q: '', filter: '', page: 1 } }: { actor: JuryActor; view: JuryConsoleView; query?: ListQuery }) {
  const form = projectConsoleIntakeForm(actor, view);
  const intakePeriod = intakePeriodDefaults();
  const allEvidence = projectConsoleEvidence(view);
  const connectionOf = (id: string) => view.evidence.find((item) => item.id === id)?.connectionId ?? '';
  const serviceFilter = evidenceServiceFilter(view, allEvidence.map((row) => connectionOf(row.id)).filter(Boolean));
  const evidencePage = pageList(allEvidence, query, {
    text: (row) => `${evidenceServiceInfo(view, connectionOf(row.id))?.name ?? ''} ${row.purpose} ${row.periodStart} ${row.periodEnd} ${row.metrics.map((m) => m.metric).join(' ')}`,
    key: (row) => connectionOf(row.id),
  });
  const evidence = evidencePage.items;
  return (
    <div className={styles.dashboardFrame}>
      <PageHeader
        crumbs={[{ label: '홈', href: juryHref('/') }, { label: '심사 요청' }]}
        title="심사 요청"
        guide="evidence"
        description="서비스 화면에서 화면 심사를 먼저 진행하고, 끝난 결과로 위원 심사를 요청하세요."
      />
      <div className={styles.nextAction}>
        <ButtonLink variant="primary" icon={Play} href={juryHref('/services')}>서비스에서 화면 심사하기</ButtonLink>
      </div>
      {form.visible ? (
        form.scopes.length === 0 ? (
          <div className={styles.nextAction}>
            <p className={styles.muted}>지금은 입력할 수 있는 분석 항목이 없어요. 서비스 화면에서 “이 결과로 위원 심사하기”로 바로 심사할 수 있어요.</p>
          </div>
        ) : (
          <details className={styles.technicalDetails}>
            <summary>지표로 심사 근거 입력</summary>
            <p className={styles.helperText}>
              <span className={styles.requiredMark}>필수</span> 항목은 반드시 입력해야 하고, <span className={styles.optionalMark}>선택</span> 항목은 비워 둘 수 있어요. 승인된 서비스와 심사 근거만 표시돼요.
            </p>
            {form.scopes.map((scope) => (
            <form className={styles.intakeForm} action={submitTenantEvidenceIntake} key={scope.scopeId}>
              <h3>심사 근거 입력</h3>
              <p className={`${styles.muted} ${styles.selectedService}`}>선택한 서비스: {scope.label}</p>
              <input type="hidden" name="connectionId" value={scope.connectionId} />
              <input type="hidden" name="scopeId" value={scope.scopeId} />
              <p className={styles.intakePosition}>1 기간 · 2 지표 · 3 제출</p>
              {/* RM-09 (I-004): one evidence can carry several metrics and an explicit period. */}
              <details className={styles.technicalDetails}>
                <summary>1. 기간</summary>
              <div className={styles.intakeCard}>
              <fieldset>
                <legend>분석 기간<span className={styles.requiredMark}>필수</span></legend>
                <div className={styles.periodRow}>
                <label>
                  시작일
                  <input className={styles.field} type="date" name="periodStart" defaultValue={intakePeriod.start} max={intakePeriod.today} required />
                </label>
                <label>
                  종료일
                  <input className={styles.field} type="date" name="periodEnd" defaultValue={intakePeriod.end} max={intakePeriod.today} required />
                </label>
                </div>
                <p className={styles.muted}>한국 시간 기준 · 최대 92일 · 기본값은 어제까지 7일</p>
              </fieldset>
              </div>
              </details>
              <DesktopOpen>
              <details className={styles.technicalDetails}>
                <summary>2. 지표</summary>
              <div className={styles.intakeCard}>
              <fieldset>
                <legend>분석 항목<span className={styles.requiredMark}>1개 이상</span></legend>
                <p className={styles.muted}>포함할 항목만 오른쪽 상태를 고르세요. 포함 안 함이면 숫자를 넣지 않아요.</p>
                <p className={styles.muted}>사용 가능이면 그 기간에 센 개수를 숫자로 넣어요. 빈칸은 0이 아니고, 정말 0이면 0을 입력해요.</p>
                <div className={styles.metricHead}>
                  <span>항목</span>
                  <span>측정값</span>
                  <span>상태</span>
                </div>
                {scope.metrics.map((metric, index) => (
                  <MetricIntakeRow key={metric} metric={metric} label={metricLabel(metric)} defaultAvailability={index === 0 ? 'AVAILABLE' : ''} />
                ))}
              </fieldset>
              </div>
              </details>
              </DesktopOpen>
              <DesktopOpen>
              <details className={styles.technicalDetails}>
                <summary>3. 제출 확인</summary>
              <div className={`${styles.intakeCard} ${styles.intakeActions}`}>
              <p className={styles.muted}>제출 전에 기간과 포함한 항목 수를 한 번 더 확인해요.</p>
              <IntakeConfirmButton />
              </div>
              </details>
              </DesktopOpen>
            </form>
          ))}
          </details>
        )
      ) : (
        <p className={styles.muted}>심사 근거 입력: 현재 역할에는 이 변경 권한이 없어요.</p>
      )}
      {allEvidence.length > 0 ? <ListControls path="/evidence" query={query} filterLabel="서비스" filterOptions={serviceFilter.options} labelOf={serviceFilter.labelOf} total={evidencePage.total} page={evidencePage.page} pages={evidencePage.pages} /> : null}
      {allEvidence.length === 0 ? (
        <>
          <EmptyState>{displayText(SHELL_EMPTY.evidence)}</EmptyState>
        </>
      ) : evidence.length === 0 ? <p className={styles.muted}>조건에 맞는 자료 없음</p> : null}
      {evidence.length > 0 ? (
      <EvidenceList extraCount={Math.max(0, evidence.length - 5)}>
      <div className={styles.tableScroll}>
      <table className={`${styles.table} ${styles.evidenceTable}`}>
        <colgroup>
          <col style={{ width: 140 }} />
          <col style={{ width: 200 }} />
          <col style={{ width: 160 }} />
          <col style={{ width: 72 }} />
          <col style={{ width: 180 }} />
          <col style={{ width: 208 }} />
        </colgroup>
        <thead>
          <tr>
            <th>서비스</th>
            <th>분석 목적</th>
            <th>분석 기간</th>
            <th>지표 수</th>
            <th>최근 결과</th>
            <th>자세히 · 심사</th>
          </tr>
        </thead>
        <tbody>
      {evidence.map((row, index) => {
        const stored = view.evidence.find((item) => item.id === row.id);
        // I-029: connected-collection evidence is reviewed from its service page (FULL_REVIEW only).
        const servicePageHref = stored ? juryHref(`/services/${stored.connectionId}`) : null;
        // I-030: stored state for this card (rebuilt from the DB on every render, so it survives a refresh).
        const reviewState = evidenceReviewStatus(view, row.id, Date.now());
        const service = evidenceServiceInfo(view, stored?.connectionId);
        return (
        <tr key={row.id} className={index >= 5 ? styles.evidenceExtra : undefined}>
          <td>
            {service ? (
              <>
                <Link className={styles.inline} href={juryHref(`/services/${service.id}`)}><strong>{service.name}</strong></Link>
                {service.deleted ? <> <StatusBadge status="DISCONNECTED">삭제됨</StatusBadge></> : service.status !== 'CONNECTED' ? <> <StatusBadge status={service.status} title={service.status}>{userLabel(service.status)}</StatusBadge></> : null}
                <br />
                <span className={styles.muted}><small>{service.domain}</small></span>
              </>
            ) : <span className={styles.muted}>서비스 정보 없음</span>}
          </td>
          <td>{row.purpose}</td>
          <td className={styles.nowrapCell}>{row.periodStart} – {row.periodEnd}</td>
          <td>{row.metricCount}</td>
          <td className={styles.nowrapCell}>
            {reviewState.latestResult ? (
              <Link className={styles.inline} href={juryHref(`/reviews/${reviewState.latestResult.id}`)}>
                결과 보기 · {formatKstShort(reviewState.latestResult.completedAt)}
              </Link>
            ) : reviewState.open ? reviewState.open.stateLabel : '아직 없음'}
          </td>
          <td>
          <details className={styles.technicalDetails}>
            <summary>기술 정보 자세히 보기</summary>
            <div className={styles.row}><span className={styles.label}>시간대</span><span>{stored?.timezone ?? displayText(SHELL_UNAVAILABLE)}</span></div>
            <div className={styles.row}><span className={styles.label}>연결 방식</span><span>{stored?.adapterKey ?? displayText(SHELL_UNAVAILABLE)}</span></div>
            <div className={styles.row}><span className={styles.label}>내부 식별자</span><span>{row.id}</span></div>
            <div className={styles.row}><span className={styles.label}>읽기 전용</span><span>{stored?.readOnly === true ? '예' : stored?.readOnly === false ? '아니오' : displayText(SHELL_UNAVAILABLE)}</span></div>
          </details>
          <details className={styles.technicalDetails}>
            <summary>지표 보기</summary>
          {row.metrics.map((metric) => (
            <div className={styles.row} key={metric.id}>
              <span>{metricLine(metric.metric, metric.value, metric.availability)}</span>
              <span className={styles.muted}>{metric.sourceSystem}</span>
            </div>
          ))}
          </details>
          {service?.deleted ? (
            <p className={styles.muted}>삭제된 서비스라 새 심사를 할 수 없어요.</p>
          ) : canShowWrite(actor, 'review.start') ? (
            // I-029: only declared-intake evidence can be reviewed from this card (runTenantReview scope check).
            evidenceReviewPath(row) === 'TENANT_INTAKE' ? (
              <form action={submitTenantReview} data-next-action="intake">
                <input type="hidden" name="evidenceId" value={row.id} />
                <ReviewRequestFields />
                <ReviewSubmitButton label="심사 요청하기" disabledReason={reviewState.inFlight ? '이 자료로 실행 중인 심사가 있어요. 끝난 뒤 새로고침하면 결과를 볼 수 있어요.' : null} />
              </form>
            ) : (
              <>
                <p className={styles.muted}>{CONNECTED_EVIDENCE_REVIEW_NOTICE}</p>
                {servicePageHref ? (
                  <ButtonLink variant="secondary" href={servicePageHref} data-next-action="service">서비스 화면에서 이어서 심사</ButtonLink>
                ) : null}
              </>
            )
          ) : null}
          {reviewState.open ? (
            <div className={styles.row}>
              <span className={styles.label}>최근 요청</span>
              <span title={[reviewState.open.reasonCode, reviewState.open.llmErrorCode].filter(Boolean).join(' / ') || undefined}>
                {reviewState.open.stateLabel}
                {reviewState.open.startedAt ? ` · 시작 ${formatKstShort(reviewState.open.startedAt)}` : ''}
                {reviewState.open.reason ? ` · ${reviewState.open.reason}` : ''}
              </span>
            </div>
          ) : null}
          {!reviewState.attemptsLoaded ? <p className={styles.muted}>실행 기록을 불러오지 못해 진행 중인 요청은 확인할 수 없어요.</p> : null}
          </td>
        </tr>
        );
      })}
        </tbody>
      </table>
      </div>
      </EvidenceList>
      ) : null}
    </div>
  );
}

const criteriaDialogClasses = {
  button: buttonClass('secondary'),
  dialog: styles.summaryDialog,
  inner: styles.summaryDialogInner,
  close: styles.summaryDialogClose,
  title: styles.summaryDialogTitle,
  body: styles.summaryDialogBody,
  footer: styles.summaryDialogFooter,
  secondaryButton: buttonClass('ghost'),
};

/** UX stage 4: display-only priority derived from the task type (no stored priority field). */
function improvementPriorityLabel(taskType: string | null): string {
  if (taskType === 'VERIFICATION') return '높음 · 근거 보완';
  if (taskType === 'REWORD') return '보통 · 표현 수정';
  return '기록 없음';
}

export function ImprovementsBody({
  actor,
  view,
  approvals = {},
  summaries = {},
  gates = {},
  reReviews = {},
}: {
  actor: JuryActor;
  view: JuryConsoleView;
  approvals?: Readonly<Record<string, 'APPROVED' | 'PENDING' | 'ACCEPT'>>;
  summaries?: Readonly<Record<string, string>>;
  gates?: Readonly<Record<string, 'APPROVED' | 'BLOCKED' | 'GATED' | 'PENDING'>>;
  reReviews?: Readonly<Record<string, ProductReReviewState>>;
}) {
  const rows = projectImprovementRows(view, approvals);
  const canHandoff = canShowWrite(actor, 'improvement.write');
  const canRun = canShowWrite(actor, 'agent.execute');
  const canReview = canShowWrite(actor, 'review.start');
  const agentTasks = new Set(view.agentTaskIds ?? []);
  return (
    <div className={styles.dashboardFrame}>
      <PageHeader
        crumbs={[{ label: '홈', href: juryHref('/') }, { label: '개선' }]}
        title="개선"
        guide="improvements"
      />
      <section className={styles.panel}>
      {rows.length === 0 ? <EmptyState action={<ButtonLink variant="primary" icon={FileText} href={juryHref('/reviews')}>결과 보기</ButtonLink>}>{displayText(SHELL_EMPTY.improvements)}</EmptyState> : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>문제</th>
              <th>우선순위</th>
              <th>상태</th>
              <th>최근 활동</th>
              <th>자세히</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((task) => (
              <tr key={task.id}>
                <td data-label="문제">
                  <Link className={`${styles.inline} ${styles.wrapText}`} href={juryHref(`/improvements/${task.id}`)}>{task.diagnosis}</Link>
                  {task.status.startsWith('STOPPED') || task.status === 'GATED' ? (
                    <p>막힌 이유: {userLabel(task.status)}. 다음 행동: 상세에서 이어서 확인하세요.</p>
                  ) : null}
                </td>
                <td>{improvementPriorityLabel(task.taskType)}</td>
                <td><StatusBadge status={task.status}>{improvementFlowLabel(task.status)}</StatusBadge></td>
                <td className={styles.nowrapCell}>{task.agentFinishedAt ?? task.createdAt ? formatKstShort((task.agentFinishedAt ?? task.createdAt) as string) : displayText(SHELL_UNAVAILABLE)}</td>
                <td>
                <Link className={styles.inline} href={juryHref(`/improvements/${task.id}`)}>상세</Link>
                <details className={styles.technicalDetails}>
                <summary>기술 정보</summary>
                <p>{userLabel(task.status)}</p>
                <p className={styles.identifier}>{task.id}</p>
                </details>
                <details className={styles.technicalDetails}>
                <summary>세부 정보·작업</summary>
                <div className={styles.row}><span className={styles.label}>작업 유형</span><span title={task.taskType ?? undefined}>{task.taskType ? userLabel(task.taskType) : displayText(SHELL_UNAVAILABLE)}</span></div>
                <div className={styles.nowrapCell}><AcceptanceCriteriaDialog criteria={task.acceptanceCriteria} classes={criteriaDialogClasses} /></div>
                <div className={styles.row}><span className={styles.label}>원본 심사</span><Link className={`${styles.inline} ${styles.identifier}`} href={juryHref(`/reviews/${task.sourceReviewId}`)} title={task.sourceReviewId}>{compactIdentifier(task.sourceReviewId)}</Link></div>
                <div className={styles.row}><span className={styles.label}>원본 서비스</span><span>{task.sourceService ?? displayText(SHELL_UNAVAILABLE)}</span></div>
                <div className={styles.row}><span className={styles.label}>승인</span><span title={task.approval ?? undefined}>{task.approval ? userLabel(task.approval) : displayText(SHELL_UNAVAILABLE)}</span></div>
                <div>
                  {task.agentStatus === 'RUNNING' ? <span>진행 중</span> : null}
                  {task.agentStatus === 'COMPLETED' ? (
                    <>
                      <span>완료</span>
                      {juryDevUi() ? <p className={styles.muted}>Mock</p> : null}
                      {summaries[task.id] ? <p>{summaries[task.id]}</p> : null}
                      {task.agentFinishedAt ? <p>{formatKstFull(task.agentFinishedAt)}</p> : null}
                    </>
                  ) : null}
                  {task.agentStatus === 'BLOCKED' ? <span>중단됨</span> : null}
                  {task.agentStatus === 'PENDING' || !task.agentStatus ? (
                    task.agentStatus === 'PENDING' ? <span>{userLabel('PENDING')}</span> : <span>{task.approval === 'APPROVED' && agentTasks.has(task.id) ? userLabel('READY') : displayText(SHELL_UNAVAILABLE)}</span>
                  ) : null}
                  {canRun && task.approval === 'APPROVED' && task.agentStatus === 'PENDING' && task.agentExecutionId ? (
                    <form action={runHumanAgentExecution}>
                      <input type="hidden" name="agentExecutionId" value={task.agentExecutionId} />
                      {juryDevUi() ? <Button variant="secondary" icon={Play} type="submit">에이전트 실행 (Mock)</Button> : null}
                    </form>
                  ) : null}
                  {task.agentStatus === 'COMPLETED' && task.agentExecutionId && gates[task.agentExecutionId] ? (
                    <>
                      <p>변경 검사</p>
                      {gates[task.agentExecutionId] === 'PENDING' ? <p>대기 중</p> : <p title={gates[task.agentExecutionId]}>{userLabel(gates[task.agentExecutionId])}</p>}
                      {canRun && gates[task.agentExecutionId] === 'PENDING' ? (
                        <form action={runProductChangeGate}>
                          <input type="hidden" name="agentExecutionId" value={task.agentExecutionId} />
                          <Button variant="secondary" icon={Play} type="submit">변경 검사 실행</Button>
                        </form>
                      ) : null}
                    </>
                  ) : null}
                  {task.agentStatus === 'COMPLETED' && task.agentExecutionId && gates[task.agentExecutionId] === 'APPROVED' ? (
                    reReviews[task.agentExecutionId] ? (
                      <>
                        <p>재심사</p>
                        <p title={reReviews[task.agentExecutionId].status}>{userLabel(reReviews[task.agentExecutionId].status)}</p>
                        {reReviews[task.agentExecutionId].decision ? <p>새 심사 결과 {userLabel(reReviews[task.agentExecutionId].decision)}</p> : null}
                        {reReviews[task.agentExecutionId].completedAt ? <p>{formatKstFull(reReviews[task.agentExecutionId].completedAt)}</p> : null}
                        {reReviews[task.agentExecutionId].parentReviewResultId ? <p>원래 심사 결과 {reReviews[task.agentExecutionId].parentReviewResultId}</p> : null}
                        {reReviews[task.agentExecutionId].evidenceId ? <p>{reReviews[task.agentExecutionId].evidenceId}</p> : null}
                        {reReviews[task.agentExecutionId].reviewResultId ? (
                          <Link className={styles.inline} href={juryHref(`/reviews/${reReviews[task.agentExecutionId].reviewResultId}`)}>새 심사 결과 열기</Link>
                        ) : null}
                      </>
                    ) : canReview ? (
                      <form action={runProductChangeGateReReview}>
                        <input type="hidden" name="agentExecutionId" value={task.agentExecutionId} />
                        {juryDevUi() ? (<><Button variant="secondary" icon={Play} type="submit">재심사 실행 (Mock)</Button>
          <p className={styles.muted}>{MOCK_RE_REVIEW_NOTICE}</p></>) : null}
                      </form>
                    ) : null
                  ) : null}
                </div>
                  {canHandoff && agentTasks.has(task.id) && task.approval === 'APPROVED' && task.status === 'OPEN' && !task.agentStatus ? (
                    <form action={handoffHumanImprovement}>
                      <input type="hidden" name="improvementTaskId" value={task.id} />
                      <Button variant="secondary" icon={Send} type="submit">에이전트에 전달</Button>
                    </form>
                  ) : null}
                </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <WriteControl actor={actor} action="improvement.write" label="개선 Task 작성" returnTo={juryHref('/improvements')} resourceId={view.tasks[0]?.id} disabledHint={<>아직 저장 기능이 없어요. <Link className={styles.inline} href={juryHref('/reviews')}>결과</Link>에서 심사 상세를 열어 「개선 작업 만들기」를 사용하세요.</>} />
      </section>
    </div>
  );
}

const TECHNICAL_TRACE_LABELS = new Set(['id', 'taskId', 'path', 'file', 'filePath', 'workspace', 'code']);

function isTechnicalValue(value: string): boolean {
  const text = value.trim();
  if (text.length >= 24 && /^[A-Za-z0-9_-]+$/.test(text)) return true;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) return true;
  if (/[/\\]/.test(text) && /\.[A-Za-z0-9]{1,12}$/.test(text)) return true;
  return false;
}

function TraceValue({ label, value }: { label: string; value: string }) {
  if (TECHNICAL_TRACE_LABELS.has(label) || isTechnicalValue(value)) {
    return (
      <details className={styles.technicalDetails}>
        <summary>기술 정보</summary>
        <span className={styles.identifier}>{value}</span>
      </details>
    );
  }
  return <span>{displayText(value)}</span>;
}

export function ImprovementTraceBody({
  trace,
  workNote = null,
  canRecordWork = false,
  saved = false,
  noteStoreReady = true,
}: {
  trace: ImprovementTrace;
  workNote?: ImprovementWorkNote | null;
  canRecordWork?: boolean;
  saved?: boolean;
  noteStoreReady?: boolean;
}) {
  const screen = projectImprovementTrace(trace);
  const lineage = projectTraceLineage(trace);
  return (
    <>
      <section className={styles.panel}>
        <h2>지금 상태</h2>
        <p>{trace.improvementTask ? improvementFlowLabel(trace.improvementTask.status) : displayText(trace.outcome)}</p>
        {trace.outcome.startsWith('STOPPED_') ? (
          <p><Link className={styles.inline} href={juryHref('/improvements')}>개선 목록에서 작업 이어가기</Link></p>
        ) : null}
        {trace.rootReviewResult ? <p><Link className={styles.inline} href={reviewTabHref(trace.rootReviewResult.id, 'history')}>이전 결과와 비교</Link></p> : null}
      </section>
      <section className={styles.panel}>
        <h2>작업 기록</h2>
        <p>AI가 제안한 우선순위: {improvementPriorityLabel(trace.improvementTask?.taskType ?? null)}</p>
        <p>내가 정한 우선순위: {userPriorityLabel(workNote?.priority)}</p>
        {saved ? <p>작업 기록을 저장했어요. AI 제안과는 따로 보관돼요.</p> : null}
        <p>{workNote?.changeNote ? `실제 변경: ${workNote.changeNote}` : '실제 변경 기록 없음'}</p>
        {workNote?.completedOn ? <p>완료일: {workNote.completedOn}</p> : null}
        {workNote?.referenceUrl ? <p>참고 주소: {workNote.referenceUrl}</p> : null}
        {workNote?.memo ? <p>메모: {workNote.memo}</p> : null}
        {!noteStoreReady ? <p className={styles.muted}>저장 칸이 아직 준비되지 않았어요.</p> : canRecordWork && trace.improvementTask ? (
          <form action={saveImprovementWorkNote}>
            <input type="hidden" name="taskId" value={trace.improvementTask.id} />
            <label>내가 정한 우선순위
              <select className={styles.field} name="priority" defaultValue={workNote?.priority ?? ''}>
                <option value="">기록 없음</option>
                <option value="URGENT">긴급</option>
                <option value="HIGH">높음</option>
                <option value="NORMAL">보통</option>
                <option value="LOW">낮음</option>
              </select>
            </label>
            <label>실제 변경한 내용
              <textarea className={styles.field} name="changeNote" defaultValue={workNote?.changeNote ?? ''} maxLength={2000} />
            </label>
            <label>완료일
              <input className={styles.field} type="date" name="completedOn" defaultValue={workNote?.completedOn ?? ''} />
            </label>
            <label>참고 주소
              <input className={styles.field} name="referenceUrl" defaultValue={workNote?.referenceUrl ?? ''} />
            </label>
            <label>메모
              <textarea className={styles.field} name="memo" defaultValue={workNote?.memo ?? ''} maxLength={2000} />
            </label>
            <Button variant="secondary" icon={Check} type="submit">작업 기록 저장</Button>
          </form>
        ) : <p className={styles.muted}>이 역할에는 작업 기록을 저장할 권한이 없어요.</p>}
      </section>
      <section className={styles.panel}>
        <h2>진행 경로</h2>
        {lineage.map((step) => (
          <div className={styles.row} key={step.label}>
            <span className={styles.label}>{traceLabel(step.label)}</span>
            <TraceValue label={step.label} value={step.value} />
          </div>
        ))}
      </section>
      <section className={styles.panel}>
        <h2>개선 작업</h2>
        {screen.summary.map((line) => (
          <div className={styles.row} key={line.label}>
            <span className={styles.label}>{traceLabel(line.label)}</span>
            <TraceValue label={line.label} value={line.value} />
          </div>
        ))}
      </section>
      <section className={styles.panel}>
        <h2>목표</h2>
        <p>{screen.objective ?? '목표 없음'}</p>
        <ul>
          {screen.constraints.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
      <section className={styles.panel}>
        <h2>진행 기록</h2>
        <div className={styles.timeline}>
          {screen.timeline.map((item) => (
            <article key={item.key}>
              <h3>{traceLabel(item.title)}</h3>
              <p><StatusBadge status={item.status}>{userLabel(item.status)}</StatusBadge></p>
              {item.lines.map((line) => (
                <div className={styles.row} key={`${item.key}-${line.label}`}>
                  <span className={styles.label}>{traceLabel(line.label)}</span>
                  <TraceValue label={line.label} value={line.value} />
                </div>
              ))}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export function AgentsBody({ actor, view }: { actor: JuryActor; view: JuryConsoleView }) {
  return (
    <section className={styles.panel}>
      <h2>에이전트</h2>
      {view.executions.map((row) => (
        <div className={styles.row} key={row.id}>
          <span title={row.agent}>{userLabel(row.agent)}</span>
          <span className={styles.muted}>{displayText(row.status)}</span>
        </div>
      ))}
      <WriteControl actor={actor} action="agent.execute" label="Agent 실행" returnTo={juryHref('/agents')} resourceId={view.executions[0]?.id} disabledHint={<>아직 저장 기능이 없어요. <Link className={styles.inline} href={juryHref('/reviews')}>결과</Link>에서 심사 상세의 에이전트 실행을 사용하세요.</>} />
    </section>
  );
}

export function AutomationBody({
  actor,
  view,
  loop,
}: {
  actor: JuryActor;
  view: JuryConsoleView;
  loop: ConsoleLoopScreen | null;
}) {
  const policy = loop
    ? (loop.policy ?? {
        maxIterations: null,
        maxVerificationAttempts: null,
        maxSameDecision: null,
        maxSameConflict: null,
        maxRuntimeMs: null,
        maxCostUsd: null,
      })
    : {
        maxIterations: view.loopPolicy.maxIterations,
        maxVerificationAttempts: null,
        maxSameDecision: null,
        maxSameConflict: null,
        maxRuntimeMs: view.loopPolicy.maxRuntimeMs,
        maxCostUsd: view.loopPolicy.maxCostUsd,
      };
  return (
    <section className={styles.panel}>
      <h2>자동화</h2>
      <p className={styles.muted}>저장된 자동 반복 한도를 보여 줘요. 이 화면은 자동 반복을 켜지 않아요.</p>
      {loop ? (
        <>
          <p>{automationStatusSentence({ enabled: loop.enabled, stopReason: loop.stopReason })}</p>
          <div className={styles.row}><span className={styles.label}>사용 여부</span><span>{loop.enabled ? '켜짐' : '꺼짐'}</span></div>
          <div className={styles.row}><span className={styles.label}>실행 방식</span><span title={loop.mode}>{userLabel(loop.mode)}</span></div>
          <div className={styles.row}><span className={styles.label}>중단 이유</span><span title={loop.stopReason ?? undefined}>{loop.stopReason ? userLabel(loop.stopReason) : '없음'}</span></div>
          <p className={styles.muted}>권한이 있는 서비스의 자동 반복만 표시해요.</p>
          {loop.cycles.map((cycle) => (
            <div className={styles.row} key={cycle.id}>
              <span title={cycle.status}>{cycleStatusLabel(cycle.status, loop.enabled)}</span>
              <span className={styles.muted}>반복 {cycle.iteration}회 · {cycle.blockedReason ? userLabel(cycle.blockedReason) : '중단 이유 없음'}</span>
            </div>
          ))}
        </>
      ) : (
        <p className={styles.muted}>자동 반복 상태를 읽지 못했어요.</p>
      )}
      <div className={styles.row}><span className={styles.label} title="maxIterations">최대 반복 횟수</span><span>{policy.maxIterations ?? '미정'}</span></div>
      <div className={styles.row}><span className={styles.label} title="maxVerificationAttempts">최대 검증 시도</span><span>{policy.maxVerificationAttempts ?? '미정'}</span></div>
      <div className={styles.row}><span className={styles.label} title="maxSameDecision">같은 결론 반복 한도</span><span>{policy.maxSameDecision ?? '미정'}</span></div>
      <div className={styles.row}><span className={styles.label} title="maxSameConflict">같은 충돌 반복 한도</span><span>{policy.maxSameConflict ?? '미정'}</span></div>
      <div className={styles.row}><span className={styles.label} title="maxRuntimeMs">최대 실행 시간(ms)</span><span>{policy.maxRuntimeMs ?? '미정'}</span></div>
      <div className={styles.row}><span className={styles.label} title="maxCostUsd">최대 비용(USD)</span><span>{policy.maxCostUsd ?? '미정'}</span></div>
      {canShowWrite(actor, 'automation.write') ? (
        <form action={stopJuryAutoLoop}>
          <input type="hidden" name="command" value="STOP" />
          <input type="hidden" name="tenantId" value="client-supplied-tenant" />
          <Button variant="secondary" icon={Square} type="submit">자동 반복 중지</Button>
        </form>
      ) : (
        <p className={styles.muted}>자동 반복 중지: 현재 역할에는 이 변경 권한이 없어요.</p>
      )}
    </section>
  );
}

/** RM-15 (I-021): GET form for search / filter + pager. */
function ListControls({ path, query, filterLabel, filterOptions, labelOf, total, page, pages, extra }: {
  path: string; query: ListQuery; filterLabel?: string; filterOptions?: string[]; labelOf?: (v: string) => string;
  total: number; page: number; pages: number; extra?: Readonly<Record<string, string>>;
}) {
  return (
    <>
      <form className={styles.listControls} method="get" action={juryHref(path)}>
        {extra ? Object.entries(extra).filter(([, value]) => value).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />) : null}
        <label>검색 <input className={styles.field} type="search" name="q" defaultValue={query.q} /></label>
        {filterOptions && filterOptions.length > 0 ? (
          <label>{filterLabel ?? '구분'}
            <select className={styles.field} name="filter" defaultValue={query.filter}>
              <option value="">전체</option>
              {filterOptions.map((v) => <option key={v} value={v}>{labelOf ? labelOf(v) : v}</option>)}
            </select>
          </label>
        ) : null}
        <Button variant="secondary" icon={Check} type="submit">적용</Button>
      </form>
      <p className={styles.muted}>{total}건 · {page}/{pages}쪽</p>
    </>
  );
}

function Pager({ path, query, page, pages, extra }: { path: string; query: ListQuery; page: number; pages: number; extra?: Readonly<Record<string, string>> }) {
  if (pages <= 1) return null;
  const href = (next: number) => {
    const base = listHref(juryHref(path), query, next);
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(extra ?? {})) if (value) params.set(name, value);
    const suffix = params.toString();
    return suffix ? `${base}${base.includes('?') ? '&' : '?'}${suffix}` : base;
  };
  return (
    <nav className={styles.pager} aria-label="쪽 이동">
      {page > 1 ? <Link className={styles.inline} href={href(page - 1)}>이전</Link> : <span className={styles.muted}>이전</span>}
      <span>{page}/{pages}</span>
      {page < pages ? <Link className={styles.inline} href={href(page + 1)}>다음</Link> : <span className={styles.muted}>다음</span>}
    </nav>
  );
}

export function AuditBody({ view, query = { q: '', filter: '', page: 1 }, labels = {}, from = '', to = '' }: { view: JuryConsoleView; query?: ListQuery; labels?: Readonly<Record<string, string>>; from?: string; to?: string }) {
  const recorded = projectAudit(view);
  const range = { from, to };
  const all = recorded.filter((event) => {
    const day = event.timestamp.slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });
  const paged = pageList(all, query, {
    key: (e) => e.action,
    text: (e) => `${auditActionLabel(e.action)} ${e.actor} ${e.resource} ${e.status}`,
  });
  const events = paged.items;
  return (
    <div className={styles.dashboardFrame}>
      <PageHeader
        crumbs={[{ label: '홈', href: juryHref('/') }, { label: '감사 이력' }]}
        title="감사 이력"
        guide="audit"
        description="누가 언제 무엇을 했는지 시간순으로 확인하세요. 원래 기록 값은 펼쳐서 볼 수 있어요."
      />
      <section className={styles.panel}>
      {recorded.length > 0 ? (
        <>
          <form className={styles.listControls} method="get" action={juryHref('/audit')}>
            {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
            {query.filter ? <input type="hidden" name="filter" value={query.filter} /> : null}
            <label>시작일 <input className={styles.field} type="date" name="from" defaultValue={from} /></label>
            <label>종료일 <input className={styles.field} type="date" name="to" defaultValue={to} /></label>
            <Button variant="secondary" icon={Check} type="submit">기간 적용</Button>
          </form>
          <ListControls path="/audit" query={query} extra={range} filterLabel="활동" filterOptions={paged.filterOptions} labelOf={auditActionLabel} total={paged.total} page={paged.page} pages={paged.pages} />
        </>
      ) : null}
      {recorded.length === 0 ? <EmptyState>{displayText(SHELL_EMPTY.audit)}</EmptyState> : all.length === 0 || events.length === 0 ? <p className={styles.muted}>조건에 맞는 기록 없음</p> : (
        <>
        <ul className={styles.auditMobile}>
          {events.map((event) => (
            <li key={event.id}>
              {personName(event.actor, labels)}
              {' · '}
              {auditActionLabel(event.action)}
              {' · '}
              {formatKstShort(event.timestamp)}
              <details className={styles.technicalDetails}>
                <summary>원래 값</summary>
                <span className={styles.identifier}>{event.action}</span>
                <span className={styles.identifier}>{event.status}</span>
                <CopyIdButton value={event.actor} label="사용자 ID 복사" />
                <CopyIdButton value={event.resource} label="대상 ID 복사" />
              </details>
            </li>
          ))}
        </ul>
        <table className={`${styles.table} ${styles.auditTable}`}>
          <thead>
            <tr>
              <th>시간</th>
              <th>사용자</th>
              <th>활동</th>
              <th>대상</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id}>
                <td className={styles.nowrapCell}>{formatKstFull(event.timestamp)}</td>
                <td>{personName(event.actor, labels)}</td>
                <td>
                  {auditActionLabel(event.action)}
                  <details className={styles.technicalDetails}>
                    <summary>원래 값</summary>
                    <span className={styles.identifier}>{event.action}</span>
                    <span className={styles.identifier}>{event.status}</span>
                  </details>
                </td>
                <td>{labels[event.resource] && labels[event.resource] !== event.resource ? labels[event.resource] : '대상'}</td>
                <td className={styles.nowrapCell}><StatusBadge status={event.status}>{auditActionLabel(event.status)}</StatusBadge></td>
              </tr>
            ))}
          </tbody>
        </table>
        </>
      )}
      <Pager path="/audit" query={query} extra={range} page={paged.page} pages={paged.pages} />
      </section>
    </div>
  );
}

export function SettingsBody({
  actor,
  view,
  members,
  tenantName = null,
  loop = null,
}: {
  actor: JuryActor;
  view: JuryConsoleView;
  members: JuryMembership[];
  tenantName?: string | null;
  loop?: ConsoleLoopScreen | null;
}) {
  return (
    <div className={styles.dashboardFrame}>
    <PageHeader
      crumbs={[{ label: '홈', href: juryHref('/') }, { label: '관리' }]}
      title="관리"
      guide="settings"
    />
    <section className={styles.panel}>
    <h2>조직·접근</h2>
    <nav className={styles.adminGrid} aria-label="조직·접근">
      <a className={styles.adminCard} href={JURY_USER_MANUAL_PDF} target="_blank" rel="noopener noreferrer">
        <strong>사용자 매뉴얼</strong>
        <span>이용 안내</span>
      </a>
      <Link className={styles.adminCard} href={juryHref('/settings', { guide: 'open' })}><strong>이용 흐름</strong><span>다시 보기</span></Link>
      <Link className={styles.adminCard} href={juryHref('/billing')}><strong>이용권</strong><span>잔여 심사와 입금</span></Link>
      <Link className={styles.adminCard} href={juryHref('/organization/members')}><strong>멤버</strong><span>역할과 상태</span></Link>
      <Link className={styles.adminCard} href={juryHref('/organization/invitations')}><strong>초대</strong><span>이메일 초대</span></Link>
      <Link className={styles.adminCard} href={juryHref('/organization/services')}><strong>서비스 접근 권한</strong><span>서비스별 권한</span></Link>
      <Link className={styles.adminCard} href={juryHref('/organization/security')}><strong>보안</strong><span>읽는 화면</span></Link>
    </nav>
    </section>
    <section className={styles.panel}>
    <h2>운영·자동화</h2>
    <nav className={styles.adminGrid} aria-label="운영·자동화">
      {actor.ok && (actor.role === 'OWNER' || actor.role === 'ADMIN') ? <Link className={styles.adminCard} href={juryHref('/operations')}><strong>운영 지표</strong><span>요청과 완료</span></Link> : null}
      <Link className={styles.adminCard} href={juryHref('/audit')}><strong>감사 기록</strong><span>활동 기록</span></Link>
      <Link className={styles.adminCard} href={juryHref('/automation')}><strong>자동화</strong><span>상태와 다음 조치</span></Link>
    </nav>
    </section>
    <section className={styles.panel}>
      <h2>조직 정보</h2>
      <div className={styles.row}><span className={styles.label}>조직 이름</span><span>{tenantName ?? displayText(SHELL_UNAVAILABLE)}</span></div>
      <details className={styles.technicalDetails}>
        <summary>기술 정보 자세히 보기</summary>
        <div className={styles.row}><span className={styles.label}>조직 식별자</span><span>{view.tenantId}</span></div>
      </details>
    </section>
    <section className={styles.panel}>
      <h2>멤버와 역할</h2>
      <p className={styles.muted}>OWNER와 ADMIN만 멤버를 추가·변경·제거할 수 있어요. 마지막 OWNER는 보호돼요.</p>
      {members.map((row) => (
        <div className={styles.row} key={row.id}>
          <span>{userLabel(row.role)}</span>
          <span className={styles.muted}>멤버 {compactIdentifier(row.userId)}</span>
        </div>
      ))}
      <p><ButtonLink variant="primary" href={juryHref('/organization/members')}>멤버 관리로 이동</ButtonLink></p>
      <WriteControl actor={actor} action="settings.write" label="조직 설정 변경" returnTo={juryHref('/settings')} disabledHint="아직 저장 기능이 없어요." />
    </section>
    <section className={styles.panel}>
      <h2>권한 요약</h2>
      <p className={styles.muted}>허용은 이 계정으로 그 작업을 할 수 있다는 뜻이에요. 권한 없음은 그 작업을 이 화면에서 실행할 수 없어요.</p>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>기능</th>
            <th>상태</th>
          </tr>
        </thead>
        <tbody>
          {JURY_ACTIONS.map((action) => (
            <tr key={action}>
              <td>{userLabel(action)}</td>
              <td>{canShowWrite(actor, action) ? '허용' : '권한 없음'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
    <section className={styles.panel}>
      <h2>자동화</h2>
      <p className={styles.muted}>자동 반복 상태와 한도는 자동화 화면에서 한 곳에 모아 보여 줘요.</p>
      <p><ButtonLink variant="secondary" href={juryHref('/automation')}>자동화 상태 보기</ButtonLink></p>
      {juryDevUi() ? <p><Link className={styles.inline} href={juryHref('/discovery')}>서비스 확인</Link></p> : null}
      {juryDevUi() ? <p><Link className={styles.inline} href={juryHref('/agents')}>에이전트</Link></p> : null}
    </section>
    </div>
  );
}

export function ReReviewAgentRunBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextAgentExecution;
  return (
    <section className={styles.panel}>
      <h2>두 번째 반복</h2>
      {screen.canRunReReviewAgent && execution ? (
        <form action={runReReviewAgentExecution}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          <Button variant="secondary" icon={Play} type="submit">에이전트 실행</Button>
        </form>
      ) : null}
      {execution?.status === 'RUNNING' ? <p>에이전트 진행 중</p> : null}
      {execution?.status === 'COMPLETED' ? <p>에이전트 완료</p> : null}
    </section>
  );
}

export function ReReviewChangeGateBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextAgentExecution;
  const gate = screen.nextChangeGate;
  return (
    <section className={styles.panel}>
      <h2>두 번째 변경 검사</h2>
      {screen.canRunReReviewChangeGate && execution ? (
        <form action={runReReviewChangeGate}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          <Button variant="secondary" icon={Play} type="submit">변경 검사 실행</Button>
        </form>
      ) : null}
      {gate?.status === 'APPROVED' ? <p>변경 검사: 승인됨</p> : null}
      {gate?.status === 'GATED' ? <p>변경 검사: 보류됨</p> : null}
      {gate?.status === 'BLOCKED' ? <p>변경 검사: 차단됨</p> : null}
    </section>
  );
}

export function SecondReReviewBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextAgentExecution;
  const review = screen.nextSecondReReview;
  return (
    <section className={styles.panel}>
      <h2>두 번째 재심사</h2>
      {screen.canRunSecondReReview && execution ? (
        <form action={runSecondReReview}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          {juryDevUi() ? (<><Button variant="secondary" icon={Play} type="submit">재심사 실행 (Mock)</Button>
          <p className={styles.muted}>{MOCK_RE_REVIEW_NOTICE}</p></>) : null}
        </form>
      ) : null}
      {review?.status === 'RUNNING' ? <p>재심사 진행 중</p> : null}
      {review?.status === 'EXECUTED' ? <p>재심사 완료</p> : null}
    </section>
  );
}

export function SecondImprovementBody({ screen }: { screen: ReviewConsoleScreen }) {
  const task = screen.nextSecondImprovement;
  return (
    <section className={styles.panel}>
      <h2>다음 개선</h2>
      {screen.secondReReviewDecision === 'ACCEPT' ? <p>추가 개선이 필요하지 않아요</p> : null}
      {task ? (
        <>
          <p>다음 개선 작업</p>
          <p>작업: {task.id}</p>
          <p>유형: {userLabel(task.taskType)}</p>
          <p>상태: {userLabel(task.status)}</p>
        </>
      ) : null}
      {screen.canCreateSecondImprovement && screen.secondReReviewResultId ? (
        <form action={createSecondReReviewImprovementTask}>
          <input type="hidden" name="reReviewResultId" value={screen.secondReReviewResultId} />
          <Button variant="secondary" icon={ArrowRight} type="submit">다음 개선 작업</Button>
        </form>
      ) : null}
    </section>
  );
}

export function SecondImprovementApprovalBody({ screen }: { screen: ReviewConsoleScreen }) {
  const task = screen.nextSecondImprovement;
  return (
    <section className={styles.panel}>
      <h2>두 번째 승인</h2>
      {screen.nextSecondApproval ? <p>에이전트 승인 완료</p> : null}
      {screen.nextSecondApproval ? <p>담당자 승인: {screen.nextSecondApproval}</p> : null}
      {screen.canApproveSecondImprovement && task ? (
        <form action={approveSecondImprovementTask}>
          <input type="hidden" name="improvementTaskId" value={task.id} />
          <Button variant="secondary" icon={Check} type="submit">에이전트 작업 승인</Button>
        </form>
      ) : null}
    </section>
  );
}

export function SecondImprovementHandoffBody({ screen }: { screen: ReviewConsoleScreen }) {
  const task = screen.nextSecondImprovement;
  const execution = screen.nextSecondAgentExecution;
  return (
    <section className={styles.panel}>
      <h2>두 번째 전달</h2>
      {execution?.status === 'PENDING' ? <p>에이전트 대기 중</p> : null}
      {screen.canHandoffSecondImprovement && task ? (
        <form action={handoffSecondImprovementTask}>
          <input type="hidden" name="improvementTaskId" value={task.id} />
          <Button variant="secondary" icon={Send} type="submit">에이전트에 전달</Button>
        </form>
      ) : null}
    </section>
  );
}

export function SecondChangeGateBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextSecondAgentExecution;
  const gate = screen.nextSecondChangeGate;
  return (
    <section className={styles.panel}>
      <h2>완료 후 변경 검사</h2>
      {execution?.status === 'COMPLETED' ? <p>에이전트 완료</p> : null}
      {screen.canRunSecondChangeGate && execution ? (
        <form action={runSecondChangeGate}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          <Button variant="secondary" icon={Play} type="submit">변경 검사 실행</Button>
        </form>
      ) : null}
      {gate?.status === 'APPROVED' ? <p>변경 검사: 승인됨</p> : null}
      {gate?.status === 'GATED' ? <p>변경 검사: 보류됨</p> : null}
      {gate?.status === 'BLOCKED' ? <p>변경 검사: 차단됨</p> : null}
    </section>
  );
}

export function LaterReReviewBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextSecondAgentExecution;
  const review = screen.nextLaterReReview;
  return (
    <section className={styles.panel}>
      <h2>이후 재심사</h2>
      {screen.canRunLaterReReview && execution ? (
        <form action={runLaterReReview}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          {juryDevUi() ? (<><Button variant="secondary" icon={Play} type="submit">재심사 실행 (Mock)</Button>
          <p className={styles.muted}>{MOCK_RE_REVIEW_NOTICE}</p></>) : null}
        </form>
      ) : null}
      {review?.status === 'EXECUTED' ? <p>두 번째 재심사 결과</p> : null}
      {review?.decision ? <p>결론: {userLabel(review.decision)}</p> : null}
    </section>
  );
}

export function LaterImprovementBody({ screen }: { screen: ReviewConsoleScreen }) {
  const task = screen.nextLaterImprovement;
  const review = screen.nextLaterReReview;
  return (
    <section className={styles.panel}>
      <h2>이후 개선</h2>
      {review?.status === 'EXECUTED' && review.decision === 'ACCEPT' ? <p>개선 없음</p> : null}
      {task ? (
        <>
          <p>다음 개선 작업</p>
          <p>작업: {task.id}</p>
          <p>유형: {userLabel(task.taskType)}</p>
          <p>상태: {userLabel(task.status)}</p>
        </>
      ) : null}
      {screen.canCreateLaterImprovement && review?.reviewResultId ? (
        <form action={createLaterReReviewImprovementTask}>
          <input type="hidden" name="reReviewResultId" value={review.reviewResultId} />
          <Button variant="secondary" icon={ArrowRight} type="submit">다음 개선 작업</Button>
        </form>
      ) : null}
    </section>
  );
}

export function LaterImprovementApprovalBody({ screen }: { screen: ReviewConsoleScreen }) {
  const task = screen.nextLaterImprovement;
  return (
    <section className={styles.panel}>
      <h2>이후 승인</h2>
      {screen.nextLaterApproval ? <p>에이전트 승인 완료</p> : null}
      {screen.nextLaterApproval ? <p>담당자 승인: {screen.nextLaterApproval}</p> : null}
      {screen.canApproveLaterImprovement && task ? (
        <form action={approveLaterImprovementTask}>
          <input type="hidden" name="improvementTaskId" value={task.id} />
          <Button variant="secondary" icon={Check} type="submit">에이전트 작업 승인</Button>
        </form>
      ) : null}
    </section>
  );
}

export function LaterImprovementHandoffBody({ screen }: { screen: ReviewConsoleScreen }) {
  const task = screen.nextLaterImprovement;
  const execution = screen.nextLaterAgentExecution;
  return (
    <section className={styles.panel}>
      <h2>이후 전달</h2>
      {execution?.status === 'PENDING' ? <p>에이전트 대기 중</p> : null}
      {screen.canHandoffLaterImprovement && task ? (
        <form action={handoffLaterImprovementTask}>
          <input type="hidden" name="improvementTaskId" value={task.id} />
          <Button variant="secondary" icon={Send} type="submit">에이전트에 전달</Button>
        </form>
      ) : null}
    </section>
  );
}

export function LaterAgentRunBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextLaterAgentExecution;
  return (
    <section className={styles.panel}>
      <h2>이후 에이전트</h2>
      {screen.canRunLaterAgent && execution ? (
        <form action={runLaterAgentExecution}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          <Button variant="secondary" icon={Play} type="submit">에이전트 실행</Button>
        </form>
      ) : null}
      {execution?.status === 'RUNNING' ? <p>에이전트 진행 중</p> : null}
      {execution?.status === 'COMPLETED' ? <p>에이전트 완료</p> : null}
    </section>
  );
}

export function LaterChangeGateBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextLaterAgentExecution;
  const gate = screen.nextLaterChangeGate;
  return (
    <section className={styles.panel}>
      <h2>이후 변경 검사</h2>
      {screen.canRunLaterChangeGate && execution ? (
        <form action={runLaterChangeGate}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          <Button variant="secondary" icon={Play} type="submit">변경 검사 실행</Button>
        </form>
      ) : null}
      {gate?.status === 'APPROVED' ? <p>변경 검사: 승인됨</p> : null}
      {gate?.status === 'GATED' ? <p>변경 검사: 보류됨</p> : null}
      {gate?.status === 'BLOCKED' ? <p>변경 검사: 차단됨</p> : null}
    </section>
  );
}

export function FollowingReReviewBody({ screen }: { screen: ReviewConsoleScreen }) {
  const execution = screen.nextLaterAgentExecution;
  const review = screen.nextFollowingReReview;
  const surface = review?.surface;
  return (
    <section className={styles.panel}>
      <h2>다음 재심사</h2>
      {screen.canRunFollowingReReview && execution ? (
        <form action={runFollowingReReview}>
          <input type="hidden" name="agentExecutionId" value={execution.id} />
          {juryDevUi() ? (<><Button variant="secondary" icon={Play} type="submit">재심사 실행 (Mock)</Button>
          <p className={styles.muted}>{MOCK_RE_REVIEW_NOTICE}</p></>) : null}
        </form>
      ) : null}
      {review?.decision ? <p>결론: {userLabel(review.decision)}</p> : null}
      {surface ? (
        <details className={styles.technicalDetails}>
          <summary>원문 보기</summary>
          <p lang="en">{surface.statusSummary}</p>
          <ul lang="en">{surface.topProblems.map((item) => <li key={item}>{item}</li>)}</ul>
          <p lang="en">{surface.expectedUserEffect}</p>
          <p lang="en">{surface.risk}</p>
          <ul lang="en">{surface.dimensionEvidence.map((item) => <li key={item}>{item}</li>)}</ul>
          <ul lang="en">{surface.supportedClaims.map((item) => <li key={item}>{item}</li>)}</ul>
          <ul lang="en">{surface.partiallySupportedClaims.map((item) => <li key={item}>{item}</li>)}</ul>
          <ul lang="en">{surface.hypotheses.map((item) => <li key={item}>{item}</li>)}</ul>
        </details>
      ) : null}
    </section>
  );
}

// RM-03 (CT-11): requests that have no result yet. Status, times and failure reason; verdict column stays empty.
function RequestStatusSection({ view }: { view: JuryConsoleView }) {
  if (!view.attempts) {
    return <p className={styles.muted}>실행 기록을 불러오지 못했어요. 결과가 없는 요청 목록은 확인할 수 없어요.</p>;
  }
  const rows = buildRequestStatusRows(view, Date.now());
  if (rows.length === 0) return null;
  return (
    <section className={styles.requestStatus}>
      <h3>결과가 없는 요청</h3>
      <p className={styles.muted}>실행 중이거나 실패한 요청이에요. 결론은 표시하지 않아요. 위원별 진행률은 저장하지 않아요.</p>
      <ul className={styles.homeCommittee} aria-label="다섯 위원의 역할">
        {(['A', 'B', 'C', 'D', 'E'] as const).map((id) => (
          <li key={id}>
            <div className={styles.memberHead}>
              <span className={styles.memberMark} aria-hidden="true">{id}</span>
              <span className={styles.memberCardRole}>{COMMITTEE_ROLE_LABELS[id]}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.requestCards}>
        {rows.map((row) => (
          <article key={row.key} className={styles.findingCard}>
            <p><StatusBadge status={row.state}>{row.stateLabel}</StatusBadge></p>
            <p>{userLabel(row.reviewType)}</p>
            <p className={styles.muted}>시작 {row.startedAt ? formatKstShort(row.startedAt) : '기록 없음'}</p>
            <p className={styles.muted}>종료 {row.finishedAt ? formatKstShort(row.finishedAt) : '기록 없음'}</p>
            <p className={styles.muted}>근거 {shortId(row.evidenceId)}</p>
            <p>{row.reason ?? '사유 미기록'}{row.attempts > 1 ? ` · 시도 ${row.attempts}회` : ''}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
