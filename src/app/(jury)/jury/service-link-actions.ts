'use server';
/** Add or remove a connection under a JuryService. Tenant comes from the session. */
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { juryHref } from '@/lib/jury-product/jury-url';
import { getJuryActor } from '@/lib/jury-product/session';

function fail(connectionId: string, reason: string): never {
  redirect(juryHref(`/services/${connectionId}`, { tab: 'connect', result: reason }));
}

export async function addScreenConnectionAction(formData: FormData): Promise<void> {
  const currentId = String(formData.get('connectionId') ?? '');
  const { addScreenConnection } = await import('@/lib/jury-product/service-link-store');
  const result = await addScreenConnection({
    actor: await getJuryActor(),
    serviceId: String(formData.get('serviceId') ?? ''),
    accessUrl: String(formData.get('accessUrl') ?? ''),
    canonicalUrl: String(formData.get('canonicalUrl') ?? ''),
    clientTenantId: null,
  });
  if (!result.ok) fail(currentId, result.reason);
  revalidatePath('/jury/services');
  redirect(juryHref(`/services/${result.connectionId}`, { tab: 'connect' }));
}

export async function deleteServiceGroupAction(formData: FormData): Promise<void> {
  const currentId = String(formData.get('connectionId') ?? '');
  const { deleteServiceConnection, createPrismaConnectionDeleteStore } = await import('@/lib/jury-product/services/connection-delete/delete');
  const { deleteServiceGroup } = await import('@/lib/jury-product/service-link-store');
  let sink = null;
  try {
    sink = await (await import('@/lib/jury-product/services/screen-audit/screenshot-store')).createSupabaseScreenshotSink();
  } catch {
    sink = null;
  }
  const actor = await getJuryActor();
  const store = await createPrismaConnectionDeleteStore();
  const result = await deleteServiceGroup({
    actor,
    serviceId: String(formData.get('serviceId') ?? ''),
    confirmName: String(formData.get('confirmName') ?? ''),
    clientTenantId: null,
    deleteOne: (connectionId, confirmName) => deleteServiceConnection({
      actor,
      connectionId,
      confirmName,
      clientTenantId: null,
      store,
      sink,
    }),
  });
  revalidatePath('/jury/services');
  if (!result.ok) {
    const remaining = result.remaining.join(',');
    redirect(juryHref(`/services/${currentId}`, { tab: 'connect', result: result.reason, remaining }));
  }
  redirect(juryHref('/services'));
}
