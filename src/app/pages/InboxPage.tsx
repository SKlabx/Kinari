import { Check, Inbox, PanelRightOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { inboxTasks, priorityForTriage } from '../../domain/triage';
import type { Task, TriageStage } from '../../domain/types';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { PRIORITY_LABELS } from '../../features/tasks/labels';
import { finishTriage } from '../../features/tasks/taskActions';
import { cx } from '../../lib/cx';
import { useStatuses, useTasks, useTriageStages } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { useTaskPanel } from '../../state/taskPanel';
import { PageContainer } from './PageContainer';

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** 1 件のタスクを、段階の問いに順に答えて仕分ける */
function TriageCard({
  task,
  stages,
  remaining,
  onSkip,
}: {
  task: Task;
  stages: readonly TriageStage[];
  remaining: number;
  onSkip: () => void;
}) {
  const repositories = useRepositories();
  const { openTask } = useTaskPanel();
  const [stageIndex, setStageIndex] = useState(0);
  const stage = stages[stageIndex] ?? stages[0];
  const title = displayTitle(task);
  const isLast = stageIndex >= stages.length - 1;
  const number = String(stageIndex + 1);

  if (!stage) return null;

  function answerYes() {
    if (isLast) {
      finishTriage(repositories, task, priorityForTriage(null));
    } else {
      setStageIndex(stageIndex + 1);
    }
  }

  function answerNo() {
    finishTriage(repositories, task, priorityForTriage(stageIndex));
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
            className="mt-1 text-lg font-medium break-words text-ink"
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

      <ol aria-label="仕分けの段階" className="mt-4 flex flex-wrap gap-1.5">
        {stages.map((s, index) => (
          <li
            key={s.id}
            aria-current={index === stageIndex ? 'step' : undefined}
            className={cx(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs',
              index < stageIndex && 'bg-ai-soft text-ai',
              index === stageIndex && 'bg-ai text-on-ai',
              index > stageIndex && 'bg-paper-sunken text-ink-muted',
            )}
          >
            {index < stageIndex && <Check aria-hidden="true" className="size-3" />}
            {`${String(index + 1)}. ${s.question}`}
          </li>
        ))}
      </ol>

      <div role="group" aria-labelledby="triage-question" className="mt-6">
        <p id="triage-question" className="text-base text-ink">
          <span className="mr-2 text-sm text-ink-muted">{`段階 ${number}／${String(stages.length)}`}</span>
          {stage.question}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="primary" className="min-w-24 justify-center" onClick={answerYes}>
            はい
          </Button>
          <Button className="min-w-24 justify-center" onClick={answerNo}>
            いいえ
          </Button>
          <Button variant="ghost" className="ml-auto" onClick={onSkip}>
            後回し
          </Button>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          {isLast
            ? `「はい」で優先度「${PRIORITY_LABELS.high}」、「いいえ」で優先度「${PRIORITY_LABELS[priorityForTriage(stageIndex)]}」として仕分けます。`
            : `「はい」で次の段階へ進み、「いいえ」で優先度「${PRIORITY_LABELS[priorityForTriage(stageIndex)]}」として仕分けます。`}
        </p>
      </div>
    </section>
  );
}

/** Inbox：優先度を決めずに追加したタスクを、段階ごとの問いで仕分ける */
export function InboxPage() {
  const tasks = useTasks();
  const statuses = useStatuses();
  const stages = useTriageStages();
  const { openTask } = useTaskPanel();
  // 後回しにしたタスク（この画面を開いている間だけ覚えておく）
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());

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
      description="優先度を決めずに追加したタスクを、段階ごとの問いで仕分けます。"
      actions={<AddTaskButton />}
    />
  );

  if ([tasks, statuses, stages].some((s) => s.status === 'error')) {
    return (
      <PageContainer>
        {header}
        <ErrorState title="Inbox を読み込めませんでした" />
      </PageContainer>
    );
  }
  if (inbox === null || stages.status !== 'ready') {
    return (
      <PageContainer>
        {header}
        <LoadingState />
      </PageContainer>
    );
  }

  const queue = inbox.filter((task) => !skipped.has(task.id));
  const current = queue[0];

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
            stages={stages.data}
            remaining={inbox.length}
            onSkip={() => {
              setSkipped(new Set([...skipped, current.id]));
            }}
          />
        )}

        {inbox.length > 0 && (
          <section aria-labelledby="inbox-list-heading" className="mt-8">
            <h2 id="inbox-list-heading" className="mb-2 text-sm font-medium text-ink-muted">
              未仕分けのタスク
            </h2>
            <ul aria-label="未仕分けのタスク" className="divide-y divide-line border-y border-line">
              {inbox.map((task) => (
                <li key={task.id} className="flex items-center gap-2 py-2">
                  <button
                    type="button"
                    data-task-opener={task.id}
                    onClick={() => {
                      openTask(task.id);
                    }}
                    className="min-w-0 flex-1 truncate rounded text-left text-sm text-ink hover:underline hover:decoration-line hover:underline-offset-4"
                  >
                    {displayTitle(task)}
                  </button>
                  {task.id === current?.id && (
                    <span className="shrink-0 text-xs text-ai">仕分け中</span>
                  )}
                  {skipped.has(task.id) && (
                    <span className="shrink-0 text-xs text-ink-muted">後回し</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageContainer>
  );
}
