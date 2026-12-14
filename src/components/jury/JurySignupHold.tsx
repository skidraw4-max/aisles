'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { juryHref } from '@/lib/jury-product/jury-url';
import { getLegalContactEmail } from '@/lib/legal-site';
import { FirstRunPath } from './FirstRunPath';
import styles from './jury-entry.module.css';

export function JurySignupHold({
  kind,
  reason,
}: {
  kind: 'pending' | 'rejected';
  reason?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const leave = async () => {
    setPending(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace(juryHref('/'));
    router.refresh();
  };

  return (
    <section className={styles.screen}>
      <div className={styles.frame}>
        <h1 className={styles.brand}>AIsles Jury</h1>
        <p className={styles.studio}>by AIsles Studio</p>
        <h2 className={styles.loginTitle}>
          {kind === 'pending' ? '가입 승인을 기다리고 있어요' : '가입이 승인되지 않았어요'}
        </h2>
        {kind === 'pending' ? (
          <>
            <p className={styles.copy}>상태: 승인 대기</p>
            <p className={styles.copy}>안내 메일은 {getLegalContactEmail()}에서 옵니다. 메일이 오지 않으면 다시 확인을 눌러 주세요.</p>
            <FirstRunPath
              current="approval"
              action={<Link className={styles.primary} href={juryHref('/access')}>다시 확인</Link>}
            />
          </>
        ) : kind === 'rejected' ? (
          <p className={styles.copy}>{reason || '가입이 승인되지 않았어요.'}</p>
        ) : null}
        <div className={styles.actions}>
          {kind === 'rejected' ? <Link className={styles.primary} href={juryHref('/access')}>다시 확인</Link> : null}
          <button className={styles.google} type="button" onClick={() => void leave()} disabled={pending}>
            소개 화면으로
          </button>
        </div>
        <p className={styles.signup}>
          <button className={styles.textButton} type="button" onClick={() => void leave()} disabled={pending}>
            로그아웃
          </button>
        </p>
      </div>
    </section>
  );
}
