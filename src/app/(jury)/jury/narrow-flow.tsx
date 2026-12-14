'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './jury.module.css';

/** Keeps a details element open on wide screens and closed on the console's narrow breakpoint. */
export function DesktopOpen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 721px)');
    const apply = () => {
      const details = ref.current?.querySelector('details');
      if (details) details.open = query.matches;
    };
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Shows the first rows, then a 더 보기 control. Wide screens keep every row visible. */
export function EvidenceList({ extraCount, children }: { extraCount: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.evidenceList} data-more={open ? 'open' : 'closed'}>
      {children}
      {extraCount > 0 ? (
        <button type="button" className={styles.evidenceMoreButton} onClick={() => setOpen(true)} hidden={open}>
          더 보기
        </button>
      ) : null}
    </div>
  );
}
