'use client';

import { useEffect, useState } from 'react';
import { juryHref } from '@/lib/jury-product/jury-url';
import styles from './jury.module.css';

const STEPS = [
  ['검증할 서비스 연결', '/services/new'],
  ['AI 심사 요청', '/evidence'],
  ['심사 결과 확인', '/reviews'],
  ['개선안 실행', '/improvements'],
  ['재검증', '/reviews'],
] as const;

function storageKey(userId: string): string {
  return `jury-flow-guide:${userId}`;
}

export function FlowGuide({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get('guide') === 'open';
    setOpen(forced || window.localStorage.getItem(storageKey(userId)) !== '1');
  }, [userId]);
  if (!open) return null;
  const dismiss = () => {
    window.localStorage.setItem(storageKey(userId), '1');
    const url = new URL(window.location.href);
    url.searchParams.delete('guide');
    window.history.replaceState(null, '', url);
    setOpen(false);
  };
  return (
    <section className={styles.flowGuide} role="dialog" aria-labelledby="flow-guide-title">
      <h2 id="flow-guide-title">이용 흐름</h2>
      <ol>
        {STEPS.map(([label, href]) => (
          <li key={label}><a href={juryHref(href)}>{label}</a></li>
        ))}
      </ol>
      <button type="button" onClick={dismiss}>건너뛰기</button>
    </section>
  );
}
