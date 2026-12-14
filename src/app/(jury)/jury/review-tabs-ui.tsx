/**
 * Review result tabs (phase 3). Display only: reads ReviewConsoleScreen, never writes,
 * never calls the review board and never changes decision values or result codes.
 */
import Link from 'next/link';
import { juryHref } from '@/lib/jury-product/jury-url';
import type { ReviewConsoleScreen } from '@/lib/jury-product/review-console';
import {
  committeeRoleLabel,
  confidenceLabel,
  DECISION_GUIDANCE,
  EVIDENCE_STRENGTH_LABELS,
  MEMBER_OPINION_NOTICE,
  userLabel,
} from '@/lib/jury-product/ui-labels';
import { measurementSourceNotice, missingMeasurementSources } from '@/lib/jury-product/measurement-source-notice';
import { buildResultDetailView } from '@/lib/jury-product/review-result-detail';
import type { ReviewComparisonView } from '@/lib/jury-product/review-comparison';
import { COMPARISON_LABELS, COMPARISON_NOTE } from '@/lib/jury-product/review-compare';
import { formatKstFull } from './review-summary-format';
import { Tabs, type TabItem } from './ui-primitives';
import styles from './jury.module.css';
import { StatusBadge, buttonClass } from './jury-controls';

export const REVIEW_TAB_IDS = ['summary', 'members', 'evidence', 'history'] as const;
export type ReviewTabId = (typeof REVIEW_TAB_IDS)[number];

const REVIEW_TAB_LABELS: Record<ReviewTabId, string> = {
  summary: '요약',
  members: '위원 의견',
  evidence: '심사 근거',
  history: '이력',
};

/** Unknown or missing ?tab= falls back to 요약. */
export function reviewTabFrom(value: string | string[] | undefined): ReviewTabId {
  const raw = Array.isArray(value) ? value[0] : value;
  return (REVIEW_TAB_IDS as readonly string[]).includes(raw ?? '') ? (raw as ReviewTabId) : 'summary';
}

export function reviewTabHref(reviewId: string, tab: ReviewTabId): string {
  return juryHref(`/reviews/${reviewId}`, tab === 'summary' ? undefined : { tab });
}

export function ReviewTabs({ reviewId, active }: { reviewId: string; active: ReviewTabId }) {
  const items: TabItem[] = REVIEW_TAB_IDS.map((id) => ({ id, label: REVIEW_TAB_LABELS[id], href: reviewTabHref(reviewId, id) }));
  return <Tabs items={items} activeId={active} label="심사 결과 탭" />;
}

/**
 * RM-07: fixed summary shown above every result tab. Everything comes from AGG-01 (screen.display);
 * without it nothing is counted ("집계 불가"). No composite score, no severity (D-13).
 */
export function ResultFixedSummary({ screen }: { screen: ReviewConsoleScreen }) {
  if (!screen.display) {
    return (
      <section className={styles.panel} aria-label="결과 고정 요약">
        <p className={styles.eyebrow}>결과 고정 요약</p>
        <p className={styles.muted}>표시 모델이 없어 집계 불가</p>
      </section>
    );
  }
  const view = buildResultDetailView(screen.display);
  const metricLabels = ['문제', '근거 강도', '주장 확인 현황', '위원 의견'];
  const metrics = metricLabels.map((label) => view.summary.facts.find((fact) => fact.label === label)).filter((fact) => fact != null);
  const rest = view.summary.facts.filter((fact) => !metricLabels.includes(fact.label));
  const title = screen.requestInput?.claim?.trim() || '심사 결과';
  return (
    <section className={styles.resultMast} aria-label="결과 고정 요약">
      <div className={styles.resultMastHead}>
        <div>
          <p className={styles.eyebrow}>심사 ID {screen.reviewId}</p>
          <h2 className={styles.resultTitle}>{title}</h2>
          <p className={styles.muted}>{formatKstFull(screen.completedAt)}</p>
        </div>
        <div className={styles.resultBadges}>
          <StatusBadge>{view.summary.decision}</StatusBadge>
          <StatusBadge data-source-tone={view.summary.source.tone}>{view.summary.source.label}</StatusBadge>
          <Link className={buttonClass('secondary')} href={juryHref(`/reviews/${screen.reviewId}/report`)}>리포트 보기</Link>
        </div>
      </div>
      {view.summary.decisionNote ? <p className={styles.muted}>{view.summary.decisionNote}</p> : null}
      {view.summary.source.note ? <p className={styles.muted}>{view.summary.source.note}</p> : null}
      <div className={styles.resultMetrics}>
        {metrics.map((fact) => (
          <article key={fact.label}>
            <span>{fact.label}</span>
            <strong>{fact.value}</strong>
          </article>
        ))}
      </div>
      {rest.map((fact) => (
        <div className={styles.row} key={fact.label}><span className={styles.label}>{fact.label}</span><span>{fact.value}</span></div>
      ))}
      {view.summary.warnings.length > 0 ? (
        <ul className={styles.muted}>{view.summary.warnings.map((text) => <li key={text}>⚠ {text}</li>)}</ul>
      ) : null}
    </section>
  );
}

