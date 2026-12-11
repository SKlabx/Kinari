# Kinari 設計書

個人用のタスク管理 Web アプリ。データベース＋複数ビューという考え方を参考にしつつ、名前・見た目はオリジナルとする。

- 利用者は 1 人。ログイン・共有機能なし
- サーバーなし。データはブラウザ内（IndexedDB）に保存
- GitHub Pages で動く静的サイト（`https://sklabx.github.io/Kinari/`。Vite の `base` は `/Kinari/`。大文字・小文字を区別するので注意）
- リポジトリ：https://github.com/SKlabx/Kinari
- UI の文言はすべて日本語

## 1. 見た目の方針

- 生成り（きなり）色に近い白の背景、墨色の文字、アクセントは藍色の 1 色のみ
- フォントは OS 標準の日本語フォント（ヒラギノ／游ゴシック／Noto Sans JP）。Web フォントは読み込まない
- 罫線・影は最小限。余白で区切る、ドキュメントのような落ち着いた見た目
- 色は HEX ではなく名前（ColorToken）で保存し、ダークモードで別の色に変換できるようにする

## 2. 技術スタック

バージョンは導入時に `npm view` で最新の安定版を確認し、`package.json` で固定する。

| 用途         | ライブラリ                      | 理由                                                                               |
| ------------ | ------------------------------- | ---------------------------------------------------------------------------------- |
| UI           | React + TypeScript (strict)     | 型で壊れにくく、情報が多い                                                         |
| ビルド       | Vite                            | 起動とビルドが速く、静的サイトの出力が簡単                                         |
| スタイル     | Tailwind CSS v4                 | 色やサイズをトークンとしてまとめられ、ダークモードにも対応しやすい                 |
| 保存         | Dexie.js                        | IndexedDB を扱いやすくし、マイグレーションの仕組みもある                           |
| D&D          | dnd-kit                         | キーボード操作と読み上げに標準で対応                                               |
| 日付         | date-fns                        | 必要な関数だけ読み込めて軽い。日本語ロケールあり                                   |
| 状態管理     | Zustand                         | UI 状態（開いているパネル、Undo 履歴など）を簡単に持てる                           |
| UI 部品      | Radix UI Primitives             | ダイアログ・メニュー等のアクセシビリティを自前で作らずに済む。見た目は付いていない |
| ルーティング | React Router（HashRouter）      | GitHub Pages でリロード時に 404 にならない                                         |
| Markdown     | react-markdown + remark-gfm     | 生 HTML を出力しない安全な設計。チェックボックスや表に対応                         |
| 検証         | Zod                             | JSON インポート時にデータ構造を検証する                                            |
| テスト       | Vitest / Playwright             | Vite と設定を共有できる／実ブラウザで主要操作を確認                                |
| Lint         | ESLint (flat config) + Prettier | 標準的な構成                                                                       |

## 3. ディレクトリ構成

```
Kinari/
├─ .github/workflows/ci.yml   # push / PR で lint・test・build、main なら Pages へデプロイ
├─ e2e/                       # Playwright
├─ public/
├─ src/
│  ├─ main.tsx
│  ├─ app/                    # App、ルーティング、Provider、レイアウト
│  ├─ domain/                 # UI にも DB にも依存しない純粋なロジック（+ *.test.ts）
│  │  ├─ types.ts
│  │  ├─ filter.ts sort.ts group.ts
│  │  ├─ hierarchy.ts         # サブタスクの深さ・循環チェック
│  │  ├─ smartViews.ts        # フェーズ2
│  │  └─ recurrence.ts        # フェーズ3
│  ├─ data/
│  │  ├─ repositories.ts      # インターフェース（UI からはこれだけを使う）
│  │  ├─ dexie/               # db.ts、migrations.ts、各 Repository 実装
│  │  ├─ backup/              # export.ts、import.ts（Zod で検証）
│  │  └─ seed.ts              # 初回起動時の既定ステータスなど
│  ├─ state/                  # Zustand ストア、Undo、データ購読フック
│  ├─ features/
│  │  ├─ tasks/               # 詳細パネル、クイック追加、タスク行
│  │  ├─ views/               # table/ board/ list/ calendar/
│  │  ├─ view-config/         # フィルター・並び替え・グループ化、ビュー保存
│  │  ├─ sidebar/
│  │  ├─ settings/            # ステータス・タグ管理、バックアップ、ゴミ箱
│  │  └─ command-palette/     # フェーズ2
│  ├─ components/ui/          # Button、Dialog、Menu、Toast、EmptyState、Spinner など
│  ├─ lib/                    # id 生成、日付ヘルパー、ショートカット
│  └─ styles/index.css        # デザイントークン
├─ index.html  vite.config.ts  tsconfig*.json
├─ eslint.config.js  .prettierrc  playwright.config.ts
└─ README.md  LICENSE  .gitignore  .editorconfig
```

