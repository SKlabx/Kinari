import { describe, expect, it } from 'vitest';
import { AUTO_TASK_COLORS, taskColor } from './taskColor';

describe('taskColor', () => {
  it('選んだ色があればその色', () => {
    expect(taskColor({ id: 'a', color: 'gray' })).toBe('gray');
  });

  it('自動の色は ID ごとに決まり、グレー・ブラウンにはならず、何色かに散らばる', () => {
    const ids = Array.from({ length: 40 }, (_, i) => `task-${String(i)}`);
    const colors = ids.map((id) => taskColor({ id, color: null }));
    expect(taskColor({ id: 'task-1', color: null })).toBe(colors[1]);
    for (const color of colors) expect(AUTO_TASK_COLORS).toContain(color);
    expect(new Set(colors).size).toBeGreaterThan(3);
  });
});
