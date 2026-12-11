import { TrashIcon as Trash2 } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { COLUMN_LABELS, type TableColumn } from '../../../domain/columns';
import { isOverdue, statusIdForCompletion } from '../../../domain/completion';
import { isTaskDone } from '../../../domain/task';
import type { TaskGroup } from '../../../domain/query';
import type { TaskTreeRow } from '../../../domain/taskTree';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { GroupHeading } from '../GroupHeading';
import { RecurrenceBadge } from '../../tasks/RecurrenceBadge';
import { ProgressBadge, TreeToggle } from '../tree/TreeControls';
import { indentStyle, useTaskTree } from '../tree/useTaskTree';
import { useNow } from '../../../state/clock';
import { useRepositories } from '../../../state/repositoriesContext';
import { useTaskPanel } from '../../../state/taskPanel';
import { deleteTaskWithUndo, reportActionError, saveTaskPatch } from '../../tasks/taskActions';
import {
  DateCell,
  PriorityCell,
  ProjectCell,
  StatusCell,
  TagsCell,
  TimestampCell,
  TitleCell,
} from './TableCells';
import { TaskContextMenu } from '../../tasks/TaskContextMenu';

interface TaskTableViewProps {
  tasks: readonly Task[];
  /** 進み具合を数えるための、すべてのタスク */
  allTasks: readonly Task[];
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  visibleColumns: readonly TableColumn[];
  label: string;
  /** グループ化しているときの見出しごとのまとまり */
  groups?: readonly TaskGroup[] | null;
}

/**
 * 列の幅（rem）。表は画面の横幅に収め、タイトルの列が残りの幅を使う。
 * 日付の列は狭い画面では時刻を隠して細くする（--date-w）。null はタイトル（残り全部）
 */
const COLUMN_REM: Record<TableColumn, number | 'date' | null> = {
  title: null,
  status: 8,
  priority: 5,
  dueDate: 'date',
  startDate: 'date',
  tags: 9,
  project: 9,
  createdAt: 9,
  updatedAt: 9,
  completedAt: 9,
};

/** タイトル列に最低限残す幅と、チェックボックス・削除ボタンの列の幅（rem） */
const TITLE_MIN_REM = 14;
const EDGE_COLUMNS_REM = 5;

function columnWidth(column: TableColumn): string | undefined {
  const width = COLUMN_REM[column];
  if (width === null) return undefined;
  return width === 'date' ? 'var(--date-w)' : `${String(width)}rem`;
}

/** 表全体の最小の幅。これより狭いときだけ横にスクロールする */
function tableMinWidth(columns: readonly TableColumn[]): string {
  let rem = TITLE_MIN_REM + EDGE_COLUMNS_REM;
  let dates = 0;
  for (const column of columns) {
    const width = COLUMN_REM[column];
    if (width === 'date') dates += 1;
    else if (width !== null) rem += width;
  }
  return `calc(${String(rem)}rem + ${String(dates)} * var(--date-w))`;
}

interface RowProps {
  row: TaskTreeRow;
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  columns: readonly TableColumn[];
  now: Date;
  onOpen: (id: string) => void;
}

