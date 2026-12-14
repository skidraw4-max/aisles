import { readListQuery } from '@/lib/jury-product/list-paging';
import { EvidenceBody, JuryChrome } from '../ui';
import { loadJuryShell } from '../load';
import { ScreenAuditLead } from '../screen-audit-lead';
import { ReviewCreditNotice } from '../review-credit-notice';

export default async function JuryEvidencePage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[]; q?: string | string[]; filter?: string | string[]; page?: string | string[] }>;
}) {
  const { actor, view, notice, screenFollow = {} } = await loadJuryShell(searchParams, { attempts: true });
  const query = readListQuery(await searchParams);
  return (
    <JuryChrome actor={actor} notice={notice}>
      {actor.ok && view ? <ReviewCreditNotice tenantId={actor.tenantId} /> : null}
      {view ? <ScreenAuditLead connections={view.connections} follow={screenFollow} /> : null}
      {view ? <EvidenceBody actor={actor} view={view} query={query} /> : null}
    </JuryChrome>
  );
}
