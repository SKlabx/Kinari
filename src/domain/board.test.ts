import { describe, expect, it } from 'vitest';
import { groupTasksByStatus, orderBetween, planCardMove } from './board';
import { buildTask } from './task';
import type { StatusDef, Task } from './types';

const statuses: StatusDef[] = [
  { id: 'done', name: '完了', color: 'green', category: 'done', order: 3000 },
  { id: 'todo', name: '未着手', color: 'gray', category: 'todo', order: 1000 },
  { id: 'doing', name: '進行中', color: 'blue', category: 'in_progress', order: 2000 },
];

function task(id: string, statusId: string, order: number): Task {
  return buildTask(
    { title: id, statusId },
    { id, now: '2026-12-01T00:00:00.000Z', order, statuses },
  );
}

const tasks = [
  task('b', 'todo', 2048),
  task('a', 'todo', 1024),
  task('c', 'todo', 3072),
  task('x', 'doing', 1024),
];

describe('groupTasksByStatus', () => {
  it('列はステータスの並び順、カードは order 順。空の列も作る', () => {
    const columns = groupTasksByStatus(tasks, statuses);
    expect(columns.map((c) => c.status.id)).toEqual(['todo', 'doing', 'done']);
    expect(columns[0]?.tasks.map((t) => t.id)).toEqual(['a', 'b', 'c']);
    expect(columns[2]?.tasks).toEqual([]);
  });
});

describe('orderBetween', () => {
  it('前後の中間・端・空の列', () => {
    expect(orderBetween(1024, 2048)).toBe(1536);
    expect(orderBetween(undefined, 1024)).toBe(0);
    expect(orderBetween(2048, undefined)).toBe(3072);
    expect(orderBetween(undefined, undefined)).toBe(1024);
  });
});

describe('planCardMove', () => {
  const columns = groupTasksByStatus(tasks, statuses);

  it('同じ列の中で下へ動かす', () => {
    expect(planCardMove(columns, 'a', 'todo', 2)).toEqual({ statusId: 'todo', order: 3072 + 1024 });
    expect(planCardMove(columns, 'a', 'todo', 1)).toEqual({ statusId: 'todo', order: 2560 });
  });

  it('同じ列の中で上へ動かす', () => {
    expect(planCardMove(columns, 'c', 'todo', 0)).toEqual({ statusId: 'todo', order: 0 });
  });

  it('別の列の間に入れる', () => {
    expect(planCardMove(columns, 'b', 'doing', 0)).toEqual({ statusId: 'doing', order: 0 });
    expect(planCardMove(columns, 'b', 'doing', 1)).toEqual({ statusId: 'doing', order: 2048 });
  });

  it('空の列に入れる', () => {
    expect(planCardMove(columns, 'b', 'done', 0)).toEqual({ statusId: 'done', order: 1024 });
  });

  it('位置が変わらなければ null', () => {
    expect(planCardMove(columns, 'b', 'todo', 1)).toBeNull();
  });

  it('範囲の外の位置は端にそろえる', () => {
    expect(planCardMove(columns, 'x', 'todo', 99)).toEqual({ statusId: 'todo', order: 4096 });
  });
});

describe('並び替えをしているビュー', () => {
  it('渡された順のまま列に分ける', () => {
    const columns = groupTasksByStatus(
      [tasks[2], tasks[0], tasks[1]].filter((t) => t !== undefined),
      statuses,
      true,
    );
    expect(columns[0]?.tasks.map((t) => t.id)).toEqual(['c', 'b', 'a']);
  });

  it('順番は変えず、列が変わるときだけステータスを変える', () => {
    const columns = groupTasksByStatus(tasks, statuses);
    expect(planCardMove(columns, 'a', 'todo', 2, false)).toBeNull();
    expect(planCardMove(columns, 'a', 'doing', 0, false)).toEqual({ statusId: 'doing' });
  });
});
