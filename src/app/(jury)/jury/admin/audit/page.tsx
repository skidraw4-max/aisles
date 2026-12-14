import { formatAuditChange } from '@/lib/jury-product/admin-console';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { listAdminAudits } from '@/lib/jury-product/admin-store';
import { formatKstFull } from '../../review-summary-format';
import styles from '../admin.module.css';

const ACTION: Record<string, string> = {
  'signup.approve': '가입 승인',
  'signup.reject': '가입 거절',
  'deposit.create': '입금 신청 등록',
  'deposit.confirm': '입금 확인',
  'deposit.mismatch': '입금 불일치',
  'deposit.cancel': '입금 취소',
  'pass.create': '이용권 부여',
  'pass.adjust': '이용권 조정',
  'allowance.set': '무료 횟수 조정',
};

export const metadata = { title: '관리자 작업 이력 — AIsles Jury' };

export default async function AdminAuditPage() {
  const gate = await requireJuryOperator();
  if (!gate.ok) return null;
  const rows = await listAdminAudits().catch(() => null);
  return (
    <>
      <h1>작업 이력</h1>
      <p className={styles.lead}>누가, 어떤 대상의 값을 바꿨는지 최근 기록입니다.</p>
      {rows === null ? <p role="alert">작업 이력을 불러오지 못했어요.</p> : null}
      {rows && rows.length === 0 ? <p className={styles.note}>저장된 관리자 작업이 없어요.</p> : null}
      {rows && rows.length > 0 ? (
        <div className={styles.sheetWrap}>
          <table className={styles.sheet}>
            <thead>
              <tr><th>시각</th><th>관리자</th><th>작업</th><th>대상</th><th>변경</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{formatKstFull(row.createdAt)}</td>
                  <td>{row.actor}</td>
                  <td>{ACTION[row.action] ?? row.action}</td>
                  <td>{row.targetUser ?? row.targetTenantId ?? ''}</td>
                  <td>{formatAuditChange(row.before, row.after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
