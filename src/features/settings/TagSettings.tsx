import { PlusIcon as Plus, TrashIcon as Trash2 } from '@phosphor-icons/react';
import { useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { nextTagColor } from '../../domain/tags';
import type { Tag, Task } from '../../domain/types';
import { useTags, useTasks } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';
import { ColorSelect, NameField } from './SettingsFields';

function countByTag(tasks: readonly Task[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    for (const tagId of task.tagIds) counts.set(tagId, (counts.get(tagId) ?? 0) + 1);
  }
  return counts;
}

function AddTagForm({ tags }: { tags: readonly Tag[] }) {
  const repositories = useRepositories();
  const [name, setName] = useState('');

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === '') return;
    repositories.tags
      .create({ name, color: nextTagColor(tags) })
      .then(() => {
        setName('');
      })
      .catch((error: unknown) => {
        reportActionError(error, 'タグを追加できませんでした。もう一度お試しください');
      });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-center gap-2">
      <input
        aria-label="新しいタグの名前"
        placeholder="新しいタグ"
        value={name}
        autoComplete="off"
        onChange={(event) => {
          setName(event.target.value);
        }}
        className="min-h-9 w-48 rounded border border-line bg-paper-raised px-2 text-sm text-ink"
      />
      <Button type="submit" disabled={name.trim() === ''}>
        <Plus aria-hidden="true" className="size-4" />
        タグを追加
      </Button>
    </form>
  );
}

/** タグの追加・名前と色の変更・削除 */
export function TagSettings() {
  const repositories = useRepositories();
  const tags = useTags();
  const tasks = useTasks();
  const [deleting, setDeleting] = useState<Tag | null>(null);

  if (tags.status === 'loading') return <LoadingState />;
  if (tags.status === 'error') return <ErrorState title="タグを読み込めませんでした" />;

  const counts = countByTag(tasks.status === 'ready' ? tasks.data : []);
  const deletingCount = deleting ? (counts.get(deleting.id) ?? 0) : 0;

  return (
    <div>
      {tags.data.length === 0 ? (
        <p className="text-sm text-ink-muted">
          タグはまだありません。タスクの詳細画面で付けるか、ここで追加できます。
        </p>
      ) : (
        <ul aria-label="タグ" className="divide-y divide-line border-y border-line">
          {tags.data.map((tag) => (
            <li key={tag.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
              <span className="min-w-32 flex-1">
                <NameField
                  key={tag.name}
                  value={tag.name}
                  label={`タグ「${tag.name}」の名前`}
                  onSave={(name) => repositories.tags.update(tag.id, { name })}
                />
              </span>
              <ColorSelect
                value={tag.color}
                label={`タグ「${tag.name}」の色`}
                onChange={(color) => {
                  repositories.tags.update(tag.id, { color }).catch((error: unknown) => {
                    reportActionError(error, 'タグを変更できませんでした。もう一度お試しください');
                  });
                }}
              />
              <span className="w-14 text-right text-xs text-ink-muted">
                {String(counts.get(tag.id) ?? 0)} 件
              </span>
              <Button
                variant="ghost"
                className="px-2 hover:text-red-700"
                aria-label={`タグ「${tag.name}」を削除`}
                onClick={() => {
                  setDeleting(tag);
                }}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AddTagForm tags={tags.data} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={`タグ「${deleting?.name ?? ''}」を削除`}
        description={
          deletingCount > 0
            ? `${String(deletingCount)} 件のタスクからこのタグが外れます。この操作は元に戻せません。`
            : 'このタグが付いたタスクはありません。この操作は元に戻せません。'
        }
        confirmLabel="削除する"
        danger
        onConfirm={async () => {
          if (!deleting) return;
          await repositories.tags.remove(deleting.id);
          showToast({ message: `タグ「${deleting.name}」を削除しました` });
        }}
      />
    </div>
  );
}