依存の向き：`features` → `state` → `data/repositories.ts`（インターフェース）→ `data/dexie`（実装）。`domain` はどこからでも使えるが、`domain` 自身は何にも依存しない。将来クラウド同期（Supabase など）に移るときは `data/supabase/` を追加して、差し込む実装を切り替える。

## 4. データモデル

```ts
type ID = string; // crypto.randomUUID()
type DateOnly = string; // 'YYYY-MM-DD'
type TimeOfDay = string; // 'HH:mm'（その土地の時刻。UTC に変換しない）
type Timestamp = string; // ISO 8601（作成・更新・完了・削除の記録用）

type StatusCategory = 'todo' | 'in_progress' | 'done' | 'on_hold';
type Priority = 'high' | 'medium' | 'low';
type ColorToken =
  'gray' | 'brown' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'red';

interface Task {
  id: ID;
  title: string;
  statusId: ID; // StatusDef を参照
  priority: Priority | null; // null = 未設定
  dueDate: DateOnly | null;
  dueTime: TimeOfDay | null; // dueDate がある時だけ設定可
  startDate: DateOnly | null;
  startTime: TimeOfDay | null; // startDate がある時だけ設定可
  tagIds: ID[];
  projectId: ID | null;
  parentId: ID | null; // サブタスク（最大 20 階層）
  body: string; // Markdown
  order: number; // 並び順。間の値を入れ、詰まったら振り直す
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt: Timestamp | null; // カテゴリ done のステータスになった時刻
  deletedAt: Timestamp | null; // 論理削除（ゴミ箱）
}

interface StatusDef {
  id: ID;
  name: string;
  color: ColorToken;
  category: StatusCategory;
  order: number;
}
interface Tag {
  id: ID;
  name: string;
  color: ColorToken;
}
interface Project {
  id: ID;
  name: string;
  color: ColorToken;
  icon: string;
  archived: boolean;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

interface View {
  id: ID;
  name: string;
  type: 'table' | 'board' | 'calendar' | 'list';
  filters: FilterCondition[]; // フェーズ1はすべて AND
  sorts: SortRule[]; // 複数キー
  groupBy: GroupField | null; // status / priority / project / tag / dueDate
  visibleColumns: TaskField[]; // テーブル用
  projectId: ID | null; // 特定プロジェクトに絞ったビュー
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### ルール

- **ステータス**：自由に追加・名前変更・色変更できる。ただし必ずカテゴリ（未着手／進行中／完了／保留）を 1 つ持つ。完了・期限切れの判定はカテゴリで行う。既定は「未着手・進行中・完了・保留」の 4 つ
- **タグ**：追加・名前変更・色変更できる
- **サブタスク**：最大 20 階層。データ層で深さと循環（自分の子孫を親にする）をチェックして拒否する。画面の字下げは一定の深さから先は増やさない
- **期日と時刻**：時刻は任意。日付だけのタスクは「その日の終わり」を期限として扱う。時刻はその土地の時刻のまま保存し、タイムゾーンで日付がずれないようにする
- **週の始まり**：日曜日。設定値として 1 か所（`lib/date`）にまとめる
- **削除**：論理削除（`deletedAt`）。直後に「元に戻す」トーストを約 8 秒表示。設定画面の「ゴミ箱」に 30 日間残し、30 日を過ぎたものは起動時に完全削除する。親を削除したらサブタスクも一緒にゴミ箱へ
- **マイグレーション**：Dexie の `db.version(n).upgrade()` で行う。構造を変えるたびにバージョンを上げ、テストを追加する。エクスポート JSON には `schemaVersion` を入れ、古いバックアップは読み込み時に変換する
- 繰り返しタスクのフィールドはフェーズ3でマイグレーションとして追加する

## 5. 画面一覧

| 画面・部品                                             | 内容                                                                             | フェーズ |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- | -------- |
| アプリ枠                                               | 左サイドバー＋メイン。スマホではサイドバーをドロワーに                           | 1        |
| サイドバー                                             | 保存したビュー、設定へのリンク（プロジェクト・スマートビューはフェーズ2）        | 1 / 2    |
| ビューのヘッダー                                       | ビュー名、表示形式の切り替え、フィルター・並び替え・グループ化、「ビューを保存」 | 1        |
| テーブルビュー                                         | 列の表示/非表示、セルの直接編集、グループ見出し                                  | 1        |
| ボードビュー                                           | ステータス別の列、D&D（キーボードでも可）                                        | 1        |
| リストビュー                                           | シンプルな一覧（スマホの既定）                                                   | 1        |
| タスク詳細パネル                                       | 右側に開く（スマホは全画面）。プロパティと Markdown を編集                       | 1        |
| クイック追加                                           | 入力欄の外で `Q` キー、または画面上の「＋」ボタン                                | 1        |
| 設定                                                   | ステータス管理、タグ管理、バックアップ、ゴミ箱                                   | 1        |
| 共通の表示                                             | 空・読み込み中・エラー、取り消しトースト                                         | 1        |
| カレンダー（月・週）／コマンドパレット（Ctrl/Cmd + K） |                                                                                  | 2        |
| ショートカット一覧／ダークモード／PWA／繰り返し        |                                                                                  | 3        |

URL の例：`#/views/:viewId?task=:taskId`（開いているタスクも URL に含め、リロードで状態が戻る）

