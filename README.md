# Kinari

余白を大切にした、個人用のタスク管理 Web アプリです。
ひとつのタスク一覧を、テーブル・ボード・カレンダーなど好きな形で眺められます。

- 公開ページ：https://sklabx.github.io/Kinari/
- ログイン不要。サーバーも使わず、ブラウザだけで動きます

> 現在開発中です。下の機能一覧は予定を含みます。

## スクリーンショット

<!-- ここにスクリーンショットを貼る（例：docs/screenshot-table.png） -->

_準備中_

## 機能

### フェーズ1

- タスクの作成・編集・削除・完了
- テーブルビュー（列の表示/非表示、セル上で直接編集）
- ボードビュー（ステータスごとの列、ドラッグで移動）
- フィルター・並び替え・グループ化と、その設定を「ビュー」として保存
- 右側に開くタスク詳細パネル（プロパティと Markdown メモ）
- クイック追加（`Q` キー）
- 削除の取り消しとゴミ箱（30 日間保持）
- JSON でのエクスポート / インポート

### フェーズ2

- カレンダービュー（月・週）
- サブタスクと進捗表示
- プロジェクト別のサイドバー
- 「今日」「今週」「期限切れ」のスマートビュー
- コマンドパレットでの全文検索（`Ctrl` / `Cmd` + `K`）

### フェーズ3

- 繰り返しタスク、ダークモード、PWA 対応、キーボードショートカット一覧

## データの保存について（必ずお読みください）

- データはお使いの**ブラウザの中（IndexedDB）にだけ**保存されます。サーバーには送信されません
- 別のブラウザや別の端末とは共有されません
- ブラウザの「閲覧データを削除」やプライベートウィンドウの終了で、データが消えることがあります
- 大切なデータは、設定画面の「エクスポート」で定期的に JSON ファイルとして保存してください

## 使っている技術

| 用途 | 技術 |
| --- | --- |
| UI | React, TypeScript |
| ビルド | Vite |
| スタイル | Tailwind CSS |
| データ保存 | IndexedDB（Dexie.js） |
| ドラッグ＆ドロップ | dnd-kit |
| 日付 | date-fns |
| テスト | Vitest, Playwright |
| Lint / 整形 | ESLint, Prettier |
| 公開 | GitHub Actions, GitHub Pages |

## ローカルでの起動方法

[Node.js](https://nodejs.org/) の LTS 版（バージョンは `.nvmrc` を参照）が必要です。

```bash
npm install
npm run dev
```

ブラウザで表示された URL（例：http://localhost:5173/Kinari/ ）を開きます。

### よく使うコマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動 |
| `npm run build` | 本番用にビルド（`dist/` に出力） |
| `npm run preview` | ビルド結果を確認 |
| `npm run lint` | ESLint でチェック |
| `npm run format` | Prettier で整形 |
| `npm run typecheck` | 型チェック |
| `npm test` | 単体テスト（Vitest） |
| `npm run test:e2e` | E2E テスト（Playwright。先に `npm run build` が必要） |

## 公開の仕組み

`main` ブランチに push すると、GitHub Actions が lint・テスト・ビルドを実行し、成功すれば GitHub Pages に自動で公開します。

## ライセンス

[MIT](LICENSE)
