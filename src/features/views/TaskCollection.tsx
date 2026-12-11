import { FunnelIcon as ListFilter, ListChecksIcon as ListTodo } from '@phosphor-icons/react';
import { useMemo, type ReactNode } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { tasksInProject } from '../../domain/projects';
import { applyQuery, type QueryContext, type QueryResult } from '../../domain/query';
import type { CalendarMode } from '../../domain/calendar';
import type { Task } from '../../domain/types';
import { useNow } from '../../state/clock';
import { DESKTOP_QUERY, useMediaQuery } from '../../state/media';
import { useProjects, useStatuses, useTags, useTasks } from '../../state/liveData';
import { AddTaskButton } from '../tasks/AddTaskButton';
import { TaskBoardView } from './board/TaskBoardView';
import { TaskCalendarView } from './calendar/TaskCalendarView';
import { TaskListView } from './list/TaskListView';
import { TaskTimelineView } from './timeline/TaskTimelineView';
import { TaskTableView } from './table/TaskTableView';
import type { ViewSettings } from './viewSettings';

interface TaskCollectionProps {
  settings: ViewSettings;
  label: string;
  /**
   * 表示するタスクと見出しを決める（スマートビューなど）。省略すると settings.query を使う。
   * 描画のたびに作り直さないよう、モジュールの関数など同じものを渡すこと
   */
  select?: (tasks: readonly Task[], ctx: QueryContext) => QueryResult;
  /** 表示するタスクがないときの表示 */
  emptyState?: ReactNode;
  /** このプロジェクトのタスクだけを表示する（null・省略ならすべて） */
  projectId?: string | null;
  /** カレンダーで切り替えられる範囲（省略すると月・週・1日） */
  calendarModes?: readonly CalendarMode[];
}

/** タスクを読み込み、ビューの設定（絞り込み・並び替え・グループ・表示形式）に従って表示する */
export function TaskCollection({
  settings,
  label,
  select,
  emptyState,
  projectId = null,
  calendarModes,
}: TaskCollectionProps) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const tags = useTags();
  const projects = useProjects();
  const now = useNow();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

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
    const ctx = { statuses: statuses.data, tags: tags.data, projects: projects.data, now };
    const scoped = tasksInProject(tasks.data, projectId);
    const shown = select ? select(scoped, ctx) : applyQuery(scoped, settings.query, ctx);
    return { ...shown, total: scoped.length };
  }, [tasks, statuses, tags, projects, settings.query, now, select, projectId]);

  if ([tasks, statuses, tags, projects].some((s) => s.status === 'error')) {
    return (
      <ErrorState
        title="タスクを読み込めませんでした"
        description="ページを再読み込みしてください。直らない場合は、ブラウザの保存領域が使えない状態かもしれません。"
      />
    );
  }
  if (!ready || result === null) return <LoadingState />;

  // カレンダーは、タスクがなくても日付を押して追加できるよう、そのまま表示する
  if (settings.layout === 'calendar') {
    return (
      <TaskCalendarView
        tasks={result.tasks}
        statuses={statuses.data}
        label={label}
        modes={calendarModes}
      />
    );
  }

  // タイムラインも、プロジェクトの行へドラッグできるよう、タスクがなくても表示する
  if (settings.layout === 'timeline') {
    return (
      <TaskTimelineView
        tasks={result.tasks}
        statuses={statuses.data}
        projects={projects.data}
        label={label}
        projectId={projectId}
      />
    );
  }

  if (result.total === 0 && !emptyState) {
    return (
      <EmptyState
        icon={<ListTodo />}
        title={
          projectId === null ? 'タスクはまだありません' : 'このプロジェクトのタスクはまだありません'
        }
        description="「新しいタスク」ボタンか、Q キーで追加できます。"
        action={<AddTaskButton />}
      />
    );
  }
  if (result.tasks.length === 0) {
    if (emptyState) return emptyState;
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
      // スマホの幅では表が収まらないので、同じ「リスト」を 1 行ずつの形で表示する
      if (!isDesktop) {
        return (
          <TaskListView
            tasks={result.tasks}
            allTasks={tasks.data}
            groups={result.groups}
            statuses={statuses.data}
            label={label}
          />
        );
      }
      return (
        <TaskTableView
          tasks={result.tasks}
          allTasks={tasks.data}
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
          sorted={select !== undefined || settings.query.sorts.length > 0}
        />
      );
  }
}
