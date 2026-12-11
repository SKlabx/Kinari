import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { MAX_TRIAGE_STAGES, priorityForTriage } from '../../domain/triage';
import type { TriageStage } from '../../domain/types';
import { useTriageStages } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { PRIORITY_LABELS } from '../tasks/labels';
import { reportActionError } from '../tasks/taskActions';
import { NameField } from './SettingsFields';

const iconButtonClass =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4';

function AddStageForm({ disabled }: { disabled: boolean }) {
  const repositories = useRepositories();
  const [question, setQuestion] = useState('');

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (question.trim() === '') return;
    repositories.triageStages
      .create(question)
      .then(() => {
        setQuestion('');
      })
      .catch((error: unknown) => {
        reportActionError(error, '段階を追加できませんでした。もう一度お試しください');
      });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-center gap-2">
      <input
        aria-label="新しい段階の問い"
        placeholder="例：費用は小さいか"
        value={question}
        autoComplete="off"
        disabled={disabled}
        onChange={(event) => {
          setQuestion(event.target.value);
        }}
        className="min-h-9 w-64 rounded border border-line bg-paper-raised px-2 text-sm text-ink disabled:opacity-50"
      />
      <Button type="submit" disabled={disabled || question.trim() === ''}>
        <Plus aria-hidden="true" className="size-4" />
        段階を追加
      </Button>
      {disabled && (
        <span className="text-xs text-ink-muted">{`段階は${String(MAX_TRIAGE_STAGES)}つまでです`}</span>
      )}
    </form>
  );
}

/** Inbox の仕分けの段階：問いの書き換え・並べ替え・追加・削除 */
export function TriageSettings() {
  const repositories = useRepositories();
  const stages = useTriageStages();

  if (stages.status === 'loading') return <LoadingState />;
  if (stages.status === 'error') return <ErrorState title="仕分けの段階を読み込めませんでした" />;

  const list = stages.data;

  /** 隣の段階と入れ替える（order を交換する） */
  function swap(a: TriageStage, b: TriageStage) {
    Promise.all([
      repositories.triageStages.update(a.id, { order: b.order }),
      repositories.triageStages.update(b.id, { order: a.order }),
    ]).catch((error: unknown) => {
      reportActionError(error, '並べ替えられませんでした。もう一度お試しください');
    });
  }

  return (
    <div>
      <p className="mb-3 text-sm leading-relaxed text-ink-muted">
        Inbox のタスクは、上の段階から順に問いに答えて仕分けます。すべて「はい」なら優先度「
        {PRIORITY_LABELS.high}」、最初の段階で「いいえ」なら「{PRIORITY_LABELS.low}
        」、それより後の段階で「いいえ」なら「{PRIORITY_LABELS.medium}」になります。
      </p>
      <ol aria-label="仕分けの段階" className="divide-y divide-line border-y border-line">
        {list.map((stage, index) => {
          const previous = list[index - 1];
          const next = list[index + 1];
          const number = String(index + 1);
          return (
            <li key={stage.id} className="flex items-center gap-2 py-1.5">
              <span className="w-6 shrink-0 text-center text-xs text-ink-muted tabular-nums">
                {number}
              </span>
              <div className="min-w-0 flex-1">
                <NameField
                  key={stage.question}
                  value={stage.question}
                  label={`段階 ${number} の問い`}
                  onSave={(question) => repositories.triageStages.update(stage.id, { question })}
                />
              </div>
              <span className="hidden shrink-0 text-xs text-ink-muted sm:inline">
                {`いいえ → ${PRIORITY_LABELS[priorityForTriage(index)]}`}
              </span>
              <button
                type="button"
                aria-label={`段階 ${number} を上へ`}
                disabled={previous === undefined}
                onClick={() => {
                  if (previous) swap(stage, previous);
                }}
                className={iconButtonClass}
              >
                <ArrowUp aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`段階 ${number} を下へ`}
                disabled={next === undefined}
                onClick={() => {
                  if (next) swap(stage, next);
                }}
                className={iconButtonClass}
              >
                <ArrowDown aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`段階 ${number} を削除`}
                disabled={list.length <= 1}
                onClick={() => {
                  repositories.triageStages.remove(stage.id).catch((error: unknown) => {
                    reportActionError(error, '削除できませんでした。もう一度お試しください');
                  });
                }}
                className={`${iconButtonClass} hover:text-red-700`}
              >
                <Trash2 aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
      <AddStageForm disabled={list.length >= MAX_TRIAGE_STAGES} />
    </div>
  );
}
