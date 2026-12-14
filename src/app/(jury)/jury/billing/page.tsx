import { PageHeader } from '../page-layout';
import { JuryChrome } from '../ui';
import { loadJuryShell } from '../load';
import { buttonClass } from '../jury-controls';
import { requestReviewDeposit } from './actions';
import {
  DEPOSIT_ACCOUNT,
  depositStatusSummary,
  DEPOSIT_KIND_LABEL,
  DEPOSIT_STATUS_LABEL,
  activeCreditPass,
  creditPurchaseOptions,
  formatCreditDay,
  formatKrw,
  REVIEW_PLANS,
  reviewCreditSummary,
  type CreditRequestKind,
} from '@/lib/jury-product/review-credit';
import { listTenantDeposits, loadTenantReviewCredit } from '@/lib/jury-product/review-credit-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import styles from '../jury.module.css';

const COPY: Record<string, string> = {
  saved: '입금 신청을 받았어요. 입금 확인을 기다려 주세요.',
  pending: '확인 대기인 신청이 있어요.',
  'pass-active': '남은 횟수가 있는 동안에는 같은 상품을 현재 이용권에 더합니다.',
  future: '이미 시작 전인 이용권이 있어요.',
  'too-soon': '신청 내용을 확인하지 못했어요.',
  invalid: '신청 내용을 확인하지 못했어요.',
  consent: '금액과 이용권 제공 시작 후 청약철회 제한을 확인해 주세요.',
  forbidden: '이용권 신청은 소유자와 관리자만 할 수 있어요.',
  unavailable: '지금은 신청을 저장하지 못했어요.',
};

export const metadata = { title: '이용권 — AIsles Jury' };

