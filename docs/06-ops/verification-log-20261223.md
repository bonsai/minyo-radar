# 静的検証ログ（2026-12-23）

## 対象コミット
- main: 561c218

## 検証方法
Node.jsでファイル存在・JSON構文・必要フィールド・コード内参照整合性をチェック。

## 結果概要
- **PASS: 33/33**
- 全項目PASS

## 詳細
| 項目 | 結果 | 備考 |
|---|---|---|
| src/pwa/manifest.webmanifest | PASS | valid JSON + required fields |
| src/pwa// | PASS | directory (precache root) |
| src/pwa/index.html | PASS |  |
| src/pwa/app.html | PASS |  |
| src/pwa/scouter.html | PASS |  |
| src/pwa/cm.html | PASS |  |
| src/pwa/demo.html | PASS |  |
| src/pwa/manifest.webmanifest | PASS |  |
| src/pwa/icons/icon-192.png | PASS |  |
| src/pwa/icons/icon-512.png | PASS |  |
| src/pwa/data/minyo-3pref.geojson | PASS |  |
| src/pwa/data/wakayama-50.geojson | PASS |  |
| src/pwa/data/wakayama-poc.geojson | PASS |  |
| src/pwa/data/wakayama-mvp.geojson | PASS |  |
| src/pwa/cm/narration.mp3 | PASS |  |
| src/pwa/cm/radar-narration-15s.mp4 | PASS |  |
| src/pwa/cm/scouter-promo-30s.mp4 | PASS |  |
| src/pwa/css/tokens.css | PASS |  |
| src/pwa/css/layout.css | PASS |  |
| src/pwa/css/radar.css | PASS |  |
| src/pwa/css/collection.css | PASS |  |
| src/pwa/css/sheet.css | PASS |  |
| src/pwa/css/controls.css | PASS |  |
| src/pwa/data/minyo-3pref.geojson | PASS |  |
| src/pwa/data/wakayama-poc.geojson | PASS |  |
| src/pwa/data/wakayama-mvp.geojson | PASS |  |
| src/pwa/data/wakayama-50.geojson | PASS |  |
| src/pwa/data/pinpoint-bon-odori.geojson | PASS |  |
| src/pwa/demo.html spots | PASS | embedded spots: 3 |
| src/pwa/app.html wakayama-max alias | PASS | wakayama-max alias present |
| src/pwa/pinpoint.html | PASS | pinpoint page |
| src/pwa/js/pinpoint.js | PASS | pinpoint logic module |
| src/pwa/js/pinpoint.js SPOTS_PATH | PASS | pinpoint dataset ref |

## 判定
提出前の静的整合性は確保されている。

---

# 追記（2026-12-24・omp）

## 12/24実施の検証

| 項目 | 結果 | 備考 |
|---|---|---|
| verify-static.js 再実行 | PASS 33/33 | 上記の再実行結果（スクリプトが本ログを再生成するため、本追記は末尾に追記） |
| sim-trail.html CDP収録 | 成功 | 27フレーム・4fps・6.75秒webm。AutoWalk完走（715m・40pt）→到着証明発動→「あった。たどりついた。」バッジON確認（arrive:true） |
| 提出URLリンクチェック | PASS | `openminyo-udc2026.pages.dev` 200・demo.html 200・`github.com/bonsai/minyou-projects` 200・minyo-radar 200・bon-bone 404（private・push済み0c5f2daで正常） |
| 民謡通信簿47県機械可読化 | 完了 | `bonsai/47` `scores/tsuchinbo-47.{json,csv}`（コミット dd90178）＋正本repo `minyou-projects/docs/minyo-db/data/`（コミット 90b7bff・public・raw URL 200確認）。元テーブルの加算誤り24県分を機械再計算で修正 |
| 破損MP4（安来節）骨格抽出 | 完了・判定✗部分的 | ffmpeg不可（avcC破損）→Chromiumデコード+PoseLandmarker。190/200フレーム・平均可視15.5/33。`bon-bone/video-eval/`（コミット 0c5f2da） |
| 骨格タイムライン可視化 | 動作確認済み | `bon-bone/video-eval/timeline.html`・190フレーム再生・DOM検証（34 circles描画・10fps再生を確認） |
| 応募文文字数 | 772字 | 記法除く・空白除く。800字以内 |

## 本日の判定
3日GATE遵守（demo.html無変更・新機能なし）。提出物と証拠の整備のみ。
