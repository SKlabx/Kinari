import * as Dialog from '@radix-ui/react-dialog';
import { XIcon as X } from '@phosphor-icons/react';
import { Fragment } from 'react';
import { Button } from '../../components/ui/Button';
import { SHORTCUT_GROUPS, type ShortcutEntry } from '../../domain/shortcuts';
import { setShortcutsOpen, useShortcutsOpen } from '../../state/shortcutsStore';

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

/** キーボードショートカットの一覧（? キー・サイドバー・コマンドパレットから開く） */
export function ShortcutsDialog() {
  const open = useShortcutsOpen();
  return (
    <Dialog.Root open={open} onOpenChange={setShortcutsOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-paper shadow-2xl ring-1 ring-line focus:outline-none"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <Dialog.Title className="text-base font-semibold text-ink">
              キーボードショートカット
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" aria-label="閉じる" className="px-2">
                <X aria-hidden="true" className="size-5" />
              </Button>
            </Dialog.Close>
          </div>
          <div className="space-y-5 overflow-y-auto px-5 py-4">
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
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