### Markdown メモ

テキスト入力と「プレビュー」の切り替え式（A 案）。保存形式は Markdown 文字列なので、将来、見たまま編集のエディタに替えてもデータはそのまま使える。

## 6. フェーズ1の実装ステップ

1. プロジェクトの土台：Vite、strict TS、Tailwind、ESLint/Prettier、Vitest/Playwright、CI（lint・test・build・Pages デプロイ）、README、LICENSE、.gitignore、.editorconfig
2. ドメインの型とデータ層：Repository インターフェース、Dexie 実装、v1 スキーマ、初期データ、テスト
3. アプリ枠：レイアウト、ルーティング、トースト・Undo、空・読み込み・エラー表示
4. タスクの CRUD、リストビュー、クイック追加
5. タスク詳細パネル（Markdown 編集）
6. テーブルビュー
7. ボードビュー（dnd-kit）
8. フィルター・並び替え・グループ化のロジック（テスト付き）と UI、ビューの保存
9. ステータス・タグの管理画面、ゴミ箱
10. JSON のエクスポート／インポート
11. E2E テスト、GitHub Pages への公開確認、README の仕上げ

## 6b. フェーズ2の実装ステップ

利用者と決めた方針（2026-12-10）：

- **サブタスク**：テーブル・リストでは親の下に字下げして並べ、▶ で折りたためる。親には「2/5」のような進捗を表示する
- **スマートビュー「今日」**：期日が今日のタスクに加え、期限切れ（期日が昨日以前の未完了タスク）も「期限切れ」の見出しの下に含める
- **カレンダー**：期日の日に置く。開始日もあれば、開始日〜期日を帯で表示する。ドラッグで日付を動かせる

