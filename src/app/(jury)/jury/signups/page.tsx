import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import listStyles from '@/components/jury/invitation.module.css';
import { requireJuryOperator } from '@/lib/jury-product/admin-guard';
import { isJurySignupAdmin } from '@/lib/jury-product/signup-gate';
import { listSignupQueue } from '@/lib/jury-product/signup-gate-store';
import { juryHref } from '@/lib/jury-product/jury-url';
import { formatKstFull } from '../review-summary-format';
import { PageHeader } from '../page-layout';
import { buttonClass } from '../jury-controls';
import { JuryChrome } from '../ui';
import { loadJuryShell, readJurySessionEmail } from '../load';
import { decideJurySignup } from './actions';

export const metadata: Metadata = {
  title: '가입 관리 — AIsles Jury',
};

const RESULT_COPY: Record<string, string> = {
  saved: '가입 상태를 저장했어요.',
  forbidden: '가입 관리 권한이 없어요.',
  'reason-required': '거절 사유를 입력해 주세요.',
  'reason-too-long': '거절 사유는 500자까지 입력할 수 있어요.',
  invalid: '요청을 처리하지 못했어요.',
  self: '자신의 가입 상태는 이 화면에서 바꾸지 않아요.',
  missing: '해당 가입 신청을 찾지 못했어요.',
  unavailable: '가입 상태를 저장할 수 없어요.',
};

export default async function JurySignupsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[] }>;
}) {
  const operator = await requireJuryOperator();
  if (operator.ok) redirect(juryHref('/admin/signups'));
  const { actor, notice } = await loadJuryShell(searchParams);
  const params = await searchParams;
  const raw = Array.isArray(params.result) ? params.result[0] : params.result;
  const result = raw && RESULT_COPY[raw] ? RESULT_COPY[raw] : null;
  const admin = isJurySignupAdmin(await readJurySessionEmail());
  const queue = actor.ok && admin ? await listSignupQueue().catch(() => null) : null;

  return (
    <JuryChrome actor={actor} notice={notice}>
      <PageHeader
        crumbs={[{ label: '홈', href: '/jury' }, { label: '가입 관리' }]}
        title="가입 관리"
        description="이메일 인증이 끝난 가입 신청을 승인하거나, 사유와 함께 거절해요."
      />
      {result ? <p role="status">{result}</p> : null}
      {!admin ? <p role="alert">가입 관리 담당만 이 화면을 사용할 수 있어요.</p> : null}
      {admin && queue === null ? <p role="alert">가입 신청을 불러오지 못했어요.</p> : null}
      {admin && queue && queue.length === 0 ? <p className={listStyles.empty}>대기 중인 가입 신청이 없어요.</p> : null}
      {admin && queue && queue.length > 0 ? (
        <div className={listStyles.tableWrap}>
          <table className={listStyles.table}>
            <thead>
              <tr>
                <th>이메일</th>
                <th>신청 시각</th>
                <th>상태</th>
                <th>결정</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((row) => (
                <tr key={row.userId}>
                  <td data-label="이메일"><span className={listStyles.ellipsisText} title={row.email}>{row.email}</span></td>
                  <td data-label="신청 시각" className={listStyles.nowrapCell}>{formatKstFull(row.createdAt)}</td>
                  <td data-label="상태" className={listStyles.nowrapCell}>{row.status === 'PENDING' ? '승인 대기' : '거절됨'}</td>
                  <td data-label="결정">
                    {row.rejectionReason ? <p>{row.rejectionReason}</p> : null}
                    <form action={decideJurySignup}>
                      <input type="hidden" name="userId" value={row.userId} />
                      <p>
                        <label>
                          거절 사유
                          <textarea name="reason" maxLength={500} rows={2} defaultValue={row.rejectionReason ?? ''} />
                        </label>
                      </p>
                      <p>다음 상태: 승인하면 가입이 허용되고, 거절하면 사유와 함께 거절됨으로 남아요.</p>
                      <p>
                        <button className={buttonClass('primary')} type="submit" name="decision" value="approve">승인</button>
                        {' '}
                        <button className={buttonClass('danger')} type="submit" name="decision" value="reject">거절</button>
                      </p>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </JuryChrome>
  );
}
