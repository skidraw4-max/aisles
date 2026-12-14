import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  passIsActive,
  passRemaining,
  planDepositDraft,
  planDepositSettlement,
  planFreeQuota,
  planPassNumbers,
  type DepositStatus,
} from './admin-console';
import { isJuryStoreUnavailable } from './jury-db';
import { sendSignupDecisionNotice } from './signup-decision-notice';
import { planConfirmedCredit, reviewCreditSummary } from './review-credit';
import { loadTenantReviewCredit } from './review-credit-store';

class MissingRow extends Error {}
class SettledRow extends Error {}
class CreditApplyError extends Error {}

export type AdminStoreResult = 'saved' | 'missing' | 'settled' | 'invalid' | 'unavailable';

function fail(error: unknown): AdminStoreResult | null {
  if (error instanceof MissingRow) return 'missing';
  if (error instanceof SettledRow) return 'settled';
  if (error instanceof CreditApplyError) return 'invalid';
  if (isJuryStoreUnavailable(error)) return 'unavailable';
  if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'P2002') return 'settled';
  return null;
}

async function audit(
  tx: Prisma.TransactionClient,
  input: {
    actorUserId: string;
    action: string;
    targetUserId?: string | null;
    targetTenantId?: string | null;
    before?: Prisma.InputJsonValue;
    after?: Prisma.InputJsonValue;
  },
): Promise<void> {
  await tx.juryAdminAudit.create({
    data: {
      id: randomUUID(),
      actorUserId: input.actorUserId,
      action: input.action,
      targetUserId: input.targetUserId ?? null,
      targetTenantId: input.targetTenantId ?? null,
      before: input.before,
      after: input.after,
    },
  });
}

export async function loadAdminDashboard() {
  const now = new Date();
  const [pendingSignups, pendingDeposits, activePasses, reviews] = await Promise.all([
    prisma.jurySignupGate.count({ where: { status: 'PENDING' } }),
    prisma.juryDepositRequest.count({ where: { status: 'REQUESTED' } }),
    prisma.juryAccessPass.findMany({
      where: { status: { in: ['ACTIVE', 'EXPIRED'] }, startsAt: { lte: now } },
      select: { tenantId: true, reviewQuota: true, reviewUsed: true },
    }),
    prisma.juryReviewRequest.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  const paidOrgs = new Set(
    activePasses.filter((row) => passRemaining(row.reviewQuota, row.reviewUsed) > 0).map((row) => row.tenantId),
  ).size;
  return {
    pendingSignups,
    pendingDeposits,
    paidOrgs,
    reviews: reviews.map((row) => ({ status: row.status, count: row._count._all })),
  };
}

export async function listAdminSignups() {
  const rows = await prisma.jurySignupGate.findMany({
    where: { status: { in: ['PENDING', 'REJECTED'] } },
    orderBy: { createdAt: 'asc' },
    select: {
      userId: true,
      status: true,
      rejectionReason: true,
      createdAt: true,
      decidedAt: true,
      user: { select: { email: true, username: true, createdAt: true } },
    },
  });
  return rows.map((row) => ({
    userId: row.userId,
    email: row.user.email,
    username: row.user.username,
    status: row.status,
    rejectionReason: row.rejectionReason,
    createdAt: row.createdAt.toISOString(),
    decidedAt: row.decidedAt?.toISOString() ?? null,
    joinedAt: row.user.createdAt.toISOString(),
  }));
}

export async function loadAdminSignup(userId: string) {
  const row = await prisma.jurySignupGate.findUnique({
    where: { userId },
    select: {
      userId: true,
      status: true,
      rejectionReason: true,
      createdAt: true,
      decidedAt: true,
      decidedByUserId: true,
      user: { select: { email: true, username: true, createdAt: true } },
    },
  });
  if (!row) return null;
  return {
    userId: row.userId,
    email: row.user.email,
    username: row.user.username,
    status: row.status,
    rejectionReason: row.rejectionReason,
    createdAt: row.createdAt.toISOString(),
    decidedAt: row.decidedAt?.toISOString() ?? null,
    decidedByUserId: row.decidedByUserId,
    joinedAt: row.user.createdAt.toISOString(),
  };
}

export async function applyOperatorSignup(input: {
  actorUserId: string;
  userId: string;
  status: 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
}): Promise<AdminStoreResult> {
  try {
    let previousStatus: string | null = null;
    await prisma.$transaction(async (tx) => {
      const before = await tx.jurySignupGate.findUnique({
        where: { userId: input.userId },
        select: { status: true, rejectionReason: true },
      });
      if (!before) throw new MissingRow();
      previousStatus = before.status;
      await tx.jurySignupGate.update({
        where: { userId: input.userId },
        data: {
          status: input.status,
          rejectionReason: input.rejectionReason,
          decidedAt: new Date(),
          decidedByUserId: input.actorUserId,
        },
      });
      await audit(tx, {
        actorUserId: input.actorUserId,
        action: input.status === 'APPROVED' ? 'signup.approve' : 'signup.reject',
        targetUserId: input.userId,
        before: { status: before.status, rejectionReason: before.rejectionReason },
        after: { status: input.status, rejectionReason: input.rejectionReason },
      });
    });
    await sendSignupDecisionNotice({ userId: input.userId, status: input.status, previousStatus }).catch(() => undefined);
    return 'saved';
  } catch (error) {
    return fail(error) ?? Promise.reject(error);
  }
}

export async function listAdminOrganizations() {
  const now = new Date().toISOString();
  const rows = await prisma.juryTenant.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      name: true,
      createdAt: true,
      _count: { select: { memberships: true, connections: true, requests: true } },
      allowance: { select: { freeReviewQuota: true } },
      accessPasses: {
        where: { status: { in: ['ACTIVE', 'EXPIRED'] } },
        orderBy: { startsAt: 'desc' },
        take: 1,
        select: { status: true, startsAt: true, endsAt: true, reviewQuota: true, reviewUsed: true },
      },
    },
  });
  return rows.map((row) => {
    const pass = row.accessPasses[0] ?? null;
    const remaining = pass ? passRemaining(pass.reviewQuota, pass.reviewUsed) : 0;
    return {
      id: row.id,
      name: row.name,
      createdAt: row.createdAt.toISOString(),
      members: row._count.memberships,
      connections: row._count.connections,
      reviews: row._count.requests,
      freeQuota: row.allowance?.freeReviewQuota ?? null,
      passActive: pass ? passIsActive({
        status: pass.status,
        startsAt: pass.startsAt.toISOString(),
        now,
        remaining,
      }) : false,
    };
  });
}

