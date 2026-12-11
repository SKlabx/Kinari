import { addDays } from 'date-fns';
import { parseDateOnly, toDateOnly } from '../lib/date';
import { isTaskDone } from './task';
import type { StatusDef, Task } from './types';

/**
 * Inbox の仕分けの質問。
 * G：事前チェック、U：緊急度、I：重要度、D：担当（緊急だが重要ではないときだけ）
 */
export const TRIAGE_QUESTION_IDS = ['G1', 'G2', 'U1', 'U2', 'I1', 'I2', 'D1'] as const;
export type TriageQuestionId = (typeof TRIAGE_QUESTION_IDS)[number];

export interface TriageQuestion {
  id: TriageQuestionId;
  /** 見出し（ステップ名） */
  step: string;
  text: string;
  /** 補足 */
  note?: string;
}

export const TRIAGE_QUESTIONS: Record<TriageQuestionId, TriageQuestion> = {
  G1: {
    id: 'G1',
    step: '事前チェック',
    text: 'このタスクは実行する必要がありますか？',
    note: '情報の保管だけでよい場合は「いいえ」を選択してください。',
  },
  G2: { id: 'G2', step: '事前チェック', text: '2分以内に完了できますか？' },
  U1: {
    id: 'U1',
    step: '緊急度',
    text: '期限は3日以内、または既に過ぎていますか？',
    note: '期限が設定されている場合は自動で判定されます。',
  },
  U2: {
    id: 'U2',
    step: '緊急度',
    text: 'このタスクの完了を待っている人、または停止している作業はありますか？',
  },
  I1: {
    id: 'I1',
    step: '重要度',
    text: '目標や担当業務、生活上の責任に直接関係しますか？',
    note: '仕事の成果、健康、家族などが該当します。',
  },
  I2: { id: 'I2', step: '重要度', text: '1か月間手をつけなかった場合、不利益や損失が生じますか？' },
  D1: { id: 'D1', step: '担当', text: '他の人に依頼できますか？' },
};

/**
 * 仕分けの結果。
 * discard：実行しない（ゴミ箱かメモ）／doNow：今すぐ実行（2 分以内）／top：最優先（今日中）／
 * delegate：依頼する／spare：すき間時間で処理／plan：計画（実施日を設定）／hold：保留（いつかやる）
 */
export const TRIAGE_OUTCOMES = [
  'discard',
  'doNow',
  'top',
  'delegate',
  'spare',
  'plan',
  'hold',
] as const;
export type TriageOutcome = (typeof TRIAGE_OUTCOMES)[number];

export const TRIAGE_OUTCOME_LABELS: Record<TriageOutcome, string> = {
  discard: '実行しない',
  doNow: '今すぐ実行',
  top: '最優先（今日中に対応）',
  delegate: '依頼する',
  spare: 'すき間時間で処理',
  plan: '計画（実施日を設定）',
  hold: '保留（いつかやる）',
};

/** 緊急度の判定に使う日数（期日が今日から何日以内なら緊急か） */
export const URGENT_WITHIN_DAYS = 3;

export type TriageAnswers = Partial<Record<TriageQuestionId, boolean>>;

export type TriageStep =
  | { kind: 'question'; question: TriageQuestion }
  | { kind: 'outcome'; outcome: TriageOutcome };

/**
 * 期日から U1（期限は 3 日以内、または既に過ぎているか）を自動で答える。
 * 期日がなければ null（利用者に聞く）
 */
export function autoAnswerU1(task: Pick<Task, 'dueDate'>, now: Date): boolean | null {
  if (task.dueDate === null) return null;
  const limit = toDateOnly(addDays(parseDateOnly(toDateOnly(now)), URGENT_WITHIN_DAYS));
  return task.dueDate <= limit;
}

/** 自動の答えを足した答え（利用者の答えが優先） */
export function withAutoAnswers(
  answers: TriageAnswers,
  task: Pick<Task, 'dueDate'>,
  now: Date,
): TriageAnswers {
  if (answers.U1 !== undefined) return answers;
  const u1 = autoAnswerU1(task, now);
  return u1 === null ? answers : { ...answers, U1: u1 };
}

function ask(id: TriageQuestionId): TriageStep {
  return { kind: 'question', question: TRIAGE_QUESTIONS[id] };
}

/**
 * これまでの答えから、次に聞く質問か、決まった結果を返す。
 * 判定は「どちらかが『はい』ならそちら側」（U1・U2 のどちらかで緊急、I1・I2 のどちらかで重要）。
 * 答えが決まった時点で、その先は聞かない
 */
export function nextTriageStep(answers: TriageAnswers): TriageStep {
  if (answers.G1 === undefined) return ask('G1');
  if (!answers.G1) return { kind: 'outcome', outcome: 'discard' };
  if (answers.G2 === undefined) return ask('G2');
  if (answers.G2) return { kind: 'outcome', outcome: 'doNow' };

  if (answers.U1 === undefined) return ask('U1');
  let urgent = answers.U1;
  if (!urgent) {
    if (answers.U2 === undefined) return ask('U2');
    urgent = answers.U2;
  }

  if (answers.I1 === undefined) return ask('I1');
  let important = answers.I1;
  if (!important) {
    if (answers.I2 === undefined) return ask('I2');
    important = answers.I2;
  }

  if (urgent && important) return { kind: 'outcome', outcome: 'top' };
  if (!urgent && important) return { kind: 'outcome', outcome: 'plan' };
  if (!urgent && !important) return { kind: 'outcome', outcome: 'hold' };
  if (answers.D1 === undefined) return ask('D1');
  return { kind: 'outcome', outcome: answers.D1 ? 'delegate' : 'spare' };
}

/** Inbox のタスク：仕分けていない・完了していないもの（追加した順） */
export function inboxTasks(tasks: readonly Task[], statuses: readonly StatusDef[]): Task[] {
  return tasks
    .filter((task) => task.inbox && task.deletedAt === null && !isTaskDone(task, statuses))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** 仕分けの結果で付けるタグの名前 */
export const TRIAGE_TAG_NAMES = {
  delegate: '依頼',
  spare: 'すき間',
  memo: 'メモ',
} as const;
