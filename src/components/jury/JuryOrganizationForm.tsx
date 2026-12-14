'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createJuryOrganization } from '@/app/(jury)/jury/organization/actions';
import { firstRunManualHref } from '@/lib/jury-product/first-run-path';
import { juryHref } from '@/lib/jury-product/jury-url';
import { FirstRunPath } from './FirstRunPath';
import styles from './jury-entry.module.css';

export function JuryOrganizationForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.set('organizationName', name);
      const result = await createJuryOrganization(formData);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      router.push(juryHref('/'));
      router.refresh();
    } catch {
      setMessage('조직을 만들 수 없어요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={styles.screen}>
      <div className={styles.frame}>
        <h1 className={styles.brand}>AIsles Jury</h1>
        <p className={styles.studio}>by AIsles Studio</p>
        <h2 className={styles.loginTitle}>조직 만들기</h2>
        <FirstRunPath current="org" />
        <p className={styles.copy}>AIsles Jury를 사용하려면 조직을 만드세요. 이미 속한 조직이 있어도 새 조직을 만들 수 있어요. 새 조직은 지금 조직의 심사와 서비스를 옮기지 않아요.</p>
        <form className={styles.form} onSubmit={handleCreate}>
          <label className={styles.field}>
            조직 이름
            <input
              name="organizationName"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="organization"
              required
            />
          </label>
          {message ? <p className={styles.alert} role="alert">{message}</p> : null}
          <button className={styles.primary} type="submit" disabled={loading}>
            조직 만들기
          </button>
          <a className={styles.manualLink} href={firstRunManualHref('organization')} target="_blank" rel="noopener noreferrer">매뉴얼 해당 절</a>
        </form>
      </div>
    </section>
  );
}