export async function loadAdminOrganization(tenantId: string) {
  const row = await prisma.juryTenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      allowance: { select: { freeReviewQuota: true } },
      memberships: {
        orderBy: { createdAt: 'asc' },
        select: { role: true, user: { select: { email: true } } },
      },
      connections: {
        orderBy: { createdAt: 'asc' },
        select: { displayName: true, connectionKind: true, status: true },
      },
      _count: { select: { requests: true } },
    },
  });
  if (!row) return null;
  const completed = await prisma.juryReviewRequest.count({ where: { tenantId, status: 'COMPLETED' } });
  const creditSummary = reviewCreditSummary(await loadTenantReviewCredit(tenantId));
  return {
    id: row.id,
    name: row.name,
    creditSummary,
    freeQuota: row.allowance?.freeReviewQuota ?? null,
    reviews: row._count.requests,
    completed,
    members: row.memberships.map((member) => ({ email: member.user.email, role: member.role })),
    connections: row.connections.map((connection) => ({
      name: connection.displayName,
      kind: connection.connectionKind,
      status: connection.status,
    })),
  };
}

export async function listAdminDeposits() {
  const rows = await prisma.juryDepositRequest.findMany({
    orderBy: { requestedAt: 'desc' },
    take: 100,
    select: {
      id: true,
      tenantId: true,
      amountKrw: true,
      orgCode: true,
      depositorName: true,
      reviewQuota: true,
      kind: true,
      status: true,
      requestedAt: true,
      tenant: { select: { name: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    tenantId: row.tenantId,
    tenantName: row.tenant.name,
    amountKrw: row.amountKrw,
    orgCode: row.orgCode,
    depositorName: row.depositorName,
    reviewQuota: row.reviewQuota,
    kind: row.kind,
    status: row.status,
    requestedAt: row.requestedAt.toISOString(),
  }));
}

export async function createAdminDeposit(actorUserId: string, raw: {
  tenantId: string;
  amountKrw: number;
  orgCode: string;
  depositorName: string;
  reviewQuota: number;
  startsAt: string;
}): Promise<AdminStoreResult> {
  const draft = planDepositDraft(raw);
  if (!draft.ok) return 'invalid';
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(raw.tenantId)) return 'invalid';
  try {
    await prisma.$transaction(async (tx) => {
      const tenant = await tx.juryTenant.findUnique({ where: { id: raw.tenantId }, select: { id: true } });
      if (!tenant) throw new MissingRow();
      const id = randomUUID();
      await tx.juryDepositRequest.create({
        data: {
          id,
          tenantId: raw.tenantId,
          amountKrw: draft.amountKrw,
          orgCode: draft.orgCode,
          depositorName: draft.depositorName,
          reviewQuota: draft.reviewQuota,
          passStartsAt: new Date(draft.startsAt),
          passEndsAt: null,
          status: 'REQUESTED',
        },
      });
      await audit(tx, {
        actorUserId,
        action: 'deposit.create',
        targetTenantId: raw.tenantId,
        after: { id, amountKrw: draft.amountKrw, reviewQuota: draft.reviewQuota, status: 'REQUESTED' },
      });
    });
    return 'saved';
  } catch (error) {
    return fail(error) ?? Promise.reject(error);
  }
}

export async function settleAdminDeposit(
  actorUserId: string,
  depositId: string,
  action: 'confirm' | 'mismatch' | 'cancel',
): Promise<AdminStoreResult> {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(depositId)) return 'invalid';
  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "JuryDepositRequest" WHERE id = ${depositId} FOR UPDATE`;
      const row = await tx.juryDepositRequest.findUnique({ where: { id: depositId } });
      if (!row) throw new MissingRow();
      const plan = planDepositSettlement(row.status as DepositStatus, action);
      if (!plan.ok) throw new SettledRow();
      const decidedAt = new Date();
      if (plan.grantPass) {
        if (row.targetPassId) {
          await tx.$queryRaw`SELECT id FROM "JuryAccessPass" WHERE id = ${row.targetPassId} FOR UPDATE`;
        }
        const target = row.targetPassId
          ? await tx.juryAccessPass.findUnique({ where: { id: row.targetPassId } })
          : null;
        if (target && target.tenantId !== row.tenantId) throw new MissingRow();
        const held = target
          ? await tx.juryReviewCharge.count({ where: { passId: target.id, status: 'HELD' } })
          : 0;
        const effect = planConfirmedCredit({
          kind: row.kind,
          planId: row.planId,
          reviewQuota: row.reviewQuota,
          startsAt: row.passStartsAt.toISOString(),
          endsAt: row.passEndsAt?.toISOString() ?? null,
          decidedAt: decidedAt.toISOString(),
          target: target ? { reviewQuota: target.reviewQuota, reviewUsed: target.reviewUsed, held } : null,
        });
        if (!effect.ok) throw new CreditApplyError();
        if (effect.action === 'upgrade') {
          if (!target) throw new MissingRow();
          await tx.juryAccessPass.update({
            where: { id: target.id },
            data: {
              planId: effect.planId,
              reviewQuota: effect.reviewQuota,
            },
          });
        } else if (effect.action === 'topup') {
          if (!target) throw new MissingRow();
          await tx.juryAccessPass.update({
            where: { id: target.id },
            data: { reviewQuota: { increment: effect.addQuota } },
          });
        } else {
          await tx.juryAccessPass.create({
            data: {
              id: randomUUID(),
              tenantId: row.tenantId,
              status: 'ACTIVE',
              startsAt: new Date(effect.startsAt),
              endsAt: effect.endsAt ? new Date(effect.endsAt) : null,
              reviewQuota: effect.reviewQuota,
              reviewUsed: 0,
              planId: effect.planId,
              depositId: row.id,
            },
          });
        }
      }
      await tx.juryDepositRequest.update({
        where: { id: row.id },
        data: { status: plan.status, decidedAt, decidedByUserId: actorUserId },
      });
      await audit(tx, {
        actorUserId,
        action: plan.grantPass ? 'deposit.confirm' : `deposit.${action}`,
        targetTenantId: row.tenantId,
        before: { status: row.status },
        after: { status: plan.status, grantPass: plan.grantPass },
      });
    });
    return 'saved';
  } catch (error) {
    return fail(error) ?? Promise.reject(error);
  }
}

export async function listAdminPasses() {
  const rows = await prisma.juryAccessPass.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      tenantId: true,
      status: true,
      startsAt: true,
      reviewQuota: true,
      reviewUsed: true,
      tenant: { select: { name: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    tenantId: row.tenantId,
    tenantName: row.tenant.name,
    status: row.status,
    startsAt: row.startsAt.toISOString(),
    reviewQuota: row.reviewQuota,
    reviewUsed: row.reviewUsed,
    remaining: passRemaining(row.reviewQuota, row.reviewUsed),
  }));
}

export async function saveAdminPass(actorUserId: string, raw: {
  passId: string;
  tenantId: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  quota: number;
  used: number;
  startsAt: string;
}): Promise<AdminStoreResult> {
  const numbers = planPassNumbers(raw.quota, raw.used);
  const dates = planDepositDraft({
    amountKrw: 1,
    orgCode: 'pass',
    depositorName: '운영',
    reviewQuota: numbers.ok ? numbers.quota : 1,
    startsAt: raw.startsAt,
  });
  if (!numbers.ok || !dates.ok) return 'invalid';
  if (!['ACTIVE', 'EXPIRED', 'REVOKED'].includes(raw.status)) return 'invalid';
  if (raw.passId && !/^[A-Za-z0-9_-]{1,80}$/.test(raw.passId)) return 'invalid';
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(raw.tenantId)) return 'invalid';
  try {
    await prisma.$transaction(async (tx) => {
      const tenant = await tx.juryTenant.findUnique({ where: { id: raw.tenantId }, select: { id: true } });
      if (!tenant) throw new MissingRow();
      if (raw.passId) {
        const before = await tx.juryAccessPass.findUnique({ where: { id: raw.passId } });
        if (!before) throw new MissingRow();
        await tx.juryAccessPass.update({
          where: { id: raw.passId },
          data: {
            status: raw.status,
            reviewQuota: numbers.quota,
            reviewUsed: numbers.used,
            startsAt: new Date(dates.startsAt),
          },
        });
        await audit(tx, {
          actorUserId,
          action: 'pass.adjust',
          targetTenantId: raw.tenantId,
          before: { status: before.status, reviewQuota: before.reviewQuota, reviewUsed: before.reviewUsed },
          after: { status: raw.status, reviewQuota: numbers.quota, reviewUsed: numbers.used },
        });
        return;
      }
      await tx.juryAccessPass.create({
        data: {
          id: randomUUID(),
          tenantId: raw.tenantId,
          status: raw.status,
          reviewQuota: numbers.quota,
          reviewUsed: numbers.used,
          startsAt: new Date(dates.startsAt),
          endsAt: null,
        },
      });
      await audit(tx, {
        actorUserId,
        action: 'pass.create',
        targetTenantId: raw.tenantId,
        after: { status: raw.status, reviewQuota: numbers.quota, reviewUsed: numbers.used },
      });
    });
    return 'saved';
  } catch (error) {
    return fail(error) ?? Promise.reject(error);
  }
}

export async function saveAdminAllowance(actorUserId: string, tenantId: string, quota: number): Promise<AdminStoreResult> {
  const plan = planFreeQuota(quota);
  if (!plan.ok || !/^[A-Za-z0-9_-]{1,80}$/.test(tenantId)) return 'invalid';
  try {
    await prisma.$transaction(async (tx) => {
      const tenant = await tx.juryTenant.findUnique({ where: { id: tenantId }, select: { id: true } });
      if (!tenant) throw new MissingRow();
      const before = await tx.juryTenantAllowance.findUnique({ where: { tenantId } });
      await tx.juryTenantAllowance.upsert({
        where: { tenantId },
        create: { tenantId, freeReviewQuota: plan.quota },
        update: { freeReviewQuota: plan.quota },
      });
      await audit(tx, {
        actorUserId,
        action: 'allowance.set',
        targetTenantId: tenantId,
        before: before ? { freeReviewQuota: before.freeReviewQuota } : undefined,
        after: { freeReviewQuota: plan.quota },
      });
    });
    return 'saved';
  } catch (error) {
    return fail(error) ?? Promise.reject(error);
  }
}

export async function listAdminAudits() {
  const rows = await prisma.juryAdminAudit.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  const ids = [...new Set(rows.flatMap((row) => [row.actorUserId, row.targetUserId].filter((id): id is string => Boolean(id))))];
  const users = ids.length === 0
    ? []
    : await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true } });
  const email = new Map(users.map((user) => [user.id, user.email]));
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    actor: email.get(row.actorUserId) ?? row.actorUserId,
    targetUser: row.targetUserId ? (email.get(row.targetUserId) ?? row.targetUserId) : null,
    targetTenantId: row.targetTenantId,
    before: row.before,
    after: row.after,
    createdAt: row.createdAt.toISOString(),
  }));
}
