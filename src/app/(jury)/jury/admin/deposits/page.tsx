import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { DEPOSIT_KIND_LABEL } from '@/lib/jury-product/review-credit';
import { listAdminDeposits, listAdminOrganizations } from '@/lib/jury-product/admin-store';
import { formatKstFull } from '../../review-summary-format';
import { buttonClass } from '../../jury-controls';
import { createDeposit, settleDeposit } from '../actions';
import { ConfirmSubmit } from '../confirm-submit';
import styles from '../admin.module.css';

const COPY: Record<string, string> = {
  saved: '입금 내역을 저장했어요.',
  settled: '이미 처리된 입금이에요. 이용권을 다시 만들지 않았어요.',
  invalid: '입금 정보를 확인하지 못했어요.',
  missing: '조직이나 입금 내역을 찾지 못했어요.',
  unavailable: '저장하지 못했어요.',
};

const STATUS: Record<string, string> = {
  REQUESTED: '확인 대기',
  CONFIRMED: '입금 확인',
  MISMATCH: '불일치',
  CANCELLED: '취소',
};

export const metadata = { title: '입금 — AIsles Jury' };

export default async function AdminDepositsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string }>;
}) {
  const gate = await requireJuryOperator();
  if (!gate.ok) return null;
  const params = await searchParams;
  const notice = params.result && COPY[params.result] ? COPY[params.result] : null;
  const [rows, orgs] = await Promise.all([
    listAdminDeposits().catch(() => null),
    listAdminOrganizations().catch(() => []),
  ]);
  const pending = rows?.filter((row) => row.status === 'REQUESTED') ?? [];
  const done = rows?.filter((row) => row.status !== 'REQUESTED') ?? [];
  return (
    <>
      <h1>입금</h1>
      <p className={styles.lead}>확인 대기 입금을 먼저 처리합니다. 확인하면 이용권이 한 번만 만들어집니다.</p>
      {notice ? <p role="status">{notice}</p> : null}
      <section className={styles.card}>
        <h2>신청 등록</h2>
        <form action={createDeposit}>
          <div className={styles.pair}>
            <fieldset className={styles.form}>
              <legend>누구와 얼마</legend>
              <label>조직
                <select name="tenantId" required>
                  <option value="">선택</option>
                  {(orgs ?? []).map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>
              </label>
              <label>금액(원) <input name="amountKrw" type="number" min={1} required /></label>
              <label>조직 코드 <input name="orgCode" maxLength={40} required /></label>
              <label>입금자 <input name="depositorName" maxLength={80} required /></label>
            </fieldset>
            <fieldset className={styles.form}>
              <legend>횟수</legend>
              <label>부여 심사 횟수 <input name="reviewQuota" type="number" min={1} max={10000} required /></label>
              <label>이용 시작일 <input name="startsAt" type="date" required /></label>
            </fieldset>
          </div>
          <p><button className={buttonClass('primary')} type="submit">신청 등록</button></p>
        </form>
      </section>
      {rows === null ? <p role="alert">입금 내역을 불러오지 못했어요.</p> : null}
      <h2>확인 대기</h2>
      {rows && pending.length === 0 ? <p className={styles.note}>확인 대기 입금이 없어요.</p> : null}
      {pending.length > 0 ? <DepositTable rows={pending} pending /> : null}
      <h2>처리된 내역</h2>
      {rows && done.length === 0 ? <p className={styles.note}>처리된 입금이 없어요.</p> : null}
      {done.length > 0 ? <DepositTable rows={done} pending={false} /> : null}
    </>
  );
}

function DepositTable({
  rows,
  pending,
}: {
  rows: Array<{ id: string; tenantName: string; amountKrw: number; orgCode: string; depositorName: string; requestedAt: string; status: string; reviewQuota: number; kind: string }>;
  pending: boolean;
}) {
  return (
    <div className={styles.sheetWrap}>
      <table className={styles.sheet}>
        <thead>
          <tr><th>조직</th><th>금액</th><th className={styles.wide}>조직 코드</th><th>입금자</th><th className={styles.wide}>신청 시각</th><th>상태</th><th>처리</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.tenantName}</td>
              <td>{row.amountKrw.toLocaleString('ko-KR')}원</td>
              <td className={styles.wide}>{row.orgCode}</td>
              <td>{row.depositorName}</td>
              <td className={styles.wide}>{formatKstFull(row.requestedAt)}</td>
              <td>{STATUS[row.status] ?? row.status} · {DEPOSIT_KIND_LABEL[row.kind as keyof typeof DEPOSIT_KIND_LABEL] ?? row.kind}</td>
              <td>
                {pending ? (
                  <form action={settleDeposit}>
                    <input type="hidden" name="depositId" value={row.id} />
                    <button className={buttonClass('primary')} type="submit" name="decision" value="confirm">입금 확인</button>
                    {' '}
                    <ConfirmSubmit className={buttonClass('secondary')} name="decision" value="mismatch" message="이 입금을 불일치로 처리할까요?">불일치</ConfirmSubmit>
                    {' '}
                    <ConfirmSubmit className={buttonClass('danger')} name="decision" value="cancel" message="이 입금 신청을 취소할까요?">취소</ConfirmSubmit>
                  </form>
                ) : <span>심사 {row.reviewQuota}회</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
