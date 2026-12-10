import { ColorBadge } from '../../components/ColorBadge';
import type { TaskGroup } from '../../domain/query';

/** グループの見出し（名前と件数） */
export function GroupHeading({ group }: { group: TaskGroup }) {
  return (
    <span className="inline-flex items-center gap-2">
      {group.color === null ? (
        <span className="text-xs font-medium text-ink-muted">{group.label}</span>
      ) : (
        <ColorBadge color={group.color}>{group.label}</ColorBadge>
      )}
      <span className="text-xs text-ink-muted tabular-nums">{`${String(group.tasks.length)}件`}</span>
    </span>
  );
}
