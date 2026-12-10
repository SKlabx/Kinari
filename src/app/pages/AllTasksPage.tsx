import { ListTodo } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useTasks } from '../../state/liveData';
import { PageContainer } from './PageContainer';

export function AllTasksPage() {
  const tasks = useTasks();

  return (
    <PageContainer>
      <PageHeader title="すべてのタスク" />
      {tasks.status === 'loading' && <LoadingState />}
      {tasks.status === 'error' && (
        <ErrorState
          title="タスクを読み込めませんでした"
          description="ページを再読み込みしてください。直らない場合は、ブラウザの保存領域が使えない状態かもしれません。"
        />
      )}
      {tasks.status === 'ready' &&
        (tasks.data.length === 0 ? (
          <EmptyState
            icon={<ListTodo />}
            title="タスクはまだありません"
            description="タスクを追加する機能は準備中です。"
          />
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {tasks.data.map((task) => (
              <li key={task.id} className="py-2.5 text-sm text-ink">
                {task.title === '' ? '無題' : task.title}
              </li>
            ))}
          </ul>
        ))}
    </PageContainer>
  );
}
