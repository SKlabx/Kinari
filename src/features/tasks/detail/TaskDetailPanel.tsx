import * as Dialog from '@radix-ui/react-dialog';
import { TrashIcon as Trash2, XIcon as X } from '@phosphor-icons/react';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorState, LoadingState } from '../../../components/ui/States';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { useStatuses, useTags, useTasks } from '../../../state/liveData';
import { useRepositories } from '../../../state/repositoriesContext';
import { restorePanelFocus, useTaskPanel } from '../../../state/taskPanel';
import { showToast } from '../../../state/toastStore';
import { deleteTaskWithUndo, reportActionError } from '../taskActions';
import { MarkdownField } from './MarkdownField';
import { SubtaskSection } from './SubtaskSection';
import { TaskProperties } from './TaskProperties';

function TitleField({ task }: { task: Task }) {
  const repositories = useRepositories();
  const [draft, setDraft] = useState(task.title);

  function commit() {
    const next = draft.trim();
    if (next === task.title) return;
    if (next === '') {
      setDraft(task.title);
      showToast({ message: 'タイトルを空にはできません', tone: 'error' });
      return;
    }
    repositories.tasks.update(task.id, { title: next }).catch((error: unknown) => {
      reportActionError(error, 'タイトルを保存できませんでした。もう一度お試しください');
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // タイトルは 1 行：Enter で確定する（改行は入れない）
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  return (
    <>
      <Dialog.Title className="sr-only">{task.title === '' ? '無題' : task.title}</Dialog.Title>
      <textarea
        value={draft}
        rows={1}
        aria-label="タイトル"
        placeholder="無題"
        onChange={(event) => {
          setDraft(event.target.value.replace(/\n/g, ''));
        }}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className="field-sizing-content w-full resize-none rounded-md border border-transparent bg-transparent px-1 py-1 text-xl leading-snug font-semibold text-ink placeholder:text-ink-muted/60 hover:border-line focus:border-line focus:bg-paper-raised sm:text-2xl"
      />
    </>
  );
}

function TaskDetail({
  task,
  allTasks,
  statuses,
  tags,
  onClose,
}: {
  task: Task;
  allTasks: readonly Task[];
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  onClose: () => void;
}) {
  const repositories = useRepositories();
  return (
    <>
      <PanelToolbar>
        <Button
          variant="ghost"
          className="hover:text-red-700"
          onClick={() => {
            onClose();
            void deleteTaskWithUndo(repositories, task);
          }}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          削除
        </Button>
      </PanelToolbar>
      <div className="flex-1 space-y-6 overflow-y-auto px-5 pt-2 pb-10 sm:px-8">
        <TitleField task={task} />
        <TaskProperties task={task} statuses={statuses} tags={tags} />
        <SubtaskSection task={task} allTasks={allTasks} statuses={statuses} />
        <MarkdownField task={task} />
      </div>
    </>
  );
}

function PanelToolbar({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line/60 px-3 py-2">
      <Dialog.Close asChild>
        <Button variant="ghost" aria-label="パネルを閉じる" className="px-2">
          <X aria-hidden="true" className="size-5" />
        </Button>
      </Dialog.Close>
      {children}
    </div>
  );
}

function TaskDetailContent({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const tags = useTags();

  if (tasks.status === 'error' || statuses.status === 'error' || tags.status === 'error') {
    return (
      <>
        <PanelToolbar />
        <Dialog.Title className="sr-only">タスクを表示できません</Dialog.Title>
        <ErrorState
          title="タスクを読み込めませんでした"
          description="ページを再読み込みしてください。"
        />
      </>
    );
  }
  if (tasks.status === 'loading' || statuses.status === 'loading' || tags.status === 'loading') {
    return (
      <>
        <PanelToolbar />
        <Dialog.Title className="sr-only">タスクの詳細</Dialog.Title>
        <LoadingState />
      </>
    );
  }

  const task = tasks.data.find((t) => t.id === taskId);
  if (!task) {
    return (
      <>
        <PanelToolbar />
        <div className="mx-auto max-w-sm px-6 py-16 text-center">
          <Dialog.Title className="text-base font-medium text-ink">
            タスクが見つかりません
          </Dialog.Title>
          <p className="mt-2 text-sm text-ink-muted">
            削除されたか、URL が正しくない可能性があります。
          </p>
        </div>
      </>
    );
  }

  // タスクが切り替わったら入力中の状態を作り直す
  return (
    <TaskDetail
      key={task.id}
      task={task}
      allTasks={tasks.data}
      statuses={statuses.data}
      tags={tags.data}
      onClose={onClose}
    />
  );
}

/** タスクの詳細パネル。画面の右側に開く（スマホでは全画面） */
export function TaskDetailPanel() {
  const { openTaskId, closeTask } = useTaskPanel();
  return (
    <Dialog.Root
      open={openTaskId !== null}
      onOpenChange={(open) => {
        if (!open) closeTask();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            // 開いたボタンへフォーカスを戻す（キーボードで続けて操作できるように）
            if (restorePanelFocus()) event.preventDefault();
          }}
          className="fixed inset-0 z-50 flex flex-col bg-paper shadow-2xl focus:outline-none sm:left-auto sm:w-[min(42rem,100vw)] sm:border-l sm:border-line"
        >
          {openTaskId !== null && <TaskDetailContent taskId={openTaskId} onClose={closeTask} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
