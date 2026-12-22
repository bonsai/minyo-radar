# 静的検証ログ（2026-12-23）

## 対象コミット
- main: b9456a3

## 検証方法
Node.jsでファイル存在・JSON構文・必要フィールド・コード内参照整合性をチェック。

## 結果概要
- **PASS: 21/21**
- 全項目PASS

## 詳細
| 項目 | 結果 | 備考 |
|---|---|---|
| manifest.webmanifest | PASS | valid JSON + required fields |
| ./src/index.html | PASS |  |
| ./src/src/app.html? | PASS |  |
| ./src/scouter.html | PASS |  |
| ./src/cm.html | PASS |  |
| ./manifest.webmanifest | PASS |  |
| ./icons/icon-192.png | PASS |  |
| ./icons/icon-512.png | PASS |  |
| ./data/minyo-3pref.geojson | PASS |  |
| ./data/wakayama-50.geojson | PASS |  |
| ./data/wakayama-poc.geojson | PASS |  |
| ./data/wakayama-mvp.geojson | PASS |  |
| ./cm/narration.mp3 | PASS |  |
| ./cm/radar-narration-15s.mp4 | PASS |  |
| ./cm/scouter-promo-30s.mp4 | PASS |  |
| data/minyo-3pref.geojson | PASS |  |
| data/wakayama-poc.geojson | PASS |  |
| data/wakayama-mvp.geojson | PASS |  |
| data/wakayama-50.geojson | PASS |  |
| src/demo.html spots | PASS | embedded spots: 3 |
| src/src/app.html? wakayama-max alias | PASS | wakayama-max alias present |

## 判定
提出前の静的整合性は確保されている。
