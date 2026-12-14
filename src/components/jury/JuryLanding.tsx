import Link from 'next/link';
import { JuryLegalFooter } from '@/components/jury/JuryLegalFooter';
import { JuryUserManualLinks } from '@/components/jury/JuryUserManualLinks';
import { juryHref, jurySignupHref } from '@/lib/jury-product/jury-url';
import { COMMITTEE_ROLE_FOCUS } from '@/lib/jury-product/cycle-home';
import { formatKrw, REVIEW_PLANS, TRIAL_FREE_REVIEWS } from '@/lib/jury-product/review-credit';
import styles from './jury-landing.module.css';

const ROLES = [
  { id: 'A', label: 'UX/UI 위원', focus: COMMITTEE_ROLE_FOCUS.A, place: 'seatUx' },
  { id: 'B', label: '트렌드·유입 위원', focus: COMMITTEE_ROLE_FOCUS.B, place: 'seatPlan' },
  { id: 'C', label: '경쟁 서비스 위원', focus: COMMITTEE_ROLE_FOCUS.C, place: 'seatMarket' },
  { id: 'D', label: '기술·성능 위원', focus: COMMITTEE_ROLE_FOCUS.D, place: 'seatTech' },
  { id: 'E', label: '커뮤니티·성장 위원', focus: COMMITTEE_ROLE_FOCUS.E, place: 'seatRisk' },
] as const;

const CHIPS = ['다각도 검증', '근거 기반 토론', '개선 제안'] as const;

const TOPICS = [
  { title: '예시 · AI 영어학습 앱', kind: '교육 서비스' },
  { title: '예시 · 이커머스 화면', kind: '커머스 서비스' },
  { title: '예시 · SaaS 요금제', kind: 'B2B SaaS' },
  { title: '예시 · 모바일 게임', kind: '게임 서비스' },
] as const;

const STEPS = [
  { step: '1', title: '화면 접근 연결', text: '접속 URL과 읽기 전용 계정을 저장해요. 연결만으로 심사는 시작되지 않아요.' },
  { step: '2', title: '화면 심사', text: '관찰 결과가 있으면 그 화면을 포함하고, 없으면 메뉴를 찾아 화면을 심사해요.' },
  { step: '3', title: '위원 심사', text: '끝난 화면 심사 결과로 위원 심사를 진행해요. 개선 후 재검증할 수 있어요.' },
] as const;

const PLAN_FACTS = ['날짜로 만료되지 않음', '계좌이체만', '화면 심사·관찰은 횟수를 쓰지 않음'] as const;

const SEATS: Record<(typeof ROLES)[number]['place'], string> = {
  seatPlan: styles.seatPlan,
  seatUx: styles.seatUx,
  seatTech: styles.seatTech,
  seatMarket: styles.seatMarket,
  seatRisk: styles.seatRisk,
};

