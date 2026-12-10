import type { StatusDef, Task } from '../../../domain/types';
import { useNow } from '../../../state/clock';
import { TaskRow } from './TaskRow';

interface TaskListViewProps {
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  label: string;
}

/** シンプルな一覧表示（スマホでの既定のビュー） */
export function TaskListView({ tasks, statuses, label }: TaskListViewProps) {
  const now = useNow();
  return (
    <ul aria-label={label} className="divide-y divide-line border-y border-line">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} statuses={statuses} now={now} />
      ))}
    </ul>
  );
}
