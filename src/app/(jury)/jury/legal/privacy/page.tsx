import type { Metadata } from 'next';
import Link from 'next/link';
import { JuryLegalFooter } from '@/components/jury/JuryLegalFooter';
import { BUSINESS_INFO } from '@/lib/business-info';
import { getLegalContactEmail } from '@/lib/legal-site';
import { juryHref } from '@/lib/jury-product/jury-url';
import { SEO_ROBOTS_PUBLIC } from '@/lib/seo-robots';
import styles from '../legal.module.css';

export const metadata: Metadata = {
  title: 'Jury 개인정보 안내 — AIsles Jury',
  description: 'AIsles Jury가 처리하는 개인정보 안내입니다.',
  robots: SEO_ROBOTS_PUBLIC,
};

export default function JuryPrivacyPage() {
  const email = getLegalContactEmail();
  return (
    <main className={styles.page}>
      <Link className={styles.back} href={juryHref('/')}>Jury로</Link>
      <h1 className={styles.title}>Jury 개인정보 안내</h1>
      <p className={styles.updated}>시행일: 2026년 11월 14일</p>
      <article className={styles.prose}>
        <p>
          이 안내는 AIsles Jury에서 처리하는 개인정보에 적용됩니다. AIsle 커뮤니티의 게시물과 광고 쿠키는 aisleshub.com의 개인정보처리방침이 적용됩니다.
        </p>

        <h2>1. 처리자</h2>
        <ul>
          <li>상호: {BUSINESS_INFO.tradeName}</li>
          <li>대표자: {BUSINESS_INFO.representativeName}</li>
          <li>주소: {BUSINESS_INFO.address}</li>
          <li>이메일: {email}</li>
        </ul>

        <h2>2. 처리 항목</h2>
        <ul>
          <li>계정: 이메일, 외부 로그인 식별자, 비밀번호는 인증 제공자가 보관합니다.</li>
          <li>조직: 조직 이름, 구성원 역할, 가입 승인 상태와 거절 사유</li>
          <li>이용권: 입금자명, 신청 상품, 금액, 횟수, 처리 상태</li>
          <li>연결 서비스: 고객이 연결한 주소, 저장소, 측정값, 심사에 필요한 읽기 자료</li>
          <li>화면 관찰: 고객이 맡긴 계정 자격증명, 동의한 범위, 가린 스크린샷</li>
          <li>심사 기록: 위원 의견, 분야 의견, 결과와 감사 이력</li>
        </ul>

        <h2>3. 이용 목적</h2>
        <ul>
          <li>가입 확인, 조직과 권한 관리, 부정 이용 방지</li>
          <li>이용권 신청과 입금 확인, 위원 심사 횟수 계산</li>
          <li>연결한 서비스의 근거 수집, 관찰, 화면 심사, 위원 심사</li>
          <li>심사 결과 보관, 문의 응답, 법령상 의무 이행</li>
        </ul>

        <h2>4. 보관과 파기</h2>
        <p>자격증명은 암호화해 저장하고 화면과 로그에 표시하지 않습니다. 심사 종료 또는 보관 기간이 끝나면 파기합니다.</p>
        <p>화면 심사 스크린샷은 입력칸과 개인정보로 보이는 글자, 프로필 이미지를 가린 뒤 저장합니다. 가리지 못하면 저장하지 않습니다. 스크린샷은 비공개로 14일 보관한 뒤 삭제합니다. 개인정보 화면은 기본으로 열지 않습니다.</p>
        <p>심사 결과와 이용 기록은 서비스 제공과 신청 내용 확인을 위해 보관합니다. 삭제 요청은 고객지원으로 받습니다. 법령상 보관이 필요한 항목은 그 기간 동안 분리해 보관합니다.</p>

        <h2>5. 처리 위탁</h2>
        <p>운영자는 개인정보를 판매하지 않습니다. 서비스 운영을 위해 다음 제공자를 사용합니다.</p>
        <ul>
          <li>인증과 데이터베이스: Supabase</li>
          <li>호스팅: Vercel</li>
          <li>위원 심사 문장 생성: Google Gemini. 심사에 필요한 자료가 전달됩니다.</li>
        </ul>
        <p>계좌이체 확인에 카드 정보를 받지 않습니다. 입금 계좌는 이용권 화면에만 표시합니다.</p>

        <h2>6. 권리</h2>
        <p>이용자는 자신의 개인정보 열람, 정정, 삭제, 처리 정지를 고객지원으로 요청할 수 있습니다. 법령상 보관이 필요한 정보는 예외입니다.</p>

        <h2>7. 문의</h2>
        <p>개인정보 문의는 {email} 로 합니다. 보호책임자는 {BUSINESS_INFO.tradeName} 운영 담당입니다.</p>
      </article>
      <JuryLegalFooter />
    </main>
  );
}