function TaskTableRow({ row, statuses, tags, columns, now, onOpen }: RowProps) {
  const { task } = row;
  const repositories = useRepositories();
  const done = isTaskDone(task, statuses);
  const title = task.title === '' ? '無題' : task.title;

  function toggleDone() {
    try {
      saveTaskPatch(repositories, task.id, { statusId: statusIdForCompletion(statuses, !done) });
    } catch (error: unknown) {
      reportActionError(error, '更新できませんでした。もう一度お試しください');
    }
  }

  function renderCell(column: TableColumn): ReactNode {
    switch (column) {
      case 'title':
        return (
          <div className="flex items-center gap-1" style={indentStyle(row.depth)}>
            <TreeToggle row={row} title={title} />
            <div className="min-w-0 flex-1">
              <TitleCell task={task} done={done} onOpen={onOpen} />
            </div>
            <ProgressBadge progress={row.progress} />
            <RecurrenceBadge recurrence={task.recurrence} />
          </div>
        );
      case 'status':
        return <StatusCell task={task} statuses={statuses} />;
      case 'priority':
        return <PriorityCell task={task} />;
      case 'dueDate':
        return <DateCell task={task} field="due" overdue={isOverdue(task, statuses, now)} />;
      case 'startDate':
        return <DateCell task={task} field="start" />;
      case 'tags':
        return <TagsCell task={task} tags={tags} />;
      case 'createdAt':
        return <TimestampCell value={task.createdAt} />;
      case 'updatedAt':
        return <TimestampCell value={task.updatedAt} />;
      case 'project':
        return <ProjectCell task={task} />;
      case 'completedAt':
        return <TimestampCell value={task.completedAt} />;
    }
  }

  return (
    <TaskContextMenu task={task}>
      <tr className="group border-b border-line/70 hover:bg-paper-sunken/60">
        <td className="w-10 py-1 pl-2">
          <input
            type="checkbox"
            checked={done}
            onChange={toggleDone}
            aria-label={done ? `「${title}」を未完了に戻す` : `「${title}」を完了にする`}
            className="size-4 cursor-pointer accent-ai"
          />
        </td>
        {columns.map((column) => (
          <td key={column} className="min-w-0 px-1 py-1 align-middle">
            {renderCell(column)}
          </td>
        ))}
        <td className="w-10 py-1 pr-2 text-right">
          <button
            type="button"
            aria-label={`「${title}」を削除`}
            onClick={() => {
              void deleteTaskWithUndo(repositories, task);
            }}
            className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted opacity-0 group-hover:opacity-100 hover:bg-paper-sunken hover:text-red-700 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </td>
      </tr>
    </TaskContextMenu>
  );
}

/** 表形式の一覧。セルをその場で編集できる（PC での既定の表示） */
export function TaskTableView({
  tasks,
  allTasks,
  statuses,
  tags,
  visibleColumns,
  label,
  groups = null,
}: TaskTableViewProps) {
  const now = useNow();
  const { openTask } = useTaskPanel();
  const toRows = useTaskTree(allTasks, statuses);
  const renderRows = (items: readonly Task[]) =>
    toRows(items).map((row) => (
      <TaskTableRow
        key={row.task.id}
        row={row}
        statuses={statuses}
        tags={tags}
        columns={visibleColumns}
        now={now}
        onOpen={openTask}
      />
    ));
  return (
    // 外側の枠の幅（コンテナクエリ）で、日付の列の幅と時刻の表示を切り替える
    <div className="@container -mx-5 sm:-mx-8">
      <div className="relative overflow-x-auto [--date-w:11rem] @4xl:[--date-w:17rem]">
        <table
          aria-label={label}
          style={{ minWidth: tableMinWidth(visibleColumns) }}
          className="w-full table-fixed border-collapse text-sm"
        >
          <thead>
            <tr className="border-y border-line text-left text-xs text-ink-muted">
              <th scope="col" className="w-10 py-2 pl-2 font-normal">
                <span className="sr-only">完了</span>
              </th>
              {visibleColumns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  style={{ width: columnWidth(column) }}
                  className="truncate px-2.5 py-2 font-normal whitespace-nowrap"
                >
                  {COLUMN_LABELS[column]}
                </th>
              ))}
              <th scope="col" className="w-10 py-2 pr-2 font-normal">
                <span className="sr-only">操作</span>
              </th>
            </tr>
          </thead>
          {groups === null ? (
            <tbody>{renderRows(tasks)}</tbody>
          ) : (
            groups.map((group) => (
              <tbody key={group.key}>
                <tr>
                  <th
                    scope="rowgroup"
                    colSpan={visibleColumns.length + 2}
                    className="px-2 pt-5 pb-2 text-left font-normal"
                  >
                    <GroupHeading group={group} />
                  </th>
                </tr>
                {renderRows(group.tasks)}
              </tbody>
            ))
          )}
        </table>
      </div>
    </div>
  );
}
