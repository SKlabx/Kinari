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

/**
 * order 順に並んだ items の index 番目を、1 つ前（step = -1）か後ろ（step = 1）へ動かすときの新しい order。
 * 端でそれ以上動かせなければ null
 */
export function orderForStep(
  sorted: readonly { order: number }[],
  index: number,
  step: -1 | 1,
): number | null {
  const neighbor = sorted[index + step]?.order;
  if (neighbor === undefined || sorted[index] === undefined) return null;
  const beyond = sorted[index + step * 2]?.order;
  if (beyond === undefined) return neighbor + step * ORDER_STEP;
  return (neighbor + beyond) / 2;
}
