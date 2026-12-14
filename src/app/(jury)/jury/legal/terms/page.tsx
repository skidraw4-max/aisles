import type { Metadata } from 'next';
import Link from 'next/link';
import { JuryLegalFooter } from '@/components/jury/JuryLegalFooter';
import { BUSINESS_INFO } from '@/lib/business-info';
import { getLegalContactEmail } from '@/lib/legal-site';
import {
  DEPOSIT_ACCOUNT,
  REVIEW_PLANS,
  TOPUP_PACKS,
  TRIAL_FREE_REVIEWS,
  formatKrw,
  type ReviewPlanId,
} from '@/lib/jury-product/review-credit';
import { juryHref } from '@/lib/jury-product/jury-url';
import { SEO_ROBOTS_PUBLIC } from '@/lib/seo-robots';
import styles from '../legal.module.css';

export const metadata: Metadata = {
  title: 'Jury 이용약관 — AIsles Jury',
  description: 'AIsles Jury 이용약관입니다.',
  robots: SEO_ROBOTS_PUBLIC,
};

const PLAN_ORDER: ReviewPlanId[] = ['light', 'standard', 'season'];

function plan(id: ReviewPlanId) {
  const row = REVIEW_PLANS.find((item) => item.id === id);
  if (!row) throw new Error(`missing plan ${id}`);
  return row;
}

