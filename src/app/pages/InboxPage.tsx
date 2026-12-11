import {
  ArchiveIcon as Archive,
  CheckIcon as Check,
  TrayIcon as Inbox,
  SidebarSimpleIcon as PanelRightOpen,
  TrashIcon as Trash2,
  ArrowUUpLeftIcon as Undo2,
} from '@phosphor-icons/react';
import { useId, useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import {
  TRIAGE_OUTCOME_LABELS,
  TRIAGE_QUESTIONS,
  inboxTasks,
  nextTriageStep,
  withAutoAnswers,
  type TriageAnswers,
  type TriageQuestionId,
} from '../../domain/triage';
import type { Task } from '../../domain/types';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { applyTriage, type TriageDecision } from '../../features/tasks/taskActions';
import { useNow } from '../../state/clock';
import { useStatuses, useTasks } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { useTaskPanel } from '../../state/taskPanel';
import { cx } from '../../lib/cx';
import { PageContainer } from './PageContainer';
import { TaskContextMenu } from '../../features/tasks/TaskContextMenu';

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** 答えた順の質問（自動で答えたものも含む）。「1 つ戻る」で最後の手動の答えを消す */
interface History {
  order: TriageQuestionId[];
  answers: TriageAnswers;
}

const EMPTY_HISTORY: History = { order: [], answers: {} };

/** 「計画」：実施日（開始日）を入れないと確定できない */
function PlanForm({ onSubmit }: { onSubmit: (date: string) => void }) {
  const id = useId();
  const [date, setDate] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (date !== '') onSubmit(date);
      }}
      className="mt-4 flex flex-wrap items-end gap-2"
    >
      <div>
        <label htmlFor={id} className="block text-xs text-ink-muted">
          実施日（開始日）
        </label>
        <input
          id={id}
          type="date"
          required
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
          }}
          className="mt-1 min-h-9 rounded border border-line bg-paper-raised px-2 text-sm text-ink"
        />
      </div>
      <Button type="submit" variant="primary" disabled={date === ''}>
        計画として確定
      </Button>
    </form>
  );
}

