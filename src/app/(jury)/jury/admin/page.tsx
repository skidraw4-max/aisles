import Link from 'next/link';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { listAdminDeposits, listAdminSignups, loadAdminDashboard } from '@/lib/jury-product/admin-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import { userLabel } from '@/lib/jury-product/ui-labels';
import styles from './admin.module.css';

export const metadata = { title: '관리자 — AIsles Jury' };

export default async function JuryAdminHome() {
  const gate = await requireJuryOperator();
  if (!gate.ok) return null;
  const [data, signups, deposits] = await Promise.all([
    loadAdminDashboard().catch(() => null),
    listAdminSignups().catch(() => []),
    listAdminDeposits().catch(() => []),
  ]);
  if (!data) return <p role="alert">관리자 현황을 불러오지 못했어요.</p>;
  const pendingSignups = signups.filter((row) => row.status === 'PENDING');
  const pendingDeposits = deposits.filter((row) => row.status === 'REQUESTED');
  return (
    <>
      <h1>대시보드</h1>
      <p className={styles.lead}>오늘 확인할 가입과 입금을 먼저 처리합니다.</p>
      <section className={styles.grid} aria-label="현황">
        <Link className={styles.card} href={juryHref('/admin/signups')}><p>가입 승인 대기</p><strong>{data.pendingSignups}</strong></Link>
        <Link className={styles.card} href={juryHref('/admin/deposits')}><p>입금 확인 대기</p><strong>{data.pendingDeposits}</strong></Link>
        <Link className={styles.card} href={juryHref('/admin/organizations')}><p>유료 이용 조직</p><strong>{data.paidOrgs}</strong></Link>
      </section>
      <section>
        <h2>오늘 처리할 일</h2>
        {pendingSignups.length === 0 && pendingDeposits.length === 0 ? <p className={styles.note}>처리할 대기 건이 없어요.</p> : (
          <ul className={styles.queue}>
            {pendingSignups.map((row) => (
              <li key={row.userId}><Link href={juryHref('/admin/signups', { user: row.userId })}><span>{row.email}</span><span>가입 승인</span></Link></li>
            ))}
            {pendingDeposits.map((row) => (
              <li key={row.id}><Link href={juryHref('/admin/deposits')}><span>{row.tenantName} · {row.depositorName}</span><span>입금 확인</span></Link></li>
            ))}
          </ul>
        )}
      </section>
      <section className={styles.card} aria-label="심사 현황">
        <h2>전체 심사 현황</h2>
        {data.reviews.length === 0 ? <p>저장된 심사가 없어요.</p> : (
          <ul>
            {data.reviews.map((row) => <li key={row.status}>{userLabel(row.status)} {row.count}건</li>)}
          </ul>
        )}
      </section>
      <p className={styles.note}>이용권이나 무료 횟수가 없는 조직은 가입 승인만으로 이용합니다.</p>
    </>
  );
}
