import { describe, expect, it } from 'vitest';
import type { QueryContext } from './query';
import { SMART_VIEW_SELECTORS, countSmartView, isSmartViewId } from './smartViews';
import type { StatusDef, Task } from './types';

const statuses: StatusDef[] = [
  { id: 'todo', name: '未着手', color: 'gray', category: 'todo', order: 1 },
  { id: 'done', name: '完了', color: 'green', category: 'done', order: 2 },
];

// 2026年12月10日（木）13:00。その週は 12月6日（日）〜12日（土）
const ctx: QueryContext = {
  statuses,
  tags: [],
  projects: [],
  now: new Date(2026, 11, 10, 13, 0),
};

let order = 0;
function task(id: string, overrides: Partial<Task> = {}): Task {
  order += 1;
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
    order,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    completedAt: null,
    deletedAt: null,
    recurrence: null,
    recurrenceSourceId: null,
    inbox: false,
    color: null,
    ...overrides,
  };
}

const tasks = [
  task('期日なし'),
  task('先週・未完了', { dueDate: '2026-12-03' }),
  task('昨日・完了', { dueDate: '2026-12-09', statusId: 'done' }),
  task('昨日・未完了', { dueDate: '2026-12-09' }),
  task('今日・時刻なし', { dueDate: '2026-12-10' }),
  task('今日・朝', { dueDate: '2026-12-10', dueTime: '09:00' }),
  task('今日・夜', { dueDate: '2026-12-10', dueTime: '20:00' }),
  task('今日・完了', { dueDate: '2026-12-10', statusId: 'done' }),
  task('土曜', { dueDate: '2026-12-12' }),
  task('来週の日曜', { dueDate: '2026-12-13' }),
];

function titles(list: readonly Task[]): string[] {
  return list.map((t) => t.title);
}

describe('今日', () => {
  it('期限切れ（未完了・昨日以前）と、期日が今日のタスクを見出しに分ける', () => {
    const result = SMART_VIEW_SELECTORS.today(tasks, ctx);
    expect(result.groups?.map((g) => [g.label, titles(g.tasks)])).toEqual([
      ['期限切れ', ['先週・未完了', '昨日・未完了']],
      ['今日', ['今日・朝', '今日・夜', '今日・時刻なし', '今日・完了']],
    ]);
  });

  it('件数は未完了だけを数える', () => {
    expect(countSmartView('today', tasks, ctx)).toBe(5);
  });
});

describe('今週', () => {
  it('日曜始まりの今週のタスクを、日ごとにまとめる', () => {
    const result = SMART_VIEW_SELECTORS.week(tasks, ctx);
    expect(result.groups?.map((g) => [g.label, titles(g.tasks)])).toEqual([
      ['昨日', ['昨日・完了', '昨日・未完了']],
      ['今日', ['今日・朝', '今日・夜', '今日・時刻なし', '今日・完了']],
      ['12月12日(土)', ['土曜']],
    ]);
  });
});

describe('期限切れ', () => {
  it('時刻を過ぎた今日のタスクも含め、期日の古い順に並べる', () => {
    const result = SMART_VIEW_SELECTORS.overdue(tasks, ctx);
    expect(titles(result.tasks)).toEqual(['先週・未完了', '昨日・未完了', '今日・朝']);
    expect(result.groups).toBeNull();
  });
});

describe('isSmartViewId', () => {
  it('決まった ID だけを受け付ける', () => {
    expect(isSmartViewId('today')).toBe(true);
    expect(isSmartViewId('tomorrow')).toBe(false);
    expect(isSmartViewId(undefined)).toBe(false);
  });
});
