/**
 * Adds a SCREEN connection under an existing service and deletes a service by reusing connection delete.
 * Credentials stay on the connection that owns them.
 */
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { decideJuryMutation, type JuryActor } from './access';
import { grantOwnersOnNewConnection } from './service-owner-grants';
import { screenCredentialRef } from './service-onboarding';
import { activeKindTaken, screenAccessUrl, serviceDeletePending } from './service-link';
import { canDeleteConnection, confirmationMatches, type ConnectionDeleteResult } from './services/connection-delete/delete';

export async function addScreenConnection(input: {
  actor: JuryActor;
  serviceId: string;
  accessUrl: string;
  canonicalUrl?: string | null;
  clientTenantId?: string | null;
  now?: Date;
}): Promise<{ ok: true; connectionId: string } | { ok: false; reason: string }> {
  if (!input.actor.ok) return { ok: false, reason: input.actor.reason };
  const allowed = decideJuryMutation({
    actor: input.actor,
    action: 'connection.write',
    resourceTenantId: input.actor.tenantId,
    clientTenantId: input.clientTenantId,
  });
  if (!allowed.ok) return allowed;
  const access = screenAccessUrl(input.accessUrl);
  if (!access.ok) return access;
  let canonical: string | null = null;
  if (input.canonicalUrl?.trim()) {
    const parsed = screenAccessUrl(input.canonicalUrl);
    if (!parsed.ok) return parsed;
    canonical = parsed.url;
  }
  const credential = screenCredentialRef('manual-entry');
  if (!credential.ok) return credential;
  const tenantId = input.actor.tenantId;
  const userId = input.actor.userId;
  const { prisma } = await import('@/lib/prisma');
  const now = input.now ?? new Date();
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM "JuryTenant" WHERE id = ${tenantId} FOR UPDATE`);
      const service = await tx.juryService.findFirst({ where: { id: input.serviceId, tenantId } });
      if (!service) return { ok: false as const, reason: 'NOT_FOUND' };
      const existing = await tx.juryServiceConnection.findMany({
        where: { tenantId, serviceId: service.id },
        select: { serviceId: true, serviceKey: true, accessMethod: true, status: true, connectionKind: true },
      });
      if (activeKindTaken(existing, service.id, 'SCREEN')) return { ok: false as const, reason: 'KIND_TAKEN' };
      const id = randomUUID();
      await tx.juryServiceConnection.create({
        data: {
          id,
          tenantId,
          serviceId: service.id,
          serviceKey: `screen-${id}`,
          displayName: service.displayName,
          connectionKind: 'SCREEN',
          accessMethod: 'READ_ONLY_ACCOUNT',
          accessUrl: access.url,
          status: 'DRAFT',
          credentialRef: credential.credentialRef,
          createdByUserId: userId,
          createdAt: now,
          updatedAt: now,
        },
      });
      if (canonical) {
        await tx.juryService.update({ where: { id: service.id }, data: { canonicalUrl: canonical, updatedAt: now } });
      }
      await grantOwnersOnNewConnection(tx, { tenantId, connectionId: id, creatorUserId: userId });
      return { ok: true as const, connectionId: id };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, reason: 'KIND_TAKEN' };
    }
    throw error;
  }
}

export async function deleteServiceGroup(input: {
  actor: JuryActor;
  serviceId: string;
  confirmName: string;
  clientTenantId?: string | null;
  deleteOne: (connectionId: string, confirmName: string) => Promise<ConnectionDeleteResult>;
}): Promise<
  | { ok: true; deleted: string[]; failed: { id: string; reason: string }[]; remaining: string[]; githubUninstallNeeded: boolean }
  | { ok: false; reason: string; deleted: string[]; failed: { id: string; reason: string }[]; remaining: string[] }
> {
  const empty = { deleted: [] as string[], failed: [] as { id: string; reason: string }[], remaining: [] as string[] };
  if (!input.actor.ok) return { ok: false, reason: input.actor.reason, ...empty };
  if (!canDeleteConnection(input.actor)) return { ok: false, reason: 'FORBIDDEN', ...empty };
  void input.clientTenantId;
  const tenantId = input.actor.tenantId;
  const { prisma } = await import('@/lib/prisma');
  const service = await prisma.juryService.findFirst({ where: { id: input.serviceId, tenantId } });
  if (!service) return { ok: false, reason: 'NOT_FOUND', ...empty };
  if (!confirmationMatches(service.displayName, input.confirmName)) return { ok: false, reason: 'NAME_MISMATCH', ...empty };
  const rows = await prisma.juryServiceConnection.findMany({
    where: { tenantId, serviceId: service.id },
    select: { id: true, status: true, displayName: true },
  });
  const pending = serviceDeletePending(rows);
  const deleted: string[] = [];
  const failed: { id: string; reason: string }[] = [];
  let githubUninstallNeeded = false;
  for (const connection of pending) {
    const result = await input.deleteOne(connection.id, connection.displayName);
    if (result.ok) {
      deleted.push(connection.id);
      githubUninstallNeeded = githubUninstallNeeded || result.githubUninstallNeeded;
    } else {
      failed.push({ id: connection.id, reason: result.reason });
    }
  }
  const remaining = pending.filter((row) => !deleted.includes(row.id)).map((row) => row.id);
  if (failed.length > 0) return { ok: false, reason: 'PARTIAL', deleted, failed, remaining };
  return { ok: true, deleted, failed, remaining, githubUninstallNeeded };
}