/** RM-07: 주장 → 근거 → 결론 → 기대 comparison and 문제 → 원인 링크 (summary tab). */
export function ResultComparison({ screen }: { screen: ReviewConsoleScreen }) {
  if (!screen.display) return null;
  const view = buildResultDetailView(screen.display);
  return (
    <>
      <section className={styles.panel}>
        <h2>주장 → 근거 → 결론 → 기대</h2>
        {view.comparison.map((row) => (
          <div className={styles.row} key={row.step}>
            <span className={styles.label}>{row.step}</span>
            {row.step === '기대' ? (
              <details className={styles.technicalDetails}>
                <summary>원문 보기</summary>
                <span lang="en">{row.value}</span>
              </details>
            ) : (
              <span>
                {row.value}{row.note ? <> <StatusBadge>{row.note}</StatusBadge></> : null}
              </span>
            )}
          </div>
        ))}
      </section>
      <section className={styles.panel}>
        <h2>수정이 필요한 문제와 원인</h2>
        {view.problems.state !== 'LISTED' ? <p className={styles.muted}>{view.problems.emptyText}</p> : (
          <ul>
            {view.problems.items.map((item) => (
              <li key={item.text}>
                <details className={styles.technicalDetails}>
                  <summary>원문 보기</summary>
                  <span lang="en">{item.text}</span>
                </details>{' '}
                <Link className={styles.inline} href={reviewTabHref(screen.reviewId, item.cause.tab)}>{item.cause.text}</Link>
              </li>
            ))}
          </ul>
        )}
        {screen.display.problems.severityNote ? <p className={styles.muted}>{screen.display.problems.severityNote}</p> : null}
      </section>
    </>
  );
}

/** RM-07: 미검사 목록 (evidence tab). */
export function UncheckedMetricsPanel({ screen }: { screen: ReviewConsoleScreen }) {
  const view = screen.display ? buildResultDetailView(screen.display) : null;
  return (
    <section className={styles.panel}>
      <h2>미검사 목록</h2>
      <p className={styles.muted}>미검사는 측정되지 않은 항목이에요. 근거 강도와는 다른 기준이라, 문제 없음으로 세지 않아요.</p>
      {!view ? <p className={styles.muted}>집계 불가</p> : view.unchecked.state !== 'LISTED' ? (
        <p className={styles.muted}>{view.unchecked.text}</p>
      ) : (
        <ul>{view.unchecked.items.map((name) => <li key={name}><StatusBadge>미검사</StatusBadge> {name}</li>)}</ul>
      )}
    </section>
  );
}

/** RM-11 (M-011, UI-06): 이전 대비. 결론 범주 변화 + 문제 수 차이(정수)만; 비율·종합 점수 없음. */
export function PreviousResultComparison({ comparison }: { comparison: ReviewComparisonView | null }) {
  return (
    <section className={styles.panel}>
      <h2>이전 결과와 비교</h2>
      {!comparison ? <p className={styles.muted}>비교 불가 — 집계 불가</p> : comparison.state === 'NOT_COMPARABLE' ? (
        <p className={styles.muted}>{comparison.text}</p>
      ) : (
        <>
          <p>{comparison.text}</p>
          <p className={styles.muted}>
            이전 결과 {comparison.previousResultId ? (
              <Link className={styles.inline} href={juryHref(`/reviews/${comparison.previousResultId}`)}>{comparison.previousResultId.slice(0, 8)}</Link>
            ) : '—'} · 수정 필요 항목 {comparison.problems.previous ?? '집계 불가'} → {comparison.problems.current ?? '집계 불가'}
          </p>
        </>
      )}
    </section>
  );
}

