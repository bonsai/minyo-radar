# GATEチェックリスト ＋ ファネル／フィルタ（12/27 提出）

方針: **すべてを実装しない。見せられるところだけでいい（demo）。**
デモは「始まりの証明」— 幹が成立していることと、実データがあることを見せる。

## GATE（veto・1つでも崩れたら提出保留）

| # | GATE | 判定 | 確認方法 |
|---|---|---|---|
| G1 | 凍準遵守: `src/pwa/demo.html`・提出URL への回帰修正のみ | ☐ | `git log -- src/pwa/demo.html`（12/23以降の編集なし） |
| G2 | 権利: 未確認音源の公開なし（リンクのみ/準備中） | ☐ | `audio-rights-memo.md`・spot JSON の `audioUrl` 空 |
| G3 | デモURL 生存: 提出URL・redirects・`src/pwa/app.html` が動く | ☐ | curl 200・実機起動 |
| G4 | 幹: 現地性×出会い×遡及がデモで成立 | ☐ | 実GPSで1スポット到達＋カード表示＋記憶テキスト |
| G5 | 証拠: 実地検証ログ（GPS実データ）が1件以上ある | ☐ | navi.html JSONL・field-evidence ページ |

### G3 デモURL（2026-12-25 確認・curl 200）

| URL | 内容 | 状態 |
|---|---|---|
| `https://minyo-quest-wakayama.vonsai-apps.workers.dev/quest7` | ミンヨウクエスト和歌山版（7曲・ヴァーチャルツアー＋ムービー作成／統合ムービーWebM・置き手紙・sim-gps・県アーカイブリンク） | 200 |
| 同上 `?data=quest7` | 全国版（デモ）— ヘッダー隣のタブから切替 | 200 |
| 同上 `?data=quest7-wakayama7` | 和歌山版7曲（明示指定） | 200 |
| 同上 `?data=quest7-wakayama` | 和歌山版50地点（実地テスト用・大窪の対話セリフ） | 200 |
| 同上 `/api/spots` | 公開API: 和歌山7曲（郵便番号・住所・バス停・施設・情報源地点） | 200 |
| 同上 `/api/geo?zip=6490155` | 公開API: 郵便番号→フル住所・緯度経度 JSON | 200 |
| 同上 `/letters?lat=34.213437&lng=135.579962` | 置き手紙（地点のつぶやき・半径500m以内だけ読める／公開GET・POST。quest7「置き手紙」タブ＋sim-gps自動10倍速） | 200 |
| 同上 `/` | 既存 field-walk index.html（G5検証ログ・無傷） | 200 |
| minyo-map `layers/registry.json` | 新レイヤー `wakayama-gochi-7`（和歌山県御当地ソング7曲＋情報源地点・既定表示） | raw 200 |

- ミンヨウクエストの正本repo: `bonsai/minyo-quest`（`public/quest7.html`・`public/data/*.json`・Cloudflare Workers `src/worker.js`＋`wrangler.toml`＝`minyo-quest-wakayama`）／投稿用のURLは `https://minyo-quest-wakayama.vonsai-apps.workers.dev/quest7`
- ミンヨウをあつめるクエスト ― 4ツール照合: レーダー（minyo-quest quest7／app.html／スカウター音のみ）・マップ（field-walk index＋`wakayama-gochi-7` レイヤー）・ボイスナビ（`bonsai/minyo-navi`）・XR（`field-recorder-xr.html`）。曲名・読み・郵便番号・住所・座標・バス停・資料館・情報源地点・置き手紙を照合し、出典は共通。公開APIは `/api/spots`・`/api/geo`・`/letters`
- 置き手紙は「地図空間で読む感じる情報」: その場所の近く（半径500m以内）に来た人だけが読める。現地がベターだが、sim-gps（仮想GPS・自動操作のみ・10倍速＝徒歩の10倍）で仮想移動も可能。投稿・閲覧とも lat/lng 必須でサーバ側判定
- 対話セリフ正本: `minyou-projects/docs/udc2026/minyou-quest-7songs-20261225.md`（far/mid/near/in）
- 出典リンク: ジャパンサーチ（国立国会図書館）API・NDLラボ チュートリアル https://lab.ndl.go.jp/data_set/tutorial/app_tutorial/ 準拠。音源配信なし（G2）

## ファネル（見せ方・順序）

```
[開く] app.html（和歌山3県65件・第一画面）
   │  「どこも同じに見えない」→ レーダーに気配
   ▼
[歩く] 実GPS・1000m以下で対話ナビ（navi.html はテスター用・デモは app.html）
   │  近傍3件フォーカス → 他は減衰（#52）
   ▼
[出会う] 圏内カード（曲名・場所・テーマ・記憶）→ メダル
   │  音源は「準備中／外部リンク」明示（G2）
   ▼
[遡る] 土地の記憶カード → 次の問い
   │
   ▼
[証拠] 実地ログ（GPS trail・写真・感想）→ field-evidence
```

## フィルタ（デモで見せないもの・凍結明けに回す）

| 項目 | 判定 | 理由 |
|---|---|---|
| 妖怪ガイド実装（#51/#53） | ✗ 見せない | セリフ設計のみ。実装は凍結明け |
| SNS/置き手紙（#47）・CGM掲示板（#54） | △ デモとして見せる | **置き手紙**＝地点に残すつぶやき。近く（半径500m）に来た人だけが読める「地図空間で読む感じる情報」。quest7「置き手紙」タブ＋公開 `/letters` API（lat/lng必須・R2保存・GPS非保存・400字・連投抑止）。sim-gps＝仮想GPS・自動操作のみ・10倍速で近づける。認証付き `/notes` は現地記録用として別維持 |
| 全国版クエスト | △ デモとして見せる | 和歌山版（既定）＋全国版（デモ）の2バージョン。ヘッダー隣のタブから切替（`?data=quest7`）、ヴァーチャルツアーは和歌山版のみ |
| スケーリング4段階コード（#48） | ✗ 見せない | ADR のみ。現行32km固定维持 |
| pinpoint.html 主軸化 | ✗ 見せない | app.html（和歌山）を第一画面のまま |
| 仮想位置デモモード | △ 審査用には残す | 現地検証では使わない（#55 で明示） |
| クイズ | ✗ 別の体験 | 体感優先（roadmap-memo） |

## デモで「見せられるところ」

1. **app.html 実GPS起動** → 現在地・最寄り距離・レーダー（既存・安定）
2. **圏内到達** → カード・メダル・記憶テキスト（既存）
3. **実地ログ** → navi.html で trail・駐車場・GPS生データ記録（新規・今日）
4. **書き出し** → JSONL を field-evidence へ（新規）
5. **応募文** → 幹・データ329スポット・継続性（既存資料）

## 3日スケジュール（再掲・roadmap-memo 正本）

- 12/24: 現地検証（navi.html で実データ）→ G5 証拠 확보
- 12/25: G1-G4 確認・資料の証拠穴埋め（#40）
- 12/26: URL最終検証 → **提出** → 凍結

## 採点

```text
[score] axes=S1,S3,S4,S6; hypothesis=+2; evidence=roadmap-memo-20261223.md, navi.html, #55#56; trunk=出会い・遡及・現地性; risk=広げすぎる（demo方針で抑制）
```
