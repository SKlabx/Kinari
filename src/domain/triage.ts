import type { ID } from '../lib/id';
import { DomainError } from './errors';
import { ORDER_STEP, sortByOrder } from './order';
import { isTaskDone } from './task';
import type { Priority, StatusDef, Task, TriageStage } from './types';

/** 最初に用意する仕分けの段階（設定で変えられる） */
export const DEFAULT_TRIAGE_QUESTIONS: readonly string[] = [
  '実行する必要があるか',
  '重要度は高いか',
  '期限は近いか',
];

export const MAX_TRIAGE_STAGES = 5;
export const MAX_TRIAGE_QUESTION_LENGTH = 60;

export function createDefaultTriageStages(createId: () => ID): TriageStage[] {
  return DEFAULT_TRIAGE_QUESTIONS.map((question, index) => ({
    id: createId(),
    question,
    order: (index + 1) * ORDER_STEP,
  }));
}

/** 段階の問いを検証する（前後の空白を除く） */
export function requireQuestion(question: string): string {
  const trimmed = question.trim();
  if (trimmed.length === 0) {
    throw new DomainError('validation', '問いを入力してください');
  }
  if (trimmed.length > MAX_TRIAGE_QUESTION_LENGTH) {
    throw new DomainError(
      'validation',
      `問いは${String(MAX_TRIAGE_QUESTION_LENGTH)}文字以内で入力してください`,
    );
  }
  return trimmed;
}

/**
 * 仕分けの結果の優先度。
 * すべての段階で「はい」なら「高」、最初の段階で「いいえ」なら「低」、それより後の段階で「いいえ」なら「中」
 *
 * @param failedAt 「いいえ」と答えた段階（0 始まり）。null はすべて「はい」
 */
export function priorityForTriage(failedAt: number | null): Priority {
  if (failedAt === null) return 'high';
  return failedAt === 0 ? 'low' : 'medium';
}

/** Inbox のタスク：仕分けていない・完了していないもの（追加した順） */
export function inboxTasks(tasks: readonly Task[], statuses: readonly StatusDef[]): Task[] {
  return tasks
    .filter((task) => task.inbox && task.deletedAt === null && !isTaskDone(task, statuses))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** 並び順に並べた段階 */
export function sortStages(stages: readonly TriageStage[]): TriageStage[] {
  return sortByOrder(stages);
}