/** Confidence line: board confidence, else evidence strength (older results), else 확인 불가. */
/** RM-20 phase 1 (I-024): claim strength line; '주장 입력 없음' when the request had no input claim. */
function ClaimStrengthLine({ screen }: { screen: ReviewConsoleScreen }) {
  const display = screen.display;
  if (!display || !display.strength.claim) return null;
  return <p className={styles.muted}>주장 강도: {display.strength.claim}{display.claimInput === 'NONE' ? ' (입력된 주장이 없어 강도를 확정하지 않음)' : ''}</p>;
}

export function ConfidenceLine({ screen }: { screen: ReviewConsoleScreen }) {
  return (
    <>
      <ConfidenceValueLine screen={screen} />
      <ClaimStrengthLine screen={screen} />
    </>
  );
}

function ConfidenceValueLine({ screen }: { screen: ReviewConsoleScreen }) {
  const confidence = screen.confidence;
  if (confidence?.source === 'BOARD') {
    return <p className={styles.muted}>위원회 확신도: {confidenceLabel(confidence.value)}</p>;
  }
  if (confidence?.source === 'EVIDENCE_STRENGTH' && confidence.evidenceStrength) {
    // RM-04 (I-016, CT-05): banner label and missing-evidence count both come from AGG-01.
    const display = screen.display;
    const label = display?.strength.evidence ?? EVIDENCE_STRENGTH_LABELS[confidence.evidenceStrength] ?? confidence.evidenceStrength;
    const missing = display ? (display.missingEvidenceCount === null ? '부족한 근거 집계 불가' : `부족한 근거 ${display.missingEvidenceCount}개`) : null;
    return (
      <p className={styles.muted}>
        근거 강도: {label} (근거 강도 기준, 위원회 확신도 없음){missing ? ` · ${missing}` : ''}
      </p>
    );
  }
  return <p className={styles.muted}>확신도: 확인 불가</p>;
}

export function MemberOpinionCard({ member }: { member: { memberId: string; opinion: string; basis: string; problems: string[]; confidence: number | null; revised: boolean | null } }) {
  const opinion = member.opinion.trim();
  const basis = member.basis.trim();
  return (
    <details id={`member-${member.memberId}`} className={styles.memberCard}>
      <summary>
        <span className={styles.memberHead}>
          <span className={styles.memberMark} aria-hidden="true">{member.memberId}</span>
          <span className={styles.memberHeadBody}>
            <span className={styles.memberCardRole}>{committeeRoleLabel(member.memberId)}</span>
            <span>위원 {member.memberId}</span>
            <span>{opinion ? '의견 있음' : '의견 없음'}</span>
            <span>{basis ? '판단 근거 있음' : '판단 근거 없음'}</span>
            {member.revised === true ? <span>토론 후 수정</span> : member.revised === false ? <span>토론 후 수정 없음</span> : null}
            {member.confidence != null ? <span>확신도 {confidenceLabel(member.confidence)}</span> : null}
            {opinion ? <span className={styles.memberCardPreview}>{member.opinion}</span> : null}
          </span>
        </span>
      </summary>
      <div className={styles.memberCardBody}>
        <h3>위원 의견</h3>
        {opinion ? <p className={styles.muted}>저장된 원문</p> : null}
        <p lang="en">{opinion ? member.opinion : '의견 없음'}</p>
        <h3>판단 근거</h3>
        {basis ? <><p className={styles.muted}>저장된 원문</p><p lang="en">{member.basis}</p></> : <p className={styles.muted}>저장된 판단 근거가 없어요.</p>}
        <h3>문제점</h3>
        {member.problems.length > 0 ? (
          <ul lang="en">{member.problems.map((item) => <li key={item}>{item}</li>)}</ul>
        ) : <p className={styles.muted}>저장된 문제점이 없어요.</p>}
      </div>
    </details>
  );
}

