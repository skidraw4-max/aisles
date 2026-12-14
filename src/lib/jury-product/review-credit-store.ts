import { randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { isJuryStoreUnavailable } from './jury-db';
import {
  activeCreditPass,
  describeReviewCredit,
  planChargeSettle,
  planConfirmedCredit,
  planCreditRequest,
  planReviewCharge,
  reviewPlanById,
  type ReviewCredit,
} from './review-credit';

type ChargeDb = Prisma.TransactionClient | PrismaClient;

let chargeTableReady: boolean | null = null;

/** False until the review-charge migration is present. A miss does not cache, so a later migration is picked up. */
export async function reviewChargeReady(db: ChargeDb = prisma): Promise<boolean> {
  if (chargeTableReady === true) return true;
  try {
    await db.$queryRaw`SELECT 1 FROM "JuryReviewCharge" LIMIT 1`;
    chargeTableReady = true;
    return true;
  } catch (error) {
    if (isJuryStoreUnavailable(error)) return false;
    throw error;
  }
}

async function snapshot(db: ChargeDb, tenantId: string, now: Date): Promise<ReviewCredit> {
  const allowance = await db.juryTenantAllowance.findUnique({
    where: { tenantId },
    select: { freeReviewQuota: true, freeReviewUsed: true },
  });
  const passes = await db.juryAccessPass.findMany({
    where: { tenantId },
    orderBy: { startsAt: 'desc' },
    select: {
      id: true,
      status: true,
      startsAt: true,
      endsAt: true,
      reviewQuota: true,
      reviewUsed: true,
      planId: true,
      deposit: { select: { planId: true } },
    },
  });
  const holds = await db.juryReviewCharge.findMany({
    where: { tenantId, status: 'HELD' },
    select: { source: true, passId: true },
  });
  const nowIso = now.toISOString();
  const current = passes.find((row) => row.status !== 'REVOKED' && nowIso >= row.startsAt.toISOString()) ?? null;
  const planId = current?.planId ?? current?.deposit?.planId ?? null;
  return describeReviewCredit({
    allowance: allowance
      ? {
          freeReviewQuota: allowance.freeReviewQuota,
          freeReviewUsed: allowance.freeReviewUsed,
          held: holds.filter((row) => row.source === 'FREE').length,
        }
      : null,
    hasPassRecord: passes.length > 0,
    pass: current
      ? {
          id: current.id,
          status: current.status,
          startsAt: current.startsAt.toISOString(),
          endsAt: current.endsAt?.toISOString() ?? null,
          reviewQuota: current.reviewQuota,
          reviewUsed: current.reviewUsed,
          held: holds.filter((row) => row.passId === current.id).length,
          planName: planId ? reviewPlanById(planId)?.name ?? null : null,
          planId,
        }
      : null,
    hasFuturePass: passes.some((row) => row.status !== 'REVOKED' && row.startsAt.toISOString() > nowIso),
    now: nowIso,
  });
}

const OPEN_CREDIT = (now: Date): ReviewCredit => describeReviewCredit({
  allowance: null,
  pass: null,
  hasPassRecord: false,
  now: now.toISOString(),
});

export async function loadTenantReviewCredit(tenantId: string, now = new Date()): Promise<ReviewCredit> {
  if (!(await reviewChargeReady())) return OPEN_CREDIT(now);
  return snapshot(prisma, tenantId, now);
}

/** Called inside the review claim transaction, before the request row is created or reclaimed. */
export async function reserveReviewCharge(
  tx: Prisma.TransactionClient,
  input: { tenantId: string; reviewRequestId: string; now: Date },
): Promise<{ ok: true } | { ok: false; reason: 'PASS_REQUIRED' }> {
  await tx.$queryRaw`SELECT "tenantId" FROM "JuryTenantAllowance" WHERE "tenantId" = ${input.tenantId} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM "JuryAccessPass" WHERE "tenantId" = ${input.tenantId} FOR UPDATE`;
  const credit = await snapshot(tx, input.tenantId, input.now);
  const existing = await tx.juryReviewCharge.findUnique({
    where: { reviewRequestId: input.reviewRequestId },
    select: { id: true, status: true },
  });
  const plan = planReviewCharge({ credit, existing: existing?.status ?? null, passId: credit.passId });
  if (!plan.ok) return plan;
  if (plan.effect === 'none') return { ok: true };
  if (existing) {
    await tx.juryReviewCharge.update({
      where: { id: existing.id },
      data: { status: 'HELD', source: plan.source, passId: plan.passId, settledAt: null },
    });
  } else {
    await tx.juryReviewCharge.create({
      data: {
        id: randomUUID(),
        tenantId: input.tenantId,
        reviewRequestId: input.reviewRequestId,
        source: plan.source,
        passId: plan.passId,
        status: 'HELD',
      },
    });
  }
  return { ok: true };
}

export async function commitReviewCharge(tx: Prisma.TransactionClient, tenantId: string, reviewRequestId: string): Promise<void> {
  const row = await tx.juryReviewCharge.findUnique({ where: { reviewRequestId } });
  if (!row || row.tenantId !== tenantId || planChargeSettle(row.status, 'success') !== 'commit') return;
  await tx.juryReviewCharge.update({
    where: { id: row.id },
    data: { status: 'COMMITTED', settledAt: new Date() },
  });
  if (row.source === 'FREE') {
    await tx.juryTenantAllowance.update({ where: { tenantId }, data: { freeReviewUsed: { increment: 1 } } });
  } else if (row.passId) {
    await tx.juryAccessPass.update({ where: { id: row.passId }, data: { reviewUsed: { increment: 1 } } });
  }
}

export async function releaseReviewCharge(db: ChargeDb, tenantId: string, reviewRequestId: string): Promise<void> {
  const row = await db.juryReviewCharge.findUnique({ where: { reviewRequestId } });
  if (!row || row.tenantId !== tenantId || planChargeSettle(row.status, 'failure') !== 'release') return;
  await db.juryReviewCharge.update({
    where: { id: row.id },
    data: { status: 'RELEASED', settledAt: new Date() },
  });
}

class PendingDeposit extends Error {}

export async function createTenantDeposit(input: {
  tenantId: string;
  kind: string;
  planId: string;
  depositorName: string;
  now: Date;
}): Promise<'saved' | 'pending' | 'pass-active' | 'future' | 'too-soon' | 'invalid' | 'unavailable'> {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(input.tenantId)) return 'invalid';
  if (!(await reviewChargeReady())) return 'unavailable';
  const credit = await loadTenantReviewCredit(input.tenantId, input.now);
  const pendingCount = await prisma.juryDepositRequest.count({ where: { tenantId: input.tenantId, status: 'REQUESTED' } });
  const current = activeCreditPass(credit);
  const draft = planCreditRequest({
    kind: input.kind,
    planId: input.planId,
    depositorName: input.depositorName,
    now: input.now.toISOString(),
    pending: pendingCount > 0,
    futurePass: credit.futurePass,
    mode: credit.mode,
    activePass: current,
  });
  if (!draft.ok) {
    if (draft.reason === 'pending') return 'pending';
    if (draft.reason === 'pass-active') return 'pass-active';
    if (draft.reason === 'future') return 'future';
    if (draft.reason === 'too-soon') return 'too-soon';
    return 'invalid';
  }
  try {
    await prisma.$transaction(async (tx) => {
      const open = await tx.juryDepositRequest.findFirst({
        where: { tenantId: input.tenantId, status: 'REQUESTED' },
        select: { id: true },
      });
      if (open) throw new PendingDeposit();
      await tx.juryDepositRequest.create({
        data: {
          id: randomUUID(),
          tenantId: input.tenantId,
          amountKrw: draft.amountKrw,
          orgCode: input.tenantId,
          depositorName: draft.depositorName,
          reviewQuota: draft.reviewQuota,
          planId: draft.planId,
          kind: draft.kind,
          targetPassId: draft.targetPassId,
          passStartsAt: new Date(draft.startsAt),
          passEndsAt: draft.endsAt ? new Date(draft.endsAt) : null,
          status: 'REQUESTED',
        },
      });
    });
    return 'saved';
  } catch (error) {
    if (error instanceof PendingDeposit) return 'pending';
    if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'P2002') return 'pending';
    if (isJuryStoreUnavailable(error)) return 'unavailable';
    throw error;
  }
}

