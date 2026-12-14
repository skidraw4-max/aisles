import { redirect } from 'next/navigation';
import { JuryEmailNotice } from '@/components/jury/JuryEmailNotice';
import { JuryLanding } from '@/components/jury/JuryLanding';
import { juryEntrySurface } from '@/components/jury/entry';
import { juryHref } from '@/lib/jury-product/jury-url';
import { activityLabels } from '@/lib/jury-product/product-shell';
import { JuryChrome, DashboardBody } from './ui';
import { ReviewCreditNotice } from './review-credit-notice';
import { loadJuryShell, loadUsernames, readJurySessionEmail } from './load';

export default async function JuryDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[] }>;
}) {
  const { actor, view, notice } = await loadJuryShell(searchParams);
  if (notice === 'EMAIL_UNVERIFIED') {
    return <JuryEmailNotice email={await readJurySessionEmail()} />;
  }
  if (!actor.ok && actor.reason === 'NO_MEMBERSHIP') redirect(juryHref('/organization/create'));
  if (juryEntrySurface(actor) === 'landing') {
    return <JuryLanding />;
  }
  return (
    <JuryChrome actor={actor} notice={notice}>
      {actor.ok && view ? <ReviewCreditNotice tenantId={actor.tenantId} /> : null}
      {view ? <DashboardBody view={view} labels={activityLabels(view, await loadUsernames(view.audit.map((event) => event.actor)))} /> : null}
    </JuryChrome>
  );
}
