import { sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import {
  initialSignupStatus,
  JURY_SIGNUP_ADMIN_EMAIL,
  type SignupGateRow,
  type SignupGateStatus,
} from './signup-gate';
import { sendSignupDecisionNotice } from './signup-decision-notice';

function isUniqueViolation(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'P2002');
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char
  ));
}

function toRow(row: { status: SignupGateStatus; rejectionReason: string | null }): SignupGateRow {
  return { status: row.status, rejectionReason: row.rejectionReason };
}

async function notifySignupAdminOnce(userId: string, applicantEmail: string): Promise<void> {
  const claimed = await prisma.jurySignupGate.updateMany({
    where: { userId, status: 'PENDING', notifiedAt: null },
    data: { notifiedAt: new Date() },
  });
  if (claimed.count !== 1) return;
  const safeEmail = escapeHtml(applicantEmail);
  const sent = await sendEmail({
    to: JURY_SIGNUP_ADMIN_EMAIL,
    subject: 'Jury 가입 승인 요청',
    text: `${applicantEmail} 계정이 Jury 가입 승인을 기다리고 있습니다.`,
    html: `<p>${safeEmail} 계정이 Jury 가입 승인을 기다리고 있습니다.</p>`,
  });
  if (!sent.ok) {
    await prisma.jurySignupGate.updateMany({
      where: { userId, status: 'PENDING' },
      data: { notifiedAt: null },
    });
  }
}

/** Reads or creates the gate row. Throws when the table is not ready so the caller can fail open. */
export async function resolveSignupGate(userId: string): Promise<SignupGateRow> {
  const existing = await prisma.jurySignupGate.findUnique({
    where: { userId },
    select: { status: true, rejectionReason: true, notifiedAt: true },
  });
  if (existing) {
    if (existing.status === 'PENDING' && !existing.notifiedAt) {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
      if (user?.email) await notifySignupAdminOnce(userId, user.email);
    }
    return toRow(existing);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, createdAt: true, _count: { select: { juryMemberships: true } } },
  });
  if (!user) return { status: 'PENDING', rejectionReason: null };

  const status = initialSignupStatus({
    createdAt: user.createdAt.toISOString(),
    hasMembership: user._count.juryMemberships > 0,
  });
  try {
    const created = await prisma.jurySignupGate.create({
      data: { userId, status },
      select: { status: true, rejectionReason: true },
    });
    if (status === 'PENDING') await notifySignupAdminOnce(userId, user.email);
    return toRow(created);
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const again = await prisma.jurySignupGate.findUnique({
      where: { userId },
      select: { status: true, rejectionReason: true },
    });
    if (!again) return { status: 'PENDING', rejectionReason: null };
    if (again.status === 'PENDING') await notifySignupAdminOnce(userId, user.email);
    return toRow(again);
  }
}

export async function listSignupQueue(): Promise<Array<{
  userId: string;
  email: string;
  status: SignupGateStatus;
  rejectionReason: string | null;
  createdAt: string;
}>> {
  const rows = await prisma.jurySignupGate.findMany({
    where: { status: { in: ['PENDING', 'REJECTED'] } },
    orderBy: { createdAt: 'asc' },
    select: {
      userId: true,
      status: true,
      rejectionReason: true,
      createdAt: true,
      user: { select: { email: true } },
    },
  });
  const pending = rows.filter((row) => row.status === 'PENDING');
  const rejected = rows.filter((row) => row.status === 'REJECTED');
  return [...pending, ...rejected].map((row) => ({
    userId: row.userId,
    email: row.user.email,
    status: row.status,
    rejectionReason: row.rejectionReason,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function applySignupDecision(input: {
  userId: string;
  status: 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  decidedByUserId: string;
}): Promise<void> {
  const before = await prisma.jurySignupGate.findUnique({
    where: { userId: input.userId },
    select: { status: true },
  });
  await prisma.jurySignupGate.update({
    where: { userId: input.userId },
    data: {
      status: input.status,
      rejectionReason: input.rejectionReason,
      decidedAt: new Date(),
      decidedByUserId: input.decidedByUserId,
    },
  });
  await sendSignupDecisionNotice({
    userId: input.userId,
    status: input.status,
    previousStatus: before?.status ?? null,
  }).catch(() => undefined);
}
