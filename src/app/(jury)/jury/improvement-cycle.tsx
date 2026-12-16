import Link from 'next/link';
import { CircleAlert, CircleCheck, ClipboardList, LoaderCircle, Plus } from 'lucide-react';
import { projectCommitteeHome } from '@/lib/jury-product/cycle-home';
import { homeNextAction } from '@/lib/jury-product/home-next-action';
import { projectDashboard } from '@/lib/jury-product/product-shell';
import { juryHref } from '@/lib/jury-product/jury-url';
import { displayText, EVIDENCE_STRENGTH_LABELS, userLabel } from '@/lib/jury-product/ui-labels';
import type { JuryConsoleView } from '@/lib/jury-product/console-view';
import styles from './jury.module.css';
import { ButtonLink, StatusBadge } from './jury-controls';
import { formatKstShort } from './review-summary-format';

export function ImprovementCycle({ view }: { view: JuryConsoleView }) {
  const committee = projectCommitteeHome(view);
  const board = projectDashboard(view);
  const next = board.available
    ? homeNextAction(board)
    : {
        title: '홈을 불러올 수 없어요',
        description: '잠시 후 다시 시도해 주세요.',
        label: '결과 보기',
        href: '/reviews',
      };
  const counts = board.available
    ? [
        {
          label: '전체 심사 요청',
          value: String(board.reviewCounts.total),
          tone: 'purple',
          icon: ClipboardList,
          href: juryHref('/reviews'),
          aria: `전체 심사 요청 ${board.reviewCounts.total}개, 결과 목록으로 이동`,
        },
        {
          label: '진행 중 심사',
          value: String(board.reviewCounts.running),
          tone: 'blue',
          icon: LoaderCircle,
          href: juryHref('/reviews'),
          aria: `진행 중 심사 ${board.reviewCounts.running}개, 결과 목록으로 이동`,
        },
        {
          label: '완료된 심사',
          value: String(board.reviewCounts.completed),
          tone: 'green',
          icon: CircleCheck,
          href: juryHref('/reviews'),
          aria: `완료된 심사 ${board.reviewCounts.completed}개, 결과 목록으로 이동`,
        },
        {
          label: '검증 필요',
          value: String(committee.verifyCount),
          tone: 'orange',
          icon: CircleAlert,
          href: juryHref('/reviews', { filter: 'attention' }),
          aria: `검증 필요 ${committee.verifyCount}개, 확인 필요 결과로 이동`,
        },
      ]
    : [];
  const recent = [...view.results].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 5);
  return (
    <section className={styles.homeStage} aria-label="AI 심사위원회">
      {counts.length > 0 ? (
        <div className={styles.homeKpis}>
          {counts.map(({ label, value, tone, icon: Icon, href, aria }) => (
            <article key={label}>
              <Link className={styles.kpiLink} href={href} aria-label={aria}>
                <span className={styles.iconWell} data-tone={tone}><Icon size={18} aria-hidden /></span>
                <span className={styles.kpiCopy}><span>{label}</span><strong>{value}</strong></span>
              </Link>
            </article>
          ))}
        </div>
      ) : null}
      <section className={styles.homePanel}>
        <h2>다섯 명의 심사위원</h2>
        <ul className={styles.homeRoles}>
          {committee.roles.map((role) => (
            <li key={role.id} className={styles.homeRole}>
              <span className={styles.memberMark} data-tone={role.id} aria-hidden="true">{role.id}</span>
              <h3>{displayText(role.role)}</h3>
              <p>{role.focus}</p>
              {role.opinionStored === true && role.reviewId ? (
                <Link href={`${juryHref(`/reviews/${role.reviewId}`)}#member-${role.id}`}>의견 확인</Link>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.homePanel}>
        <h2>최근 심사 결과</h2>
        {recent.length === 0 ? <p className={styles.muted}>저장된 심사 결과가 없어요.</p> : (
          <ul className={styles.homeResults}>
            {recent.map((row) => {
              const request = view.requests.find((item) => item.id === row.reviewRequestId) ?? null;
              const evidence = request ? view.evidence.find((item) => item.id === request.evidenceId) ?? null : null;
              const members = Array.isArray(row.finalSurface.memberOpinions) ? row.finalSurface.memberOpinions.length : null;
              return (
                <li key={row.id}>
                  <Link href={juryHref(`/reviews/${row.id}`)}>{evidence?.purpose?.trim() || '심사 결과'}</Link>
                  <Link className={styles.homeReportLink} href={juryHref(`/reviews/${row.id}/report`)}>리포트</Link>
                  <StatusBadge status={row.expectedDecision}>{userLabel(row.expectedDecision)}</StatusBadge>
                  <span className={styles.homeMeta}>{formatKstShort(row.completedAt)}</span>
                  <span className={styles.homeMeta}>근거 강도 {EVIDENCE_STRENGTH_LABELS[row.evidenceStrength] ?? '확인 불가'}</span>
                  <span className={styles.homeMeta}>{members === null ? '위원 기록 없음' : `참여 위원 ${members}명`}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {committee.findings.length > 0 ? (
        <section className={styles.homePanel}>
          <h2>주요 발견 사항</h2>
          <ul className={styles.homeFindings}>
            {committee.findings.map((item) => (
              <li key={`${item.reviewId}-${item.problem}`}>
                <Link href={`${juryHref(`/reviews/${item.reviewId}`)}#found-problems`}>{item.problem}</Link>
                {item.priority ? <StatusBadge>{item.priority}</StatusBadge> : null}
                <StatusBadge data-proposal-status={item.status === '관찰됨' ? 'observed' : 'unverified'}>{displayText(item.status)}</StatusBadge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className={styles.homeCta}>
        <div>
          <h2>{next.title}</h2>
          <p>{next.description}</p>
        </div>
        <ButtonLink variant="primary" icon={Plus} href={juryHref(next.href)}>{next.label}</ButtonLink>
      </section>
    </section>
  );
}
