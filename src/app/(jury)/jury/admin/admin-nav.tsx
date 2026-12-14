'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { juryHref } from '@/lib/jury-product/jury-url';
import styles from './admin.module.css';

const LINKS = [
  ['/admin', '대시보드'],
  ['/admin/signups', '가입 승인'],
  ['/admin/organizations', '조직'],
  ['/admin/deposits', '입금'],
  ['/admin/passes', '이용권'],
  ['/admin/audit', '작업 이력'],
] as const;

function current(path: string, href: string): boolean {
  const normalized = path.replace(/\/$/, '') || '/';
  if (href === '/admin') return normalized === '/admin' || normalized === '/jury/admin';
  return normalized.endsWith(href);
}

export function AdminNav() {
  const path = usePathname() || '/';
  return (
    <nav className={styles.nav} aria-label="관리자">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={juryHref(href)} aria-current={current(path, href) ? 'page' : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
