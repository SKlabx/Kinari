import type { ID } from '../lib/id';
import { ORDER_STEP } from './order';
import type { StatusDef } from './types';

const DEFAULT_STATUSES: readonly Omit<StatusDef, 'id' | 'order'>[] = [
  { name: '未着手', color: 'gray', category: 'todo' },
  { name: '進行中', color: 'blue', category: 'in_progress' },
  { name: '完了', color: 'green', category: 'done' },
  { name: '保留', color: 'yellow', category: 'on_hold' },
];

/** 初回起動時に作るステータス（あとから名前・色の変更や追加ができる） */
export function createDefaultStatuses(createId: () => ID): StatusDef[] {
  return DEFAULT_STATUSES.map((status, index) => ({
    ...status,
    id: createId(),
    order: (index + 1) * ORDER_STEP,
  }));
}
