import { isJuryStoreUnavailable } from '@/lib/jury-product/jury-db';
import { loadReviewConsole, restrictReviewConsoleScreen } from '@/lib/jury-product/review-console';
import { reviewServiceLabel } from '@/lib/jury-product/review-report';
import { externalFeatureDenial } from '@/lib/jury-product/service-feature-authorization';
import { guardReviewFeature } from '@/lib/jury-product/service-feature-guard';
import type { JuryActor } from '@/lib/jury-product/access';
import { getJuryActor } from '@/lib/jury-product/session';
import { JuryChrome } from '../../../ui';
import { ReviewReportBody } from '../../../review-report-ui';

async function reportContext(actor: JuryActor, evidenceId: string | null): Promise<{ serviceName: string | null; purpose: string | null }> {
  if (!actor.ok || !evidenceId) return { serviceName: null, purpose: null };
  const { prisma } = await import('@/lib/prisma');
  const row = await prisma.juryEvidence.findFirst({
    where: { id: evidenceId, tenantId: actor.tenantId },
    select: {
      purpose: true,
      connection: { select: { tenantId: true, displayName: true } },
    },
  });
  if (!row) return { serviceName: null, purpose: null };
  return {
    serviceName: reviewServiceLabel(row.connection, actor.tenantId),
    purpose: row.purpose.trim() || null,
  };
}

export default async function JuryReviewReportPage({
  params,
}: {
  params: Promise<{ reviewId: string }>;
}) {
  const { reviewId } = await params;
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
    const context = screen ? await reportContext(actor, screen.evidenceId) : null;
    return (
      <JuryChrome actor={actor}>
        {screen && context ? (
          <ReviewReportBody screen={screen} serviceName={context.serviceName} purpose={context.purpose} />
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
