/**
 * Read-only labels for the Jury product shell.
 * Counts come from the current tenant view. An empty list is 0. A missing read is not 0.
 */
import { displayModelForCatalogRow, improvementSourceBreakdown, summarizeDisplayModels, type ImprovementSourceBreakdown, type ReviewDisplaySummary } from './review-display-model';
import { containsSecret } from './agent-execution';
import type { JuryConsoleView } from './console-view';
import type { ImprovementTrace } from './improvement-trace';

export { PRODUCT_NAV } from './product-nav';

export const SHELL_EMPTY = {
  services: 'No services connected yet',
  evidence: 'No evidence yet',
  reviews: 'No reviews yet',
  improvements: 'No improvement tasks yet',
  audit: 'No audit events yet',
} as const;

export const SHELL_UNAVAILABLE = 'Not available';

export function formatMeasuredValue(value: number | null, availability: string): string {
  if (availability === 'AVAILABLE' && typeof value === 'number' && Number.isFinite(value)) {
    return value === 0 ? '0 · measured zero' : String(value);
  }
  if (availability === 'NOT_MEASURED') return 'Not measured';
  if (availability === 'NOT_AVAILABLE') return 'Not available';
  if (availability === 'PERMISSION_DENIED') return 'Permission denied';
  if (availability === 'COLLECTION_FAILED') return 'Collection failed';
  if (availability === 'UNSUPPORTED') return 'Unsupported';
  return SHELL_UNAVAILABLE;
}

export function redactDisplay(value: string | null | undefined): string {
  if (value == null || value.length === 0) return SHELL_UNAVAILABLE;
  if (containsSecret(value)) return 'REDACTED';
  return value;
}

export type ShellActivity = {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  status: string;
};

export type ShellDashboard = {
  available: true;
  services: string;
  evidence: string;
  reviews: string;
  reviewDetail: string;
  openImprovements: string;
  activeImprovements: string;
  activity: ShellActivity[];
  /** RM-02b: CONNECTED connections only (the card says "정상 연결"). */
  connectedServices: string;
  /** RUNNING requests only. QUEUED, COMPLETED, and FAILED stay out of 진행 중. */
  inFlightReviews: string;
  /** All review requests, completed requests, and requests currently RUNNING. */
  reviewCounts: { total: number; completed: number; running: number };
  /** OPEN + HANDED_OFF + GATED + NEEDS_APPROVAL. Completed and blocked stay out. */
  remainingImprovements: string;
  improvementCounts: { open: number; handedOff: number; gated: number; needsApproval: number };
  /** Non-zero connection statuses, CONNECTED first. */
  connectionCounts: { status: string; count: number }[];
  /** RM-02b AGG-01 source breakdown of completed results. */
  resultSummary: ReviewDisplaySummary;
  /** Newest stored result, when the tenant has one. */
  latestReviewId: string | null;
  /** RM-02c M-018: open+active improvement tasks by source of their review result. */
  improvementSources: ImprovementSourceBreakdown;
} | { available: false };

const CONNECTION_STATUS_ORDER = ['CONNECTED', 'DRAFT', 'DISCOVERY_PENDING', 'LIMITED', 'DISCONNECTED', 'ERROR'] as const;

export function countImprovementStatuses(tasks: readonly { status: string }[]): {
  open: number;
  handedOff: number;
  gated: number;
  needsApproval: number;
  remaining: number;
} {
  const count = (status: string) => tasks.filter((task) => task.status === status).length;
  const open = count('OPEN');
  const handedOff = count('HANDED_OFF');
  const gated = count('GATED');
  const needsApproval = count('NEEDS_APPROVAL');
  return { open, handedOff, gated, needsApproval, remaining: open + handedOff + gated + needsApproval };
}

/** JuryReviewStatus: only RUNNING is an in-progress review. QUEUED is waiting. */
export function countReviewRequests(requests: readonly { status: string }[]): {
  total: number;
  completed: number;
  running: number;
} {
  return {
    total: requests.length,
    completed: requests.filter((row) => row.status === 'COMPLETED').length,
    running: requests.filter((row) => row.status === 'RUNNING').length,
  };
}

export function countConnectionStatuses(connections: readonly { status: string }[]): {
  total: number;
  listed: { status: string; count: number }[];
} {
  const counts = new Map<string, number>();
  for (const row of connections) counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
  const listed: { status: string; count: number }[] = CONNECTION_STATUS_ORDER.filter((status) => counts.has(status)).map((status) => ({
    status,
    count: counts.get(status) ?? 0,
  }));
  for (const [status, count] of counts) {
    if (!CONNECTION_STATUS_ORDER.includes(status as (typeof CONNECTION_STATUS_ORDER)[number])) listed.push({ status, count });
  }
  return { total: connections.length, listed };
}

