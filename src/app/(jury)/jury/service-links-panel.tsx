import { connectionForKind } from '@/lib/jury-product/service-link';
import type { ScreenFollow } from '@/lib/jury-product/services/readonly-account/screen-follow';
import type { JuryServiceConnection } from '@/lib/jury-product/records';
import { READONLY_ACCOUNT_UI_ENABLED, shouldShowReadonlyAccountSection } from '@/lib/jury-product/services/readonly-account/flags';
import { ReadonlyAccountSection } from './readonly-account-section';
import { ServiceLinksView } from './service-links-view';

export async function ServiceLinksPanel({
  tenantId,
  connectionId,
  connections,
  canWrite,
  canDelete,
  canonicalUrl,
  screenFollow = null,
}: {
  tenantId: string;
  connectionId: string;
  connections: readonly JuryServiceConnection[];
  canWrite: boolean;
  canDelete: boolean;
  canonicalUrl: string;
  screenFollow?: ScreenFollow | null;
}) {
  const current = connections.find((row) => row.id === connectionId && row.tenantId === tenantId);
  if (!current) return null;
  const siblings = current.serviceId
    ? connections.filter((row) => row.tenantId === tenantId && row.serviceId === current.serviceId)
    : [current];
  const github = connectionForKind(siblings, 'GITHUB');
  const screen = connectionForKind(siblings, 'SCREEN');
  let screenAccount: 'registered' | 'missing' | 'unknown' = 'unknown';
  if (screen) {
    try {
      const { prisma } = await import('@/lib/prisma');
      const saved = await prisma.juryAccountCredential.count({
        where: { tenantId, connectionId: screen.id, destroyedAt: null },
      });
      screenAccount = saved > 0 ? 'registered' : 'missing';
    } catch {
      screenAccount = 'unknown';
    }
  }
  const accountForm = screen && shouldShowReadonlyAccountSection({ uiEnabled: READONLY_ACCOUNT_UI_ENABLED, accessMethod: screen.accessMethod })
    ? <ReadonlyAccountSection tenantId={tenantId} connectionId={screen.id} accessMethod={screen.accessMethod} view="form" />
    : null;
  return (
    <ServiceLinksView
      connectionId={connectionId}
      serviceId={current.serviceId ?? null}
      canonicalUrl={canonicalUrl}
      github={github ? { id: github.id, displayName: github.displayName, status: github.status } : null}
      screen={screen ? { id: screen.id, displayName: screen.displayName, status: screen.status, accessUrl: screen.accessUrl } : null}
      screenAccount={screenAccount}
      canWrite={canWrite}
      canDelete={canDelete}
      accountForm={accountForm}
      screenFollow={screenFollow}
    />
  );
}
