import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { JuryEmailNotice } from '@/components/jury/JuryEmailNotice';
import { juryHref, juryLoginHref } from '@/lib/jury-product/jury-url';
import { loadServiceOperation } from '@/lib/jury-product/service-operations';
import { providerViewsFor } from '@/lib/jury-product/services/provider-boundary';
import { getJuryEntry, redirectIfSignupHeld } from '@/lib/jury-product/session';
import { loadQualityTrend } from '@/lib/jury-product/quality-trend';
import { GithubRefreshStatus } from '../../github-refresh-status';
import { ServiceDetailBody } from '../../service-onboarding-ui';
import { QualityTrendPanel, ServiceNextActionPanel, ServiceOperationDetail, ServiceOperationState, ServiceSummaryHeader } from '../../service-operations-ui';
import { parseServiceTab, serviceTabBadges, serviceTabHref, ServiceTabNav } from '../../service-detail-tabs';
import { ServiceTabMemory } from '../../service-tab-memory';
import { JuryChrome } from '../../ui';
import { ReadonlyAccountSection, readonlyObservationNeeded } from '../../readonly-account-section';
import { canShowWrite } from '../../ui';
import { guardServiceFeature } from '@/lib/jury-product/service-feature-guard';
import { loadTenantReviewCredit } from '@/lib/jury-product/review-credit-store';
import { loadDomainChoice } from '@/lib/jury-product/domain-persona-store';
import { serviceFocusHref, serviceNoticeFix } from '@/lib/jury-product/service-focus';
import { DomainPersonaForm } from '../../domain-persona-form';
import { ScreenAuditSection } from '../../screen-audit-section';
import { FocusHash } from '../../focus-hash';
import { connectionForKind } from '@/lib/jury-product/service-link';
import { ServiceLinksPanel } from '../../service-links-panel';
import { Ga4ViewerSection, OwnershipSection } from '../../phase1-sections';
import { SiteContextSection } from '../../site-context-section';
import { loadJuryShell, readJurySessionEmail } from '../../load';
import styles from '../../jury.module.css';

/**
 * READ_ONLY_ACCOUNT observation runs a headless browser from this page's server action (I-044),
 * and the connected-service review (LLM, up to 240s budget) runs here too. I-048: a page-level
 * value overrides the layout's 300s, so it must not be lower than the layout.
 */
export const maxDuration = 300;

