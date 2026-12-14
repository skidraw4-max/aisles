import { loadJuryCatalog, isJuryStoreUnavailable } from '@/lib/jury-product/jury-db';
import { readJuryConsole } from '@/lib/jury-product/console-view';
import { restrictJuryConsole } from '@/lib/jury-product/service-feature-authorization';
import { listUserServiceGrants } from '@/lib/jury-product/service-feature-guard';
import { getJuryEntry, redirectIfSignupHeld } from '@/lib/jury-product/session';
import { createClient } from '@/lib/supabase/server';
import type { JuryActor } from '@/lib/jury-product/access';
import type { JuryConsoleView } from '@/lib/jury-product/console-view';
import type { ScreenFollow } from '@/lib/jury-product/services/readonly-account/screen-follow';

export type ShellIdentity = { tenantName: string | null; userLabel: string | null };

export async function loadUsernames(ids: readonly string[]): Promise<Record<string, string>> {
  const unique = [...new Set(ids.filter((id) => id && id !== 'REDACTED'))].slice(0, 80);
  if (unique.length === 0) return {};
  try {
    const { prisma } = await import('@/lib/prisma');
    const users = await prisma.user.findMany({
      where: { id: { in: unique } },
      select: { id: true, username: true },
    });
    const labels: Record<string, string> = {};
    for (const user of users) {
      const name = user.username.trim();
      if (user.id && name) labels[user.id] = name;
    }
    return labels;
  } catch {
    return {};
  }
}

export async function loadShellIdentity(actor: { userId: string; tenantId: string }): Promise<ShellIdentity> {
  try {
    const { prisma } = await import('@/lib/prisma');
    const [tenant, user] = await Promise.all([
      prisma.juryTenant.findFirst({ where: { id: actor.tenantId }, select: { id: true, name: true } }),
      prisma.user.findFirst({ where: { id: actor.userId }, select: { id: true, username: true } }),
    ]);
    if (!tenant || tenant.id !== actor.tenantId) return { tenantName: null, userLabel: null };
    return {
      tenantName: tenant.name.trim() ? tenant.name : null,
      userLabel: user?.id === actor.userId && user.username.trim() ? user.username : null,
    };
  } catch {
    return { tenantName: null, userLabel: null };
  }
}

export async function readJurySessionEmail(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return typeof user?.email === 'string' && user.email.trim() ? user.email.trim() : null;
  } catch {
    return null;
  }
}

export async function loadJuryShell(
  searchParams: Promise<{ result?: string | string[] }>,
  options: { attempts?: boolean } = {},
): Promise<{
  actor: JuryActor;
  view: JuryConsoleView | null;
  notice?: string;
  screenFollow: Record<string, ScreenFollow>;
}> {
  const params = await searchParams;
  const raw = params.result;
  const notice = Array.isArray(raw) ? raw[0] : raw;
  const actor = await getJuryEntry();
  redirectIfSignupHeld(actor);
  if (!actor.ok) {
    return {
      actor: { ok: false, reason: actor.reason === 'EMAIL_UNVERIFIED' ? 'UNAUTHENTICATED' : actor.reason },
      view: null,
      notice: actor.reason === 'EMAIL_UNVERIFIED' ? 'EMAIL_UNVERIFIED' : notice,
      screenFollow: {},
    };
  }
  let screenFollow: Record<string, ScreenFollow> = {};
  try {
    const { applyScreenActivations, createPrismaScreenActivationDb } = await import('@/lib/jury-product/services/readonly-account/screen-activation');
    screenFollow = await applyScreenActivations(actor, await createPrismaScreenActivationDb(), new Date().toISOString());
  } catch (error) {
    console.warn(JSON.stringify({ event: 'screen_activation_skipped', error: error instanceof Error ? error.name : 'unknown' }));
  }
  try {
    const catalog = await loadJuryCatalog(actor.tenantId);
    const read = readJuryConsole(actor, catalog);
    let view = read;
    if (read && options.attempts) {
      // RM-03: attempt rows are optional; a load failure leaves them "not loaded", never empty.
      try {
        const { loadReviewAttempts } = await import('@/lib/jury-product/review-request-status');
        view = { ...read, attempts: await loadReviewAttempts(actor.tenantId) };
      } catch {
        view = read;
      }
    }
    const grants = view ? await listUserServiceGrants(actor.tenantId, actor.userId) : [];
    return { actor, view: view ? restrictJuryConsole(view, actor, grants) : null, notice, screenFollow };
  } catch (error) {
    if (isJuryStoreUnavailable(error)) {
      return { actor: { ok: false, reason: 'STORE_UNAVAILABLE' }, view: null, notice, screenFollow: {} };
    }
    throw error;
  }
}
