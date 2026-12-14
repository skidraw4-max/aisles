import { isJuryStoreUnavailable } from '@/lib/jury-product/jury-db';
import { loadReviewConsole, restrictReviewConsoleScreen, reviewConsoleSections } from '@/lib/jury-product/review-console';
import { loadReviewComparison } from '@/lib/jury-product/review-comparison-db';
import { externalFeatureDenial } from '@/lib/jury-product/service-feature-authorization';
import { guardReviewFeature } from '@/lib/jury-product/service-feature-guard';
import { getJuryActor } from '@/lib/jury-product/session';
import { AUDIT_JURY_REUSED_NOTICE } from '@/lib/jury-product/services/screen-audit/audit-jury-ui';
import styles from '../../jury.module.css';
import { FollowingReReviewBody, HumanChangeGateBody, HumanReReviewBody, JuryChrome, ReReviewAgentHandoffBody, ReReviewNextImprovementBody, ReReviewAgentRunBody, ReReviewChangeGateBody, ReviewDetailBody, LaterAgentRunBody, LaterChangeGateBody, LaterImprovementApprovalBody, LaterImprovementBody, LaterImprovementHandoffBody, LaterReReviewBody, SecondChangeGateBody, SecondImprovementApprovalBody, SecondImprovementBody, SecondImprovementHandoffBody, SecondReReviewBody } from '../../ui';
import { PreviousResultComparison, ResultFixedSummary, ReviewEvidenceTab, ReviewHistoryHint, ReviewHistoryIntro, ReviewMembersTab, ReviewResultAside, ReviewTabs, reviewTabFrom } from '../../review-tabs-ui';

export default async function JuryReviewDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ reviewId: string }>;
  searchParams: Promise<{ human?: string | string[]; tab?: string | string[]; reused?: string | string[] }>;
}) {
  const { reviewId } = await params;
  const query = await searchParams;
  const noted = query.human === 'NOTED';
  const reused = query.reused === '1';
  const tab = reviewTabFrom(query.tab);
  const actor = await getJuryActor();
  if (!actor.ok) {
    return (
      <JuryChrome actor={actor}>
        {null}
      </JuryChrome>
    );
  }
  try {
    const access = await guardReviewFeature(actor, reviewId, 'review.read');
    const loaded = access.ok ? await loadReviewConsole(actor, reviewId) : { ok: false as const, reason: 'NOT_FOUND' as const };
    const [improvementAccess, agentAccess] = loaded.ok
      ? await Promise.all([
          guardReviewFeature(actor, reviewId, 'improvement.read'),
          guardReviewFeature(actor, reviewId, 'agent.execute'),
        ])
      : [null, null];
    const blocks = { improvement: improvementAccess?.ok === true, agent: agentAccess?.ok === true };
    const screen = loaded.ok ? restrictReviewConsoleScreen(loaded.screen, blocks) : null;
    const show = screen ? reviewConsoleSections(screen, blocks) : null;
    const comparison = screen && tab === 'history' ? await loadReviewComparison(actor, screen.reviewId) : null;
    return (
      <JuryChrome actor={actor}>
        {screen && show ? (
          <div className={styles.reviewDetailLayout}>
            <div className={styles.reviewDetailMain}>
            {reused ? <p role="status" data-testid="audit-jury-reused">{AUDIT_JURY_REUSED_NOTICE}</p> : null}
            <ResultFixedSummary screen={screen} />
            <ReviewTabs reviewId={screen.reviewId} active={tab} />
            {tab === 'summary' ? <ReviewDetailBody screen={screen} noted={noted} /> : null}
            {tab === 'summary' ? <ReviewHistoryHint reviewId={screen.reviewId} hasHistory={Object.values(show).some(Boolean)} /> : null}
            {tab === 'members' ? <ReviewMembersTab screen={screen} /> : null}
            {tab === 'evidence' ? <ReviewEvidenceTab screen={screen} /> : null}
            {tab === 'history' ? <PreviousResultComparison comparison={comparison} /> : null}
            {tab === 'history' ? <ReviewHistoryIntro hasHistory={Object.values(show).some(Boolean)} /> : null}
            {tab === 'history' ? (
          <>
            {show.HumanChangeGate ? <HumanChangeGateBody screen={screen} /> : null}
            {show.HumanReReview ? <HumanReReviewBody screen={screen} /> : null}
            {show.ReReviewNextImprovement ? <ReReviewNextImprovementBody screen={screen} /> : null}
            {show.ReReviewAgentHandoff ? <ReReviewAgentHandoffBody screen={screen} /> : null}
            {show.ReReviewAgentRun ? <ReReviewAgentRunBody screen={screen} /> : null}
            {show.ReReviewChangeGate ? <ReReviewChangeGateBody screen={screen} /> : null}
            {show.SecondReReview ? <SecondReReviewBody screen={screen} /> : null}
            {show.SecondImprovement ? <SecondImprovementBody screen={screen} /> : null}
            {show.SecondImprovementApproval ? <SecondImprovementApprovalBody screen={screen} /> : null}
            {show.SecondImprovementHandoff ? <SecondImprovementHandoffBody screen={screen} /> : null}
            {show.SecondChangeGate ? <SecondChangeGateBody screen={screen} /> : null}
            {show.LaterReReview ? <LaterReReviewBody screen={screen} /> : null}
            {show.LaterImprovement ? <LaterImprovementBody screen={screen} /> : null}
            {show.LaterImprovementApproval ? <LaterImprovementApprovalBody screen={screen} /> : null}
            {show.LaterImprovementHandoff ? <LaterImprovementHandoffBody screen={screen} /> : null}
            {show.LaterAgentRun ? <LaterAgentRunBody screen={screen} /> : null}
            {show.LaterChangeGate ? <LaterChangeGateBody screen={screen} /> : null}
            {show.FollowingReReview ? <FollowingReReviewBody screen={screen} /> : null}
          </>
            ) : null}
            </div>
            <ReviewResultAside screen={screen} />
          </div>
        ) : (
          <p>{!access.ok && externalFeatureDenial(access) === 'FORBIDDEN' ? '이 화면을 볼 권한이 없어요.' : '현재 조직에서 이 심사를 찾을 수 없어요.'}</p>
        )}
      </JuryChrome>
    );
  } catch (error) {
    if (isJuryStoreUnavailable(error)) {
      return (
        <JuryChrome actor={{ ok: false, reason: 'STORE_UNAVAILABLE' }}>
          {null}
        </JuryChrome>
      );
    }
    throw error;
  }
}
