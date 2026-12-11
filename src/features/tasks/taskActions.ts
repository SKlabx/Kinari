import type { Repositories } from '../../data/repositories';
import { isDomainError } from '../../domain/errors';
import { shortDateLabel } from '../../domain/recurrence';
import type { TaskPatch } from '../../domain/task';
import type { Task } from '../../domain/types';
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
