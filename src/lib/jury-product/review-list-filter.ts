export type ReviewListSelection = {
  attention: boolean;
  serviceId: string;
  period: string;
};

export function readReviewListSelection(input: {
  filter?: string | null;
  service?: string | null;
  period?: string | null;
}): ReviewListSelection {
  return {
    attention: input.filter === 'attention',
    serviceId: input.service ?? '',
    period: input.period ?? '',
  };
}

export function reviewMatchesSelection(
  row: {
    connectionId: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    needsAttention: boolean;
  },
  selection: ReviewListSelection,
): boolean {
  if (selection.attention && !row.needsAttention) return false;
  if (selection.serviceId && row.connectionId !== selection.serviceId) return false;
  if (selection.period) {
    const splitAt = selection.period.indexOf('|');
    if (splitAt <= 0 || splitAt === selection.period.length - 1) return false;
    const start = selection.period.slice(0, splitAt);
    const end = selection.period.slice(splitAt + 1);
    if (row.periodStart !== start || row.periodEnd !== end) return false;
  }
  return true;
}
