'use server';

import { redirect } from 'next/navigation';
import { juryHref } from '@/lib/jury-product/jury-url';
import { saveDomainChoice } from '@/lib/jury-product/domain-persona-store';
import { getJuryActor } from '@/lib/jury-product/session';

export async function saveDomainPersona(formData: FormData): Promise<void> {
  const actor = await getJuryActor();
  const scope = formData.get('scope') === 'connection' ? 'connection' : 'tenant';
  const connectionId = String(formData.get('connectionId') ?? '');
  const back = scope === 'connection' && connectionId
    ? juryHref(`/services/${connectionId}`)
    : juryHref('/settings');
  if (!actor.ok) redirect(juryHref('/settings', { result: 'forbidden' }));
  if (actor.role !== 'OWNER' && actor.role !== 'ADMIN') redirect(`${back}?result=forbidden`);
  const result = await saveDomainChoice({
    tenantId: actor.tenantId,
    connectionId: connectionId || undefined,
    scope,
    choice: String(formData.get('choice') ?? ''),
  });
  redirect(`${back}${back.includes('?') ? '&' : '?'}result=${result}`);
}
