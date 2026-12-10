# Kinari 開発メモ（AI アシスタント向け）

設計は [DESIGN.md](DESIGN.md) にある。実装前に必ず読み、設計と食い違う変更をするときは先に利用者に確認する。

## 進め方

- フェーズ1を DESIGN.md「6. フェーズ1の実装ステップ」の順に、1 ステップずつ実装する
- 各ステップの終わりに「何を作ったか」「動作確認の方法」「次にやること」を短くまとめ、利用者の確認を待ってから次へ進む
- 仕様があいまいなところは勝手に決めず、選択肢を出して質問する
- 利用者とのやり取り、UI の文言、README は日本語
- ライブラリを追加するときは、その時点の安定版を使い、理由を一言添える

## コミット

- Conventional Commits 形式（`feat:` `fix:` `docs:` `chore:` `test:` `refactor:` `ci:` など）
- 意味のある小さな単位で分ける

## 開発環境

- 利用者の PC には Node.js を入れられない（社内規定）。Claude のクラウドセッションも使えない
- そのため、コードは手元で書いて `main` に push し、lint・型チェック・テスト・ビルド・E2E は GitHub Actions（`ci.yml`）で検証する
- `package-lock.json` の更新と Prettier による整形は `maintenance.yml` が `main` 上で自動コミットする。push の前に必ず `git pull --rebase` する
- CI の失敗内容は、公開リポジトリの check-run の annotations（GitHub API、認証不要）で読む
- 依存パッケージのバージョンは npm レジストリ（`https://registry.npmjs.org/<name>/latest`）で確認し、peerDependencies の範囲も確かめてから固定する
- 利用者は GitHub Pages に公開されたアプリをブラウザで開いて動作を確認する
