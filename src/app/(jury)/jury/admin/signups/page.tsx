import Link from 'next/link';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { listAdminSignups, loadAdminSignup } from '@/lib/jury-product/admin-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import { formatKstFull } from '../../review-summary-format';
import { SignupDecisionForm } from '../signup-decision-form';
import styles from '../admin.module.css';

const COPY: Record<string, string> = {
  saved: '가입 상태를 저장했어요.',
  forbidden: '관리자만 처리할 수 있어요.',
  'reason-required': '거절 사유를 입력해 주세요.',
  'reason-too-long': '거절 사유는 500자까지 입력할 수 있어요.',
  invalid: '요청을 처리하지 못했어요.',
  self: '자신의 가입 상태는 이 화면에서 바꾸지 않아요.',
  missing: '해당 가입 신청을 찾지 못했어요.',
  unavailable: '가입 상태를 저장할 수 없어요.',
};

const STATUS: Record<string, string> = { PENDING: '승인 대기', APPROVED: '승인', REJECTED: '거절' };

export const metadata = { title: '가입 승인 — AIsles Jury' };

export default async function AdminSignupsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; user?: string }>;
}) {
  const gate = await requireJuryOperator();
  if (!gate.ok) return null;
  const params = await searchParams;
  const notice = params.result && COPY[params.result] ? COPY[params.result] : null;
  const userId = params.user && /^[A-Za-z0-9-]{1,80}$/.test(params.user) ? params.user : null;
  const [queue, detail] = await Promise.all([
    listAdminSignups().catch(() => null),
    userId ? loadAdminSignup(userId).catch(() => null) : Promise.resolve(null),
  ]);
  return (
    <>
      <h1>가입 승인</h1>
      <p className={styles.lead}>대기 회원을 고른 뒤 승인하거나, 사유를 적고 거절합니다.</p>
      {notice ? <p role="status">{notice}</p> : null}
      {queue === null ? <p role="alert">가입 신청을 불러오지 못했어요.</p> : null}
      {queue && queue.length === 0 ? <p className={styles.note}>대기 중인 가입 신청이 없어요.</p> : null}
      {queue && queue.length > 0 ? (
        <div className={styles.split}>
          <div className={styles.sheetWrap}>
            <table className={styles.sheet}>
              <thead>
                <tr><th>이메일</th><th>신청 시각</th><th>상태</th></tr>
              </thead>
              <tbody>
                {queue.map((row) => (
                  <tr key={row.userId}>
                    <td><Link href={juryHref('/admin/signups', { user: row.userId })} aria-current={row.userId === userId ? 'page' : undefined}>{row.email}</Link></td>
                    <td>{formatKstFull(row.createdAt)}</td>
                    <td>{STATUS[row.status] ?? row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <aside className={styles.card}>
            {detail ? (
              <>
                <h2>회원 상세</h2>
                <p>{detail.email}</p>
                <p>{detail.username}</p>
                <p>가입 {formatKstFull(detail.joinedAt)}</p>
                <p>상태 {STATUS[detail.status] ?? detail.status}</p>
                {detail.decidedAt ? <p>처리 {formatKstFull(detail.decidedAt)}</p> : null}
                {detail.status !== 'APPROVED' ? (
                  <SignupDecisionForm userId={detail.userId} defaultReason={detail.rejectionReason ?? ''} />
                ) : null}
              </>
            ) : <p className={styles.note}>왼쪽 목록에서 회원을 선택하세요.</p>}
          </aside>
        </div>
      ) : null}
    </>
  );
}
