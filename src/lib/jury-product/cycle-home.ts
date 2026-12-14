import { buildProposalView } from './proposal-view-model';
import { COMMITTEE_ROLE_LABELS, MEMBER_OPINION_NOTICE } from './ui-labels';
import type { JuryMemberOpinion } from './records';

const REMAINING = new Set(['OPEN', 'HANDED_OFF', 'GATED', 'NEEDS_APPROVAL']);

export type CycleHome = {
  latest: {
    id: string;
    title: string;
    decision: string;
    completedAt: string;
    summary: string;
    problems: string[];
    confidence: number | null;
    members: JuryMemberOpinion[];
  } | null;
  comparison: { label: string; status: '해결됨' | '남음' | '새로 생김' }[];
  tasks: { id: string; title: string; status: string }[];
  projects: { id: string; name: string; status: string }[];
  trend: { at: string; problems: number; decision: string }[];
  memberNotice: string | null;
  score: null;
};

type Input = {
  connections: readonly { id: string; displayName: string; status: string }[];
  requests: readonly { id: string; evidenceId: string | null }[];
  evidence: readonly { id: string; purpose: string }[];
  results: readonly {
    id: string;
    reviewRequestId: string;
    expectedDecision: string;
    completedAt: string;
    finalSurface: {
      statusSummary: string;
      topProblems: readonly string[];
      boardConfidence?: number | null;
      previousComparison?: {
        items: readonly { label: string; status: '해결됨' | '남음' | '새로 생김' }[];
      };
      memberOpinions?: readonly JuryMemberOpinion[];
      memberOpinionsOmitted?: 'SECRET' | null;
      improvementProposals?: readonly unknown[];
      improvementProposalsOmitted?: 'SECRET' | null;
    };
  }[];
  tasks: readonly { id: string; diagnosis: string; status: string }[];
};

function readableTitle(purpose: string | undefined, projectName: string | undefined): string {
  const text = purpose?.trim() ?? '';
  if (/[가-힣]/.test(text) || text.includes(' ')) return text;
  return projectName || '최근 심사';
}

function storedMembers(surface: Input['results'][number]['finalSurface']): { members: JuryMemberOpinion[]; memberNotice: string } {
  if (surface.memberOpinionsOmitted === 'SECRET') return { members: [], memberNotice: MEMBER_OPINION_NOTICE.SECRET };
  const list = surface.memberOpinions;
  if (!list || list.length === 0) return { members: [], memberNotice: list ? MEMBER_OPINION_NOTICE.EMPTY : '저장된 위원 의견이 없어요.' };
  return { members: [...list], memberNotice: '' };
}

/** Display shape for the home cycle. Score stays null because the review does not store one. */
export function projectCycleHome(input: Input): CycleHome {
  const ordered = [...input.results].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const latest = ordered[ordered.length - 1] ?? null;
  const request = latest ? input.requests.find((item) => item.id === latest.reviewRequestId) : null;
  const evidence = request ? input.evidence.find((item) => item.id === request.evidenceId) : null;
  const projectName = input.connections.find((row) => row.displayName.trim())?.displayName.trim();
  const confidence = latest && typeof latest.finalSurface.boardConfidence === 'number' && Number.isFinite(latest.finalSurface.boardConfidence)
    ? latest.finalSurface.boardConfidence
    : null;
  const seen = new Set<string>();
  const tasks: CycleHome['tasks'] = [];
  for (const task of input.tasks) {
    if (!REMAINING.has(task.status)) continue;
    const title = task.diagnosis.trim() || '개선 작업';
    if (seen.has(title)) continue;
    seen.add(title);
    tasks.push({ id: task.id, title, status: task.status });
    if (tasks.length === 4) break;
  }
  const stored = latest ? storedMembers(latest.finalSurface) : null;
  return {
    latest: latest
      ? {
          id: latest.id,
          title: readableTitle(evidence?.purpose, projectName),
          decision: latest.expectedDecision,
          completedAt: latest.completedAt,
          summary: latest.finalSurface.statusSummary.trim(),
          problems: latest.finalSurface.topProblems.filter((item) => item.trim()).slice(0, 3),
          confidence,
          members: stored?.members ?? [],
        }
      : null,
    comparison: latest?.finalSurface.previousComparison?.items.slice(0, 6) ?? [],
    tasks,
    projects: input.connections.slice(0, 8).map((row) => ({ id: row.id, name: row.displayName.trim() || '이름 없는 서비스', status: row.status })),
    trend: ordered.slice(-10).map((row) => ({
      at: row.completedAt,
      problems: row.finalSurface.topProblems.filter((item) => item.trim()).length,
      decision: row.expectedDecision,
    })),
    memberNotice: stored && stored.members.length === 0 ? stored.memberNotice : null,
    score: null,
  };
}

const COMMITTEE_IDS = ['A', 'B', 'C', 'D', 'E'] as const;

/** Short role focus. Display copy only; it does not change how a member judges. */
export const COMMITTEE_ROLE_FOCUS: Readonly<Record<(typeof COMMITTEE_IDS)[number], string>> = {
  A: '화면 구성과 사용 흐름',
  B: '유입 문장과 관심',
  C: '비교와 차별점',
  D: '속도와 안정',
  E: '다시 찾는 이유',
};

export type CommitteeHome = {
  verifyCount: number;
  roles: {
    id: (typeof COMMITTEE_IDS)[number];
    role: string;
    focus: string;
    opinionStored: boolean | null;
    reviewId: string | null;
  }[];
  findings: { problem: string; priority: string | null; status: '관찰됨' | '미검증'; reviewId: string }[];
  findingNotice: string | null;
};

/** Home committee and findings from data already on the console view. */
export function projectCommitteeHome(input: Input): CommitteeHome {
  const ordered = [...input.results].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const latest = ordered[ordered.length - 1] ?? null;
  const stored = latest ? storedMembers(latest.finalSurface) : null;
  const known = Boolean(stored && stored.members.length > 0);
  const proposals = latest ? buildProposalView(latest.finalSurface) : null;
  const findings = proposals?.state === 'READY'
    ? proposals.findings.slice(0, 4).map((item) => ({
        problem: item.problem,
        priority: proposals.proposals.find((row) => row.problem === item.problem)?.priority ?? null,
        status: item.status,
        reviewId: latest?.id ?? '',
      })).filter((item) => item.reviewId)
    : [];
  return {
    verifyCount: input.results.filter((row) => row.expectedDecision === 'VERIFY').length,
    roles: COMMITTEE_IDS.map((id) => {
      const opinion = known ? stored?.members.find((member) => member.memberId === id) : undefined;
      const opinionStored = known ? Boolean(opinion?.opinion.trim()) : null;
      return {
        id,
        role: COMMITTEE_ROLE_LABELS[id] ?? id,
        focus: COMMITTEE_ROLE_FOCUS[id],
        opinionStored,
        reviewId: opinionStored && latest ? latest.id : null,
      };
    }),
    findings,
    findingNotice: proposals?.state === 'READY' ? null : proposals?.notice ?? (latest ? null : '저장된 심사 결과가 없어요.'),
  };
}