class CardConflict extends Error {}

/** Applies one verified card order. A second call for the same order does not add another pass. */
export async function grantVerifiedCardPass(input: {
  tenantId: string;
  userId: string;
  orderCode: string;
  planId: string;
  amountKrw: number;
  now: Date;
}): Promise<'saved' | 'pending' | 'future' | 'pass-active' | 'too-soon' | 'invalid' | 'unavailable' | 'amount'> {
  if (!/^order_[A-Za-z0-9]+$/.test(input.orderCode)) return 'invalid';
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(input.tenantId)) return 'invalid';
  if (!(await reviewChargeReady())) return 'unavailable';
  const id = `card_${input.orderCode}`;
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.juryDepositRequest.findUnique({ where: { id } });
      if (existing?.status === 'CONFIRMED' && existing.tenantId === input.tenantId && existing.amountKrw === input.amountKrw) {
        return 'saved';
      }
      if (existing) throw new CardConflict();
      const credit = await snapshot(tx, input.tenantId, input.now);
      const pendingCount = await tx.juryDepositRequest.count({ where: { tenantId: input.tenantId, status: 'REQUESTED' } });
      const current = activeCreditPass(credit);
      const draft = planCreditRequest({
        kind: 'PLAN',
        planId: input.planId,
        depositorName: '카드결제',
        now: input.now.toISOString(),
        pending: pendingCount > 0,
        futurePass: credit.futurePass,
        mode: credit.mode,
        activePass: current,
      });
      if (!draft.ok) {
        if (draft.reason === 'pending') return 'pending';
        if (draft.reason === 'future') return 'future';
        if (draft.reason === 'pass-active') return 'pass-active';
        if (draft.reason === 'too-soon') return 'too-soon';
        return 'invalid';
      }
      if (draft.amountKrw !== input.amountKrw) return 'amount';
      const held = current
        ? await tx.juryReviewCharge.count({ where: { passId: current.id, status: 'HELD' } })
        : 0;
      const effect = planConfirmedCredit({
        kind: draft.kind,
        planId: draft.planId,
        reviewQuota: draft.reviewQuota,
        startsAt: draft.startsAt,
        endsAt: draft.endsAt,
        decidedAt: input.now.toISOString(),
        target: current && draft.targetPassId === current.id
          ? { reviewQuota: current.reviewQuota, reviewUsed: current.reviewUsed, held }
          : null,
      });
      if (!effect.ok) return 'invalid';
      await tx.juryDepositRequest.create({
        data: {
          id,
          tenantId: input.tenantId,
          amountKrw: draft.amountKrw,
          orgCode: input.tenantId,
          depositorName: '카드결제',
          reviewQuota: draft.reviewQuota,
          planId: draft.planId,
          kind: draft.kind,
          targetPassId: draft.targetPassId,
          passStartsAt: new Date(draft.startsAt),
          passEndsAt: draft.endsAt ? new Date(draft.endsAt) : null,
          status: 'CONFIRMED',
          decidedAt: input.now,
          decidedByUserId: input.userId,
        },
      });
      if (effect.action === 'upgrade' && current) {
        await tx.juryAccessPass.update({
          where: { id: current.id },
          data: { planId: effect.planId, reviewQuota: effect.reviewQuota },
        });
      } else if (effect.action === 'topup' && current) {
        await tx.juryAccessPass.update({
          where: { id: current.id },
          data: { reviewQuota: { increment: effect.addQuota } },
        });
      } else if (effect.action === 'create') {
        await tx.juryAccessPass.create({
          data: {
            id: randomUUID(),
            tenantId: input.tenantId,
            status: 'ACTIVE',
            startsAt: new Date(effect.startsAt),
            endsAt: effect.endsAt ? new Date(effect.endsAt) : null,
            reviewQuota: effect.reviewQuota,
            reviewUsed: 0,
            planId: effect.planId,
            depositId: id,
          },
        });
      } else {
        throw new CardConflict();
      }
      await tx.juryAdminAudit.create({
        data: {
          id: randomUUID(),
          actorUserId: input.userId,
          action: 'card.confirm',
          targetTenantId: input.tenantId,
          after: { orderCode: input.orderCode, amountKrw: draft.amountKrw, planId: draft.planId },
        },
      });
      return 'saved';
    });
  } catch (error) {
    if (error instanceof CardConflict) return 'invalid';
    if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'P2002') return 'saved';
    if (isJuryStoreUnavailable(error)) return 'unavailable';
    throw error;
  }
}

export async function listTenantDeposits(tenantId: string) {
  if (!(await reviewChargeReady())) return [];
  const rows = await prisma.juryDepositRequest.findMany({
    where: { tenantId },
    orderBy: { requestedAt: 'desc' },
    take: 20,
    select: {
      id: true,
      amountKrw: true,
      reviewQuota: true,
      planId: true,
      kind: true,
      status: true,
      requestedAt: true,
      passStartsAt: true,
      passEndsAt: true,
    },
  });
  return rows.map((row) => ({
    id: row.id,
    amountKrw: row.amountKrw,
    reviewQuota: row.reviewQuota,
    planName: row.planId ? reviewPlanById(row.planId)?.name ?? '이용권' : '이용권',
    kind: row.kind,
    status: row.status,
    requestedAt: row.requestedAt.toISOString(),
    startsAt: row.passStartsAt.toISOString(),
    endsAt: row.passEndsAt?.toISOString() ?? null,
  }));
}
