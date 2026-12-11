import type { Repositories } from '../../data/repositories';
import { isDomainError } from '../../domain/errors';
import { postponedDueDate } from '../../domain/postpone';
import { shortDateLabel } from '../../domain/recurrence';
import type { TaskPatch } from '../../domain/task';
import { sortByOrder } from '../../domain/order';
import { nextTagColor } from '../../domain/tags';
import {
  TRIAGE_OUTCOME_LABELS,
  TRIAGE_TAG_NAMES,
  type TriageOutcome,
} from '../../domain/triage';
import type { DateOnly, StatusCategory, StatusDef, Tag, Task } from '../../domain/types';
import { nameKey } from '../../domain/validation';
import { toDateOnly } from '../../lib/date';
import { showToast, showUndoToast } from '../../state/toastStore';

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** 失敗したら、利用者に伝わる言葉でトーストを出す */
export function reportActionError(error: unknown, fallback: string): void {
  console.error(error);
  showToast({ message: isDomainError(error) ? error.message : fallback, tone: 'error' });
}

/** ゴミ箱に入れて、「元に戻す」トーストを出す */
export async function deleteTaskWithUndo(repositories: Repositories, task: Task): Promise<void> {
  try {
    const ids = await repositories.tasks.softDelete(task.id);
    const suffix = ids.length > 1 ? `（サブタスク ${String(ids.length - 1)} 件も含む）` : '';
    showUndoToast(`「${displayTitle(task)}」を削除しました${suffix}`, async () => {
      await repositories.tasks.restore(ids);
    });
  } catch (error: unknown) {
    reportActionError(error, '削除できませんでした。もう一度お試しください');
  }
}

/** 繰り返しタスクを完了にして次回分ができたら、その日付を知らせる */
export async function announceNextOccurrence(
  repositories: Repositories,
  updated: Task,
): Promise<void> {
  if (updated.completedAt === null) return;
  const completedAt = updated.completedAt;
  const following = (await repositories.tasks.list()).find(
    (task) => task.recurrenceSourceId === updated.id && task.createdAt >= completedAt,
  );
  if (following?.dueDate == null) return;
  showToast({ message: `次回分を作りました（${shortDateLabel(following.dueDate)}）` });
}

/** 項目を保存する。失敗したらトーストで知らせる */
export function saveTaskPatch(
  repositories: Repositories,
  id: Task['id'],
  patch: TaskPatch,
  fallback = '保存できませんでした。もう一度お試しください',
): void {
  repositories.tasks
    .update(id, patch)
    .then((updated) =>
      patch.statusId === undefined ? undefined : announceNextOccurrence(repositories, updated),
    )
    .catch((error: unknown) => {
      reportActionError(error, fallback);
    });
}

/** 「+1」：期日を 1 日延ばし、「元に戻す」トーストを出す */
export function postponeTask(repositories: Repositories, task: Task, now: Date): void {
  const previous = task.dueDate;
  const dueDate = postponedDueDate(previous, now);
  repositories.tasks
    .update(task.id, { dueDate })
    .then(() => {
      showUndoToast(
        `「${displayTitle(task)}」の期日を${shortDateLabel(dueDate)}にしました`,
        async () => {
          await repositories.tasks.update(
            task.id,
            previous === null ? { dueDate: null, dueTime: null } : { dueDate: previous },
          );
        },
      );
    })
    .catch((error: unknown) => {
      reportActionError(error, '期日を変えられませんでした。もう一度お試しください');
    });
}

/** 名前が同じタグを探し、なければ作る（仕分けの結果で付けるタグ） */
async function ensureTag(repositories: Repositories, name: string): Promise<Tag['id']> {
  const tags = await repositories.tags.list();
  const found = tags.find((tag) => nameKey(tag.name) === nameKey(name));
  if (found) return found.id;
  return (await repositories.tags.create({ name, color: nextTagColor(tags) })).id;
}

/** 種類（カテゴリ）が一致する最初のステータス */
function statusOf(statuses: readonly StatusDef[], category: StatusCategory): StatusDef | undefined {
  return sortByOrder(statuses).find((status) => status.category === category);
}

/** 仕分けの結果。「実行しない」は、ゴミ箱（trash）かメモとして残す（memo）を選ぶ */
export type TriageDecision =
  | { outcome: Exclude<TriageOutcome, 'discard' | 'plan'> }
  | { outcome: 'plan'; startDate: DateOnly }
  | { outcome: 'trash' }
  | { outcome: 'memo' };

/** 仕分けの結果をタスクに当てる項目 */
async function triagePatch(
  repositories: Repositories,
  task: Task,
  decision: Exclude<TriageDecision, { outcome: 'trash' }>,
  now: Date,
): Promise<TaskPatch> {
  const statuses = await repositories.statuses.list();
  const today = toDateOnly(now);
  const withTag = async (name: string) => [
    ...new Set([...task.tagIds, await ensureTag(repositories, name)]),
  ];
  switch (decision.outcome) {
    case 'doNow':
      return {
        priority: 'high',
        dueDate: today,
        statusId: statusOf(statuses, 'in_progress')?.id ?? task.statusId,
      };
    case 'top':
      return { priority: 'high', dueDate: today };
    case 'plan':
      return { priority: 'medium', startDate: decision.startDate };
    case 'delegate':
      return { priority: 'medium', tagIds: await withTag(TRIAGE_TAG_NAMES.delegate) };
    case 'spare':
      return { priority: 'low', tagIds: await withTag(TRIAGE_TAG_NAMES.spare) };
    case 'hold':
      return { statusId: statusOf(statuses, 'on_hold')?.id ?? task.statusId };
    case 'memo':
      return {
        tagIds: await withTag(TRIAGE_TAG_NAMES.memo),
        statusId: statusOf(statuses, 'done')?.id ?? task.statusId,
      };
  }
}

const DECISION_LABELS: Record<Exclude<TriageDecision['outcome'], 'trash'>, string> = {
  ...TRIAGE_OUTCOME_LABELS,
  memo: 'メモとして残す',
};

/** Inbox の仕分けを終える：結果をタスクに当てて Inbox から外し、「元に戻す」トーストを出す */
export async function applyTriage(
  repositories: Repositories,
  task: Task,
  decision: TriageDecision,
  now: Date,
): Promise<void> {
  if (decision.outcome === 'trash') {
    await deleteTaskWithUndo(repositories, task);
    return;
  }
  try {
    const patch = await triagePatch(repositories, task, decision, now);
    await repositories.tasks.update(task.id, { ...patch, inbox: false });
    const previous: TaskPatch = {
      priority: task.priority,
      dueDate: task.dueDate,
      dueTime: task.dueTime,
      startDate: task.startDate,
      startTime: task.startTime,
      statusId: task.statusId,
      tagIds: task.tagIds,
      inbox: true,
    };
    showUndoToast(
      `「${displayTitle(task)}」を「${DECISION_LABELS[decision.outcome]}」に仕分けました`,
      async () => {
        await repositories.tasks.update(task.id, previous);
      },
    );
  } catch (error: unknown) {
    reportActionError(error, '仕分けられませんでした。もう一度お試しください');
  }
}
