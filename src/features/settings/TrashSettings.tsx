import { format } from 'date-fns';
import { ArrowCounterClockwiseIcon as RotateCcw, TrashIcon as Trash2 } from '@phosphor-icons/react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState, LoadingState } from '../../components/ui/States';
import {
  TRASH_RETENTION_DAYS,
  daysUntilPurge,
  groupTrash,
  type TrashEntry,
} from '../../domain/trash';
import { useNow } from '../../state/clock';
import { useDeletedTasks } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';

function titleOf(entry: TrashEntry): string {
  return entry.task.title === '' ? '無題' : entry.task.title;
}

/** ゴミ箱の一覧。元に戻すか、完全に削除できる */
export function TrashSettings() {
  const repositories = useRepositories();
  const deleted = useDeletedTasks();
  const now = useNow();
  const [purging, setPurging] = useState<TrashEntry | null>(null);
  const [emptying, setEmptying] = useState(false);

  if (deleted.status === 'loading') return <LoadingState />;
  if (deleted.status === 'error') return <ErrorState title="ゴミ箱を読み込めませんでした" />;

  const entries = groupTrash(deleted.data);

  function restore(entry: TrashEntry) {
    repositories.tasks
      .restore([entry.task.id, ...entry.descendantIds])
      .then(() => {
        showToast({ message: `「${titleOf(entry)}」を元に戻しました` });
      })
      .catch((error: unknown) => {
        reportActionError(error, '元に戻せませんでした。もう一度お試しください');
      });
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          削除したタスクは {String(TRASH_RETENTION_DAYS)}{' '}
          日間ここに残り、その後自動で完全に削除されます。
        </p>
        {entries.length > 0 && (
          <Button
            variant="ghost"
            className="hover:text-red-700"
            onClick={() => {
              setEmptying(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            ゴミ箱を空にする
          </Button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-ink-muted">ゴミ箱は空です。</p>
      ) : (
        <ul aria-label="ゴミ箱" className="divide-y divide-line border-y border-line">
          {entries.map((entry) => {
            const title = titleOf(entry);
            const deletedAt = entry.task.deletedAt ?? '';
            const subtasks = entry.descendantIds.length;
            return (
              <li key={entry.task.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <div className="min-w-40 flex-1">
                  <p className="text-sm text-ink">
                    {title}
                    {subtasks > 0 && (
                      <span className="ml-2 text-xs text-ink-muted">
                        サブタスク {String(subtasks)} 件を含む
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {format(new Date(deletedAt), 'M月d日 H:mm')} に削除・あと{' '}
                    {String(daysUntilPurge(deletedAt, now))} 日で完全に削除
                  </p>
                </div>
                <Button
                  variant="ghost"
                  aria-label={`「${title}」を元に戻す`}
                  onClick={() => {
                    restore(entry);
                  }}
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  元に戻す
                </Button>
                <Button
                  variant="ghost"
                  className="hover:text-red-700"
                  aria-label={`「${title}」を完全に削除`}
                  onClick={() => {
                    setPurging(entry);
                  }}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  完全に削除
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmDialog
        open={purging !== null}
        onOpenChange={(open) => {
          if (!open) setPurging(null);
        }}
        title="完全に削除"
        description={
          purging
            ? `「${titleOf(purging)}」${purging.descendantIds.length > 0 ? `とサブタスク ${String(purging.descendantIds.length)} 件` : ''}を完全に削除します。この操作は元に戻せません。`
            : ''
        }
        confirmLabel="完全に削除する"
        danger
        onConfirm={async () => {
          if (!purging) return;
          await repositories.tasks.purge([purging.task.id]);
          showToast({ message: `「${titleOf(purging)}」を完全に削除しました` });
        }}
      />
      <ConfirmDialog
        open={emptying}
        onOpenChange={setEmptying}
        title="ゴミ箱を空にする"
        description={`ゴミ箱のタスク ${String(deleted.data.length)} 件をすべて完全に削除します。この操作は元に戻せません。`}
        confirmLabel="空にする"
        danger
        onConfirm={async () => {
          const count = await repositories.tasks.purge(deleted.data.map((task) => task.id));
          showToast({ message: `${String(count)} 件のタスクを完全に削除しました` });
        }}
      />
    </div>
  );
}
