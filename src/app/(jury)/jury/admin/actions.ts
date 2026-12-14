'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import {
  applyOperatorSignup,
  createAdminDeposit,
  saveAdminAllowance,
  saveAdminPass,
  settleAdminDeposit,
} from '@/lib/jury-product/admin-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import { planSignupDecision } from '@/lib/jury-product/signup-gate';

function back(path: '/admin' | '/admin/signups' | '/admin/organizations' | '/admin/deposits' | '/admin/passes', code: string, tenant?: string): never {
  redirect(juryHref(path, { result: code, tenant }));
}

function whole(formData: FormData, name: string): number {
  const raw = String(formData.get(name) ?? '').trim();
  if (!/^-?\d+$/.test(raw)) return Number.NaN;
  return Number(raw);
}

function kstStart(start: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  const startsAt = new Date(`${start}T00:00:00+09:00`).toISOString();
  return Number.isFinite(Date.parse(startsAt)) ? startsAt : null;
}

async function operator() {
  const gate = await requireJuryOperator();
  if (!gate.ok) redirect(juryHref(gate.reason === 'unauthenticated' ? '/login' : '/admin'));
  return gate.userId;
}

export async function decideAdminSignup(formData: FormData): Promise<void> {
  const actorUserId = await operator();
  const raw = String(formData.get('decision') ?? '');
  const action = raw === 'approve' || raw === 'reject' ? raw : null;
  if (!action) back('/admin/signups', 'invalid');
  const planned = planSignupDecision({ adminEmail: null, action, reason: String(formData.get('reason') ?? ''), operator: true });
  if (!planned.ok) back('/admin/signups', planned.reason);
  const userId = String(formData.get('userId') ?? '').trim();
  if (!/^[A-Za-z0-9-]{1,80}$/.test(userId)) back('/admin/signups', 'invalid');
  if (userId === actorUserId) back('/admin/signups', 'self');
  const result = await applyOperatorSignup({
    actorUserId,
    userId,
    status: planned.status,
    rejectionReason: planned.rejectionReason,
  });
  revalidatePath('/jury', 'layout');
  back('/admin/signups', result);
}

export async function createDeposit(formData: FormData): Promise<void> {
  const actorUserId = await operator();
  const startsAt = kstStart(String(formData.get('startsAt') ?? ''));
  if (!startsAt) back('/admin/deposits', 'invalid');
  const result = await createAdminDeposit(actorUserId, {
    tenantId: String(formData.get('tenantId') ?? ''),
    amountKrw: whole(formData, 'amountKrw'),
    orgCode: String(formData.get('orgCode') ?? ''),
    depositorName: String(formData.get('depositorName') ?? ''),
    reviewQuota: whole(formData, 'reviewQuota'),
    startsAt,
  });
  revalidatePath('/jury/admin', 'layout');
  back('/admin/deposits', result);
}

export async function settleDeposit(formData: FormData): Promise<void> {
  const actorUserId = await operator();
  const raw = String(formData.get('decision') ?? '');
  const action = raw === 'confirm' || raw === 'mismatch' || raw === 'cancel' ? raw : null;
  if (!action) back('/admin/deposits', 'invalid');
  const result = await settleAdminDeposit(actorUserId, String(formData.get('depositId') ?? ''), action);
  revalidatePath('/jury/admin', 'layout');
  back('/admin/deposits', result);
}

export async function savePass(formData: FormData): Promise<void> {
  const actorUserId = await operator();
  const startsAt = kstStart(String(formData.get('startsAt') ?? ''));
  if (!startsAt) back('/admin/passes', 'invalid');
  const statusRaw = String(formData.get('status') ?? '');
  const status = statusRaw === 'ACTIVE' || statusRaw === 'EXPIRED' || statusRaw === 'REVOKED' ? statusRaw : null;
  if (!status) back('/admin/passes', 'invalid');
  const result = await saveAdminPass(actorUserId, {
    passId: String(formData.get('passId') ?? '').trim(),
    tenantId: String(formData.get('tenantId') ?? ''),
    status,
    quota: whole(formData, 'quota'),
    used: whole(formData, 'used'),
    startsAt,
  });
  revalidatePath('/jury/admin', 'layout');
  back('/admin/passes', result);
}

export async function saveAllowance(formData: FormData): Promise<void> {
  const actorUserId = await operator();
  const tenantId = String(formData.get('tenantId') ?? '');
  const result = await saveAdminAllowance(actorUserId, tenantId, whole(formData, 'quota'));
  revalidatePath('/jury/admin', 'layout');
  back('/admin/organizations', result, /^[A-Za-z0-9_-]{1,80}$/.test(tenantId) ? tenantId : undefined);
}
