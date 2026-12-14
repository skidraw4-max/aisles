'use server';

import { redirect } from 'next/navigation';
import { juryHref } from '@/lib/jury-product/jury-url';
import { parseCreditChoice } from '@/lib/jury-product/review-credit';
import { createTenantDeposit } from '@/lib/jury-product/review-credit-store';
import { getJuryActor } from '@/lib/jury-product/session';

export async function requestReviewDeposit(formData: FormData): Promise<void> {
  const actor = await getJuryActor();
  if (!actor.ok) redirect(juryHref('/billing', { result: 'forbidden' }));
  if (actor.role !== 'OWNER' && actor.role !== 'ADMIN') redirect(juryHref('/billing', { result: 'forbidden' }));
  if (formData.get('serviceStart') !== 'yes') redirect(juryHref('/billing', { result: 'consent' }));
  const choice = parseCreditChoice(String(formData.get('choice') ?? ''));
  if (!choice) redirect(juryHref('/billing', { result: 'invalid' }));
  const result = await createTenantDeposit({
    tenantId: actor.tenantId,
    kind: choice.kind,
    planId: choice.planId,
    depositorName: String(formData.get('depositorName') ?? ''),
    now: new Date(),
  });
  redirect(juryHref('/billing', { result }));
}
