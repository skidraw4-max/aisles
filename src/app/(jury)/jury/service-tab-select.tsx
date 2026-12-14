'use client';

import { useRouter } from 'next/navigation';
import { serviceTabHref, type ServiceTab } from './service-detail-tabs-model';
import styles from './jury.module.css';

/** Narrow screens pick one existing service tab. The choice only changes ?tab= on this service. */
export function ServiceTabSelect({
  connectionId,
  active,
  tabs,
}: {
  connectionId: string;
  active: ServiceTab;
  tabs: readonly { key: ServiceTab; label: string }[];
}) {
  const router = useRouter();
  return (
    <label className={styles.serviceTabSelect}>
      서비스 영역
      <select
        aria-label="서비스 영역"
        value={active}
        onChange={(event) => {
          router.push(serviceTabHref(connectionId, event.target.value as ServiceTab));
        }}
      >
        {tabs.map((tab) => (
          <option key={tab.key} value={tab.key}>{tab.label}</option>
        ))}
      </select>
    </label>
  );
}
