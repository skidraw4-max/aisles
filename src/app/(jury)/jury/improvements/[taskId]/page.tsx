import { isJuryStoreUnavailable } from '@/lib/jury-product/jury-db';
import { improvementTraceQuery } from '@/lib/jury-product/improvement-trace-console';
import { readImprovementTrace } from '@/lib/jury-product/improvement-trace-store';
import { externalFeatureDenial } from '@/lib/jury-product/service-feature-authorization';
import { guardImprovementFeature } from '@/lib/jury-product/service-feature-guard';
import { getJuryActor } from '@/lib/jury-product/session';
import { prisma } from '@/lib/prisma';
import { ImprovementTraceBody, JuryChrome } from '../../ui';
import type { ImprovementWorkNote } from '@/lib/jury-product/improvement-work-note';

function day(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString().slice(0, 10);
}

function missingWorkNoteColumn(error: unknown): boolean {
  const message = error instanceof Error ? error.message : '';
  return message.includes('does not exist') && ['userPriority', 'userChangeNote', 'userCompletedOn', 'userReferenceUrl', 'userMemo'].some((column) => message.includes(column));
}

async function readWorkNote(tenantId: string, taskId: string): Promise<{ ready: boolean; workNote: ImprovementWorkNote | null }> {
  try {
    const row = await prisma.juryImprovementTask.findFirst({
      where: { id: taskId, tenantId },
      select: { userPriority: true, userChangeNote: true, userCompletedOn: true, userReferenceUrl: true, userMemo: true },
    });
    const priority = row?.userPriority === 'URGENT' || row?.userPriority === 'HIGH' || row?.userPriority === 'NORMAL' || row?.userPriority === 'LOW' ? row.userPriority : null;
    return {
      ready: true,
      workNote: row ? { priority, changeNote: row.userChangeNote, completedOn: day(row.userCompletedOn), referenceUrl: row.userReferenceUrl, memo: row.userMemo } : null,
    };
  } catch (error) {
    if (missingWorkNoteColumn(error)) return { ready: false, workNote: null };
    throw error;
  }
}

export default async function JuryImprovementTracePage({
  params,
  searchParams,
}: {
  params: Promise<{ taskId: string }>;
  searchParams: Promise<{ result?: string | string[] }>;
}) {
  const { taskId } = await params;
  const search = await searchParams;
  const result = Array.isArray(search.result) ? search.result[0] : search.result;
  const actor = await getJuryActor();
  if (!actor.ok) {
    return <JuryChrome actor={actor}>{null}</JuryChrome>;
  }
  const access = await guardImprovementFeature(actor, taskId, 'improvement.read');
  if (!access.ok) {
    return (
      <JuryChrome actor={actor}>
        <p>{externalFeatureDenial(access) === 'FORBIDDEN' ? '이 화면을 볼 권한이 없어요.' : '현재 조직에서 이 개선 작업을 찾을 수 없어요.'}</p>
      </JuryChrome>
    );
  }
  const query = improvementTraceQuery(actor, taskId, null);
  if (!query.ok) {
    return <JuryChrome actor={actor}>{null}</JuryChrome>;
  }
  try {
    const trace = await readImprovementTrace(query.input);
    if (!trace.ok) {
      return (
        <JuryChrome actor={actor}>
          <p>현재 조직에서 이 개선 작업을 찾을 수 없어요.</p>
        </JuryChrome>
      );
    }
    const note = await readWorkNote(actor.tenantId, taskId);
    const write = note.ready ? await guardImprovementFeature(actor, taskId, 'improvement.write') : { ok: false as const };
    return (
      <JuryChrome actor={actor}>
        <ImprovementTraceBody trace={trace.trace} workNote={note.workNote} canRecordWork={write.ok} saved={result === 'WORK_NOTE_SAVED'} noteStoreReady={note.ready} />
      </JuryChrome>
    );
  } catch (error) {
    if (isJuryStoreUnavailable(error)) {
      return <JuryChrome actor={{ ok: false, reason: 'STORE_UNAVAILABLE' }}>{null}</JuryChrome>;
    }
    throw error;
  }
}
