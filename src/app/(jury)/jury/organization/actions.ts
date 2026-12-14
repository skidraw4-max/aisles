'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { ensurePrismaUser } from '@/lib/ensure-user';
import { activeOrganizationCookie } from '@/lib/jury-product/active-organization';
import { juryEmailVerification } from '@/lib/jury-product/jury-email-gate';
import { isJuryStoreUnavailable, createOwnedOrganization, listMembershipsForUser } from '@/lib/jury-product/jury-db';
import { normalizeOrganizationName, organizationCreationMessage } from '@/lib/jury-product/organization-creation';
import {
  logOrganizationCreateFailure,
  organizationCreateDecisionDiagnostic,
  organizationCreateErrorDiagnostic,
  type OrganizationCreateStage,
} from '@/lib/jury-product/organization-create-diagnostic';
import { planOrganizationSwitch } from '@/lib/jury-product/organization-switch';
import { decideSignupGate } from '@/lib/jury-product/signup-gate';
import { resolveSignupGate } from '@/lib/jury-product/signup-gate-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

async function readSignupDecision(userId: string): Promise<'approved' | 'held'> {
  try {
    const decision = decideSignupGate(await resolveSignupGate(userId));
    return decision.kind === 'approved' ? 'approved' : 'held';
  } catch (error) {
    if (isJuryStoreUnavailable(error)) return 'approved';
    throw error;
  }
}

export async function createJuryOrganization(formData: FormData): Promise<{ ok: true } | { ok: false; message: string }> {
  const name = normalizeOrganizationName(String(formData.get('organizationName') ?? formData.get('tenantName') ?? ''));
  if (!name.ok) return { ok: false, message: organizationCreationMessage(name.reason) };
  let stage: OrganizationCreateStage = 'auth';
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id || juryEmailVerification(user) === 'unauthenticated') {
      return { ok: false, message: organizationCreationMessage('UNAUTHENTICATED') };
    }
    if (juryEmailVerification(user) !== 'verified') {
      return { ok: false, message: organizationCreationMessage('EMAIL_UNVERIFIED') };
    }
    stage = 'ensure_user';
    await ensurePrismaUser(user);
    const signup = await readSignupDecision(user.id);
    if (signup !== 'approved') {
      return { ok: false, message: '가입 승인이 끝나기 전에는 조직을 만들 수 없어요.' };
    }
    stage = 'create_org';
    const decision = await createOwnedOrganization({ userId: user.id, tenantName: name.name });
    if (!decision.ok || decision.kind !== 'CREATE_TENANT') {
      logOrganizationCreateFailure(organizationCreateDecisionDiagnostic(decision.ok ? null : decision.reason));
      return { ok: false, message: organizationCreationMessage('FAILED') };
    }
    stage = 'cookie';
    const cookie = activeOrganizationCookie(decision.tenantId);
    const store = await cookies();
    store.set(cookie.name, cookie.value, cookie.options);
    return { ok: true };
  } catch (error) {
    logOrganizationCreateFailure(organizationCreateErrorDiagnostic(stage, error));
    return { ok: false, message: organizationCreationMessage('FAILED') };
  }
}

export async function switchJuryOrganization(formData: FormData): Promise<void> {
  const requested = String(formData.get('tenantId') ?? '');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.id || juryEmailVerification(user) !== 'verified') redirect(juryHref('/login'));
  if (await readSignupDecision(user.id) !== 'approved') redirect(juryHref('/access'));
  try {
    const memberships = await listMembershipsForUser(user.id);
    const plan = planOrganizationSwitch({ userId: user.id, memberships, tenantId: requested });
    if (plan.ok) {
      const cookie = activeOrganizationCookie(plan.tenantId);
      const store = await cookies();
      store.set(cookie.name, cookie.value, cookie.options);
    }
  } catch (error) {
    if (!isJuryStoreUnavailable(error)) throw error;
  }
  revalidatePath('/jury', 'layout');
  redirect(juryHref('/'));
}
