import { ListTodo, Plus } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { ColumnsMenu, LayoutSwitcher } from '../../features/views/ViewControls';
import { TaskListView } from '../../features/views/list/TaskListView';
import { TaskBoardView } from '../../features/views/board/TaskBoardView';
import { TaskTableView } from '../../features/views/table/TaskTableView';
import type { TableColumn } from '../../domain/columns';
import { useDisplayPrefs } from '../../state/displayPrefs';
import type { TaskLayout } from '../../state/displayPrefsSchema';
import { useStatuses, useTags, useTasks } from '../../state/liveData';
import { DESKTOP_QUERY, useMediaQuery } from '../../state/media';
import { openQuickAdd } from '../../state/quickAddStore';
import { PageContainer } from './PageContainer';

const LABEL = 'すべてのタスク';

function AddTaskButton() {
  return (
    <Button variant="primary" onClick={openQuickAdd}>
      <Plus aria-hidden="true" className="size-4" />
      新しいタスク
    </Button>
  );
}

function AllTasksContent({
  layout,
  visibleColumns,
}: {
  layout: TaskLayout;
  visibleColumns: readonly TableColumn[];
}) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const tags = useTags();

  if (tasks.status === 'error' || statuses.status === 'error' || tags.status === 'error') {
    return (
      <ErrorState
        title="タスクを読み込めませんでした"
        description="ページを再読み込みしてください。直らない場合は、ブラウザの保存領域が使えない状態かもしれません。"
      />
    );
  }
  if (tasks.status === 'loading' || statuses.status === 'loading' || tags.status === 'loading') {
    return <LoadingState />;
  }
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
  if (layout === 'table') {
    return (
      <TaskTableView
        tasks={tasks.data}
        statuses={statuses.data}
        tags={tags.data}
        visibleColumns={visibleColumns}
        label={LABEL}
      />
    );
  }
  if (layout === 'board') {
    return (
      <TaskBoardView tasks={tasks.data} statuses={statuses.data} tags={tags.data} label={LABEL} />
    );
  }
  return <TaskListView tasks={tasks.data} statuses={statuses.data} label={LABEL} />;
}

export function AllTasksPage() {
  const prefs = useDisplayPrefs();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  // 選んでいなければ、PC はテーブル、スマホはリスト
  const layout: TaskLayout = prefs.layout ?? (isDesktop ? 'table' : 'list');

  return (
    <PageContainer>
      <PageHeader
        title={LABEL}
        actions={
          <>
            <LayoutSwitcher value={layout} onChange={prefs.setLayout} />
            {layout === 'table' && (
              <ColumnsMenu value={prefs.visibleColumns} onChange={prefs.setVisibleColumns} />
            )}
            <AddTaskButton />
          </>
        }
      />
      <AllTasksContent layout={layout} visibleColumns={prefs.visibleColumns} />
    </PageContainer>
  );
}