export function JuryLanding({ notice }: { notice?: string }) {
  const loginHref = juryHref('/login');
  const signupHref = jurySignupHref();

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <p className={styles.wordmark}>AIsles Jury</p>
        <nav className={styles.nav} aria-label="소개">
          <a href="#intro">소개</a>
          <a href="#topics">논의 주제</a>
          <a href="#reasons">특별한 이유</a>
          <a href="#how">이용 방법</a>
          <a href="#plans">이용권</a>
        </nav>
        <div className={styles.account}>
          <Link className={styles.login} href={loginHref}>로그인</Link>
          <Link className={styles.primary} href={signupHref}>무료로 시작하기</Link>
        </div>
      </header>

      <main>
        <section className={styles.hero} id="intro" aria-labelledby="jury-hero-title">
          <div>
            <p className={styles.kicker}>AI 서비스 심사</p>
            <h1 id="jury-hero-title" className={styles.heroTitle}>
              5명의 AI 전문가가 토론하고, 근거로 검증해 개선 제안을 제시합니다.
            </h1>
            <p className={styles.lead}>
              서비스 검증이 필요하신가요? 아이디어, 서비스, UI/UX, 기술, 비즈니스까지 다양한 관점에서 검토하고, 개선 제안을 받아보세요.
            </p>
            {notice ? <p className={styles.note} role="status">{notice}</p> : null}
            <div className={styles.actions}>
              <Link className={styles.primary} href={signupHref}>무료 위원 심사 3회로 시작</Link>
              <a className={styles.secondary} href="#how">이용 방법</a>
            </div>
            <ul className={styles.chips}>
              {CHIPS.map((label) => <li key={label}>{label}</li>)}
            </ul>
          </div>
          <figure className={styles.stage}>
            <img src="/jury/landing/hero-robot-committee.jpg" width={1280} height={720} alt="다섯 명의 AI 위원이 저울이 놓인 원탁에서 토론하는 일러스트" />
            <ul className={styles.callouts}>
              {ROLES.map((role) => (
                <li key={role.id} className={SEATS[role.place]}>
                  <span className={styles.pin} aria-hidden="true" />
                  <span className={styles.tag}>{role.label}</span>
                </li>
              ))}
            </ul>
          </figure>
        </section>

        <section className={styles.topics} id="topics" aria-labelledby="jury-topics-title">
          <div className={styles.bandInner}>
            <div className={styles.sectionHead}>
              <h2 id="jury-topics-title" className={styles.sectionTitle}>이런 주제를 심사합니다</h2>
            </div>
            <ul className={styles.topicGrid}>
              {TOPICS.map((topic) => (
                <li key={topic.title}>
                  <p className={styles.kind}>{topic.kind}</p>
                  <h3>{topic.title}</h3>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.chamber} id="reasons" aria-labelledby="jury-reasons-title">
          <div className={styles.bandInner}>
            <h2 id="jury-reasons-title" className={styles.sectionTitle}>AIsles Jury가 특별한 이유</h2>
            <ul className={styles.roles}>
              {ROLES.map((role, index) => (
                <li key={role.id}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{role.label}</h3>
                  <p>{role.focus}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.section} id="how" aria-labelledby="jury-flow-title">
          <h2 id="jury-flow-title" className={styles.sectionTitle}>이용 방법</h2>
          <p className={styles.lead}>이메일 인증과 가입 승인, 조직 만들기 다음에 시작해요.</p>
          <ol className={styles.steps}>
            {STEPS.map((item) => (
              <li key={item.step}>
                <span>{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.section} id="plans" aria-labelledby="jury-plans-title">
          <h2 id="jury-plans-title" className={styles.sectionTitle}>이용권</h2>
          <p className={styles.lead}>가입 후 무료 위원 심사는 {TRIAL_FREE_REVIEWS}회예요. 판매 상품이 아니에요.</p>
          <ul className={styles.plans}>
            {REVIEW_PLANS.map((plan) => (
              <li key={plan.id}>
                <h3>{plan.name}</h3>
                <p className={styles.price}>{formatKrw(plan.amountKrw)}</p>
                <p>위원 심사 {plan.reviewQuota}회</p>
                <ul className={styles.facts}>
                  {PLAN_FACTS.map((fact) => <li key={fact}>{fact}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          <Link className={styles.primary} href={signupHref}>무료로 시작하기</Link>
        </section>

        <section className={styles.chamber} id="start" aria-labelledby="jury-cta-title">
          <div className={styles.cta}>
            <h2 id="jury-cta-title">지금, AI 위원회의 토론을 직접 경험해 보세요.</h2>
            <p>단순한 분석이 아닌, 토론과 근거가 있는 검증을 제공합니다.</p>
            <Link className={styles.primary} href={signupHref}>무료로 시작하기</Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <p>AIsles Jury · by AIsles Studio</p>
          <JuryUserManualLinks variant="footer" />
        </div>
        <JuryLegalFooter tone="landing" />
      </footer>
    </div>
  );
}
