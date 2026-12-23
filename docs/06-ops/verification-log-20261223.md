# 静的検証ログ（2026-12-23）

## 対象コミット
- main: 9ad521b

## 検証方法
Node.jsでファイル存在・JSON構文・必要フィールド・コード内参照整合性をチェック。

## 結果概要
- **PASS: 30/30**
- 全項目PASS

## 詳細
| 項目 | 結果 | 備考 |
|---|---|---|
| src/manifest.webmanifest | PASS | valid JSON + required fields |
| src// | PASS | directory (precache root) |
| src/index.html | PASS |  |
| src/app.html | PASS |  |
| src/scouter.html | PASS |  |
| src/cm.html | PASS |  |
| src/demo.html | PASS |  |
| src/manifest.webmanifest | PASS |  |
| icons/icon-192.png | PASS |  |
| icons/icon-512.png | PASS |  |
| data/minyo-3pref.geojson | PASS |  |
| data/wakayama-50.geojson | PASS |  |
| data/wakayama-poc.geojson | PASS |  |
| data/wakayama-mvp.geojson | PASS |  |
| src/cm/narration.mp3 | PASS |  |
| src/cm/radar-narration-15s.mp4 | PASS |  |
| src/cm/scouter-promo-30s.mp4 | PASS |  |
| src/css/tokens.css | PASS |  |
| src/css/layout.css | PASS |  |
| src/css/radar.css | PASS |  |
| src/css/collection.css | PASS |  |
| src/css/sheet.css | PASS |  |
| src/css/controls.css | PASS |  |
| data/minyo-3pref.geojson | PASS |  |
| data/wakayama-poc.geojson | PASS |  |
| data/wakayama-mvp.geojson | PASS |  |
| data/wakayama-50.geojson | PASS |  |
| data/pinpoint-bon-odori.geojson | PASS |  |
| src/demo.html spots | PASS | embedded spots: 3 |
| src/app.html wakayama-max alias | PASS | wakayama-max alias present |

## 判定
提出前の静的整合性は確保されている。
