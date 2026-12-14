import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  domainPersonaById,
  planDomainChoice,
  resolveDomainPersona,
  type DomainConnectionMode,
  type DomainPersona,
} from './domain-persona';
import { isJuryStoreUnavailable } from './jury-db';

type DomainDb = Prisma.TransactionClient | PrismaClient;

let domainReady: boolean | null = null;

/** False is not cached, so a later migration is seen. The probe uses its own connection so a missing column does not abort the caller's transaction. */
export async function domainPersonaReady(_db: DomainDb = prisma): Promise<boolean> {
  if (domainReady === true) return true;
  try {
    await prisma.$queryRaw`SELECT "domainPersonaId" FROM "JuryTenant" LIMIT 1`;
    domainReady = true;
    return true;
  } catch (error) {
    if (isJuryStoreUnavailable(error)) return false;
    throw error;
  }
}

function asMode(value: string | null | undefined): DomainConnectionMode {
  if (value === 'SET' || value === 'CLEAR') return value;
  return 'INHERIT';
}

export async function loadDomainChoice(
  tenantId: string,
  connectionId?: string,
): Promise<
  | { ready: false }
  | {
      ready: true;
      tenantPersonaId: string | null;
      connectionMode: DomainConnectionMode;
      connectionPersonaId: string | null;
      resolved: DomainPersona | null;
    }
> {
  if (!(await domainPersonaReady())) return { ready: false };
  const tenant = await prisma.juryTenant.findUnique({
    where: { id: tenantId },
    select: { domainPersonaId: true },
  });
  const connection = connectionId
    ? await prisma.juryServiceConnection.findFirst({
        where: { id: connectionId, tenantId },
        select: { domainPersonaMode: true, domainPersonaId: true },
      })
    : null;
  const tenantPersonaId = domainPersonaById(tenant?.domainPersonaId)?.id ?? null;
  const connectionMode = asMode(connection?.domainPersonaMode);
  const connectionPersonaId = domainPersonaById(connection?.domainPersonaId)?.id ?? null;
  return {
    ready: true,
    tenantPersonaId,
    connectionMode,
    connectionPersonaId,
    resolved: resolveDomainPersona({ tenantPersonaId, connectionMode, connectionPersonaId }),
  };
}

export async function saveDomainChoice(input: {
  tenantId: string;
  connectionId?: string;
  scope: 'tenant' | 'connection';
  choice: string;
}): Promise<'saved' | 'invalid' | 'missing' | 'unavailable'> {
  const plan = planDomainChoice({ scope: input.scope, choice: input.choice });
  if (!plan.ok) return 'invalid';
  if (!(await domainPersonaReady())) return 'unavailable';
  if (plan.scope === 'tenant') {
    const updated = await prisma.juryTenant.updateMany({
      where: { id: input.tenantId },
      data: { domainPersonaId: plan.personaId },
    });
    return updated.count === 1 ? 'saved' : 'missing';
  }
  if (!input.connectionId) return 'invalid';
  const updated = await prisma.juryServiceConnection.updateMany({
    where: { id: input.connectionId, tenantId: input.tenantId },
    data: { domainPersonaMode: plan.mode, domainPersonaId: plan.personaId },
  });
  return updated.count === 1 ? 'saved' : 'missing';
}

export async function resolvedDomainForConnection(
  db: DomainDb,
  tenantId: string,
  connectionId: string,
): Promise<DomainPersona | null> {
  if (!(await domainPersonaReady(db))) return null;
  const tenant = await db.juryTenant.findUnique({
    where: { id: tenantId },
    select: { domainPersonaId: true },
  });
  const connection = await db.juryServiceConnection.findFirst({
    where: { id: connectionId, tenantId },
    select: { domainPersonaMode: true, domainPersonaId: true },
  });
  return resolveDomainPersona({
    tenantPersonaId: tenant?.domainPersonaId ?? null,
    connectionMode: asMode(connection?.domainPersonaMode),
    connectionPersonaId: connection?.domainPersonaId ?? null,
  });
}