/** 1 件のタスクを、質問に順に答えて仕分ける */
function TriageCard({
  task,
  remaining,
  onSkip,
}: {
  task: Task;
  remaining: number;
  onSkip: () => void;
}) {
  const repositories = useRepositories();
  const now = useNow();
  const { openTask } = useTaskPanel();
  const [history, setHistory] = useState<History>(EMPTY_HISTORY);
  const title = displayTitle(task);

  const answers = withAutoAnswers(history.answers, task, now);
  const step = nextTriageStep(answers);
  const autoU1 = history.answers.U1 === undefined && answers.U1 !== undefined;
  // 答えた質問（自動の U1 は、聞く順番の位置に差し込む）
  const answered: TriageQuestionId[] = autoU1
    ? [
        ...history.order.filter((id) => id === 'G1' || id === 'G2'),
        'U1',
        ...history.order.filter((id) => id !== 'G1' && id !== 'G2'),
      ]
    : history.order;

  // そのまま確定できる結果（「実行しない」と「計画」は追加の入力がいる）
  const directOutcome =
    step.kind === 'outcome' && step.outcome !== 'discard' && step.outcome !== 'plan'
      ? step.outcome
      : null;

  function answer(id: TriageQuestionId, value: boolean) {
    setHistory({ order: [...history.order, id], answers: { ...history.answers, [id]: value } });
  }

  function back() {
    const last = history.order.at(-1);
    if (last === undefined) return;
    const order = history.order.slice(0, -1);
    // 残す質問の答えだけを写す
    const answers: TriageAnswers = {};
    for (const id of order) answers[id] = history.answers[id];
    setHistory({ order, answers });
  }

  function decide(decision: TriageDecision) {
    void applyTriage(repositories, task, decision, now);
  }

  return (
    <section
      aria-labelledby="triage-task-title"
      className="rounded-lg border border-line bg-paper-raised p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-ink-muted">{`未仕分け ${String(remaining)} 件`}</p>
          <h2
            id="triage-task-title"
            title="ダブルクリックで詳細を開く"
            onDoubleClick={() => {
              openTask(task.id);
            }}
            className="mt-1 cursor-pointer text-lg font-medium break-words text-ink select-none"
          >
            {title}
          </h2>
        </div>
        <Button
          variant="ghost"
          aria-label={`「${title}」の詳細を開く`}
          className="shrink-0 px-2"
          onClick={() => {
            openTask(task.id);
          }}
        >
          <PanelRightOpen aria-hidden="true" className="size-4" />
        </Button>
      </div>

      {answered.length > 0 && (
        <ol aria-label="これまでの回答" className="mt-4 space-y-1 text-xs text-ink-muted">
          {answered.map((id) => (
            <li key={id} className="flex items-start gap-1.5">
              <Check aria-hidden="true" className="mt-0.5 size-3 shrink-0 text-ai" />
              <span>
                {`${TRIAGE_QUESTIONS[id].text} → `}
                <span className="font-medium text-ink">{answers[id] ? 'はい' : 'いいえ'}</span>
                {id === 'U1' && autoU1 && '（期日から自動で判定）'}
              </span>
            </li>
          ))}
        </ol>
      )}

      {step.kind === 'question' ? (
        <div role="group" aria-labelledby="triage-question" className="mt-6">
          <p className="text-xs font-medium text-ai">{step.question.step}</p>
          <p id="triage-question" className="mt-1 text-base text-ink">
            {step.question.text}
          </p>
          {step.question.note && (
            <p className="mt-1 text-xs text-ink-muted">{step.question.note}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              className="min-w-24 justify-center"
              onClick={() => {
                answer(step.question.id, true);
              }}
            >
              はい
            </Button>
            <Button
              className="min-w-24 justify-center"
              onClick={() => {
                answer(step.question.id, false);
              }}
            >
              いいえ
            </Button>
          </div>
        </div>
      ) : (
        <div role="group" aria-labelledby="triage-result" className="mt-6">
          <p className="text-xs font-medium text-ai">判定</p>
          <p id="triage-result" className="mt-1 text-base font-medium text-ink">
            {TRIAGE_OUTCOME_LABELS[step.outcome]}
          </p>
          {step.outcome === 'discard' ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                onClick={() => {
                  decide({ outcome: 'trash' });
                }}
              >
                <Trash2 aria-hidden="true" className="size-4" />
                ゴミ箱へ
              </Button>
              <Button
                onClick={() => {
                  decide({ outcome: 'memo' });
                }}
              >
                <Archive aria-hidden="true" className="size-4" />
                メモとして残す
              </Button>
            </div>
          ) : step.outcome === 'plan' ? (
            <PlanForm
              onSubmit={(startDate) => {
                decide({ outcome: 'plan', startDate });
              }}
            />
          ) : (
            <div className="mt-4">
              <Button
                variant="primary"
                onClick={() => {
                  if (directOutcome !== null) decide({ outcome: directOutcome });
                }}
              >
                この内容で仕分ける
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Button variant="ghost" disabled={history.order.length === 0} onClick={back}>
          <Undo2 aria-hidden="true" className="size-4" />1 つ戻る
        </Button>
        <Button variant="ghost" className="ml-auto" onClick={onSkip}>
          後回し
        </Button>
      </div>
    </section>
  );
}

/** Inbox：優先度を決めずに追加したタスクを、質問に答えて仕分ける */
export function InboxPage() {
  const tasks = useTasks();
  const statuses = useStatuses();
  const { openTask } = useTaskPanel();
  // 後回しにしたタスク（この画面を開いている間だけ覚えておく）
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  // 一覧から選んだ、いま仕分けるタスク（選んでいなければ、追加した順の先頭）
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const inbox = useMemo(
    () =>
      tasks.status === 'ready' && statuses.status === 'ready'
        ? inboxTasks(tasks.data, statuses.data)
        : null,
    [tasks, statuses],
  );

  const header = (
    <PageHeader
      title="Inbox"
      description="優先度を決めずに追加したタスクを、質問に答えて仕分けます。"
      actions={<AddTaskButton />}
    />
  );

  if (tasks.status === 'error' || statuses.status === 'error') {
    return (
      <PageContainer>
        {header}
        <ErrorState title="Inbox を読み込めませんでした" />
      </PageContainer>
    );
  }
  if (inbox === null) {
    return (
      <PageContainer>
        {header}
        <LoadingState />
      </PageContainer>
    );
  }

  const queue = inbox.filter((task) => !skipped.has(task.id));
  const current = queue.find((task) => task.id === selectedId) ?? queue[0];

  /** 一覧のタスクを選んで、先に仕分ける（後回しにしていたものも戻す） */
  function select(taskId: string) {
    if (skipped.has(taskId)) setSkipped(new Set([...skipped].filter((id) => id !== taskId)));
    setSelectedId(taskId);
    document.getElementById('triage-task-title')?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <PageContainer>
      {header}
      <div className="mx-auto max-w-2xl">
        {inbox.length === 0 ? (
          <EmptyState
            icon={<Inbox />}
            title="Inbox は空です"
            description="優先度を決めずに追加したタスクがここに入ります。"
            action={<AddTaskButton />}
          />
        ) : current === undefined ? (
          <EmptyState
            icon={<Inbox />}
            title={`後回しにしたタスクが ${String(inbox.length)} 件あります`}
            action={
              <Button
                onClick={() => {
                  setSkipped(new Set());
                }}
              >
                もう一度仕分ける
              </Button>
            }
          />
        ) : (
          <TriageCard
            key={current.id}
            task={current}
            remaining={inbox.length}
            onSkip={() => {
              setSkipped(new Set([...skipped, current.id]));
              setSelectedId(null);
            }}
          />
        )}

        {inbox.length > 0 && (
          <section aria-labelledby="inbox-list-heading" className="mt-8">
            <h2 id="inbox-list-heading" className="mb-2 text-sm font-medium text-ink-muted">
              未仕分けのタスク
            </h2>
            <p className="mb-2 text-xs text-ink-muted">
              タスクを選ぶと、そのタスクから仕分けられます。
            </p>
            <ul aria-label="未仕分けのタスク" className="divide-y divide-line border-y border-line">
              {inbox.map((task) => (
                <TaskContextMenu key={task.id} task={task}>
                  <li className="flex items-center gap-2 py-1.5">
                    <button
                      type="button"
                      aria-label={`「${displayTitle(task)}」を仕分ける`}
                      aria-current={task.id === current?.id ? 'true' : undefined}
                      title="クリックで仕分ける・ダブルクリックで詳細を開く"
                      onClick={() => {
                        select(task.id);
                      }}
                      onDoubleClick={() => {
                        openTask(task.id);
                      }}
                      className={cx(
                        'min-h-8 min-w-0 flex-1 truncate rounded px-2 text-left text-sm text-ink hover:bg-paper-sunken',
                        task.id === current?.id && 'bg-ai-soft font-medium',
                      )}
                    >
                      {displayTitle(task)}
                    </button>
                    {task.id === current?.id && (
                      <span className="shrink-0 text-xs text-ai">仕分け中</span>
                    )}
                    {skipped.has(task.id) && (
                      <span className="shrink-0 text-xs text-ink-muted">後回し</span>
                    )}
                    <Button
                      variant="ghost"
                      aria-label={`「${displayTitle(task)}」の詳細を開く`}
                      data-task-opener={task.id}
                      className="shrink-0 px-2"
                      onClick={() => {
                        openTask(task.id);
                      }}
                    >
                      <PanelRightOpen aria-hidden="true" className="size-4" />
                    </Button>
                  </li>
                </TaskContextMenu>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageContainer>
  );
}
