import { ListTodo, Plus } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { TaskListView } from '../../features/views/list/TaskListView';
import { useStatuses, useTasks } from '../../state/liveData';
import { openQuickAdd } from '../../state/quickAddStore';
import { PageContainer } from './PageContainer';

function AddTaskButton() {
  return (
    <Button variant="primary" onClick={openQuickAdd}>
      <Plus aria-hidden="true" className="size-4" />
      新しいタスク
    </Button>
  );
}

function AllTasksContent() {
  const tasks = useTasks();
  const statuses = useStatuses();

  if (tasks.status === 'error' || statuses.status === 'error') {
    return (
      <ErrorState
        title="タスクを読み込めませんでした"
        description="ページを再読み込みしてください。直らない場合は、ブラウザの保存領域が使えない状態かもしれません。"
      />
    );
  }
  if (tasks.status === 'loading' || statuses.status === 'loading') {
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
  return <TaskListView tasks={tasks.data} statuses={statuses.data} label="すべてのタスク" />;
}

export function AllTasksPage() {
  return (
    <PageContainer>
      <PageHeader title="すべてのタスク" actions={<AddTaskButton />} />
      <AllTasksContent />
    </PageContainer>
  );
}
