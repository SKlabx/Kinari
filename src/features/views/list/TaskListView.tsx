import type { TaskGroup } from '../../../domain/query';
import type { StatusDef, Task } from '../../../domain/types';
import { useNow } from '../../../state/clock';
import { useTaskPanel } from '../../../state/taskPanel';
import { GroupHeading } from '../GroupHeading';
import { TaskRow } from './TaskRow';

interface TaskListViewProps {
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  label: string;
  /** グループ化しているときの見出しごとのまとまり */
  groups?: readonly TaskGroup[] | null;
}

/** シンプルな一覧表示（スマホでの既定のビュー）。タスク名を押すと詳細パネルが開く */
export function TaskListView({ tasks, statuses, label, groups = null }: TaskListViewProps) {
  const now = useNow();
  const { openTask } = useTaskPanel();
  const renderList = (items: readonly Task[], name: string) => (
    <ul aria-label={name} className="divide-y divide-line border-y border-line">
      {items.map((task) => (
        <TaskRow key={task.id} task={task} statuses={statuses} now={now} onOpen={openTask} />
      ))}
    </ul>
  );

  if (groups === null) return renderList(tasks, label);
  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label} className="space-y-2">
          <h2>
            <GroupHeading group={group} />
          </h2>
          {renderList(group.tasks, group.label)}
        </section>
      ))}
    </div>
  );
}
