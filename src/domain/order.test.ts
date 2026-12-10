import { describe, expect, it } from 'vitest';
import { ORDER_STEP, orderForStep, sortByOrder } from './order';

const items = [{ order: 1 }, { order: 2 }, { order: 3 }];

describe('orderForStep', () => {
  it('1 つ前へ動かすと、前の 2 つの間に入る', () => {
    expect(orderForStep(items, 2, -1)).toBe(1.5);
  });

  it('先頭の手前や末尾の後ろへは、間隔をあけて置く', () => {
    expect(orderForStep(items, 1, -1)).toBe(1 - ORDER_STEP);
    expect(orderForStep(items, 1, 1)).toBe(3 + ORDER_STEP);
  });

  it('動かした結果の並びが 1 つずれる', () => {
    const order = orderForStep(items, 0, 1);
    if (order === null) throw new Error('動かせるはず');
    const moved = sortByOrder([
      { id: 'a', order },
      { id: 'b', order: 2 },
      { id: 'c', order: 3 },
    ]);
    expect(moved.map((item) => item.id)).toEqual(['b', 'a', 'c']);
  });

  it('端ではそれ以上動かせない', () => {
    expect(orderForStep(items, 0, -1)).toBeNull();
    expect(orderForStep(items, 2, 1)).toBeNull();
  });
});
