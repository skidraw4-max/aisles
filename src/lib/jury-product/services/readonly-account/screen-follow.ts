/** Next step for a service that already has a ready screen connection. */

export type ScreenFollow = 'start-audit' | 'jury-review';

const MEASURED = new Set(['PASS', 'FAIL', 'PARTIAL']);

/** A finished audit that actually checked a page. A failed login stays on 화면 심사 시작. */
export function screenAuditMeasured(state: string | null | undefined, status: string | null | undefined): boolean {
  return state === 'DONE' && typeof status === 'string' && MEASURED.has(status);
}

export function screenServiceFollow(ready: boolean, state: string | null | undefined, status: string | null | undefined): ScreenFollow | null {
  if (!ready) return null;
  return screenAuditMeasured(state, status) ? 'jury-review' : 'start-audit';
}

export function screenFollowLabel(follow: ScreenFollow | null | undefined): string | null {
  if (follow === 'start-audit') return '화면 심사 시작';
  if (follow === 'jury-review') return '위원 심사';
  return null;
}

/** The screen connection may be a sibling that is not the row shown in the service list. */
export function listedScreenFollow(
  connectionIds: readonly string[],
  links: Readonly<Record<string, { serviceId?: string | null; connectionKind?: string | null } | undefined>>,
  follow: Readonly<Record<string, ScreenFollow | undefined>>,
): ScreenFollow | null {
  for (const id of connectionIds) {
    if (links[id]?.connectionKind === 'SCREEN' && follow[id]) return follow[id] ?? null;
  }
  const serviceIds = new Set(connectionIds.flatMap((id) => (links[id]?.serviceId ? [links[id]?.serviceId as string] : [])));
  for (const [id, link] of Object.entries(links)) {
    if (!link || link.connectionKind !== 'SCREEN' || !link.serviceId || !serviceIds.has(link.serviceId)) continue;
    if (follow[id]) return follow[id];
  }
  return null;
}

/** Primary action on the screen-access card. Reconnect stays a secondary control. */
export function screenCardPrimary(
  account: 'registered' | 'missing' | 'unknown',
  follow: ScreenFollow | null,
): 'register' | 'audit' | 'jury' {
  if (follow === 'jury-review') return 'jury';
  if (follow === 'start-audit') return 'audit';
  void account;
  return 'register';
}

/** Screen connections that already have a next step, for the 심사 요청 page. */
export function screenAuditLeads(
  connections: readonly { id: string; displayName: string }[],
  follow: Readonly<Record<string, ScreenFollow | undefined>>,
): { id: string; name: string; kind: ScreenFollow }[] {
  return Object.entries(follow).flatMap(([id, kind]) => {
    if (kind !== 'start-audit' && kind !== 'jury-review') return [];
    const name = connections.find((row) => row.id === id)?.displayName;
    if (!name) return [];
    return [{ id, name, kind }];
  });
}
