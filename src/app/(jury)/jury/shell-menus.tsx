'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Building2 } from 'lucide-react';
import { switchJuryOrganization } from '@/app/(jury)/jury/organization/actions';
import type { JuryOrganizationOption } from '@/lib/jury-product/organization-switch';
import { juryHref } from '@/lib/jury-product/jury-url';
import styles from './jury.module.css';
import { StatusBadge } from './jury-controls';
import { LogoutButton } from './shell-client';

export function OrgMenu({
  organizations,
  activeTenantId,
  children,
}: {
  organizations: readonly JuryOrganizationOption[];
  activeTenantId: string;
  children: ReactNode;
}) {
  const active = organizations.find((row) => row.tenantId === activeTenantId) ?? organizations[0];
  const activeName = active?.name ?? '조직';
  const others = organizations.filter((row) => row.tenantId !== active?.tenantId);
  return (
    <details className={styles.orgMenu} name="jury-header-menu">
      <summary>
        <span className={styles.iconWell} data-tone="purple"><Building2 size={18} aria-hidden="true" /></span>
        {activeName}
      </summary>
      <div>
        <p className={styles.menuLabel}>현재 조직</p>
        <p className={styles.menuCurrentRow}>{activeName}<em>사용 중</em></p>
        {others.length > 0 ? (
          <ul className={styles.menuList}>
            {others.map((organization) => (
              <li key={organization.tenantId}>
                <form action={switchJuryOrganization}>
                  <input type="hidden" name="tenantId" value={organization.tenantId} />
                  <button type="submit">{organization.name}</button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
        <div className={styles.menuDivider} />
        <Link href={juryHref('/organization/create')}>조직 만들기</Link>
        {children}
      </div>
    </details>
  );
}

export function UserMenu({
  userLabel,
  role,
  roleLabel,
}: {
  userLabel: string;
  role: string;
  roleLabel: string;
}) {
  const letter = userLabel.trim().slice(0, 1).toUpperCase() || '?';
  return (
    <details className={styles.userMenu} name="jury-header-menu">
      <summary>
        <span className={styles.userAvatar} aria-hidden="true">{letter}</span>
        <strong>{userLabel}</strong>
      </summary>
      <div>
        <div className={styles.menuProfile}>
          <span className={styles.userAvatar} aria-hidden="true">{letter}</span>
          <span className={styles.menuProfileCopy}>
            <strong>{userLabel}</strong>
            {role === 'VIEWER' ? <StatusBadge status="VIEW_ONLY" title="열람자 역할은 내용을 볼 수만 있어요.">보기 전용</StatusBadge> : <StatusBadge status={role} title={role}>{roleLabel}</StatusBadge>}
          </span>
        </div>
        <div className={styles.menuDivider} />
        <LogoutButton />
      </div>
    </details>
  );
}
