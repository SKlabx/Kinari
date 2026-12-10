/** 並び順の間隔。間に挿入するときは隣り合う値の中間を使う */
export const ORDER_STEP = 1024;

/** 末尾に追加するときの order */
export function nextOrder(items: readonly { order: number }[]): number {
  let max = 0;
  for (const item of items) {
    if (item.order > max) max = item.order;
  }
  return max + ORDER_STEP;
}

/** order の昇順に並べた新しい配列を返す */
export function sortByOrder<T extends { order: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order);
}
