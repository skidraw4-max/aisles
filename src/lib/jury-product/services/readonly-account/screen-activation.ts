/**
 * A screen connection is ready when the access URL, current consent, login address, and a live
 * read-only account are stored. Observation success is not part of that check.
 * Passwords and ciphertext are never read here.
 */
import { randomUUID } from 'node:crypto';
import type { JuryActor } from '../../access';
import { decideJuryMutation } from '../../access';
import { accountCredentialRef } from './credential-crypto';
import { storedConsentScope } from './consent';
import { storedLoginPlan } from './observation-run';
import { screenServiceFollow, type ScreenFollow } from './screen-follow';

export type ScreenActivation = {
  connect: boolean;
  credentialRef: string | null;
  createScope: boolean;
};

const PROMOTABLE = new Set(['DRAFT', 'DISCOVERY_PENDING']);

export function describeScreenRow(input: {
  accessMethod: string;
  status: string;
  accessUrl: string | null;
  consent: { version: string; scopeHash: string; scope?: unknown; loginSettings?: unknown } | null;
  credentialId: string | null;
  credentialExpiresAt: Date | null;
  credentialRef: string | null;
  approvedScope: boolean;
  now: Date;
  auditState?: string | null;
  auditStatus?: string | null;
}): { ready: boolean; plan: ScreenActivation | null; follow: ScreenFollow | null } {
  const scope = storedConsentScope(input.consent);
  const login = input.consent ? storedLoginPlan(input.consent.loginSettings) : null;
  const live = Boolean(input.credentialId) && input.credentialExpiresAt != null && input.credentialExpiresAt.getTime() > input.now.getTime();
  const ready = input.accessMethod === 'READ_ONLY_ACCOUNT'
    && input.status !== 'DISCONNECTED'
    && input.status !== 'ERROR'
    && Boolean(input.accessUrl?.trim())
    && Boolean(scope)
    && Boolean(login)
    && live;
  const follow = screenServiceFollow(ready, input.auditState, input.auditStatus);
  if (!ready) return { ready, plan: null, follow };
  const connect = PROMOTABLE.has(input.status);
  const credentialRef = input.credentialRef?.trim() ? null : accountCredentialRef(input.credentialId as string);
  const createScope = !input.approvedScope;
  const plan = !connect && !credentialRef && !createScope ? null : { connect, credentialRef, createScope };
  return { ready, plan, follow };
}

export type ScreenActivationRow = ReturnType<typeof describeScreenRow> & { id: string };

export interface ScreenActivationDb {
  list(tenantId: string): Promise<ScreenActivationRow[]>;
  connect(tenantId: string, connectionId: string): Promise<void>;
  pointCredential(tenantId: string, connectionId: string, credentialRef: string): Promise<void>;
  ensureReadScope(tenantId: string, connectionId: string, userId: string, now: string): Promise<void>;
}

export async function applyScreenActivations(actor: JuryActor, db: ScreenActivationDb, now: string): Promise<Record<string, ScreenFollow>> {
  if (!actor.ok) return {};
  const allowed = decideJuryMutation({ actor, action: 'connection.write', resourceTenantId: actor.tenantId });
  if (!allowed.ok) return {};
  const follow: Record<string, ScreenFollow> = {};
  for (const row of await db.list(actor.tenantId)) {
    if (row.follow) follow[row.id] = row.follow;
    if (!row.plan) continue;
    if (row.plan.connect) await db.connect(actor.tenantId, row.id);
    if (row.plan.credentialRef) await db.pointCredential(actor.tenantId, row.id, row.plan.credentialRef);
    if (row.plan.createScope) await db.ensureReadScope(actor.tenantId, row.id, actor.userId, now);
  }
  return follow;
}

export async function createPrismaScreenActivationDb(): Promise<ScreenActivationDb> {
  const { prisma } = await import('@/lib/prisma');
  const now = new Date();
  return {
    async list(tenantId) {
      const rows = await prisma.juryServiceConnection.findMany({
        where: { tenantId, accessMethod: 'READ_ONLY_ACCOUNT', status: { not: 'DISCONNECTED' } },
        select: {
          id: true,
          status: true,
          accessUrl: true,
          accessMethod: true,
          credentialRef: true,
          consents: { orderBy: { acceptedAt: 'desc' }, take: 1, select: { version: true, scopeHash: true, scope: true, loginSettings: true } },
          accountCredentials: { where: { destroyedAt: null }, orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, expiresAt: true } },
          scopes: { where: { status: 'APPROVED' }, take: 1, select: { id: true } },
          visualAudits: { orderBy: { createdAt: 'desc' }, take: 1, select: { state: true, status: true } },
        },
      });
      return rows.map((row) => ({
        id: row.id,
        ...describeScreenRow({
          accessMethod: row.accessMethod,
          status: row.status,
          accessUrl: row.accessUrl,
          consent: row.consents[0] ?? null,
          credentialId: row.accountCredentials[0]?.id ?? null,
          credentialExpiresAt: row.accountCredentials[0]?.expiresAt ?? null,
          credentialRef: row.credentialRef,
          approvedScope: row.scopes.length > 0,
          now,
          auditState: row.visualAudits[0]?.state ?? null,
          auditStatus: row.visualAudits[0]?.status ?? null,
        }),
      }));
    },
    async connect(tenantId, connectionId) {
      await prisma.juryServiceConnection.updateMany({
        where: { id: connectionId, tenantId, accessMethod: 'READ_ONLY_ACCOUNT', status: { in: ['DRAFT', 'DISCOVERY_PENDING'] } },
        data: { status: 'CONNECTED' },
      });
    },
    async pointCredential(tenantId, connectionId, credentialRef) {
      await prisma.juryServiceConnection.updateMany({
        where: { id: connectionId, tenantId, accessMethod: 'READ_ONLY_ACCOUNT', credentialRef: null },
        data: { credentialRef },
      });
    },
    async ensureReadScope(tenantId, connectionId, userId, at) {
      const existing = await prisma.juryAccessScope.findFirst({
        where: { tenantId, connectionId, status: 'APPROVED' },
        select: { id: true },
      });
      if (existing) return;
      await prisma.juryAccessScope.create({
        data: {
          id: randomUUID(),
          tenantId,
          connectionId,
          status: 'APPROVED',
          grants: [{ resource: 'screen', mode: 'READ' }],
          approvedByUserId: userId,
          approvedAt: new Date(at),
        },
      });
    },
  };
}
