# 静的検証ログ（2026-12-23）

## 対象コミット
- main: 375e27a

## 検証方法
Node.jsでファイル存在・JSON構文・必要フィールド・コード内参照整合性をチェック。

## 結果概要
- **PASS: 35/35**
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
| src/pwa/data/scouter-nearby.json | PASS |  |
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
| src/pwa/data/scouter-nearby.json | PASS |  |
| src/pwa/demo.html spots | PASS | embedded spots: 3 |
| src/pwa/app.html wakayama-max alias | PASS | wakayama-max alias present |
| src/pwa/pinpoint.html | PASS | pinpoint page |
| src/pwa/js/pinpoint.js | PASS | pinpoint logic module |
| src/pwa/js/pinpoint.js SPOTS_PATH | PASS | pinpoint dataset ref |

## 判定
提出前の静的整合性は確保されている。
