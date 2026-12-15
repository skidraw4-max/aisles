'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { isJuryStoreUnavailable } from '@/lib/jury-product/jury-db';
import { juryHref } from '@/lib/jury-product/jury-url';
import { planSignupDecision } from '@/lib/jury-product/signup-gate';
import { applySignupDecision } from '@/lib/jury-product/signup-gate-store';
import { getJuryEntry } from '@/lib/jury-product/session';
import { readJurySessionEmail } from '../load';

function resultHref(code: string): string {
  return juryHref('/signups', { result: code });
}

export async function decideJurySignup(formData: FormData): Promise<void> {
  const operator = await requireJuryOperator();
  if (operator.ok) redirect(juryHref('/admin/signups'));
  const email = await readJurySessionEmail();
  const raw = String(formData.get('decision') ?? '');
  const action = raw === 'approve' || raw === 'reject' ? raw : null;
  if (!action) redirect(resultHref('invalid'));
  const planned = planSignupDecision({
    adminEmail: email,
    action,
    reason: String(formData.get('reason') ?? ''),
    operator: false,
  });
  if (!planned.ok) redirect(resultHref(planned.reason));
  const entry = await getJuryEntry();
  if (!entry.ok) redirect(juryHref('/login'));
  const userId = String(formData.get('userId') ?? '').trim();
  if (!/^[A-Za-z0-9-]{1,80}$/.test(userId)) redirect(resultHref('invalid'));
  if (userId === entry.userId) redirect(resultHref('self'));
  try {
    await applySignupDecision({
      userId,
      status: planned.status,
      rejectionReason: planned.rejectionReason,
      decidedByUserId: entry.userId,
    });
  } catch (error) {
    if (isJuryStoreUnavailable(error)) redirect(resultHref('unavailable'));
    redirect(resultHref('missing'));
  }
  revalidatePath('/jury', 'layout');
  redirect(resultHref('saved'));
}