12. スマートビュー（今日・今週・期限切れ）とサイドバーへの追加
    - 今日：期限切れ（未完了・期日が昨日以前）と、期日が今日のタスク（完了済みも取り消し線で表示）
    - 今週：期日が今週（日曜始まり）のタスクを日ごとにまとめる
    - 期限切れ：未完了で期日（時刻があればその時刻）を過ぎたタスクを、期日の古い順に
    - サイドバーに未完了の件数を表示する。表示形式と列の設定は「すべてのタスク」と共通
13. プロジェクト：サイドバーの一覧、作成・名前・色・絵文字・アーカイブ、プロジェクトのページ、タスクへの割り当て、フィルターとグループの項目
14. サブタスク：詳細パネルでの追加・一覧・進捗、テーブル・リストでの字下げと折りたたみ
15. カレンダービュー（月・週）：期日と開始日〜期日の帯、ドラッグで日付を変更、日付を押して追加
16. コマンドパレット（Ctrl/Cmd + K）：タスクのタイトルとメモの全文検索、画面の移動、よく使う操作

## 6c. フェーズ3の実装ステップ

利用者と決めた方針（2026-12-11）：

- **繰り返しタスク**：完了にしたタスクはそのまま残し、次回分を新しく作る（タイトル・優先度・タグ・プロジェクト・メモ・時刻を引き継ぐ。サブタスクは引き継がない）
- **繰り返しの種類**：毎日・毎週（曜日を複数）・毎月・毎年に間隔を付けられる（「2 日ごと」など）。加えて「平日のみ」「毎月 第 2 火曜」「毎月 最終金曜」も選べる。31 日のような日付は、その日がない月は月末に合わせる
- **次回の期日**：元の期日を基準に計算する（遅れて完了しても予定はずれない）。計算した日が今日より前なら、今日以降の最初の日まで進める。開始日があれば、期日との間隔を保って動かす

17. ダークモード：「システムに合わせる／ライト／ダーク」を設定画面で選ぶ。色はトークンと Tailwind の色の段階を `.dark` で差し替える（部品ごとの指定は増やさない）。読み込み直後のちらつきを防ぐため、index.html で先にクラスを付ける
18. キーボードショートカットの一覧：`?` キーとサイドバー・コマンドパレットから開く一覧
19. 繰り返しタスク：データのマイグレーション（v2）、次回の計算（テスト付き）、詳細パネルでの設定、完了時の次回分の作成
20. PWA：マニフェスト・アイコン・Service Worker（オフラインで開ける）、ホーム画面への追加

## 6d. 完成後に直すこと（利用者の依頼、2026-12-11）

フェーズ3のあとに対応した。スクロールについては、利用者と相談して「テーブルの横スクロール」と「上の余白・見出しの大きさ」を対象にした。

- メイン領域の背景を白にする（サイドバーは少し調整してよい）
- スクロールをできるだけなくし、ひと目で見てわかる画面にする
- カレンダーの日付の場所（タスク以外）をクリックすると、その日のタスクを登録できるようにする。日付ごとの＋ボタンはなくす
- 「今日」「今週」のページのカレンダーは、月表示をなくし「1 日」と「週」の表示だけにする（1 日表示は新しく作る）
- サイドバーから「検索・移動」をなくし、メイン領域の右上に検索アイコン（ボタン）だけを置く。押すと検索窓（コマンドパレット）が開く

## 7. 品質のルール

- コンポーネント・状態管理・データ層を分ける。データ層はインターフェース経由で使う
- TypeScript は strict。`any` は使わない
- データ構造を変えるときはマイグレーションを書き、既存データを壊さない
- 主要ロジック（フィルター・並び替え・グループ化・階層・繰り返し計算）にはテストを書く
- キーボードだけで主な操作ができ、WCAG AA 相当のアクセシビリティを守る
- 秘密情報（API キー、個人情報）をリポジトリに含めない
- コミットは Conventional Commits 形式で、意味のある小さな単位にする
