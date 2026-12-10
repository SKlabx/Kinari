import { describe, expect, it } from 'vitest';
import { mergeDefined } from './object';

interface Sample {
  name: string;
  note: string | null;
  count: number;
}

describe('mergeDefined', () => {
  const base: Sample = { name: 'a', note: 'メモ', count: 1 };

  it('undefined の項目は変えない', () => {
    expect(mergeDefined(base, { name: undefined, count: 2 })).toEqual({
      name: 'a',
      note: 'メモ',
      count: 2,
    });
  });

  it('null は値を消す意味で上書きする', () => {
    expect(mergeDefined(base, { note: null }).note).toBeNull();
  });

  it('元のオブジェクトは変更しない', () => {
    mergeDefined(base, { name: 'b' });
    expect(base.name).toBe('a');
  });
});
