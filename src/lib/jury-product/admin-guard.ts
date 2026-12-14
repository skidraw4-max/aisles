import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import { isJuryStoreUnavailable } from './jury-db';

export type JuryOperatorGate =
  | { ok: true; userId: string; email: string }
  | { ok: false; reason: 'unauthenticated' | 'forbidden' | 'unavailable' };

/** Server check against JuryOperator. The caller's email is not consulted. */
export async function requireJuryOperator(): Promise<JuryOperatorGate> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.id) return { ok: false, reason: 'unauthenticated' };
  try {
    const row = await prisma.juryOperator.findUnique({
      where: { userId: user.id },
      select: { userId: true, user: { select: { email: true } } },
    });
    if (!row) return { ok: false, reason: 'forbidden' };
    return { ok: true, userId: row.userId, email: row.user.email };
  } catch (error) {
    if (isJuryStoreUnavailable(error)) return { ok: false, reason: 'unavailable' };
    throw error;
  }
}
