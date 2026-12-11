import { describe, expect, it } from 'vitest';
import { dayAgenda, daysWithTasks } from './quickCalendar';
import type { Task } from './types';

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


describe('dayAgenda', () => {
  it('その日にかかるタスクを、時刻のあるもの（早い順）→ 終日の順に並べる', () => {
    const tasks = [
      task('allday', { dueDate: '2026-12-11' }),
      task('late', { dueDate: '2026-12-11', dueTime: '16:00' }),
      task('early', { dueDate: '2026-12-11', dueTime: '09:00' }),
      task('span', { startDate: '2026-12-10', dueDate: '2026-12-12' }),
      task('starts', { startDate: '2026-12-11', startTime: '13:30', dueDate: '2026-12-14' }),
      task('other', { dueDate: '2026-12-12' }),
      task('trashed', { dueDate: '2026-12-11', deletedAt: '2026-12-02T00:00:00.000Z' }),
      task('inbox', { dueDate: '2026-12-11', inbox: true }),
    ];
    expect(dayAgenda(tasks, '2026-12-11').map((item) => [item.task.id, item.time])).toEqual([
      ['early', '09:00'],
      ['starts', '13:30'],
      ['late', '16:00'],
      ['allday', null],
      ['span', null],
    ]);
  });

  it('予定のある日だけを返す', () => {
    const tasks = [task('a', { dueDate: '2026-12-11' })];
    expect([...daysWithTasks(tasks, ['2026-12-10', '2026-12-11'])]).toEqual(['2026-12-11']);
  });
});