export default async function JuryBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[] }>;
}) {
  const params = await searchParams;
  const result = typeof params.result === 'string' ? params.result : '';
  const { actor, notice } = await loadJuryShell(searchParams);
  const credit = actor.ok ? await loadTenantReviewCredit(actor.tenantId) : null;
  const deposits = actor.ok ? await listTenantDeposits(actor.tenantId) : [];
  const canManage = actor.ok && (actor.role === 'OWNER' || actor.role === 'ADMIN');
  const currentPass = credit ? activeCreditPass(credit) : null;
  const purchase = credit?.mode === 'metered'
    ? creditPurchaseOptions({
        now: new Date().toISOString(),
        pending: deposits.some((row) => row.status === 'REQUESTED'),
        futurePass: credit.futurePass,
        mode: credit.mode,
        activePass: currentPass,
        unpricedPass: credit.passActive && !currentPass,
      })
    : null;
  const offerGroups: Array<[CreditRequestKind, string]> = [
    ['UPGRADE', '상위 상품'],
    ['TOPUP', '횟수 충전'],
    ['PLAN', '상품'],
  ];
  return (
    <JuryChrome actor={actor} notice={notice}>
      <div className={styles.dashboardFrame}>
        <PageHeader crumbs={[{ label: '홈', href: juryHref('/') }, { label: '관리', href: juryHref('/settings') }, { label: '이용권' }]} title="이용권" />
        {COPY[result] ? <p role="status">{COPY[result]}</p> : null}
        {credit ? (
          <section className={styles.panel}>
            <h2>현재 이용</h2>
            <p>{reviewCreditSummary(credit)}</p>
            <p className={styles.muted}>화면 심사와 관찰은 횟수에 포함되지 않아요. 성공한 위원 심사만 1회 사용해요.</p>
          </section>
        ) : null}
        <section className={styles.panel}>
          <h2>상품</h2>
          {credit?.mode === 'open' ? <p>지금은 위원 심사 횟수에 제한이 없어요. 이용권을 신청하면 그 상품의 횟수로 바뀌어요.</p> : null}
          <table className={styles.table}>
            <thead>
              <tr><th>상품</th><th>금액</th><th>위원 심사</th></tr>
            </thead>
            <tbody>
              {REVIEW_PLANS.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{formatKrw(row.amountKrw)}</td>
                  <td>{row.reviewQuota}회</td>
                </tr>
              ))}
            </tbody>
          </table>
          {credit?.mode === 'metered' ? <p className={styles.muted}>이 표는 상품 정가예요. 신청에서 고른 금액이 입금할 금액이에요.</p> : null}
        </section>
        <section className={styles.panel}>
          <h2>입금 계좌</h2>
          <p>{DEPOSIT_ACCOUNT.bankName} {DEPOSIT_ACCOUNT.accountNumber}</p>
          <p>예금주 {DEPOSIT_ACCOUNT.holder}</p>
          <p className={styles.muted}>{credit?.mode === 'metered' ? '신청에서 고른 금액이 입금할 금액이에요.' : '화면에 적힌 금액이 입금할 금액이에요.'}</p>
        </section>
        {purchase ? (
          <section className={styles.panel}>
            <h2>신청</h2>
            {canManage && purchase.offers.length > 0 ? (
              <form action={requestReviewDeposit}>
                {offerGroups.map(([kind, heading]) => {
                  const rows = purchase.offers.filter((offer) => offer.kind === kind);
                  if (rows.length === 0) return null;
                  return (
                    <fieldset key={kind}>
                      <legend>{heading}</legend>
                      {rows.map((offer) => (
                        <label key={offer.choice} className={styles.row}>
                          <input type="radio" name="choice" value={offer.choice} defaultChecked={offer.choice === purchase.offers[0]?.choice} />
                          <span>{offer.label}. {offer.summary}</span>
                        </label>
                      ))}
                    </fieldset>
                  );
                })}
                <label className={styles.row}>
                  <span className={styles.label}>입금자명</span>
                  <input name="depositorName" required maxLength={80} autoComplete="name" />
                </label>
                <label className={styles.row}>
                  <input type="checkbox" name="serviceStart" value="yes" required />
                  <span>표시된 금액으로 입금하면 확인 시각에 이용권 제공이 시작되고, 시작된 뒤에는 사용한 횟수를 되돌리지 못하는 점을 확인해요.</span>
                </label>
                <p><button className={buttonClass('primary')} type="submit">입금 신청</button></p>
              </form>
            ) : (
              <p>{canManage
                ? purchase.blocked === 'pending'
                  ? '확인 대기인 신청이 있어요.'
                  : purchase.blocked === 'future'
                    ? '이미 예약된 이용권이 있어요.'
                    : purchase.blocked === 'unpriced'
                      ? '이 이용권에는 상품 정보가 없어 변경과 충전을 신청할 수 없어요.'
                      : '지금은 새 입금 신청을 받지 않아요.'
                : '잔여 횟수만 볼 수 있어요. 신청은 소유자와 관리자가 해요.'}</p>
            )}
          </section>
        ) : null}
        {deposits.length > 0 ? (
          <section className={styles.panel}>
            <h2>신청 이력</h2>
            <p>{depositStatusSummary(deposits)}</p>
            <p className={styles.muted}>확인 대기는 입금을 확인하기 전이에요. 입금 확인은 횟수가 반영된 신청이에요.</p>
            <table className={styles.table}>
              <thead>
                <tr><th>상품</th><th>금액</th><th>횟수</th><th>신청일</th><th>상태</th></tr>
              </thead>
              <tbody>
                {deposits.map((row) => (
                  <tr key={row.id}>
                    <td>{DEPOSIT_KIND_LABEL[row.kind]} · {row.planName}</td>
                    <td>{formatKrw(row.amountKrw)}</td>
                    <td>{row.reviewQuota}회</td>
                    <td>{formatCreditDay(row.requestedAt)}</td>
                    <td>{DEPOSIT_STATUS_LABEL[row.status as keyof typeof DEPOSIT_STATUS_LABEL] ?? row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
      </div>
    </JuryChrome>
  );
}