export function projectDashboard(view: JuryConsoleView | null): ShellDashboard {
  if (!view) return { available: false };
  const byStatus = new Map<string, number>();
  for (const request of view.requests) {
    byStatus.set(request.status, (byStatus.get(request.status) ?? 0) + 1);
  }
  const reviewDetail = byStatus.size === 0
    ? `${view.results.length} results`
    : [...byStatus.entries()].map(([status, count]) => `${status} ${count}`).join(' · ');
  const improvement = countImprovementStatuses(view.tasks);
  const connections = countConnectionStatuses(view.connections);
  const reviewCounts = countReviewRequests(view.requests);
  const latestReview = [...view.results].sort((a, b) => a.completedAt.localeCompare(b.completedAt)).at(-1);
  const active = improvement.handedOff + improvement.gated + improvement.needsApproval;
  return {
    available: true,
    services: String(connections.total),
    evidence: String(view.evidence.length),
    reviews: String(view.results.length),
    reviewDetail,
    openImprovements: String(improvement.open),
    activeImprovements: String(active),
    remainingImprovements: String(improvement.remaining),
    improvementCounts: {
      open: improvement.open,
      handedOff: improvement.handedOff,
      gated: improvement.gated,
      needsApproval: improvement.needsApproval,
    },
    connectionCounts: connections.listed,
    activity: projectAudit(view).slice(0, 8),
    connectedServices: String(connections.listed.find((row) => row.status === 'CONNECTED')?.count ?? 0),
    inFlightReviews: String(reviewCounts.running),
    reviewCounts,
    improvementSources: improvementSourceBreakdown(
      view.tasks.filter((task) => task.status === 'OPEN' || task.status === 'HANDED_OFF' || task.status === 'GATED' || task.status === 'NEEDS_APPROVAL'),
      view.results,
      view.requests,
    ),
    latestReviewId: latestReview?.id ?? null,
    resultSummary: summarizeDisplayModels(
      view.results.map((row) =>
        displayModelForCatalogRow(row, view.requests.find((item) => item.id === row.reviewRequestId) ?? null, view.evidence),
      ),
    ),
  };
}

/** Display names for audit actor and resource ids. Unknown ids stay unresolved. */
export function activityLabels(
  view: Pick<JuryConsoleView, 'connections' | 'evidence' | 'results' | 'tasks'>,
  usernames: Readonly<Record<string, string>>,
): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const [id, name] of Object.entries(usernames)) {
    const trimmed = name.trim();
    if (trimmed) labels[id] = trimmed;
  }
  for (const row of view.connections) {
    const name = row.displayName?.trim();
    if (!name) continue;
    labels[row.id] = name;
    if (row.serviceKey) labels[row.serviceKey] = name;
  }
  for (const row of view.evidence) {
    labels[row.id] = `${row.purpose} · ${row.periodStart}–${row.periodEnd}`;
  }
  for (const row of view.results) {
    const summary = row.finalSurface?.statusSummary?.trim();
    labels[row.id] = summary ? summary.slice(0, 80) : row.expectedDecision;
  }
  for (const row of view.tasks) {
    const text = row.diagnosis?.trim();
    if (text) labels[row.id] = text.slice(0, 80);
  }
  return labels;
}

export function projectAudit(view: JuryConsoleView): ShellActivity[] {
  return view.audit.map((event) => {
    const resource = event.reviewId ?? event.evidenceId ?? event.improvementTaskId ?? event.serviceKey ?? event.scopeId ?? null;
    return {
      id: event.id,
      timestamp: redactDisplay(event.timestamp),
      actor: redactDisplay(event.actor),
      action: redactDisplay(event.action),
      resource: redactDisplay(resource),
      status: redactDisplay(event.decision ?? event.testResult ?? event.action),
    };
  });
}

export function projectTraceLineage(trace: ImprovementTrace): Array<{ label: string; value: string }> {
  const human = trace.nextHumanApproval?.decision ?? trace.decisionTask?.decision ?? null;
  const execution = trace.agentExecutions[0]?.status ?? trace.nextAgentExecution?.status ?? null;
  const gate = trace.changeGates[0]?.status ?? null;
  const reviewed = trace.rereviews.find((row) => row.reviewResult)?.reviewResult?.decision ?? null;
  return [
    { label: 'Review', value: trace.rootReviewResult?.decision ?? SHELL_UNAVAILABLE },
    { label: 'Improvement Task', value: trace.improvementTask?.status ?? 'Not started' },
    { label: 'Human Decision', value: human ?? 'Not started' },
    { label: 'Agent Execution', value: execution ?? 'Not started' },
    { label: 'Change Gate', value: gate ?? 'Not run' },
    { label: 'Re-review', value: reviewed ?? 'Not reviewed yet' },
  ];
}
