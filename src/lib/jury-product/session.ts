import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ensurePrismaUser } from '@/lib/ensure-user';
import { createClient } from '@/lib/supabase/server';
import { JURY_ACTIVE_ORG_COOKIE } from './active-organization';
import { resolveJuryActor, type JuryActor } from './access';
import { juryEmailVerification } from './jury-email-gate';
import { isJuryStoreUnavailable, listMembershipsForUser } from './jury-db';
import { juryHref } from './jury-url';
import { decideSignupGate } from './signup-gate';
import { resolveSignupGate } from './signup-gate-store';

export type JuryEntry =
  | JuryActor
  | { ok: false; reason: 'EMAIL_UNVERIFIED' }
  | { ok: false; reason: 'SIGNUP_PENDING' }
  | { ok: false; reason: 'SIGNUP_REJECTED'; rejectionReason: string };

export function redirectIfSignupHeld(
  entry: JuryEntry,
): asserts entry is Exclude<JuryEntry, { ok: false; reason: 'SIGNUP_PENDING' | 'SIGNUP_REJECTED' }> {
  if (!entry.ok && (entry.reason === 'SIGNUP_PENDING' || entry.reason === 'SIGNUP_REJECTED')) {
    redirect(juryHref('/access'));
  }
}

/** Session user plus JuryMembership rows. clientTenantId and the raw cookie cannot select a tenant alone. */
export async function getJuryEntry(clientTenantId?: string | null): Promise<JuryEntry> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id || juryEmailVerification(user) === 'unauthenticated') {
    return resolveJuryActor({ userId: null, memberships: [], clientTenantId });
  }
  if (juryEmailVerification(user) === 'unverified') return { ok: false, reason: 'EMAIL_UNVERIFIED' };
  try {
    const cookieStore = await cookies();
    const activeTenantId = cookieStore.get(JURY_ACTIVE_ORG_COOKIE)?.value ?? null;
    try {
      await ensurePrismaUser(user);
      const decision = decideSignupGate(await resolveSignupGate(user.id));
      if (decision.kind === 'pending') return { ok: false, reason: 'SIGNUP_PENDING' };
      if (decision.kind === 'rejected') return { ok: false, reason: 'SIGNUP_REJECTED', rejectionReason: decision.reason };
    } catch (error) {
      if (!isJuryStoreUnavailable(error)) throw error;
    }
    const memberships = await listMembershipsForUser(user.id);
    return resolveJuryActor({ userId: user.id, memberships, clientTenantId, activeTenantId });
  } catch (error) {
    if (isJuryStoreUnavailable(error)) return { ok: false, reason: 'STORE_UNAVAILABLE' };
    throw error;
  }
}

export async function getJuryActor(clientTenantId?: string | null): Promise<JuryActor> {
  const entry = await getJuryEntry(clientTenantId);
  if (!entry.ok && (entry.reason === 'EMAIL_UNVERIFIED' || entry.reason === 'SIGNUP_PENDING' || entry.reason === 'SIGNUP_REJECTED')) {
    return { ok: false, reason: 'UNAUTHENTICATED' };
  }
  return entry;
}
