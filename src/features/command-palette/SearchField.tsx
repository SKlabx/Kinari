import { MagnifyingGlassIcon as Search } from '@phosphor-icons/react';
import { useState } from 'react';
import { openPaletteWith } from '../../state/paletteStore';

/**
 * 上部メニューの右の検索窓。文字を打つと、その文字を入れたコマンドパレットを開いて候補を出す。
 * 日本語の変換中は開かず、確定してから開く
 */
export function SearchField() {
  const [value, setValue] = useState('');

  function open(text: string) {
    if (text === '') return;
    openPaletteWith(text);
    setValue('');
  }

  return (
    <div role="search" className="relative w-full md:w-56">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-muted"
      />
      <input
        type="search"
        aria-label="タスクを検索"
        aria-keyshortcuts="Control+K Meta+K"
        placeholder="検索"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => {
          const text = event.target.value;
          if ((event.nativeEvent as InputEvent).isComposing) setValue(text);
          else open(text);
        }}
        onCompositionEnd={(event) => {
          open(event.currentTarget.value);
        }}
        className="min-h-8 w-full rounded-md border border-ink/20 bg-paper-raised pr-2 pl-8 text-sm text-ink placeholder:text-ink-muted hover:border-ink/40 focus:border-ai"
      />
    </div>
  );
}