function storedStrength(screen: ReviewConsoleScreen): string {
  const display = screen.display;
  return display?.strength.evidence
    ?? (screen.confidence?.source === 'EVIDENCE_STRENGTH' && screen.confidence.evidenceStrength
      ? EVIDENCE_STRENGTH_LABELS[screen.confidence.evidenceStrength] ?? screen.confidence.evidenceStrength
      : null)
    ?? '확인 불가';
}

function storedMemberText(screen: ReviewConsoleScreen): string {
  const opinions = screen.memberOpinions;
  if (screen.memberOpinionsOmitted === 'SECRET') return MEMBER_OPINION_NOTICE.SECRET;
  if (opinions == null) return '저장된 위원 의견이 없어요.';
  if (opinions.length === 0) return MEMBER_OPINION_NOTICE.EMPTY;
  return `${opinions.length}명`;
}

function storedProblemText(screen: ReviewConsoleScreen): string {
  const problems = screen.display?.problems;
  if (!problems || problems.state === 'UNAVAILABLE' || problems.count === null) return '집계 불가';
  if (problems.state === 'NONE_LISTED') return '기록된 문제가 없어요.';
  return `${problems.count}건`;
}

export function ReviewResultAside({ screen }: { screen: ReviewConsoleScreen }) {
  const display = screen.display;
  const decisionLabel = display?.decision.withheld ? display.decision.label : userLabel(screen.decision);
  return (
    <aside className={`${styles.panel} ${styles.reviewResultAside}`} aria-label="심사 결과 요약">
      <h2>심사 요약</h2>
      <p className={styles.label}>최종 판정</p>
      <p><StatusBadge status={display?.decision.withheld ? undefined : screen.decision}>{decisionLabel}</StatusBadge></p>
      <p className={styles.label}>근거 강도</p>
      <p>{storedStrength(screen)}</p>
      <p className={styles.label}>참여 위원</p>
      <p>{storedMemberText(screen)}</p>
      <p><a className={styles.inline} href={`${reviewTabHref(screen.reviewId, 'summary')}#member-strip`}>다섯 위원</a></p>
      <p><a className={styles.inline} href={`${reviewTabHref(screen.reviewId, 'summary')}#found-problems`}>발견된 문제</a></p>
      <p><a className={styles.inline} href={`${reviewTabHref(screen.reviewId, 'summary')}#debate-core`}>토론 핵심</a></p>
      <p><a className={styles.inline} href={`${reviewTabHref(screen.reviewId, 'summary')}#improvement-proposals`}>개선 제안</a></p>
      <p><Link className={styles.inline} href={reviewTabHref(screen.reviewId, 'members')}>위원 의견 보기</Link></p>
    </aside>
  );
}

export function DomainOpinionBlock({ screen }: { screen: ReviewConsoleScreen }) {
  if (!screen.domainOpinion) return null;
  return (
    <section className={styles.panel}>
      <h2>분야 의견</h2>
      <p className={styles.muted}>이 의견은 다섯 위원의 점수와 별개예요. 심사 근거로 쓰이지 않아요.</p>
      <p>{screen.domainOpinion.name}</p>
      <p>{screen.domainOpinion.opinion}</p>
    </section>
  );
}

