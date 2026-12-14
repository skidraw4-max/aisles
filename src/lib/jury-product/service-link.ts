/**
 * One JuryService, many JuryServiceConnection rows.
 * Connection ids, credential refs, and review history stay on the connection.
 */
export type JuryConnectionKind = 'GITHUB' | 'SCREEN' | 'OTHER';

export function connectionKindFor(input: { serviceKey?: string | null; accessMethod?: string | null }): JuryConnectionKind {
  if (input.serviceKey?.startsWith('github-')) return 'GITHUB';
  if (input.accessMethod === 'READ_ONLY_ACCOUNT') return 'SCREEN';
  return 'OTHER';
}

export function resolvedKind(input: {
  connectionKind?: string | null;
  serviceKey?: string | null;
  accessMethod?: string | null;
}): JuryConnectionKind {
  if (input.connectionKind === 'GITHUB' || input.connectionKind === 'SCREEN' || input.connectionKind === 'OTHER') {
    return input.connectionKind;
  }
  return connectionKindFor(input);
}

/** https origin + path. Query, hash, and userinfo are rejected so tokens are not stored. */
export function screenAccessUrl(raw: string): { ok: true; url: string } | { ok: false; reason: 'INVALID_URL' } {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { ok: false, reason: 'INVALID_URL' };
  }
  if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) {
    return { ok: false, reason: 'INVALID_URL' };
  }
  if (parsed.search || parsed.hash) return { ok: false, reason: 'INVALID_URL' };
  const path = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/$/, '');
  const url = `${parsed.origin}${path}`;
  if (url.length > 300) return { ok: false, reason: 'INVALID_URL' };
  return { ok: true, url };
}

export function activeKindTaken<T extends { serviceId?: string | null; connectionKind?: string | null; serviceKey?: string | null; accessMethod?: string | null; status: string }>(
  rows: readonly T[],
  serviceId: string,
  kind: JuryConnectionKind,
): boolean {
  return rows.some((row) => row.serviceId === serviceId && row.status !== 'DISCONNECTED' && resolvedKind(row) === kind);
}

/** Backfill: one service per connection, id copied so the link is checkable. Connection ids are not rewritten. */
export function backfillServiceLinks<T extends { id: string; tenantId: string; displayName: string; serviceKey: string; accessMethod: string }>(connections: readonly T[]) {
  return connections.map((connection) => ({
    service: { id: connection.id, tenantId: connection.tenantId, displayName: connection.displayName },
    connectionId: connection.id,
    serviceId: connection.id,
    connectionKind: connectionKindFor(connection),
  }));
}

export function connectionForKind<T extends { status: string; connectionKind?: string | null; serviceKey?: string | null; accessMethod?: string | null }>(
  rows: readonly T[],
  kind: 'GITHUB' | 'SCREEN',
): T | null {
  return rows.find((row) => row.status !== 'DISCONNECTED' && resolvedKind(row) === kind) ?? null;
}

export function groupByService<T extends { connectionId: string; serviceId?: string | null }>(rows: readonly T[]): { key: string; rows: T[] }[] {
  const order: string[] = [];
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const key = row.serviceId || row.connectionId;
    const list = map.get(key);
    if (list) list.push(row);
    else {
      map.set(key, [row]);
      order.push(key);
    }
  }
  return order.map((key) => ({ key, rows: map.get(key) ?? [] }));
}

export function primaryConnection<T extends { status: string; connectionKind?: string | null; serviceKey?: string | null; accessMethod?: string | null }>(rows: readonly T[]): T | null {
  return connectionForKind(rows, 'GITHUB') ?? connectionForKind(rows, 'SCREEN') ?? rows[0] ?? null;
}

export function connectionStatusLines(rows: readonly { connectionKind?: string | null; serviceKey?: string | null; accessMethod?: string | null; status: string }[]): { label: string; state: string }[] {
  const active = rows.filter((row) => row.status !== 'DISCONNECTED');
  const github = active.find((row) => resolvedKind(row) === 'GITHUB');
  const screen = active.find((row) => resolvedKind(row) === 'SCREEN');
  if (!github && !screen) return [];
  const state = (status: string | undefined) => {
    if (!status) return '미연결';
    if (status === 'CONNECTED' || status === 'LIMITED' || status === 'DISCOVERY_PENDING') return '연결됨';
    return '연결 필요';
  };
  return [
    { label: 'GitHub 저장소 연결', state: state(github?.status) },
    { label: '화면 접근 연결', state: state(screen?.status) },
  ];
}

export function serviceDeletePending<T extends { id: string; status: string }>(rows: readonly T[]): T[] {
  return rows.filter((row) => row.status !== 'DISCONNECTED');
}
