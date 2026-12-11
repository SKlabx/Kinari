/** キーボードショートカット一覧に出す内容 */
export interface ShortcutEntry {
  /** 押すキー。配列の中は同時に押すキー、外側の配列は「または」 */
  keys: string[][];
  description: string;
}

export interface ShortcutGroup {
  title: string;
  entries: ShortcutEntry[];
}

/** Ctrl / Cmd のように OS で変わる修飾キーの表示 */
export const MOD_KEY = 'Ctrl / ⌘';

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'どこでも',
    entries: [
      { keys: [[MOD_KEY, 'K']], description: 'コマンドパレットを開く（検索・移動・追加）' },
      { keys: [['Q']], description: 'タスクを追加する（入力欄の外で）' },
      { keys: [['?']], description: '設定のこの一覧を開く（入力欄の外で）' },
      { keys: [['Esc']], description: 'ダイアログ・パネル・メニューを閉じる' },
      { keys: [['Tab'], ['Shift', 'Tab']], description: '次／前の操作できる部品へ移る' },
    ],
  },
  {
    title: 'コマンドパレット',
    entries: [
      { keys: [['↑'], ['↓']], description: '候補を選ぶ' },
      { keys: [['Enter']], description: '選んだ候補を実行する' },
    ],
  },
  {
    title: '一覧・詳細',
    entries: [
      { keys: [['Enter']], description: '入力を確定する／タスクの詳細を開く' },
      { keys: [['Esc']], description: '入力中の変更を取り消す' },
      { keys: [['Space']], description: '完了のチェックを切り替える' },
    ],
  },
  {
    title: 'ボード・カレンダー',
    entries: [
      { keys: [['Space']], description: 'カード・予定を持ち上げる／置く' },
      { keys: [['←'], ['→'], ['↑'], ['↓']], description: '持ち上げたものを動かす' },
      { keys: [['Esc']], description: '動かすのを取り消す' },
    ],
  },
];
