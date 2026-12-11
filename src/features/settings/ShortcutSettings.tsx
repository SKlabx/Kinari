import { Fragment } from 'react';
import { SHORTCUT_GROUPS, type ShortcutEntry } from '../../domain/shortcuts';

function Keys({ keys }: { keys: ShortcutEntry['keys'] }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      {keys.map((combo, i) => (
        <Fragment key={combo.join('+')}>
          {i > 0 && <span className="text-xs text-ink-muted">または</span>}
          <span className="inline-flex items-center gap-0.5">
            {combo.map((key, j) => (
              <Fragment key={key}>
                {j > 0 && <span className="text-xs text-ink-muted">+</span>}
                <kbd className="min-w-6 rounded border border-line bg-paper-sunken px-1.5 py-0.5 text-center font-sans text-xs text-ink">
                  {key}
                </kbd>
              </Fragment>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/** キーボードショートカットの一覧（設定画面の中。? キー・コマンドパレットからここへ移る） */
export function ShortcutSettings() {
  return (
    <div className="space-y-5">
      {SHORTCUT_GROUPS.map((group) => (
        <section key={group.title} aria-labelledby={`shortcuts-${group.title}`}>
          <h3
            id={`shortcuts-${group.title}`}
            className="mb-2 text-xs font-medium tracking-wider text-ink-muted"
          >
            {group.title}
          </h3>
          <dl className="divide-y divide-line">
            {group.entries.map((entry) => (
              <div
                key={entry.description}
                className="flex items-center justify-between gap-4 py-2 text-sm"
              >
                <dt className="text-ink">{entry.description}</dt>
                <dd className="shrink-0">
                  <Keys keys={entry.keys} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
