import Link from 'next/link';
import { kstInputDate } from '@/lib/jury-product/admin-console';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { listAdminPasses } from '@/lib/jury-product/admin-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import { formatKstFull } from '../../review-summary-format';
import { buttonClass } from '../../jury-controls';
import { savePass } from '../actions';
import styles from '../admin.module.css';

const COPY: Record<string, string> = {
  saved: '이용권을 저장했어요.',
  invalid: '이용권 정보를 확인하지 못했어요.',
  missing: '조직이나 이용권을 찾지 못했어요.',
  unavailable: '저장하지 못했어요.',
};

const STATUS: Record<string, string> = { ACTIVE: '이용 중', EXPIRED: '만료', REVOKED: '중지' };

export const metadata = { title: '이용권 — AIsles Jury' };

export default async function AdminPassesPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; pass?: string }>;
}) {
  const gate = await requireJuryOperator();
  if (!gate.ok) return null;
  const params = await searchParams;
  const notice = params.result && COPY[params.result] ? COPY[params.result] : null;
  const passId = params.pass && /^[A-Za-z0-9-]{1,80}$/.test(params.pass) ? params.pass : null;
  const rows = await listAdminPasses().catch(() => null);
  const selected = rows?.find((row) => row.id === passId) ?? null;
  return (
    <>
      <h1>이용권</h1>
      <p className={styles.lead}>조직별 잔여 심사 횟수입니다. 수정은 해당 행의 조정에서 합니다.</p>
      {notice ? <p role="status">{notice}</p> : null}
      {passId && !selected ? <p role="alert">이용권을 찾지 못했어요.</p> : null}
      {selected ? (
        <section className={styles.card}>
          <h2>{selected.tenantName} 조정</h2>
          <form className={styles.form} action={savePass}>
            <input type="hidden" name="passId" value={selected.id} />
            <input type="hidden" name="tenantId" value={selected.tenantId} />
            <label>상태
              <select name="status" defaultValue={selected.status}>
                <option value="ACTIVE">이용 중</option>
                <option value="EXPIRED">만료</option>
                <option value="REVOKED">중지</option>
              </select>
            </label>
            <label>제공 심사 횟수 <input name="quota" type="number" min={1} max={10000} defaultValue={selected.reviewQuota} required /></label>
            <label>사용 심사 횟수 <input name="used" type="number" min={0} max={10000} defaultValue={selected.reviewUsed} required /></label>
            <label>시작일 <input name="startsAt" type="date" defaultValue={kstInputDate(selected.startsAt)} required /></label>
            <button className={buttonClass('primary')} type="submit">이용권 저장</button>
          </form>
        </section>
      ) : null}
      {rows === null ? <p role="alert">이용권을 불러오지 못했어요.</p> : null}
      {rows && rows.length === 0 ? <p className={styles.note}>등록된 이용권이 없어요.</p> : null}
      {rows && rows.length > 0 ? (
        <div className={styles.sheetWrap}>
          <table className={styles.sheet}>
            <thead>
              <tr><th>조직</th><th>상태</th><th className={styles.wide}>시작</th><th>잔여</th><th className={styles.wide}>제공</th><th className={styles.wide}>사용</th><th>조정</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.tenantName}</td>
                  <td>{STATUS[row.status] ?? row.status}</td>
                  <td className={styles.wide}>{formatKstFull(row.startsAt)}</td>
                  <td className={styles.remain}>{row.remaining}</td>
                  <td className={styles.wide}>{row.reviewQuota}</td>
                  <td className={styles.wide}>{row.reviewUsed}</td>
                  <td><Link href={juryHref('/admin/passes', { pass: row.id })}>조정</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
