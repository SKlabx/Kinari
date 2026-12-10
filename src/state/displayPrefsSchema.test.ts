import { describe, expect, it } from 'vitest';
import { parseDisplayPrefs } from './displayPrefsSchema';

describe('parseDisplayPrefs', () => {
  it('正しい値はそのまま（列は整える）', () => {
    expect(parseDisplayPrefs({ layout: 'list', visibleColumns: ['tags', 'title'] })).toEqual({
      layout: 'list',
      visibleColumns: ['title', 'tags'],
      query: { filters: [], sorts: [], groupBy: null },
    });
  });

  it('壊れた値は既定値に戻す', () => {
    expect(parseDisplayPrefs('broken')).toEqual({
      layout: null,
      visibleColumns: ['title', 'status', 'priority', 'dueDate', 'tags'],
      query: { filters: [], sorts: [], groupBy: null },
    });
    expect(parseDisplayPrefs({ layout: 'grid', visibleColumns: 'x' })).toEqual({
      layout: null,
      visibleColumns: ['title', 'status', 'priority', 'dueDate', 'tags'],
      query: { filters: [], sorts: [], groupBy: null },
    });
  });
});

describe('parseDisplayPrefs（ボード）', () => {
  it('ボードも表示形式として受け付ける', () => {
    expect(parseDisplayPrefs({ layout: 'board', visibleColumns: [] }).layout).toBe('board');
  });
});
