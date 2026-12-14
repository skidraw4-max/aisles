/**
 * Picks a committee illustration from stored discussion signals.
 * The final decision code is intentionally not an input.
 */
export const COMMITTEE_SCENES = [
  { id: '01', label: '순조로운 심사', src: '/jury/committee/01-smooth-review.webp', width: 1280, height: 720 },
  { id: '02', label: '신중한 검토', src: '/jury/committee/02-careful-review.webp', width: 1280, height: 720 },
  { id: '03', label: '의견 대립', src: '/jury/committee/03-disagreement.webp', width: 1280, height: 720 },
  { id: '04', label: '추가 근거 요청', src: '/jury/committee/04-more-evidence.webp', width: 1280, height: 720 },
  { id: '05', label: '복잡한 사안 검토', src: '/jury/committee/05-complex-case.webp', width: 1280, height: 720 },
  { id: '06', label: '집중 토론', src: '/jury/committee/06-focused-debate.webp', width: 1280, height: 720 },
  { id: '07', label: '문제 발견', src: '/jury/committee/07-problems-found.webp', width: 1280, height: 720 },
  { id: '08', label: '의견 조율', src: '/jury/committee/08-alignment.webp', width: 1280, height: 720 },
  { id: '09', label: '최종 결론', src: '/jury/committee/09-conclusion.webp', width: 1280, height: 720 },
  { id: '10', label: '추가 검증 필요', src: '/jury/committee/10-more-verification.webp', width: 1280, height: 720 },
] as const;

export type CommitteeSceneId = (typeof COMMITTEE_SCENES)[number]['id'];

export type CommitteeSceneSignals = {
  opinionDifferenceCount: number;
  disputedPointCount: number;
  revisedMemberCount: number;
  missingEvidenceCount: number | null;
  partialClaimCount: number | null;
  unverifiedClaimCount: number | null;
  problemCount: number | null;
  uncheckedCount: number | null;
  scopeMetricCount: number | null;
  memberCount: number | null;
  conflictDetected: boolean | null;
  partialConfirmation: boolean;
  status: string | null;
};

const COMPLEX_UNCHECKED = 8;
const COMPLEX_SCOPE = 12;

export function committeeSceneById(id: CommitteeSceneId) {
  return COMMITTEE_SCENES.find((scene) => scene.id === id) ?? COMMITTEE_SCENES[1];
}

function disagreement(input: CommitteeSceneSignals): boolean {
  return input.opinionDifferenceCount > 0 || input.disputedPointCount > 0 || input.conflictDetected === true;
}

function cleanDiscussion(input: CommitteeSceneSignals): boolean {
  return !disagreement(input)
    && input.missingEvidenceCount === 0
    && input.partialClaimCount === 0
    && input.unverifiedClaimCount === 0
    && input.problemCount === 0
    && !input.partialConfirmation
    && (input.memberCount ?? 0) >= 2;
}

/** First matching stored signal wins. Unknown discussion data stays on the careful-review scene. */
export function selectCommitteeScene(input: CommitteeSceneSignals): CommitteeSceneId {
  if (input.revisedMemberCount > 0 && disagreement(input)) return '08';
  if (disagreement(input)) return '03';
  if ((input.missingEvidenceCount ?? 0) > 0 || (input.partialClaimCount ?? 0) > 0 || (input.unverifiedClaimCount ?? 0) > 0) return '04';
  if ((input.problemCount ?? 0) > 0) return '07';
  if (input.partialConfirmation) return '10';
  if ((input.uncheckedCount ?? 0) >= COMPLEX_UNCHECKED || (input.scopeMetricCount ?? 0) >= COMPLEX_SCOPE) return '05';
  if (cleanDiscussion(input) && input.status === 'COMPLETED') return '09';
  if (cleanDiscussion(input) && input.status === 'RUNNING') return '01';
  if ((input.memberCount ?? 0) >= 2 && input.status !== 'FAILED') return '06';
  return '02';
}
