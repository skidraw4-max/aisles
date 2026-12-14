import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { juryHref } from '@/lib/jury-product/jury-url';
import { AdminNav } from './admin-nav';
import styles from './admin.module.css';

export default async function JuryAdminLayout({ children }: { children: React.ReactNode }) {
  const gate = await requireJuryOperator();
  if (!gate.ok && gate.reason === 'unauthenticated') redirect(juryHref('/login'));
  if (!gate.ok) {
    return <p className={styles.note} role="alert">{gate.reason === 'unavailable' ? '관리자 정보를 불러오지 못했어요.' : '관리자만 이 화면을 볼 수 있어요.'}</p>;
  }
  return (
    <div className={styles.frame}>
      <aside className={styles.rail}>
        <p className={styles.brand}>운영</p>
        <AdminNav />
      </aside>
      <div className={styles.main}>
        <header className={styles.top}>
          <p>AIsles Jury 운영 · {gate.email}</p>
          <Link href={juryHref('/')}>회원 콘솔</Link>
        </header>
        {children}
      </div>
    </div>
  );
}
