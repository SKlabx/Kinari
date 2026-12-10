import { describe, expect, it } from 'vitest';
import {
  MAX_SUBTASK_DEPTH,
  checkParent,
  depthOf,
  descendantIds,
  subtreeHeight,
  type HierarchyNode,
} from './hierarchy';

/** 'a' → 'b' → 'c' … のように一直線につながったタスクを作る */
function chain(length: number, prefix = 'n'): HierarchyNode[] {
  return Array.from({ length }, (_, index) => ({
    id: `${prefix}${String(index)}`,
    parentId: index === 0 ? null : `${prefix}${String(index - 1)}`,
  }));
}

//   root
//   ├─ a
//   │  └─ a1
//   │     └─ a1x
//   └─ b
// other
const tree: HierarchyNode[] = [
  { id: 'root', parentId: null },
  { id: 'a', parentId: 'root' },
  { id: 'b', parentId: 'root' },
  { id: 'a1', parentId: 'a' },
  { id: 'a1x', parentId: 'a1' },
  { id: 'other', parentId: null },
];

describe('depthOf', () => {
  it('最上位は 0、子は 1、孫は 2', () => {
    expect(depthOf('root', tree)).toBe(0);
    expect(depthOf('a', tree)).toBe(1);
    expect(depthOf('a1x', tree)).toBe(3);
  });

  it('親子関係が循環していたらエラーにする', () => {
    const cyclic: HierarchyNode[] = [
      { id: 'x', parentId: 'y' },
      { id: 'y', parentId: 'x' },
    ];
    expect(() => depthOf('x', cyclic)).toThrow('循環');
  });
});

describe('descendantIds', () => {
  it('子孫をすべて返す', () => {
    expect(descendantIds('root', tree).sort()).toEqual(['a', 'a1', 'a1x', 'b']);
  });

  it('子がなければ空', () => {
    expect(descendantIds('b', tree)).toEqual([]);
  });
});

describe('subtreeHeight', () => {
  it('一番深い子孫までの段数を返す', () => {
    expect(subtreeHeight('root', tree)).toBe(3);
    expect(subtreeHeight('a', tree)).toBe(2);
    expect(subtreeHeight('b', tree)).toBe(0);
  });
});

describe('checkParent', () => {
  it('ふつうの親子付けは OK', () => {
    expect(checkParent(tree, 'other', 'b')).toEqual({ ok: true });
    expect(checkParent(tree, null, 'a1x')).toEqual({ ok: true });
  });

  it('自分自身は親にできない', () => {
    expect(checkParent(tree, 'a', 'a')).toEqual({ ok: false, reason: 'self' });
  });

  it('存在しない親は NG', () => {
    expect(checkParent(tree, 'a', 'missing')).toEqual({ ok: false, reason: 'not-found' });
  });

  it('自分の子孫の下には移動できない', () => {
    expect(checkParent(tree, 'a', 'a1x')).toEqual({ ok: false, reason: 'cycle' });
  });

  it(`新規作成は深さ ${String(MAX_SUBTASK_DEPTH)} までできる`, () => {
    // n0（深さ 0）〜 n19（深さ 19）。n19 の下は深さ 20 なので OK
    const nodes = chain(MAX_SUBTASK_DEPTH);
    expect(checkParent(nodes, null, `n${String(MAX_SUBTASK_DEPTH - 1)}`)).toEqual({ ok: true });
    // n20（深さ 20）の下は深さ 21 なので NG
    const deeper = chain(MAX_SUBTASK_DEPTH + 1);
    expect(checkParent(deeper, null, `n${String(MAX_SUBTASK_DEPTH)}`)).toEqual({
      ok: false,
      reason: 'too-deep',
    });
  });

  it('移動するときは子孫の段数も含めて数える', () => {
    // 深さ 18 のノードの下に、2 段の子孫を持つタスクを移動すると 19〜21 になって NG
    const nodes = [...chain(19), ...chain(3, 'm')];
    expect(checkParent(nodes, 'm0', 'n18')).toEqual({ ok: false, reason: 'too-deep' });
    // 深さ 17 の下なら 18〜20 で OK
    expect(checkParent(nodes, 'm0', 'n17')).toEqual({ ok: true });
  });
});
