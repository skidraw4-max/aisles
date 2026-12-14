import { readListQuery } from '@/lib/jury-product/list-paging';
import { activityLabels } from '@/lib/jury-product/product-shell';
import { AuditBody, JuryChrome } from '../ui';
import { loadJuryShell, loadUsernames } from '../load';

export default async function JuryAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[]; q?: string | string[]; filter?: string | string[]; page?: string | string[]; from?: string | string[]; to?: string | string[] }>;
}) {
  const params = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';
  const from = /^\d{4}-\d{2}-\d{2}$/.test(one(params.from)) ? one(params.from) : '';
  const to = /^\d{4}-\d{2}-\d{2}$/.test(one(params.to)) ? one(params.to) : '';
  const { actor, view, notice } = await loadJuryShell(searchParams);
  const query = readListQuery(params);
  return (
    <JuryChrome actor={actor} notice={notice}>
      {view ? <AuditBody view={view} query={query} from={from} to={to} labels={activityLabels(view, await loadUsernames(view.audit.map((event) => event.actor)))} /> : null}
    </JuryChrome>
  );
}
