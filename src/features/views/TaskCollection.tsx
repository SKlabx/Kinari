import { ListFilter, ListTodo } from 'lucide-react';
import { useMemo } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { applyQuery } from '../../domain/query';
import { useNow } from '../../state/clock';
import { useProjects, useStatuses, useTags, useTasks } from '../../state/liveData';
import { AddTaskButton } from '../tasks/AddTaskButton';
import { TaskBoardView } from './board/TaskBoardView';
import { TaskListView } from './list/TaskListView';
import { TaskTableView } from './table/TaskTableView';
import type { ViewSettings } from './viewSettings';

/** タスクを読み込み、ビューの設定（絞り込み・並び替え・グループ・表示形式）に従って表示する */
export function TaskCollection({ settings, label }: { settings: ViewSettings; label: string }) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const tags = useTags();
  const projects = useProjects();
  const now = useNow();

  const ready =
    tasks.status === 'ready' &&
    statuses.status === 'ready' &&
    tags.status === 'ready' &&
    projects.status === 'ready';

  // データ・条件・時刻が変わったときだけ計算し直す
  const result = useMemo(() => {
    if (
      tasks.status !== 'ready' ||
      statuses.status !== 'ready' ||
      tags.status !== 'ready' ||
      projects.status !== 'ready'
    ) {
      return null;
    }
    return applyQuery(tasks.data, settings.query, {
      statuses: statuses.data,
      tags: tags.data,
      projects: projects.data,
      now,
    });
  }, [tasks, statuses, tags, projects, settings.query, now]);

  if ([tasks, statuses, tags, projects].some((s) => s.status === 'error')) {
    return (
      <ErrorState
        title="タスクを読み込めませんでした"
        description="ページを再読み込みしてください。直らない場合は、ブラウザの保存領域が使えない状態かもしれません。"
      />
    );
  }
  if (!ready || result === null) return <LoadingState />;

  if (tasks.data.length === 0) {
    return (
      <EmptyState
        icon={<ListTodo />}
        title="タスクはまだありません"
        description="「新しいタスク」ボタンか、Q キーで追加できます。"
        action={<AddTaskButton />}
      />
    );
  }
  if (result.tasks.length === 0) {
    return (
      <EmptyState
        icon={<ListFilter />}
        title="条件に合うタスクはありません"
        description="フィルターの条件を変えるか、外してみてください。"
      />
    );
  }

  switch (settings.layout) {
    case 'table':
      return (
        <TaskTableView
          tasks={result.tasks}
          groups={result.groups}
          statuses={statuses.data}
          tags={tags.data}
          visibleColumns={settings.visibleColumns}
          label={label}
        />
      );
    case 'board':
      return (
        <TaskBoardView
          tasks={result.tasks}
          statuses={statuses.data}
          tags={tags.data}
          label={label}
          sorted={settings.query.sorts.length > 0}
        />
      );
    case 'list':
      return (
        <TaskListView
          tasks={result.tasks}
          groups={result.groups}
          statuses={statuses.data}
          label={label}
        />
      );
  }
}