export function ReviewMembersTab({ screen }: { screen: ReviewConsoleScreen }) {
  const opinions = screen.memberOpinions;
  const sourceNotice = measurementSourceNotice(missingMeasurementSources(screen.measured));
  const notice = screen.memberOpinionsOmitted === 'SECRET'
    ? MEMBER_OPINION_NOTICE.SECRET
    : opinions == null
      ? MEMBER_OPINION_NOTICE.LEGACY
      : opinions.length === 0
        ? MEMBER_OPINION_NOTICE.EMPTY
        : null;
  const revised = (opinions ?? []).filter((member) => member.revised === true);
  return (
    <section className={styles.panel}>
      <p className={styles.eyebrow}>현재 메뉴 · 결과 · 위원 의견</p>
      <h2>토론 핵심</h2>
      <ConfidenceLine screen={screen} />
      {notice ? <p className={styles.helperText}>{notice}</p> : null}
      {opinions && opinions.length > 0 ? <p className={styles.muted}>저장된 위원 의견 {opinions.length}명</p> : null}
      {(screen.opinionDifferences ?? []).length > 0 ? (
        <>
          <h3>의견 차이</h3>
          <p className={styles.muted}>저장된 원문</p>
          <ol className={styles.debateList} lang="en">{(screen.opinionDifferences ?? []).map((item) => <li key={item}>{item}</li>)}</ol>
        </>
      ) : <p className={`${styles.muted} ${styles.reportEmpty}`}>저장된 의견 차이가 없습니다. 토론을 하지 않았다는 뜻은 아니에요.</p>}
      {(screen.disputedPoints ?? []).length > 0 ? (
        <>
          <h3>주요 쟁점</h3>
          <p className={styles.muted}>저장된 원문</p>
          <ol className={styles.debateList} lang="en">{(screen.disputedPoints ?? []).map((item) => <li key={item}>{item}</li>)}</ol>
        </>
      ) : <p className={`${styles.muted} ${styles.reportEmpty}`}>저장된 주요 쟁점이 없습니다. 토론을 하지 않았다는 뜻은 아니에요.</p>}
      {revised.length > 0 ? (
        <>
          <h3>토론 후 의견을 고친 위원</h3>
          <ul>{revised.map((member) => <li key={member.memberId}>{committeeRoleLabel(member.memberId)}</li>)}</ul>
        </>
      ) : null}
      <DomainOpinionBlock screen={screen} />
      <h2>위원별 의견</h2>
      {opinions && opinions.length > 0 ? (
        <div className={styles.memberCardList}>
          {opinions.map((member) => <MemberOpinionCard key={member.memberId} member={member} />)}
        </div>
      ) : <p className={styles.muted}>펼쳐서 볼 위원 의견이 없어요.</p>}
      {sourceNotice ? <p className={styles.muted}>{sourceNotice}</p> : null}
    </section>
  );
}

export function ReviewReportHero({ screen }: { screen: ReviewConsoleScreen }) {
  const display = screen.display;
  const decisionLabel = display?.decision.withheld ? display.decision.label : userLabel(screen.decision);
  const findings = screen.proposals?.findings ?? [];
  const observed = findings.filter((item) => item.status === '관찰됨').length;
  const unverified = findings.filter((item) => item.status === '미검증').length;
  const verification = screen.proposals == null
    ? '집계 불가'
    : findings.length === 0
      ? '기록된 개선 문제가 없어요.'
      : `관찰됨 ${observed}건 · 미검증 ${unverified}건`;
  return (
    <section className={`${styles.panel} ${styles.verdictBlock}`} aria-label="최종 심사 결과">
      <p className={styles.eyebrow}>최종 심사 결과</p>
      <p className={styles.metric}><span className={styles.label}>최종 판정</span> <StatusBadge status={display?.decision.withheld ? undefined : screen.decision}>{decisionLabel}</StatusBadge></p>
      <p className={styles.resultSummary}>{DECISION_GUIDANCE[screen.decision] ?? screen.decisionMeaning}</p>
      {display ? <p><StatusBadge status={display.source.value}>{display.source.label}</StatusBadge></p> : null}
      <div className={styles.reportFacts}>
        <p><span className={styles.label}>근거 강도</span> {storedStrength(screen)}</p>
        <p><span className={styles.label}>참여 위원</span> {storedMemberText(screen)}</p>
        <p><span className={styles.label}>발견된 문제</span> {storedProblemText(screen)}</p>
        <p><span className={styles.label}>검증 상태</span> {verification}</p>
      </div>
      {unverified > 0 ? <p className={styles.helperText}>발견된 문제 중 일부는 아직 근거가 충분히 확인되지 않았어요. 실제 개선 작업 전에 관련 데이터를 확인해 주세요.</p> : null}
      {screen.summary ? (
        <details className={styles.technicalDetails}>
          <summary>원문 보기</summary>
          <p lang="en">{screen.summary}</p>
        </details>
      ) : null}
    </section>
  );
}

