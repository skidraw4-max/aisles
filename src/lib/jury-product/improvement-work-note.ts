import { userLabel } from './ui-labels';

export const IMPROVEMENT_USER_PRIORITIES = ['URGENT', 'HIGH', 'NORMAL', 'LOW'] as const;
export type ImprovementUserPriority = (typeof IMPROVEMENT_USER_PRIORITIES)[number];

const PRIORITY_LABELS: Readonly<Record<ImprovementUserPriority, string>> = {
  URGENT: '긴급',
  HIGH: '높음',
  NORMAL: '보통',
  LOW: '낮음',
};

export type ImprovementWorkNote = {
  priority: ImprovementUserPriority | null;
  changeNote: string | null;
  completedOn: string | null;
  referenceUrl: string | null;
  memo: string | null;
};

/** OPEN / DONE / GATED get flow names. A running review stays 진행 중 and is not renamed. */
export function improvementFlowLabel(status: string | null | undefined): string {
  if (status === 'OPEN') return '개선 예정';
  if (status === 'DONE') return '개선 완료';
  if (status === 'GATED') return '보류';
  return userLabel(status);
}

export function userPriorityLabel(value: string | null | undefined): string {
  if (!value) return '기록 없음';
  return PRIORITY_LABELS[value as ImprovementUserPriority] ?? '기록 없음';
}

function blank(value: string): string | null {
  const text = value.trim();
  return text.length > 0 ? text : null;
}

function validDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function parseImprovementWorkNote(input: {
  priority: string;
  changeNote: string;
  completedOn: string;
  referenceUrl: string;
  memo: string;
}): { ok: true; value: ImprovementWorkNote } | { ok: false; reason: 'INVALID_VALUE' } {
  const priority = input.priority.trim();
  const changeNote = blank(input.changeNote);
  const completedOn = input.completedOn.trim();
  const referenceUrl = blank(input.referenceUrl);
  const memo = blank(input.memo);
  if (priority && !IMPROVEMENT_USER_PRIORITIES.includes(priority as ImprovementUserPriority)) return { ok: false, reason: 'INVALID_VALUE' };
  if (changeNote && changeNote.length > 2000) return { ok: false, reason: 'INVALID_VALUE' };
  if (memo && memo.length > 2000) return { ok: false, reason: 'INVALID_VALUE' };
  if (completedOn && !validDay(completedOn)) return { ok: false, reason: 'INVALID_VALUE' };
  if (referenceUrl && (!/^https?:\/\/\S+$/i.test(referenceUrl) || referenceUrl.length > 500)) return { ok: false, reason: 'INVALID_VALUE' };
  return {
    ok: true,
    value: {
      priority: priority ? (priority as ImprovementUserPriority) : null,
      changeNote,
      completedOn: completedOn || null,
      referenceUrl,
      memo,
    },
  };
}