export default function JuryTermsPage() {
  const email = getLegalContactEmail();
  const light = plan('light');
  const standard = plan('standard');
  const season = plan('season');
  return (
    <main className={styles.page}>
      <Link className={styles.back} href={juryHref('/')}>Jury로</Link>
      <h1 className={styles.title}>AIsles Jury 이용약관</h1>
      <p className={styles.updated}>시행일: 2026년 11월 15일</p>
      <article className={styles.prose}>
        <p>
          {BUSINESS_INFO.tradeName}(이하 &quot;운영자&quot;)가 제공하는 AIsles Jury(이하 &quot;Jury&quot;)의 이용 조건입니다.
          Jury는 연결한 서비스의 자료를 읽어 위원 심사를 하고, 결과와 개선, 재심사를 기록하는 서비스입니다.
        </p>
        <p>
          AIsle 커뮤니티(Lab, Gallery, Lounge, Build)의 게시와 댓글, 광고에 관한 사항은 aisleshub.com의 이용약관이 적용됩니다.
          Jury를 이용하는 범위에서는 이 약관이 우선합니다.
        </p>

        <h2>제1조 (운영자)</h2>
        <ul>
          <li>상호: {BUSINESS_INFO.tradeName}</li>
          <li>대표자: {BUSINESS_INFO.representativeName}</li>
          <li>사업자등록번호: {BUSINESS_INFO.businessRegistrationNumber}</li>
          <li>통신판매업 신고번호: {BUSINESS_INFO.mailOrderRegistrationNumber}</li>
          <li>주소: {BUSINESS_INFO.address}</li>
          <li>이메일: {email}</li>
        </ul>
        <p>운영자는 간이과세자이며 세금계산서를 발행하지 않습니다.</p>

        <h2>제2조 (정의)</h2>
        <ul>
          <li>조직: Jury를 사용하는 단위입니다. 이용권과 연결 서비스, 심사 기록은 조직에 속합니다.</li>
          <li>소유자, 관리자: 가입 승인 후의 조직에서 이용권 신청과 분야 설정을 저장할 수 있는 역할입니다.</li>
          <li>보기 전용: 잔여 횟수와 현재 분야를 볼 수 있고, 이용권 신청과 분야 저장은 할 수 없는 역할입니다.</li>
          <li>위원 심사: 연결한 서비스의 자료로 다섯 위원 심사를 새로 실행하거나, 실패했거나 중단된 위원 심사를 다시 실행하는 것입니다.</li>
          <li>이용권: 위원 심사 횟수를 정한 유료 이용 단위입니다. 남은 횟수는 날짜로 사라지지 않습니다.</li>
          <li>분야 위원: 고객이 목록에서 고른 분야 하나의 독립 의견입니다. 다섯 위원의 점수와 토론을 바꾸지 않습니다.</li>
        </ul>

        <h2>제3조 (가입과 승인)</h2>
        <p>Jury 계정은 이메일과 비밀번호 또는 Google 계정으로 만들 수 있습니다. 2026년 10월 30일 이후에 새로 만든 계정은 운영자의 승인이 끝나야 Jury를 사용합니다. 승인이 거절되면 거절 사유를 안내합니다.</p>
        <p>회원은 본인 정보를 정확히 제공하고, 계정을 본인만 사용합니다.</p>

        <h2>제4조 (서비스의 내용)</h2>
        <p>Jury는 서비스 연결, 근거 수집, 관찰, 화면 심사, 위원 심사와 결과 조회, 개선과 재심사 기록, 조직 기본 분야와 서비스 연결별 분야 설정, 이용권 잔여 횟수 표시와 입금 신청을 제공합니다.</p>
        <p>화면 심사, 관찰, 근거 수집, 이미 끝난 심사 결과의 다시 보기는 위원 심사 횟수에서 빠지지 않습니다.</p>
        <p>분야는 커머스, 교육, 의료, 금융, 지역 서비스, 콘텐츠 중에서 하나만 고릅니다. 문장은 고객이 직접 쓰지 못합니다. 연결에 값을 두면 그 값이 조직 기본값보다 우선합니다. 연결에서 비우기를 고르면 그 서비스는 다섯 위원만 심사합니다. 분야를 고르면 해당 심사에 모델 호출이 한 번 늘고, 토론과 보정 단계는 늘지 않습니다.</p>

        <h2>제5조 (무료 횟수와 기존 조직)</h2>
        <p>운영자가 새 조직에 부여하는 무료 위원 심사는 {TRIAL_FREE_REVIEWS}회입니다. 이 횟수는 판매 상품이 아니며, 고객이 금액을 입력하거나 기간을 정하지 못합니다. 무료 횟수가 있으면 그 횟수를 유료 이용권보다 먼저 사용합니다.</p>
        <p>이용권 기록과 무료 횟수 기록이 모두 없는 조직은 위원 심사 횟수에 제한이 없습니다. 그 조직이 유료 이용권을 신청하고 입금이 확인되면, 그 시각부터 신청한 상품의 횟수로 바뀝니다.</p>

        <h2>제6조 (이용권 상품)</h2>
        <p>표시된 금액이 입금할 금액입니다. 결제 수단은 계좌이체만 제공합니다.</p>
        <p>입금 계좌는 {DEPOSIT_ACCOUNT.bankName} {DEPOSIT_ACCOUNT.accountNumber}, 예금주 {DEPOSIT_ACCOUNT.holder}입니다.</p>
        <table className={styles.table}>
          <thead>
            <tr><th>상품</th><th>금액</th><th>위원 심사</th></tr>
          </thead>
          <tbody>
            {PLAN_ORDER.map((id) => {
              const row = plan(id);
              return (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{formatKrw(row.amountKrw)}</td>
                  <td>{row.reviewQuota}회</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p>고객은 금액, 횟수, 계좌를 직접 바꾸지 못합니다. 남은 횟수는 날짜로 사라지지 않습니다.</p>
        <p>남은 횟수가 없을 때 상품을 사면 그 상품의 전체 금액으로 새 이용권이 생기고, 사용 횟수는 0부터 시작합니다. 같은 상품을 남은 횟수가 있을 때 다시 사면 전체 금액을 받고, 그 상품의 전체 횟수가 현재 이용권에 더해집니다. 이미 사용한 횟수는 유지됩니다.</p>

        <h2>제7조 (상위 상품, 낮은 상품, 횟수 충전)</h2>
        <p>이용 중인 이용권이 있고 상품 정보가 있을 때의 변경입니다. 상품 정보가 없는 이용권, 시작 전 이용권, 확인 대기 중인 신청이 있으면 다른 입금 신청을 받지 않습니다. 조직당 확인 대기 신청은 하나입니다.</p>
        <p>상위 상품은 차액만 입금합니다. 입금이 확인되면 현재 이용권의 상품과 총 횟수가 바뀌고, 이미 사용한 횟수와 진행 중인 차감은 유지됩니다. 새 총 횟수보다 이미 사용한 횟수가 많으면 신청을 받지 않습니다.</p>
        <ul>
          <li>라이트에서 스탠다드: {formatKrw(standard.amountKrw - light.amountKrw)}, 총 {standard.reviewQuota}회</li>
          <li>라이트에서 시즌: {formatKrw(season.amountKrw - light.amountKrw)}, 총 {season.reviewQuota}회</li>
          <li>스탠다드에서 시즌: {formatKrw(season.amountKrw - standard.amountKrw)}, 총 {season.reviewQuota}회</li>
        </ul>
        <p>남은 횟수가 있는 동안 낮은 상품으로는 바꾸지 않습니다. 횟수를 다 쓴 뒤에 원하는 상품을 전체 금액으로 삽니다.</p>
        <p>횟수 충전은 현재 이용권의 총 횟수만 더합니다.</p>
        <ul>
          {PLAN_ORDER.map((id) => (
            <li key={id}>{plan(id).name}: {TOPUP_PACKS[id].reviewQuota}회, {formatKrw(TOPUP_PACKS[id].amountKrw)}</li>
          ))}
        </ul>
        <h2>제8조 (입금 확인과 차감)</h2>
        <p>소유자와 관리자가 입금자명을 적어 신청합니다. 이용권은 운영자가 신청 금액과 입금이 같은 것을 확인한 때에 생깁니다. 금액이 다르거나 신청이 취소되면 이용권은 생기지 않고, 이미 있는 이용권도 바뀌지 않습니다. 같은 입금을 다시 확인해도 이용권은 한 번만 적용됩니다.</p>
        <p>위원 심사를 시작하면 횟수 1회를 잡아 둡니다. 심사가 성공하면 그 1회가 사용됩니다. 실패하면 잡아 둔 횟수는 돌아가고 사용 횟수는 늘지 않습니다. 같은 심사 요청은 한 번만 잡아 둡니다. 남은 횟수가 없으면 심사 요청은 만들어지지 않습니다.</p>
        <p>홈, 서비스 연결, 화면 심사, 이미 끝난 결과 보기는 남은 횟수가 없어도 열립니다.</p>

        <h2>제9조 (청약철회와 반환)</h2>
        <p>신청 후 입금 확인 전에는 고객지원으로 취소를 요청할 수 있습니다. 확인 전에는 이용권이 시작되지 않습니다. 이미 입금한 금액은 입금자를 확인한 뒤 운영자가 반환합니다. 서비스 안에는 환불 버튼이 없습니다.</p>
        <p>입금이 확인되어 이용권 제공이 시작된 뒤에는 디지털 용역의 제공이 개시된 것으로 봅니다. 고객은 신청 화면에서 시작 시점과 이 제한을 확인합니다. 이미 사용한 횟수는 반환 대상이 아닙니다. 상위 상품으로 바뀐 현재 이용권도 서비스 안에서 고객이 되돌리지 못합니다.</p>
        <p>운영자의 고의 또는 중대한 과실로 신청한 심사를 제공하지 못한 경우에는 관련 법령에 따릅니다.</p>

        <h2>제10조 (연결 서비스에 대한 고객의 의무)</h2>
        <p>고객은 연결하는 사이트, 저장소, 계정, 측정 자료에 대해 심사에 필요한 권한을 가지고 있어야 합니다. 심사 전용 최소 권한 계정을 사용하는 것을 권장합니다.</p>
        <p>화면 관찰은 고객이 동의한 범위에서 읽기만 합니다. 저장, 제출, 삭제, 결제, 로그아웃으로 보이는 동작은 실행하지 않습니다. 자격증명은 암호화해 저장하고 화면과 로그에 표시하지 않으며, 심사 종료 또는 보관 기간이 끝나면 파기합니다. 화면 심사 스크린샷은 입력칸과 개인정보로 보이는 글자, 프로필 이미지를 가린 뒤 저장하고, 가리지 못하면 저장하지 않습니다. 스크린샷은 비공개로 14일 보관한 뒤 삭제합니다.</p>
        <p>고객 서비스의 이용자 개인정보가 자료에 포함되지 않도록 고객이 범위를 정합니다.</p>

        <h2>제11조 (심사 결과)</h2>
        <p>심사 결과와 분야 의견은 연결한 자료에 기초한 참고 의견입니다. 다섯 위원의 점수, 법적 판단, 매출, 학습 효과, 진단, 치료 효과, 의학적 안전, 수익, 손실, 원금 보장을 보증하지 않습니다. 분야 의견은 심사 근거가 아니며 종합 의견의 근거로 승격되지 않습니다.</p>
        <p>결과의 사용과, 그 결과에 따른 고객 서비스의 변경에 대한 책임은 고객에게 있습니다. 운영자는 결과의 완전성과 특정 목적 적합성을 보증하지 않습니다.</p>

        <h2>제12조 (자료의 처리)</h2>
        <p>운영자는 Jury 계정, 조직 구성, 연결 설정, 입금 신청, 이용권, 심사 기록, 고객이 연결한 자료 중 심사에 필요한 항목을 처리합니다. 위원 심사 문장을 만들기 위해 그 자료를 외부 AI 제공자에게 보낼 수 있습니다. 현재 제공자는 Google Gemini입니다. 제공자가 바뀌면 개인정보 안내에 반영합니다.</p>
        <p>심사 결과와 이용 기록은 서비스 제공과 신청 내용 확인을 위해 보관합니다. 삭제 요청은 고객지원으로 받으며, 법령상 보관이 필요한 항목은 그 기간 동안 분리해 보관합니다. 처리 항목의 자세한 내용은 Jury 개인정보 안내에서 정합니다.</p>

        <h2>제13조 (이용 제한)</h2>
        <p>운영자는 허위 정보, 권한 없는 서비스 연결, 신청과 다른 금액의 반복 입금, 서비스 운영을 방해하는 자동 호출, 법령 위반 자료가 확인되면 승인 거절, 이용 정지, 연결 해제를 할 수 있습니다.</p>

        <h2>제14조 (중단과 책임)</h2>
        <p>운영자는 점검, 보안, 외부 인증·결제 확인·AI 제공자의 장애가 있으면 Jury의 일부를 일시 중단할 수 있습니다. Jury는 현재 상태 그대로 제공됩니다. 운영자는 고객 서비스의 매출과 안전, 고객과 제3자 사이의 분쟁에 대해 법령이 정한 범위를 넘어서 책임지지 않습니다.</p>

        <h2>제15조 (약관의 변경)</h2>
        <p>운영자는 이 약관을 Jury 안에 게시합니다. 변경할 때는 적용일과 사유를 사전에 공지합니다. 변경 후에도 Jury를 계속 이용하면 변경된 약관에 동의한 것으로 봅니다. 유료 이용권의 금액과 횟수를 고객에게 불리하게 바꾸는 경우에는 이미 확인된 이용권에 소급하지 않습니다. 남은 횟수를 날짜로 없애지 않는 변경은 이미 확인된 이용권에도 적용합니다.</p>

        <h2>제16조 (준거법)</h2>
        <p>이 약관은 대한민국 법령에 따릅니다. 분쟁의 관할은 민사소송법 등 관련 법령에 따릅니다.</p>
        <p>문의는 {email} 또는 AIsle 고객지원으로 합니다.</p>
      </article>
      <JuryLegalFooter />
    </main>
  );
}
