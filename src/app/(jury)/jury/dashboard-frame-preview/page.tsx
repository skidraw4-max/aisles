import { notFound } from 'next/navigation';
import { JuryLanding } from '@/components/jury/JuryLanding';
import { DOMAIN_PERSONAS } from '@/lib/jury-product/domain-persona';
import { DomainPersonaChoices } from '../domain-persona-choices';
import { JURY_CONSOLE_FIXTURE } from '@/lib/jury-product/console-fixture';
import { readJuryConsole } from '@/lib/jury-product/console-view';
import { buildReviewDisplayModel } from '@/lib/jury-product/review-display-model';
import type { ReviewConsoleScreen } from '@/lib/jury-product/review-console';
import { buildProposalView } from '@/lib/jury-product/proposal-view-model';
import { ImprovementCycle } from '../improvement-cycle';
import { ReviewReportBody } from '../review-report-ui';
import { ServiceLinksView } from '../service-links-view';
import { ReadOnlyAccountCredentialForm } from '../ReadOnlyAccountCredentialForm';
import { badgeClass, buttonClass } from '../jury-controls';
import { ProductNav } from '../shell-client';
import { OrgMenu, UserMenu } from '../shell-menus';
import styles from '../jury.module.css';

function previewReportScreen(): ReviewConsoleScreen {
  const surface = {
    statusSummary: '가입 단계가 길다.',
    topProblems: ['가입 단계가 많다.'],
    expectedUserEffect: '완료가 늘 수 있다.',
    risk: '중간에 이탈할 수 있다.',
    dimensionEvidence: ['가입 화면 4단계'],
    supportedClaims: ['가입 버튼이 있다.'],
    partiallySupportedClaims: ['완료율이 낮다.'],
    hypotheses: [],
    opinionDifferences: ['속도에 대한 의견이 달랐다.'],
    disputedPoints: ['필수 항목을 줄일지 의견이 갈렸다.'],
    memberOpinions: [
      { memberId: 'A' as const, opinion: '버튼이 작다.', basis: '가입 화면', problems: ['대비가 약하다.'], confidence: null, revised: true },
      { memberId: 'B' as const, opinion: '유입 문장이 짧다.', basis: '첫 화면 문구', problems: ['설명 한 줄뿐이다.'], confidence: null, revised: false },
      { memberId: 'C' as const, opinion: '비교 문장이 없다.', basis: '자료', problems: [], confidence: null, revised: false },
      { memberId: 'D' as const, opinion: '단계가 네 개다.', basis: '가입 화면 4단계', problems: ['한 화면에 모이지 않는다.'], confidence: null, revised: false },
      { memberId: 'E' as const, opinion: '완료를 다시 셀 방법이 있다.', basis: '가입 완료 지표', problems: [], confidence: null, revised: false },
    ],
    improvementProposals: [{
      problem: '가입 단계가 많다.',
      goal: '단계를 줄인다.',
      evidence: '화면에서 4단계를 봤다.',
      evidenceBasis: 'observed',
      steps: ['한 화면으로 모은다.', '다시 확인한다.'],
      priority: '높음',
      expectedEffect: '완료가 늘 수 있다.',
      verification: ['가입 완료를 다시 센다.'],
      unverified: false,
      dissent: '한 위원은 단계를 유지하자고 했다.',
    }, {
      problem: '버튼 대비가 약하다.',
      goal: '버튼이 보이게 한다.',
      evidence: '가입 버튼 색을 봤다.',
      evidenceBasis: 'observed',
      steps: ['대비를 높인다.'],
      priority: '중간',
      expectedEffect: '버튼을 더 빨리 찾을 수 있다.',
      verification: [],
      unverified: false,
      dissent: '',
    }],
  };
  return {
    reviewId: 'review-preview',
    summary: surface.statusSummary,
    completedAt: '2026-10-01T01:00:00.000Z',
    decision: 'VERIFY',
    decisionMeaning: '확인이 필요함',
    requestInput: { reviewType: 'CLAIM_VALIDATION', claim: '가입 단계가 길다' },
    display: buildReviewDisplayModel({
      result: {
        id: 'review-preview',
        expectedDecision: 'VERIFY',
        finalSurface: surface,
        evidenceStrength: 'moderate',
        claimStrength: 'weak',
        revisionRequired: false,
        conflictDetected: true,
        overclaimDetected: false,
      },
      request: { status: 'COMPLETED', resultSource: 'FIXTURE', reviewType: 'CLAIM_VALIDATION', claim: '가입 단계가 길다' },
      evidence: { id: 'evidence-a', metricIds: ['metric-signups'], metrics: [{ availability: 'AVAILABLE', metric: 'newUsersLast7d' }] },
    }),
    memberOpinions: surface.memberOpinions,
    memberOpinionsOmitted: null,
    opinionDifferences: surface.opinionDifferences,
    disputedPoints: surface.disputedPoints,
    proposals: buildProposalView(surface),
  } as ReviewConsoleScreen;
}

