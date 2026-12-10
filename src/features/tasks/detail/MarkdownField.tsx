import { useCallback, useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import Markdown, { type ExtraProps } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cx } from '../../../lib/cx';
import type { Task } from '../../../domain/types';
import { useRepositories } from '../../../state/repositoriesContext';
import { reportActionError } from '../taskActions';

/** 入力が止まってから保存するまでの時間 */
const SAVE_DELAY_MS = 600;

type Mode = 'edit' | 'preview';

/** メモ内のリンクは別タブで開く（アプリの画面を離れないように） */
function MarkdownLink({ href, children }: ComponentProps<'a'> & ExtraProps) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const REMARK_PLUGINS = [remarkGfm];
const COMPONENTS = { a: MarkdownLink };

/** Markdown のメモ。「編集」と「プレビュー」を切り替える。入力は自動で保存する */
export function MarkdownField({ task }: { task: Task }) {
  const repositories = useRepositories();
  const labelId = useId();
  const [mode, setMode] = useState<Mode>(task.body === '' ? 'edit' : 'preview');
  const [draft, setDraft] = useState(task.body);
  const pendingRef = useRef<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const flush = useCallback(() => {
    window.clearTimeout(timerRef.current);
    const body = pendingRef.current;
    if (body === null) return;
    pendingRef.current = null;
    repositories.tasks.update(task.id, { body }).catch((error: unknown) => {
      reportActionError(error, 'メモを保存できませんでした。もう一度お試しください');
    });
  }, [repositories, task.id]);

  // パネルを閉じたときも、まだ保存していない入力を保存する
  useEffect(() => flush, [flush]);

  function handleChange(value: string) {
    setDraft(value);
    pendingRef.current = value;
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(flush, SAVE_DELAY_MS);
  }

  function switchMode(next: Mode) {
    flush();
    setMode(next);
  }

  const tabClass = (active: boolean) =>
    cx(
      'rounded px-2.5 py-1 text-xs transition-colors',
      active
        ? 'bg-paper-raised text-ink shadow-sm ring-1 ring-line'
        : 'text-ink-muted hover:text-ink',
    );

  return (
    <section aria-labelledby={labelId} className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 id={labelId} className="text-sm font-medium text-ink">
          メモ
        </h3>
        <div
          role="group"
          aria-label="メモの表示"
          className="flex gap-1 rounded-md bg-paper-sunken p-0.5"
        >
          <button
            type="button"
            aria-pressed={mode === 'edit'}
            onClick={() => {
              switchMode('edit');
            }}
            className={tabClass(mode === 'edit')}
          >
            編集
          </button>
          <button
            type="button"
            aria-pressed={mode === 'preview'}
            onClick={() => {
              switchMode('preview');
            }}
            className={tabClass(mode === 'preview')}
          >
            プレビュー
          </button>
        </div>
      </div>

      {mode === 'edit' ? (
        <>
          <textarea
            value={draft}
            onChange={(event) => {
              handleChange(event.target.value);
            }}
            onBlur={flush}
            aria-label="メモ（Markdown）"
            placeholder={
              'Markdown で書けます。例：\n- [ ] 見積もりを確認\n**太字**、[リンク](https://example.com)'
            }
            className="field-sizing-content min-h-48 w-full resize-y rounded-md border border-line bg-paper-raised px-3 py-2.5 font-mono text-sm leading-relaxed text-ink placeholder:text-ink-muted/60"
          />
          <p className="text-xs text-ink-muted">入力した内容は自動で保存されます。</p>
        </>
      ) : draft.trim() === '' ? (
        <p className="rounded-md border border-dashed border-line px-3 py-6 text-center text-sm text-ink-muted">
          メモはまだありません。「編集」から書けます。
        </p>
      ) : (
        <div className="markdown rounded-md px-1 py-1">
          <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
            {draft}
          </Markdown>
        </div>
      )}
    </section>
  );
}
