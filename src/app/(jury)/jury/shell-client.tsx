'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { ClipboardCheck, FileSearch, House, Layers, type LucideIcon, ScrollText, Settings, UserPlus, Wrench } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { juryHref } from '@/lib/jury-product/jury-url';
import { jurySectionLabel, MOBILE_NAV_QUERY, PRODUCT_NAV } from '@/lib/jury-product/product-nav';
import styles from './jury.module.css';
import { StatusBadge, buttonClass } from './jury-controls';

const NAV_GROUPS = [
  ['대시보드', ['홈']],
  ['심사 업무', ['심사 요청', '결과']],
  ['개선 관리', ['개선', '감사 이력']],
  ['서비스 관리', ['서비스', '관리']],
] as const;

/** I-085: one lucide icon per product nav item, keyed by label. */
const NAV_ICONS: Record<(typeof PRODUCT_NAV)[number]['label'], LucideIcon> = {
  홈: House,
  '심사 요청': FileSearch,
  결과: ClipboardCheck,
  서비스: Layers,
  개선: Wrench,
  '감사 이력': ScrollText,
  관리: Settings,
};

export function ProductNav({ account, viewOnly = false, signupAdmin = false }: { account?: ReactNode; viewOnly?: boolean; signupAdmin?: boolean }) {
  const pathname = usePathname() ?? '';
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const section = jurySectionLabel(pathname);

  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia(MOBILE_NAV_QUERY);
    const previousOverflow = document.body.style.overflow;
    const lock = () => {
      document.body.style.overflow = media.matches ? 'hidden' : previousOverflow;
    };
    lock();
    if (media.matches) panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (!media.matches) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = navRef.current;
      if (!root) return;
      const nodes = [...root.querySelectorAll<HTMLElement>('a, button, input, select, textarea')].filter((node) => !node.hasAttribute('disabled') && node.tabIndex >= 0);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onChange = () => {
      lock();
      if (media.matches) panelRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    media.addEventListener('change', onChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      media.removeEventListener('change', onChange);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <nav ref={navRef} className={styles.navWrap} aria-label="Jury">
      <div className={styles.menuBar}>
        <p className={styles.srOnly}>AIsles Jury</p>
        <p className={styles.menuCurrent}>
          {section}
          {viewOnly ? <StatusBadge status="VIEW_ONLY" title="열람자 역할은 내용을 볼 수만 있어요.">보기 전용</StatusBadge> : null}
        </p>
        <button
          ref={buttonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="jury-nav"
          onClick={() => (open ? close() : setOpen(true))}
        >
          {open ? '닫기' : '메뉴'}
        </button>
      </div>
      {open ? <button type="button" className={styles.menuBackdrop} aria-label="메뉴 닫기" tabIndex={-1} onClick={close} /> : null}
      <div id="jury-nav" ref={panelRef} tabIndex={-1} className={open ? `${styles.navPanel} ${styles.navOpen}` : styles.navPanel}>
        <p className={styles.navBrand}><span className={styles.navMark} aria-hidden="true">A</span>AIsles Jury</p>
        {NAV_GROUPS.map(([title, labels]) => (
          <div key={title}>
            <p className={styles.navGroup}>{title}</p>
            <ul className={styles.nav}>
              {PRODUCT_NAV.filter((item) => (labels as readonly string[]).includes(item.label)).map((item) => {
                const dashboard = PRODUCT_NAV[0].href;
                const Icon = NAV_ICONS[item.label];
                const active = item.href === dashboard ? pathname === dashboard || pathname === '/' || pathname === '/jury' : pathname === item.href || pathname.startsWith(`${item.href}/`) || pathname === bareNavPath(item.href) || pathname.startsWith(`${bareNavPath(item.href)}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={active ? styles.navActive : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              {title === '서비스 관리' && signupAdmin ? (
                <li>
                  <Link
                    href={juryHref('/signups')}
                    aria-current={pathname.endsWith('/signups') ? 'page' : undefined}
                    className={pathname.endsWith('/signups') ? styles.navActive : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <UserPlus size={16} aria-hidden="true" />
                    가입 관리
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>
        ))}
        <div className={styles.menuAccount}>{account}</div>
      </div>
    </nav>
  );
}

function bareNavPath(href: string): string {
  if (href.startsWith('http://') || href.startsWith('https://')) {
    try {
      return new URL(href).pathname;
    } catch {
      return href;
    }
  }
  return href;
}

export function OnboardingSubmit({
  label,
  pendingLabel,
  name,
  value,
}: {
  label: string;
  pendingLabel: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={buttonClass('secondary')} type="submit" name={name} value={value} disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className={buttonClass('secondary')}
      onClick={async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.replace(juryHref('/'));
        router.refresh();
      }}
    >
      로그아웃
    </button>
  );
}
