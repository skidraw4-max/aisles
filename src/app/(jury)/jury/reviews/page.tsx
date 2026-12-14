import { readReviewListSelection } from '@/lib/jury-product/review-list-filter';
import { JuryChrome, ReviewsBody } from '../ui';
import { loadJuryShell } from '../load';

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export default async function JuryReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[]; filter?: string | string[]; service?: string | string[]; period?: string | string[] }>;
}) {
  const params = await searchParams;
  const selection = readReviewListSelection({
    filter: one(params.filter),
    service: one(params.service),
    period: one(params.period),
  });
  const { actor, view, notice } = await loadJuryShell(searchParams, { attempts: true });
  return (
    <JuryChrome actor={actor} notice={notice}>
      {view ? <ReviewsBody view={view} filter={selection.attention ? 'attention' : ''} service={selection.serviceId} period={selection.period} /> : null}
    </JuryChrome>
  );
}
