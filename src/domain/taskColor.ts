import type { ColorToken, Task } from './types';

/** 自動で割り当てる帯の色（グレー・ブラウンは使わない） */
export const AUTO_TASK_COLORS: readonly ColorToken[] = [
  'blue',
  'green',
  'purple',
  'pink',
  'orange',
  'yellow',
  'red',
];

/**
 * タスクの帯の色。利用者が選んでいればその色、選んでいなければ（null）タスクごとに決まった色。
 * 自動の色は ID から決めるので、タスクごとにばらばらで、表示のたびに変わらない
 */
export function taskColor(task: Pick<Task, 'id' | 'color'>): ColorToken {
  if (task.color !== null) return task.color;
  let hash = 0;
  for (const char of task.id) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return AUTO_TASK_COLORS[hash % AUTO_TASK_COLORS.length] ?? 'blue';
}