/** Local layout check only. Production returns 404 so fixture rows are not a public page. */
export default async function DashboardFramePreview({ searchParams }: { searchParams: Promise<{ screen?: string; landing?: string; report?: string; domain?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const query = await searchParams;
  if (query.landing === '1') return <JuryLanding />;
  if (query.domain === '1') {
    const education = DOMAIN_PERSONAS.find((persona) => persona.id === 'education') ?? null;
    return (
      <div className={styles.wrap}>
        <ProductNav />
        <main>
          <DomainPersonaChoices
            scope="connection"
            canManage
            ready
            tenantPersonaId="commerce"
            connectionId="conn-preview"
            connectionMode="SET"
            connectionPersonaId="education"
            resolved={education}
          />
        </main>
      </div>
    );
  }
  if (query.report === '1') {
    return (
      <div className={styles.wrap}>
        <ProductNav />
        <header className={styles.header}>
          <div className={styles.headerBar}>
            <OrgMenu organizations={[{ tenantId: 'tenant-a', name: 'Aisle Studio', role: 'OWNER' }]} activeTenantId="tenant-a">
              <a href="/jury/settings">조직 관리</a>
            </OrgMenu>
            <UserMenu userLabel="확인용" role="OWNER" roleLabel="소유자" />
          </div>
        </header>
        <main>
          <ReviewReportBody screen={previewReportScreen()} serviceName="로컬 샵" purpose="온보딩 점검" />
        </main>
      </div>
    );
  }
  const screenOn = query.screen === '1';
  const actor = { ok: true as const, userId: 'user-owner', tenantId: 'tenant-a', role: 'OWNER' as const, membershipId: 'm-owner' };
  const view = readJuryConsole(actor, JURY_CONSOLE_FIXTURE);
  if (!view) notFound();
  return (
    <div className={styles.wrap}>
      <ProductNav />
      <header className={styles.header}>
        <div className={styles.headerBar}>
          <OrgMenu organizations={[{ tenantId: 'tenant-a', name: 'Aisle Studio', role: 'OWNER' }]} activeTenantId="tenant-a">
            <a href="/jury/settings">조직 관리</a>
          </OrgMenu>
          <UserMenu userLabel="확인용" role="OWNER" roleLabel="소유자" />
        </div>
      </header>
      <main>
        <div className={styles.dashboardFrame}>
          <ImprovementCycle view={view} />
          <ServiceLinksView
            connectionId="conn-github"
            serviceId="svc-local"
            canonicalUrl="https://shop.example.test"
            github={{ id: 'conn-github', displayName: 'local-shop', status: 'CONNECTED' }}
            screen={screenOn ? { id: 'conn-screen', displayName: 'shop-screen', status: 'CONNECTED', accessUrl: 'https://shop.example.test/app' } : null}
            screenAccount={screenOn ? 'registered' : 'missing'}
            canWrite
            canDelete
            accountForm={screenOn ? (
              <ReadOnlyAccountCredentialForm
                connectionId="conn-screen"
                enabled
                mode="stepper"
                classes={{
                  field: styles.field,
                  help: styles.fieldHelp,
                  required: styles.requiredMark,
                  optional: styles.optionalMark,
                  step: styles.stepCard,
                  steps: styles.stepList,
                  badge: badgeClass('info'),
                  button: buttonClass('secondary'),
                  notice: styles.notice,
                  pill: styles.stepPill,
                  pillDone: styles.stepPillDone,
                  pillCurrent: styles.stepPillCurrent,
                  pillLocked: styles.stepPillLocked,
                  success: styles.successNotice,
                  primary: buttonClass('primary'),
                  big: styles.jbLg,
                  summary: styles.stepSummary,
                }}
              />
            ) : null}
          />
        </div>
      </main>
    </div>
  );
}
