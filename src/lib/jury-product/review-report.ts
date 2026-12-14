import { JURY_MEMBER_OPINION_IDS, type JuryMemberOpinion, type JuryMemberOpinionId } from './records';

/** Connection display name for this tenant only. Blank names stay empty. */
export function reviewServiceLabel(
  connection: { tenantId: string; displayName: string } | null | undefined,
  tenantId: string,
): string | null {
  if (!connection || connection.tenantId !== tenantId) return null;
  const name = connection.displayName.trim();
  return name.length > 0 ? name : null;
}

/** Claim is the title. A different stored purpose is a second line. Neither is invented. */
export function reportTitle(
  claim: string | null | undefined,
  purpose: string | null | undefined,
): { title: string; purposeNote: string | null } {
  const claimText = claim?.trim() ?? '';
  const purposeText = purpose?.trim() ?? '';
  const title = claimText || purposeText || '심사 결과';
  return { title, purposeNote: purposeText && purposeText !== title ? purposeText : null };
}

/** Console role order A–E. Missing members stay visible as empty slots. */
export function reportMemberSlots(
  opinions: readonly JuryMemberOpinion[] | null | undefined,
): Array<{ id: JuryMemberOpinionId; member: JuryMemberOpinion | null }> {
  return JURY_MEMBER_OPINION_IDS.map((id) => ({
    id,
    member: opinions?.find((item) => item.memberId === id) ?? null,
  }));
}

export function reportDebateEmpty(
  differences: readonly string[] | undefined,
  disputed: readonly string[] | undefined,
): boolean {
  return (differences?.length ?? 0) === 0 && (disputed?.length ?? 0) === 0;
}

/** Display grouping of a stored priority. Unknown words are not assigned a band. */
export function reportPriorityBand(priority: string): { band: 'A' | 'B' | 'C'; name: string } | null {
  if (priority === '높음') return { band: 'A', name: '필수 개선' };
  if (priority === '중간') return { band: 'B', name: '권장 개선' };
  if (priority === '낮음') return { band: 'C', name: '추가 검토' };
  return null;
}

/** Four-step mark for a stored strength label. Unknown labels stay empty. */
export function reportStrengthFill(label: string): number {
  const text = label.trim();
  if (text === '높음' || text === '충분' || text.toLowerCase() === 'strong') return 4;
  if (text === '보통' || text.toLowerCase() === 'moderate') return 3;
  return 0;
}
