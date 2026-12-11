import { describe, expect, it } from 'vitest';
import {
  autoAnswerU1,
  inboxTasks,
  nextTriageStep,
  withAutoAnswers,
  type TriageAnswers,
} from './triage';
import type { StatusDef, Task } from './types';

const statuses: StatusDef[] = [
  { id: 'todo', name: '未着手', color: 'gray', category: 'todo', order: 1 },
  { id: 'done', name: '完了', color: 'green', category: 'done', order: 2 },
];

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    statusId: 'todo',
    priority: null,
    dueDate: null,
    dueTime: null,
    startDate: null,
    startTime: null,
    tagIds: [],
    projectId: null,
    parentId: null,
    body: '',
    order: 1,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    completedAt: null,
    deletedAt: null,
    recurrence: null,
    recurrenceSourceId: null,
    inbox: true,
    color: null,
    ...overrides,
  };
}

/** 次の質問の ID か、結果 */
function next(answers: TriageAnswers): string {
  const step = nextTriageStep(answers);
  return step.kind === 'question' ? step.question.id : step.outcome;
}

describe('nextTriageStep', () => {
  it('最初は G1。「いいえ」なら実行しない', () => {
    expect(next({})).toBe('G1');
    expect(next({ G1: false })).toBe('discard');
  });

  it('2 分以内に終わるなら今すぐ実行', () => {
    expect(next({ G1: true })).toBe('G2');
    expect(next({ G1: true, G2: true })).toBe('doNow');
  });

  it('U1 が「はい」なら U2 は聞かず、I1 が「はい」なら I2 は聞かない', () => {
    expect(next({ G1: true, G2: false })).toBe('U1');
    expect(next({ G1: true, G2: false, U1: true })).toBe('I1');
    expect(next({ G1: true, G2: false, U1: true, I1: true })).toBe('top');
  });

  it('U1・U2 のどちらかが「はい」なら緊急、I1・I2 のどちらかが「はい」なら重要', () => {
    const base = { G1: true, G2: false };
    expect(next({ ...base, U1: false })).toBe('U2');
    expect(next({ ...base, U1: false, U2: true, I1: false })).toBe('I2');
    expect(next({ ...base, U1: false, U2: true, I1: false, I2: true })).toBe('top');
    expect(next({ ...base, U1: false, U2: false, I1: true })).toBe('plan');
    expect(next({ ...base, U1: false, U2: false, I1: false, I2: false })).toBe('hold');
  });

  it('緊急だが重要ではないときだけ D1 を聞き、依頼かすき間時間に分ける', () => {
    const urgentOnly = { G1: true, G2: false, U1: true, I1: false, I2: false };
    expect(next(urgentOnly)).toBe('D1');
    expect(next({ ...urgentOnly, D1: true })).toBe('delegate');
    expect(next({ ...urgentOnly, D1: false })).toBe('spare');
  });
});

describe('U1 の自動判定', () => {
  const now = new Date(2026, 11, 11, 15, 0); // 2026-12-11

  it('期日が 3 日以内か過ぎていれば「はい」、それより先なら「いいえ」、なければ聞く', () => {
    expect(autoAnswerU1({ dueDate: '2026-12-01' }, now)).toBe(true);
    expect(autoAnswerU1({ dueDate: '2026-12-14' }, now)).toBe(true);
    expect(autoAnswerU1({ dueDate: '2026-12-15' }, now)).toBe(false);
    expect(autoAnswerU1({ dueDate: null }, now)).toBeNull();
  });

  it('期日があれば U1 を飛ばして次へ進む', () => {
    const answers = withAutoAnswers({ G1: true, G2: false }, { dueDate: '2026-12-12' }, now);
    expect(next(answers)).toBe('I1');
  });
});

describe('inboxTasks', () => {
  it('仕分けていない・完了していないタスクを、追加した順に返す', () => {
    const tasks = [
      task('later', { createdAt: '2026-12-03T00:00:00.000Z' }),
      task('sorted', { inbox: false }),
      task('done', { statusId: 'done' }),
      task('trashed', { deletedAt: '2026-12-02T00:00:00.000Z' }),
      task('earlier', { createdAt: '2026-12-02T00:00:00.000Z' }),
    ];
    expect(inboxTasks(tasks, statuses).map((t) => t.id)).toEqual(['earlier', 'later']);
  });
});