export function ReviewMemberStrip({ screen }: { screen: ReviewConsoleScreen }) {
  const opinions = screen.memberOpinions;
  const notice = screen.memberOpinionsOmitted === 'SECRET'
    ? MEMBER_OPINION_NOTICE.SECRET
    : opinions == null
      ? MEMBER_OPINION_NOTICE.LEGACY
      : opinions.length === 0
        ? MEMBER_OPINION_NOTICE.EMPTY
        : null;
  return (
    <section id="member-strip" className={styles.panel} aria-label="다섯 위원 심사">
      <h2>다섯 위원의 판단</h2>
      {notice ? <p className={styles.muted}>{notice}</p> : (
        <ul className={styles.memberStrip}>
          {(opinions ?? []).map((member) => {
            const opinion = member.opinion.trim();
            const basis = member.basis.trim();
            return (
              <li key={member.memberId}>
                <a href={`#member-${member.memberId}`}>
                  <span className={styles.memberHead}>
                    <span className={styles.memberMark} aria-hidden="true">{member.memberId}</span>
                    <span className={styles.memberHeadBody}>
                      <span className={styles.memberCardRole}>{committeeRoleLabel(member.memberId)}</span>
                      <span>위원 {member.memberId}</span>
                      <span>{opinion ? '의견 있음' : '의견 없음'}</span>
                      <span>{basis ? '판단 근거 있음' : '판단 근거 없음'}</span>
                      {member.revised === true ? <span>토론 후 수정</span> : member.revised === false ? <span>토론 후 수정 없음</span> : null}
                      {opinion ? <span className={styles.memberCardPreview}>{member.opinion}</span> : null}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function ReviewEvidenceTab({ screen }: { screen: ReviewConsoleScreen }) {
  return (
    <>
      <section className={styles.panel}>
        <p className={styles.eyebrow}>현재 메뉴 · 결과 · 심사 근거</p>
        <h2>측정된 사실</h2>
        <p className={styles.muted}>심사 근거</p>
        <div className={styles.row}><span className={styles.label}>자료 ID</span><span>{screen.evidenceId ?? '근거 미연결'}</span></div>
        <Link className={styles.inline} href={juryHref('/evidence')}>심사 근거 목록</Link>
        {screen.measured.length === 0 ? <p className={styles.muted}>측정된 값이 없어요.</p> : null}
        {screen.measured.map((metric) => (
          <div className={styles.row} key={metric.id}>
            <span>{metric.metric}</span>
            <span>{metric.text} <StatusBadge status={metric.availability}>{userLabel(metric.availability)}</StatusBadge></span>
          </div>
        ))}
      </section>
      <section className={styles.panel}>
        <h2>확인된 주장</h2>
        {claimList(screen, 'supported').length === 0 ? <p className={styles.muted}>{claimEmptyText(screen)}</p> : (
          <ul>{claimList(screen, 'supported').map((item) => <li key={item}><StatusBadge>확인됨</StatusBadge> <details className={styles.technicalDetails}><summary>원문 보기</summary><span lang="en">{item}</span></details></li>)}</ul>
        )}
        <h3>판단 근거</h3>
        {screen.dimensionEvidence.length === 0 ? <p className={styles.muted}>판단 근거 기록 없음</p> : (
          <details className={styles.technicalDetails}><summary>원문 보기</summary><ul lang="en">{screen.dimensionEvidence.map((item) => <li key={item}>{item}</li>)}</ul></details>
        )}
      </section>
      <section className={styles.panel}>
        <h2>부족한 근거</h2>
        <p className={styles.muted}>일부만 확인된 주장과 아직 확인되지 않은 가설이에요. 자료를 보완하면 다시 요청할 수 있어요.</p>
        <h3>일부만 확인된 주장</h3>
        {claimList(screen, 'partial').length === 0 ? <p className={styles.muted}>{claimEmptyText(screen)}</p> : (
          <ul>{claimList(screen, 'partial').map((item) => <li key={item}><StatusBadge>일부 확인</StatusBadge> <details className={styles.technicalDetails}><summary>원문 보기</summary><span lang="en">{item}</span></details></li>)}</ul>
        )}
        <h3>확인되지 않은 가설</h3>
        {claimList(screen, 'unverified').length === 0 ? <p className={styles.muted}>{claimEmptyText(screen)}</p> : (
          <ul>{claimList(screen, 'unverified').map((item) => <li key={item}><StatusBadge>미확인</StatusBadge> <details className={styles.technicalDetails}><summary>원문 보기</summary><span lang="en">{item}</span></details></li>)}</ul>
        )}
      </section>
      <UncheckedMetricsPanel screen={screen} />
    </>
  );
}

export function ReviewHistoryIntro({ hasHistory }: { hasHistory: boolean }) {
  return (
    <section className={styles.panel}>
      <p className={styles.eyebrow}>현재 메뉴 · 결과 · 이력</p>
      <h2>재심사·개선 이력</h2>
      {hasHistory ? null : <p className={styles.muted}>이 심사에 이어진 재심사나 개선 작업이 아직 없어요.</p>}
    </section>
  );
}

/** Shown on 요약 when follow-up blocks exist, so actions moved to 이력 stay discoverable. */
export function ReviewHistoryHint({ reviewId, hasHistory }: { reviewId: string; hasHistory: boolean }) {
  if (!hasHistory) return null;
  return (
    <section className={styles.panel}>
      <p className={styles.muted}>
        재심사·개선 작업이 이어지고 있어요. <Link className={styles.inline} href={reviewTabHref(reviewId, 'history')}>이력 탭에서 진행하기</Link>
      </p>
    </section>
  );
}

// RM-02b AGG-01: claim lists come from screen.display (deduped, highest stage); missing data is not "없음".
function claimList(screen: ReviewConsoleScreen, stage: 'supported' | 'partial' | 'unverified'): string[] {
  const display = screen.display;
  // RM-04: no UI-side fallback recount; without the display model the list is treated as unavailable.
  return display ? display.claims[stage] : [];
}

function claimEmptyText(screen: ReviewConsoleScreen): string {
  const state = screen.display?.claims.state;
  if (state === 'NONE_RECORDED') return '주장 기록 없음';
  return '집계 불가';
}

/**
 * I-092: 발견된 문제 / 개선 제안 (summary tab). Display only; reads screen.proposals.
 * Proposals without observed evidence are labelled 미검증 / 일반 권고 — never shown as confirmed defects.
 */
export function ImprovementProposalsPanel({ screen, part = 'all' }: { screen: ReviewConsoleScreen; part?: 'all' | 'findings' | 'proposals' }) {
  const view = screen.proposals;
  if (!view) return null;
  const showFindings = part !== 'proposals';
  const showProposals = part !== 'findings';
  const unverified = view.findings.filter((item) => item.status === '미검증').length;
  return (
    <>
      {showFindings ? <section className={styles.panel} aria-labelledby="found-problems">
        <h2 id="found-problems">발견된 문제</h2>
        {unverified > 0 ? <p className={styles.helperText}>발견된 문제 중 일부는 아직 근거가 충분히 확인되지 않았어요. 실제 개선 작업 전에 관련 데이터를 확인해 주세요.</p> : null}
        {view.findings.length === 0 ? <p className={`${styles.muted} ${styles.reportEmpty}`}>{view.notice ?? '기록된 문제가 없어요 (0건 확인이 아님).'}</p> : (
          <div className={styles.proposalList}>
            {view.findings.map((f, i) => (
              <article key={`${i}-${f.problem}`} className={styles.findingCard} data-verified={f.status === '관찰됨' ? 'yes' : 'no'}>
                <h3>{f.problem}</h3>
                <p className={styles.proposalLabel}>근거</p>
                <p>{f.evidence || <><span aria-hidden="true" className={styles.noStatus}>—</span><span className={styles.srOnly}>근거 없음</span></>}</p>
                <p><StatusBadge data-proposal-status={f.status === '관찰됨' ? 'observed' : 'unverified'}>{f.status === '관찰됨' ? '관찰됨' : '미검증'}</StatusBadge></p>
              </article>
            ))}
          </div>
        )}
        {view.state === 'LEGACY' && view.findings.length > 0 ? <p className={styles.muted}>{view.notice}</p> : null}
        {view.findings.length > 0 ? <p className={styles.muted}>관찰됨은 화면이나 데이터에서 본 근거가 있는 항목이에요. 미검증은 확정된 문제가 아니에요.</p> : null}
      </section> : null}
      {showProposals ? <>
      <section className={styles.panel} aria-labelledby="improvement-proposals">
        <h2 id="improvement-proposals">개선 제안</h2>
        <p className={styles.muted}>제안, 근거, 이견, 확인은 저장된 문장 그대로예요. 번역은 저장되어 있지 않아요.</p>
        {view.proposals.length === 0 ? <p className={styles.muted}>{view.state === 'LEGACY' ? PROPOSAL_LEGACY_SHORT : view.notice}</p> : (
          <div className={styles.proposalList}>
            {view.proposals.map((p, i) => (
              <article key={`${i}-${p.problem}`} className={styles.proposalCard}>
                <h3>{p.goal || p.steps[0]}</h3>
                <p><StatusBadge data-priority={p.priority}>{p.priority}</StatusBadge></p>
                <h3 className={styles.proposalLabel}>제안</h3>
                <ol className={styles.proposalSteps}>{p.steps.map((step, j) => <li key={j}>{step}</li>)}</ol>
                <h3 className={styles.proposalLabel}>근거</h3>
                <p>{p.evidence || <><span aria-hidden="true" className={styles.noStatus}>—</span><span className={styles.srOnly}>근거 없음</span></>}</p>
                <p><StatusBadge data-proposal-status={p.statusLabel === '근거 있음' ? 'observed' : 'unverified'}>{p.basisLabel} · {p.statusLabel}</StatusBadge></p>
                {p.rationaleLabel ? <p className={styles.muted}><StatusBadge data-rationale={p.rationaleType}>{p.rationaleLabel}</StatusBadge>{p.rationale ? ` ${p.rationale}` : ''}</p> : null}
                {p.dissent ? <><h3 className={styles.proposalLabel}>토론에서 남은 이견</h3><p className={styles.muted}>{p.dissent}</p></> : null}
                {p.verification.length > 0 ? (
                  <>
                    <h3 className={styles.proposalLabel}>확인</h3>
                    <ul className={styles.proposalSteps}>{p.verification.map((item, j) => <li key={j}>{item}</li>)}</ul>
                  </>
                ) : null}
                {p.expectedEffect ? <p className={styles.muted}>기대 효과 {p.expectedEffect} <StatusBadge>AI 추정</StatusBadge></p> : null}
              </article>
            ))}
          </div>
        )}
      </section>
      {screen.comparison ? (
        <section className={styles.panel} aria-labelledby="previous-comparison">
          <h2 id="previous-comparison">개선 제안 변화 (이전 결과 대비)</h2>
          <p className={styles.muted}>
            이전 심사 {formatKstDate(screen.comparison.previousCompletedAt)} 결과와 개선 제안을 비교했어요. {COMPARISON_NOTE}
          </p>
          {screen.comparison.items.length === 0 ? <p className={styles.muted}>두 결과 모두 개선 제안이 없어요.</p> : (
            <div className={styles.resultTableWrap}>
              <table className={`${styles.resultTable} ${styles.proposalTable}`}>
                <caption className={styles.srOnly}>개선 제안 변화</caption>
                <thead><tr><th scope="col">제안</th><th scope="col">변화</th></tr></thead>
                <tbody>
                  {screen.comparison.items.map((c, i) => (
                    <tr key={`${i}-${c.label}`}><th scope="row">{c.label}</th><td><StatusBadge data-comparison={c.status}>{COMPARISON_LABELS[c.status]}</StatusBadge></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
      {view.noChange.length > 0 ? (
        <section className={styles.panel} aria-labelledby="no-change-items">
          <h2 id="no-change-items">수정 불필요</h2>
          <p className={styles.muted}>검토했지만 바꿀 근거가 없어 그대로 두는 것이 좋다고 판단한 부분이에요.</p>
          <div className={styles.resultTableWrap}>
            <table className={`${styles.resultTable} ${styles.proposalTable}`}>
              <caption className={styles.srOnly}>수정 불필요</caption>
              <thead><tr><th scope="col">영역</th><th scope="col">유지 이유</th><th scope="col">근거</th></tr></thead>
              <tbody>
                {view.noChange.map((n, i) => (
                  <tr key={`${i}-${n.area}`}>
                    <th scope="row">{n.area}</th>
                    <td>{n.reason}</td>
                    <td>{n.evidence || <><span aria-hidden="true" className={styles.noStatus}>—</span><span className={styles.srOnly}>근거 없음</span></>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      </> : null}
    </>
  );
}

const PROPOSAL_LEGACY_SHORT = '이전 형식 결과 — 개선 제안 없음';

function formatKstDate(iso: string): string {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return `${d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })} (KST)`;
}
