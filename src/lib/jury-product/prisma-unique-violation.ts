/**
 * Detect unique-constraint failures across Prisma client codes and driver-adapter wrappers.
 * Used by evidence persist and tenant intake so race retries stay consistent.
 */
export function isPrismaUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('code' in error)) return false;
  const code = String((error as { code?: unknown }).code);
  if (code === 'P2002' || code === '23505') return true;
  if (code !== 'P2010') return false;
  const meta = (error as { meta?: unknown }).meta;
  const driver =
    meta && typeof meta === 'object' ? (meta as { driverAdapterError?: unknown }).driverAdapterError : null;
  const cause = driver && typeof driver === 'object' ? (driver as { cause?: unknown }).cause : null;
  if (!cause || typeof cause !== 'object') return false;
  const detail = cause as { originalCode?: unknown; kind?: unknown };
  return detail.originalCode === '23505' || detail.kind === 'UniqueConstraintViolation';
}
