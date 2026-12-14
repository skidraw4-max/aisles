'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

const TARGETS = new Set(['screen-audit-title', 'scope', 'account', 'observe']);

/** After a service action link, scroll to that step. Tab changes without a fragment stay put. */
export function FocusHash() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    const id = window.location.hash.replace(/^#/, '');
    if (!TARGETS.has(id)) return;
    const scroll = () => document.getElementById(id)?.scrollIntoView({ block: 'start' });
    scroll();
    const timer = window.setTimeout(scroll, 50);
    return () => window.clearTimeout(timer);
  }, [pathname, search]);
  return null;
}