export default async function ServiceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ connectionId: string }>;
  searchParams: Promise<{ result?: string | string[]; tab?: string | string[] }>;
}) {
  const { connectionId } = await params;
  const query = await searchParams;
  const entry = await getJuryEntry();
  redirectIfSignupHeld(entry);
  if (!entry.ok && entry.reason === 'EMAIL_UNVERIFIED') {
    return <JuryEmailNotice email={await readJurySessionEmail()} />;
  }
  if (!entry.ok && entry.reason === 'UNAUTHENTICATED') redirect(juryLoginHref(`/jury/services/${connectionId}`));
  if (!entry.ok && entry.reason === 'NO_MEMBERSHIP') redirect(juryHref('/organization/create'));
  const { actor, view, notice, screenFollow = {} } = await loadJuryShell(Promise.resolve({ result: query.result }));
  const providers = actor.ok && view ? providerViewsFor({
    actorTenantId: actor.tenantId,
    connections: view.connections,
    discoveryConnectionIds: view.discoveries.map((row) => row.connectionId),
    evidenceConnectionIds: view.evidence.map((row) => row.connectionId),
  }) : {};
  const operation = await loadServiceOperation(actor, connectionId, {
    tenantId: null,
    organizationId: null,
    actingUserId: null,
    actorRole: null,
    permission: null,
  });
  // I-051: summary header always visible; the rest is split into ?tab= areas (개요 default).
  const tab = parseServiceTab(query.tab);
  const trend = operation.ok && tab === 'overview' ? await loadQualityTrend(actor, connectionId) : null;
  if (!operation.ok) {
    return (
      <JuryChrome actor={actor} notice={notice}>
        <ServiceOperationState reason={operation.reason} />
      </JuryChrome>
    );
  }
  const ready = actor.ok && view;
  const tenantId = actor.ok ? actor.tenantId : '';
  const connections = ready ? view.connections : [];
  const current = connections.find((row) => row.id === connectionId && row.tenantId === tenantId);
  const siblings = current?.serviceId
    ? connections.filter((row) => row.tenantId === tenantId && row.serviceId === current.serviceId)
    : current ? [current] : [];
  const screenTarget = connectionForKind(siblings, 'SCREEN');
  const follow = screenTarget ? screenFollow[screenTarget.id] ?? null : null;
  const accessMethod = current?.accessMethod;
  // I-054: header 다음 할 일 points at 관찰 실행 until one read-only observation succeeds.
  const observationNeeded = ready ? await readonlyObservationNeeded({ tenantId: actor.tenantId, connectionId, accessMethod }) : false;
  const screenObserved = ready && screenTarget
    ? !(await readonlyObservationNeeded({ tenantId: actor.tenantId, connectionId: screenTarget.id, accessMethod: screenTarget.accessMethod }))
    : undefined;
  let canonicalUrl = '';
  if (ready && current?.serviceId) {
    try {
      const { prisma } = await import('@/lib/prisma');
      const service = await prisma.juryService.findFirst({
        where: { id: current.serviceId, tenantId },
        select: { canonicalUrl: true },
      });
      canonicalUrl = service?.canonicalUrl ?? '';
    } catch {
      canonicalUrl = '';
    }
  }
  // I-099: 위원 심사 button needs 근거 수집 (connection.write) + 심사 (review.start) and the review.execute grant.
  const screenConnectionId = screenTarget?.id ?? connectionId;
  const noticeLink = serviceNoticeFix(typeof query.result === 'string' ? query.result : '', screenTarget?.id ?? null);
  const screenFocus = serviceFocusHref(connectionId, 'screen');
  const observeFocus = serviceFocusHref(screenConnectionId, 'observe');
  const domain = ready && tab === 'overview' ? await loadDomainChoice(actor.tenantId, connectionId) : null;
  const canJuryReview =
    ready && tab === 'screen' && screenTarget && canShowWrite(actor, 'connection.write') && canShowWrite(actor, 'review.start')
      ? (await guardServiceFeature({ actor, feature: 'review.execute', connectionId: screenConnectionId, clientTenantId: null }).catch(() => ({ ok: false as const }))).ok
      : false;
  return (
    <JuryChrome actor={actor} notice={notice} noticeLink={noticeLink}>
      <Suspense fallback={null}><FocusHash /></Suspense>
      <ServiceSummaryHeader model={operation.model} observationNeeded={observationNeeded} canonicalUrl={canonicalUrl} />
      {ready ? (
        <ServiceLinksPanel
          tenantId={actor.tenantId}
          connectionId={connectionId}
          connections={connections}
          canWrite={canShowWrite(actor, 'connection.write')}
          canDelete={actor.role === 'OWNER' || actor.role === 'ADMIN'}
          canonicalUrl={canonicalUrl}
          screenFollow={follow}
        />
      ) : null}
      {/* I-070: tabs in their own sticky bar under the name/status row; badges use already-loaded data only. */}
      <ServiceTabNav
        connectionId={connectionId}
        active={tab}
        badges={serviceTabBadges(operation.model, observationNeeded, Boolean(follow), screenTarget ? screenObserved : undefined)}
        hidden={[]}
      />
      {tab === 'overview' && domain ? (
        <DomainPersonaForm
          scope="connection"
          canManage={actor.ok && (actor.role === 'OWNER' || actor.role === 'ADMIN')}
          result={typeof query.result === 'string' ? query.result : ''}
          ready={domain.ready}
          tenantPersonaId={domain.ready ? domain.tenantPersonaId : null}
          connectionId={connectionId}
          connectionMode={domain.ready ? domain.connectionMode : 'INHERIT'}
          connectionPersonaId={domain.ready ? domain.connectionPersonaId : null}
          resolved={domain.ready ? domain.resolved : null}
        />
      ) : null}
      {tab === 'overview' ? <ServiceNextActionPanel model={operation.model} observationNeeded={observationNeeded} screenFollow={follow} screenHref={screenFocus} observeHref={observeFocus} suppressed={Boolean(follow)} /> : null}
      <ServiceTabMemory connectionId={connectionId} tab={tab} />
      {/* I-052: 관찰 결과 tab shows the latest observation first, then the evidence built from it. */}
      {ready && tab === 'results' ? (
        <ReadonlyAccountSection tenantId={actor.tenantId} connectionId={screenTarget?.id ?? connectionId} accessMethod={screenTarget?.accessMethod ?? accessMethod} view="result" emptyHref={screenTarget ? serviceTabHref(connectionId, 'screen') : undefined} />
      ) : null}
      {/* I-070: 화면 심사 has no summary part, so skip the empty card there. */}
      {tab !== 'screen' ? <ServiceOperationDetail model={operation.model} provider={providers[connectionId] ?? null} section={tab} omitResults={Boolean(screenTarget)} screenFollow={follow} screenHref={screenFocus} /> : null}
      {tab === 'overview' && trend?.visible ? <QualityTrendPanel trend={trend} /> : null}
      {ready && tab !== 'review' && tab !== 'history' && tab !== 'screen' ? <ServiceDetailBody actor={actor} view={view} connectionId={connectionId} section={tab} /> : null}
      {ready && tab === 'connect' ? (
        <ReadonlyAccountSection tenantId={actor.tenantId} connectionId={connectionId} accessMethod={accessMethod} view="form" anchors />
      ) : null}
      {/* I-072~I-075: render nothing unless the ownership / GA4 viewer flags are on. */}
      {ready && tab === 'connect' ? <OwnershipSection tenantId={actor.tenantId} connectionId={connectionId} accessMethod={accessMethod} /> : null}
      {ready && tab === 'connect' ? <Ga4ViewerSection connectionId={connectionId} accessMethod={accessMethod} /> : null}
      {ready && tab === 'connect' ? <SiteContextSection tenantId={actor.tenantId} connectionId={connectionId} canWrite={canShowWrite(actor, 'connection.write')} deleted={connections.find((row) => row.id === connectionId && row.tenantId === actor.tenantId)?.status === 'DISCONNECTED'} /> : null}
      {/* I-063: 화면 심사 (screen audit) tab. */}
      {ready && tab === 'screen' && screenTarget ? <ScreenAuditSection tenantId={actor.tenantId} connectionId={screenTarget.id} accessMethod={screenTarget.accessMethod} canJuryReview={canJuryReview} juryReviewBlocked={(await loadTenantReviewCredit(actor.tenantId)).available === 0} /> : null}
      {ready && tab === 'screen' && !screenTarget ? <section className={styles.panel}><p>화면 심사를 하려면 화면 접근 연결을 추가해 주세요. 기존 GitHub 연결은 그대로 둡니다.</p></section> : null}
      {tab === 'overview' ? <GithubRefreshStatus connectionId={connectionId} /> : null}
    </JuryChrome>
  );
}
