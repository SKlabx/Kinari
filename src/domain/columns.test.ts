import { describe, expect, it } from 'vitest';
import { normalizeVisibleColumns, setColumnVisible } from './columns';

describe('normalizeVisibleColumns', () => {
  it('表示順にそろえ、重複と知らない列を除き、タイトルを必ず含める', () => {
    expect(normalizeVisibleColumns(['project', 'tags', 'dueDate', 'tags', 'unknown', 42])).toEqual([
      'title',
      'dueDate',
      'tags',
      'project',
    ]);
  });

  it('空ならタイトルだけ', () => {
    expect(normalizeVisibleColumns([])).toEqual(['title']);
  });
});

describe('setColumnVisible', () => {
  it('列を表示に加えると、表示順の位置に入る', () => {
    expect(setColumnVisible(['title', 'tags'], 'status', true)).toEqual([
      'title',
      'status',
      'tags',
    ]);
  });

  it('列を非表示にできる', () => {
    expect(setColumnVisible(['title', 'status', 'tags'], 'status', false)).toEqual([
      'title',
      'tags',
    ]);
  });

  it('タイトルは非表示にできない', () => {
    expect(setColumnVisible(['title', 'status'], 'title', false)).toEqual(['title', 'status']);
  });
});
