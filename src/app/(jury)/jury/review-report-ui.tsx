import Link from 'next/link';
import { CircleAlert, ClipboardList, Lightbulb, MessagesSquare, Users } from 'lucide-react';
import { juryHref } from '@/lib/jury-product/jury-url';
import { reportDebateEmpty, reportMemberSlots, reportPriorityBand, reportStrengthFill, reportTitle } from '@/lib/jury-product/review-report';
import type { ReviewConsoleScreen } from '@/lib/jury-product/review-console';
import { buildResultDetailView } from '@/lib/jury-product/review-result-detail';
import type { JuryMemberOpinion } from '@/lib/jury-product/records';
import {
  committeeRoleLabel,
  DECISION_GUIDANCE,
  MEMBER_OPINION_NOTICE,
  userLabel,
  displayText,
} from '@/lib/jury-product/ui-labels';
import { ReportPdfButton, ReportPrintButton, ReportShareButton } from './report-print-button';
import { reviewTabHref } from './review-tabs-ui';
import { formatKstFull, shortId } from './review-summary-format';
import { StatusBadge } from './jury-controls';
import styles from './jury.module.css';

function memberCount(screen: ReviewConsoleScreen): string {
  if (screen.memberOpinionsOmitted === 'SECRET') return MEMBER_OPINION_NOTICE.SECRET;
  if (screen.memberOpinions == null) return '저장된 위원 의견이 없어요.';
  return `${screen.memberOpinions.length}명`;
}

function MemberReport({ id, member }: { id: string; member: JuryMemberOpinion | null }) {
  const opinion = member?.opinion.trim() ?? '';
  const basis = member?.basis.trim() ?? '';
  const problems = member?.problems ?? [];
  return (
    <details className={styles.reportMember}>
      <summary>
        <span className={styles.reportMemberHead}>
          <span className={styles.memberMark} data-tone={id} aria-hidden="true">{id}</span>
          <span className={styles.memberCardRole}>{committeeRoleLabel(id)} 위원</span>
        </span>
        <p>{opinion || '저장된 의견이 없어요.'}</p>
        {problems.length > 0 ? <span className={styles.reportNeed}>개선 필요</span> : member?.revised === true ? <span className={styles.reportRevised}>토론 후 수정</span> : null}
      </summary>
      <div className={styles.reportMemberMore}>
        <h3>판단 근거</h3>
        <p>{basis || '저장된 판단 근거가 없어요.'}</p>
        <h3>발견된 문제</h3>
        {problems.length > 0 ? (
          <ul>{problems.map((item) => <li key={item}>{item}</li>)}</ul>
        ) : <p>저장된 문제점이 없어요.</p>}
      </div>
    </details>
  );
}

function StrengthMarks({ label }: { label: string }) {
  const filled = reportStrengthFill(label);
  return (
    <p className={styles.reportStrength} aria-label={`근거 강도 ${label}`}>
      <span className={styles.reportStrengthBars} aria-hidden="true">
        {[0, 1, 2, 3].map((index) => <i key={index} data-on={index < filled ? 'yes' : 'no'} />)}
      </span>
      <strong>{label}</strong>
    </p>
  );
}

