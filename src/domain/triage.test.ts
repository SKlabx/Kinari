import { describe, expect, it } from 'vitest';
import {
  createDefaultTriageStages,
  inboxTasks,
  priorityForTriage,
  requireQuestion,
} from './triage';
import type { StatusDef, Task } from './types';

const statuses: StatusDef[] = [
  { id: 'todo', name: '未着手', color: 'gray', category: 'todo', order: 1 },
  { id: 'done', name: '完了', color: 'green', category: 'done', order: 2 },
];

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    statusId: 'todo',
    priority: null,
    dueDate: null,
    dueTime: null,
    startDate: null,
    startTime: null,
    tagIds: [],
    projectId: null,
    parentId: null,
    body: '',
    order: 1,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    completedAt: null,
    deletedAt: null,
    recurrence: null,
    recurrenceSourceId: null,
    inbox: true,
    ...overrides,
  };
}

describe('priorityForTriage', () => {
  it('すべて「はい」なら高、最初で「いいえ」なら低、それ以降で「いいえ」なら中', () => {
    expect(priorityForTriage(null)).toBe('high');
    expect(priorityForTriage(0)).toBe('low');
    expect(priorityForTriage(1)).toBe('medium');
    expect(priorityForTriage(2)).toBe('medium');
  });
});

describe('inboxTasks', () => {
  it('仕分けていない・完了していないタスクを、追加した順に返す', () => {
    const tasks = [
      task('later', { createdAt: '2026-12-03T00:00:00.000Z' }),
      task('sorted', { inbox: false }),
      task('done', { statusId: 'done' }),
      task('trashed', { deletedAt: '2026-12-02T00:00:00.000Z' }),
      task('earlier', { createdAt: '2026-12-02T00:00:00.000Z' }),
    ];
    expect(inboxTasks(tasks, statuses).map((t) => t.id)).toEqual(['earlier', 'later']);
  });
});

describe('段階', () => {
  it('最初は 3 段階を用意する', () => {
    let n = 0;
    const stages = createDefaultTriageStages(() => `id-${String((n += 1))}`);
    expect(stages.map((s) => s.question)).toEqual([
      '実行する必要があるか',
      '重要度は高いか',
      '期限は近いか',
    ]);
    expect(stages[0]?.order).toBeLessThan(stages[1]?.order ?? 0);
  });

  it('問いは空にできず、前後の空白を除く', () => {
    expect(requireQuestion('  急ぐか  ')).toBe('急ぐか');
    expect(() => requireQuestion('   ')).toThrow('問いを入力してください');
  });
});
