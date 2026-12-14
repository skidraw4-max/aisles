import Link from 'next/link';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { listAdminOrganizations, loadAdminOrganization } from '@/lib/jury-product/admin-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import { userLabel } from '@/lib/jury-product/ui-labels';
import { buttonClass } from '../../jury-controls';
import { saveAllowance } from '../actions';
import styles from '../admin.module.css';

const COPY: Record<string, string> = {
  saved: '무료 심사 횟수를 저장했어요.',
  invalid: '횟수를 확인하지 못했어요.',
  missing: '조직을 찾지 못했어요.',
  unavailable: '저장하지 못했어요.',
};

export const metadata = { title: '조직 — AIsles Jury' };

function usageLabel(row: { passActive: boolean; freeQuota: number | null }): string {
  if (row.passActive) return '유료';
  if (row.freeQuota == null) return '가입 승인';
  return '무료';
}

export default async function AdminOrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; tenant?: string }>;
}) {
  const gate = await requireJuryOperator();
  if (!gate.ok) return null;
  const params = await searchParams;
  const notice = params.result && COPY[params.result] ? COPY[params.result] : null;
  const tenantId = params.tenant && /^[A-Za-z0-9_-]{1,80}$/.test(params.tenant) ? params.tenant : null;
  const [rows, detail] = await Promise.all([
    listAdminOrganizations().catch(() => null),
    tenantId ? loadAdminOrganization(tenantId).catch(() => null) : Promise.resolve(null),
  ]);
  return (
    <>
      <h1>조직</h1>
      <p className={styles.lead}>조직의 구성원, 연결 서비스, 이용 상태를 확인합니다.</p>
      {notice ? <p role="status">{notice}</p> : null}
      {rows === null ? <p role="alert">조직 목록을 불러오지 못했어요.</p> : null}
      {rows && rows.length > 0 ? (
        <div className={styles.sheetWrap}>
          <table className={styles.sheet}>
            <thead>
              <tr><th>조직</th><th>구성원</th><th>이용 상태</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><Link href={juryHref('/admin/organizations', { tenant: row.id })} aria-current={row.id === tenantId ? 'page' : undefined}>{row.name}</Link></td>
                  <td>{row.members}</td>
                  <td>{usageLabel(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {detail ? (
        <section className={styles.cards}>
          <article className={styles.card}>
            <h2>구성원</h2>
            <ul>{detail.members.map((member) => <li key={member.email}>{member.email} · {userLabel(member.role)}</li>)}</ul>
          </article>
          <article className={styles.card}>
            <h2>연결 서비스</h2>
            {detail.connections.length === 0 ? <p>연결된 서비스가 없어요.</p> : (
              <ul>{detail.connections.map((connection) => <li key={`${connection.name}-${connection.kind}`}>{connection.name} · {userLabel(connection.kind)} · {userLabel(connection.status)}</li>)}</ul>
            )}
          </article>
          <article className={styles.card}>
            <h2>이용 상태</h2>
            <p>심사 요청 {detail.reviews}건 · 완료 {detail.completed}건</p>
            <p>{detail.creditSummary}</p>
            <p>무료 횟수 {detail.freeQuota ?? '설정 없음'}</p>
            <form className={styles.form} action={saveAllowance}>
              <input type="hidden" name="tenantId" value={detail.id} />
              <label>무료 심사 횟수 <input name="quota" type="number" min={0} max={10000} defaultValue={detail.freeQuota ?? 0} required /></label>
              <button className={buttonClass('primary')} type="submit">무료 횟수 저장</button>
            </form>
          </article>
        </section>
      ) : null}
    </>
  );
}
