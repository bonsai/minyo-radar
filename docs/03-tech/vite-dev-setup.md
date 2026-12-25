# Vite 導入メモ（開発・プレビュー専用）

- 導入日: 2026-12-23
- Vite: `8.4.5`（`package.json` / `package-lock.json`）
- 設定: `vite.config.mjs`（`root: src/pwa`、MPA入力＝`src/pwa/*.html` 全ページ）

## 契約（URLを変えない）

- **GitHub Pages の正本は従来どおり `src/pwa/` の静的ファイル**。公開URLは変えない。
  - `https://bonsai.github.io/minyo-radar/src/pwa/app.html`
  - `https://bonsai.github.io/minyo-radar/src/pwa/scouter.html`
  - 提出済み `https://openminyo-udc2026.pages.dev/` には一切触れない。
- `dist/` はローカル検証・プレビュー用の生成物（`.gitignore` 済み）。開発時は `src/pwa/` を直接編集する。

## コマンド

```bash
npm install          # 初回のみ
npm run dev          # http://127.0.0.1:5173/ (src/pwa を MPA 配信)
npm run build        # dist/ へ MPA ビルド（検証用）
npm run preview      # dist/ をローカル配信
npm run verify       # scripts/verify-static.js（33/33）
```

## 既存資産との互換

- `scripts/verify-static.js` は CommonJS のため `package.json` に `"type": "module"` を入れていない（設定は `.mjs`）。
- 既存の `<script src="...">`（非 module）・`sw.js`・`manifest.webmanifest`・`data/*.json` はそのまま動く。
- Vite ビルド時の `js/pinpoint.js` / `pinpoint.css` 警告は、静的ページをそのまま残す設計による既知のもの（公開配信には影響しない）。