/** Read-only report of one stored review. It does not run a review or create work. */
export function ReviewReportBody({
  screen,
  serviceName,
  purpose,
}: {
  screen: ReviewConsoleScreen;
  serviceName: string | null;
  purpose: string | null;
}) {
  const heading = reportTitle(screen.requestInput?.claim, purpose);
  const view = screen.display ? buildResultDetailView(screen.display) : null;
  const fact = (label: string) => view?.summary.facts.find((item) => item.label === label)?.value ?? '집계 불가';
  const decisionLabel = screen.display?.decision.withheld ? screen.display.decision.label : userLabel(screen.decision);
  const guidance = DECISION_GUIDANCE[screen.decision] ?? screen.decisionMeaning;
  const opinions = screen.memberOpinions;
  const notice = screen.memberOpinionsOmitted === 'SECRET'
    ? MEMBER_OPINION_NOTICE.SECRET
    : opinions == null
      ? MEMBER_OPINION_NOTICE.LEGACY
      : opinions.length === 0
        ? MEMBER_OPINION_NOTICE.EMPTY
        : null;
  const differences = screen.opinionDifferences ?? [];
  const disputed = screen.disputedPoints ?? [];
  const proposals = screen.proposals;
  const proposalRows = proposals?.proposals ?? [];
  const bands = (['높음', '중간', '낮음'] as const).flatMap((priority) => {
    const band = reportPriorityBand(priority);
    const items = proposalRows.filter((item) => item.priority === priority);
    return band && items.length > 0 ? [{ ...band, items }] : [];
  });
  const otherProposals = proposalRows.filter((item) => reportPriorityBand(item.priority) == null);
  const strength = fact('근거 강도');
  const issueCount = differences.length + disputed.length;
  const reviewType = screen.requestInput?.reviewType ? userLabel(screen.requestInput.reviewType) : null;
  const summary = screen.summary.trim();
  return (
    <article className={styles.reportPage}>
      <div className={styles.reportTop}>
        <nav className={styles.reportCrumb} aria-label="현재 위치">
          <Link href={juryHref('/reviews')}>결과</Link>
          <span aria-hidden="true">/</span>
          <Link href={juryHref(`/reviews/${screen.reviewId}`)}>심사 결과</Link>
          <span aria-hidden="true">/</span>
          <span>리포트</span>
        </nav>
        <div className={styles.reportTopRow}>
          <div className={styles.reportSwitch} role="navigation" aria-label="심사 화면">
            <Link href={juryHref(`/reviews/${screen.reviewId}`)}>심사 결과</Link>
            <span aria-current="page">검증 리포트</span>
            <Link href={reviewTabHref(screen.reviewId, 'evidence')}>상세 데이터</Link>
          </div>
          <div className={styles.reportTools}>
            <ReportShareButton>공유</ReportShareButton>
            <ReportPrintButton>인쇄</ReportPrintButton>
            <ReportPdfButton fileName={`AIsles-Jury-${shortId(screen.reviewId)}`}>PDF 다운로드</ReportPdfButton>
          </div>
        </div>
      </div>
      <div className={styles.reportLayout}>
        <div className={styles.reportMain}>
          <header className={styles.reportBanner}>
            <div>
              <p className={styles.reportKicker}>심사 보고서</p>
              <p className={styles.reportIdentity}>
                {serviceName ? <strong>{serviceName}</strong> : null}
                {reviewType ? <span>{reviewType}</span> : null}
                {screen.display?.source ? <StatusBadge status={screen.display.source.value}>{screen.display.source.label}</StatusBadge> : null}
              </p>
              <h2 className={styles.resultTitle}>{heading.title}</h2>
              {heading.purposeNote ? <p className={styles.muted}>{heading.purposeNote}</p> : null}
              <p className={styles.muted}>{formatKstFull(screen.completedAt)} · 심사 ID {shortId(screen.reviewId)}</p>
            </div>
            <img src="/jury/landing/hero-robot-committee.jpg" alt="" />
          </header>
          <section className={styles.reportVerdict} aria-label="종합 심사 판정">
            <article className={styles.reportDecision} data-decision={screen.display?.decision.withheld ? undefined : screen.decision}>
              <p className={styles.label}>최종 판정</p>
              <h3><CircleAlert aria-hidden size={18} />{decisionLabel}</h3>
              <p>{guidance}</p>
            </article>
            <article className={styles.reportCard}>
              <p className={styles.label}>근거 강도</p>
              <StrengthMarks label={strength} />
            </article>
            <div className={styles.reportStatRow}>
              <article className={styles.reportCard}><Users aria-hidden size={18} /><p>참여 위원</p><strong>{memberCount(screen)}</strong></article>
              <article className={styles.reportCard}><CircleAlert aria-hidden size={18} /><p>발견된 문제</p><strong>{fact('문제')}</strong></article>
              <article className={styles.reportCard}><Lightbulb aria-hidden size={18} /><p>개선 제안</p><strong>{proposals?.state === 'OMITTED' ? '표시 안 함' : `${proposalRows.length}건`}</strong></article>
              <article className={styles.reportCard}><MessagesSquare aria-hidden size={18} /><p>주요 쟁점</p><strong>{issueCount === 0 ? '없음' : `${issueCount}건`}</strong></article>
            </div>
          </section>
          <section className={styles.reportSection}>
            <h2 className={styles.reportHeading}>I 위원별 심사 의견</h2>
            {notice ? <p className={styles.muted}>{notice}</p> : (
              <div className={styles.reportMembers}>
                {reportMemberSlots(opinions).map((slot) => <MemberReport key={slot.id} id={slot.id} member={slot.member} />)}
              </div>
            )}
          </section>
          <div className={styles.reportPair}>
          <section className={styles.reportSection}>
            <h2 className={styles.reportHeading}>II 주요 쟁점 및 의견 차이</h2>
            {reportDebateEmpty(differences, disputed) ? <p className={styles.muted}>저장된 토론 요약이 없어요</p> : (
              <div className={styles.reportIssueList}>
                {differences.map((item, index) => (
                  <article key={`diff-${item}`} className={styles.reportCard}>
                    <p className={styles.reportIndex}>{index + 1}</p>
                    <div>
                      <h3>의견 차이</h3>
                      <p>{item}</p>
                    </div>
                  </article>
                ))}
                {disputed.map((item, index) => (
                  <article key={`dispute-${item}`} className={styles.reportCard}>
                    <p className={styles.reportIndex}>{differences.length + index + 1}</p>
                    <div>
                      <h3>주요 쟁점</h3>
                      <p>{item}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          <section className={styles.reportSection}>
            <h2 className={styles.reportHeading}>III 주요 발견 문제</h2>
            {proposals && proposals.findings.length > 0 ? (
              <div className={styles.reportIssueList}>
                {proposals.findings.map((item, index) => (
                  <article key={`${index}-${item.problem}`} className={styles.reportCard}>
                    <CircleAlert aria-hidden size={18} />
                    <div>
                      <h3>{item.problem}</h3>
                      <p className={styles.proposalLabel}>심사 근거</p>
                      <p>{item.evidence || '저장된 근거가 없어요.'}</p>
                      <StatusBadge data-proposal-status={item.status === '관찰됨' ? 'observed' : 'unverified'}>{displayText(item.status)}</StatusBadge>
                    </div>
                  </article>
                ))}
              </div>
            ) : <p className={styles.muted}>{proposals?.notice ?? '저장된 발견 문제가 없어요.'}</p>}
          </section>
          </div>
          <section className={styles.reportSection}>
            <h2 className={styles.reportHeading}>개선 권고</h2>
            {bands.length > 0 || otherProposals.length > 0 ? (
              <div className={styles.reportBands}>
                {bands.map((band) => (
                  <div key={band.band}>
                    <h3 className={styles.reportBand} data-band={band.band}>{band.band} {band.name}</h3>
                    {band.items.map((item, index) => (
                      <article key={`${band.band}-${index}-${item.problem}`} className={styles.reportCard}>
                        <h3>{item.goal || item.steps[0]}</h3>
                        <p className={styles.proposalLabel}>제안</p>
                        <ol className={styles.proposalSteps}>{item.steps.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ol>
                        <p className={styles.proposalLabel}>근거</p>
                        <p>{item.evidence || '저장된 근거가 없어요.'}</p>
                        <StatusBadge data-proposal-status={item.statusLabel === '근거 있음' ? 'observed' : 'unverified'}>{item.basisLabel} · {item.statusLabel}</StatusBadge>
                        {item.dissent ? <><p className={styles.proposalLabel}>토론에서 남은 이견</p><p className={styles.muted}>{item.dissent}</p></> : null}
                        {item.verification.length > 0 ? (
                          <>
                            <p className={styles.proposalLabel}>확인</p>
                            <ul className={styles.proposalSteps}>{item.verification.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ul>
                          </>
                        ) : null}
                        {item.expectedEffect ? <p className={styles.muted}>기대 효과 {item.expectedEffect}</p> : null}
                      </article>
                    ))}
                  </div>
                ))}
                {otherProposals.map((item, index) => (
                  <article key={`other-${index}-${item.problem}`} className={styles.reportCard}>
                    <h3>{item.goal || item.steps[0]}</h3>
                    <p className={styles.proposalLabel}>제안</p>
                    <ol className={styles.proposalSteps}>{item.steps.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ol>
                    <p className={styles.proposalLabel}>근거</p>
                    <p>{item.evidence || '저장된 근거가 없어요.'}</p>
                    {item.dissent ? <><p className={styles.proposalLabel}>토론에서 남은 이견</p><p className={styles.muted}>{item.dissent}</p></> : null}
                    {item.verification.length > 0 ? (
                      <>
                        <p className={styles.proposalLabel}>확인</p>
                        <ul className={styles.proposalSteps}>{item.verification.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ul>
                      </>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : <p className={styles.muted}>{proposals?.notice ?? '저장된 개선 제안이 없어요.'}</p>}
          </section>
          <section className={styles.reportClose}>
            <ClipboardList aria-hidden size={22} />
            <div>
              <h2 className={styles.reportHeading}>종합 의견</h2>
              {summary ? <p>{summary}</p> : null}
              <p>{guidance}</p>
            </div>
          </section>
        </div>
        <aside className={styles.reportRail} aria-label="개선 요약">
          <section className={styles.reportCard}>
            <h2 className={styles.reportHeading}>개선 요약</h2>
            {proposalRows.length === 0 ? <p className={styles.muted}>{proposals?.notice ?? '저장된 개선 제안이 없어요.'}</p> : (
              <ul className={styles.reportRailList}>
                {proposalRows.map((item, index) => {
                  const band = reportPriorityBand(item.priority);
                  return (
                    <li key={`${index}-${item.problem}`}>
                      <span data-band={band?.band ?? 'C'}>{band?.band ?? item.priority}</span>
                      <p>{item.problem}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <section className={styles.reportCard}>
            <h2 className={styles.reportHeading}>최종 권장 조치</h2>
            <p>{guidance}</p>
          </section>
        </aside>
      </div>
    </article>
  );
}
