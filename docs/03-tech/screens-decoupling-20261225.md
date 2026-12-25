# 画面構成と疎結合 — 2026-12-25（凍結解除後の正本）

> 凍結事項は現時点で存在しない（12/23時点の G1 凍結は解除済み・`demo.html` 最終編集 2026-12-23 12:28）。
> diffの明記は commit message のタグ `[freeze-safe]` / `[frozen-no-touch]` で継続（使い分けは下表）。

## ミンヨウをあつめるクエスト — 4ツール照合（2026-12-25・和歌山版＋全国版）

**ミンヨウをあつめるクエスト**を軸に、環境は **レーダー／マップ／ボイスナビ／XR の4ツール** に統合する。クエストは **和歌山版（既定・7曲）と全国版（デモ）** の2バージョンを用意する。

| ツール | ファイル | 役割 | データ依存 |
|---|---|---|---|
| **レーダー** | **スカウター基準**: `src/pwa/scouter.html`（音・距離・方角）を基準に `src/pwa/app.html`／`minyo-quest` の quest7 へ展開 | 聞こえる・近づく・方角で誘導。quest7は和歌山 近代ミンヨウ版（既定・7曲）／現代御当地ソング版（50曲）／全国版（デモ） | spot JSON（`quest7-wakayama7.json` 等） |
| **マップ** | **フィールドテストのときの採用**: `src/cloudflare/field-walk/public/index.html`＋`field-map.js`＋`bonsai/minyo-map`（`okubo-field-walk-20261224.vonsai-apps.workers.dev`） | 国土地理院タイル・河川・現地案内・狸と対話して移動・ピン（写真なし）。`wakayama-kindai-minyo-7`／`wakayama-gendai-gochi-50` レイヤー＋情報源地点 | レイヤーGeoJSON（`minyo-db`）・GSIタイル |
| **ボイスナビ** | `bonsai/minyo-navi`（本repo `src/pwa/navi.html` から派生・2026-12-25） | **狸のきざなセリフで誘導**（plugin-dialog）。声で聴く対話ナビ＋現地記録＋置き手紙 | Worker `/letters` `/notes` `/sessions` `/spots` |
| **XR** | `src/pwa/field-recorder-xr.html`（現地記録） | **カメラで地点を認識**させる現地XR。写真・映像・音声・ノートを実地検証ログとして残す | 端末ローカル（カメラ・GPS・写真・動画・ノート） |

- **4点の合わせ技**: レーダー（スカウター基準で気配）→ マップ（フィールドテスト採用の地図。**地図上で狸と対話しながら移動**）→ ボイスナビ（狸のきざなセリフで誘導）→ XR（カメラで地点認識）。同じデータ・出典で照合する。
  - 公開URL: レーダー `https://bonsai.github.io/minyo-radar/src/pwa/scouter.html` ／ マップ `https://okubo-field-walk-20261224.vonsai-apps.workers.dev/` ／ ボイスナビ `https://bonsai.github.io/minyo-navi/` ／ XR `https://bonsai.github.io/minyo-radar/src/pwa/field-recorder-xr.html`
- **5個目: ストーリーオンボーディング（実装済み）** — 小説風の文章とコマンド選択で物語を進める導入体験。**狸は最初から最後までずっとそばにいる**。最終到着までの風景と、出会う人が次の答えになる。**UI/UXとストーリーで勝負する**。
- **マップのピン**: 地図は写真なしの現地手がかりピン17点（`pins-20261224.json`）を表示。写真はデモ資料（`minyo-quest/demo/`）のみで本番非配信。
- スゴロク（`src/pwa/sugoroku/`→`dist-sugoroku/`）・旧`demo.html`・`pinpoint.html`は4ツールの外側にある参考・内部実装として維持（提出の主役にしない）。
- クエストは **3バージョン**: `?`（和歌山 近代ミンヨウ版・既定・7曲）、`?data=quest7-wakayama`（和歌山 現代御当地ソング版・50曲）、`?data=quest7`（全国版デモ）。盆踊り版は予告のみ（今回はパス）。ヴァーチャルツアーは近代ミンヨウ版のみ。
- マップのレイヤーは **`wakayama-kindai-minyo-7`**（近代ミンヨウ版7曲＋情報源地点）と **`wakayama-gendai-gochi-50`**（現代御当地ソング版50曲）、全国版は `minyou-quest-7`（参考）に分割。

### 照合表（クエストの事実を4ツールで突き合わせる）

| クエストの事実 | レーダー | マップ | ボイスナビ | XR |
|---|---|---|---|---|
| 和歌山7曲の曲名・読み（例: 大窪の地搗唄＝おおくぼのぢつきうた） | `quest7-wakayama7.json` で表示 | `wakayama-gochi-7` レイヤー | 対話セリフ・音声案内 | 現地の映像・音声ノート |
| 郵便番号・フル住所・緯度経度 | 到着カード・`/api/geo` | 地点座標（GeoJSON） | `/api/geo`・現地案内 | GPS付き現地記録 |
| バス停・資料館・情報源地点 | 到着カード・`/api/spots` | 情報源地点を地図に追加 | `/spots`・現地記録 | 現地写真・訪問ログ |
| 現地がベター＋sim-gps（仮想GPS・自動・10倍速） | quest7 の sim-gps | 地図空間で位置確認 | ナビの仮想移動 | 実GPSの実地ログ（別系統） |
| 置き手紙（近くだけ読める） | quest7「置き手紙」タブ | 地図上の地点に紐づく | ボイスナビからも閲覧 | 現地メモと照合（実地） |

## diff明記（凍結境界）

| ファイル | 12/27提出 | 2月展開 | タグ |
|---|---|---|---|
| `demo.html` + openminyo-udc2026.pages.dev | 公開正本・回帰修正可（凍結解除済み） | 維持 | `[frozen-no-touch]` は不要に（履歴の証跡として残す） |
| `app.html`（レーダー） | **軽量化**：setInterval 2本（walkTimer・mockWalkTimer）と描画を統合し、49.7KB→分割 | 近傍3件フォーカスのまま | `[freeze-safe]` |
| `scouter.html` | 音のみのまま・軽量維持（29KB）＋ `data/scouter-nearby.json` 読込（近隣リスト付き） | 唄印・4モード拡張 | `[freeze-safe]` |
| `sugoroku/`（LAND内蔵） | LAND配下に閉じ込め・提出表に出さない | 体験拡張の柱 | LANDごとデプロイ |
| `minyo-navi`（独立repo） | 一般開放・認証必須（#70-73修正済み） | 協力者入口（note・芳名帳） | `[freeze-safe]` |

## 疎結合の設計

```mermaid
flowchart TD
  SPOT["spot JSON<br/>(minyo-db 正本 122件)"] --> MAP[ミンヨウマップ]
  SPOT --> RADAR[レーダー]
  SPOT --> SCOUTER[スカウター]
  SPOT --> NAVI[民謡ナビ（新設・一般開放）]
  SUGO[スゴロク] -.独立.-> SPOT
  Worker["field-walk Worker<br/>(R2・認証付き)"] --> NAVI
  Worker -.未使用.-> RADAR
  MAP --> SEED["5地域地図<br/>(SEED地平・全国展開)"]
```

- **spot JSON が唯一の正本**：4画面はすべて読むだけ。画面側で座標を書き換えない（大窪4.3kmズレ修正は正本側で実施済み・#73参照）。
- **Worker は民謡ナビだけが使う**：レーダー・スカウターはオフライン成立（G3の単一障害点を避ける）。
- **レーダーは重くしない**：`app.html` の `walkTimer`/`mockWalkTimer`（setInterval 2本）は mock のみで実走時は停止。描画は近傍3件フォーカス・それ以外減衰（#52）で固定。スゴロク（534KB）をLANDに閉じ込めたのはこのため。民謡ナビの7道具も遅延読み込みとし、開いた道具だけスクリプトを評価する。
- **スゴロクはLANDに閉じ込める**：`source.json` だけで動き、index/app/demo からはリンク・iframe・import しない。提出スコープ外（フィルタ判定済み）だが、2月はLAND内の体験拡張の受け皿。外に出す場合はLANDごとデプロイし、疎結合を保つ。
- **diffの明記ルール**：凍結境界をまたぐ変更は commit message に `[freeze-safe]` / `[frozen-no-touch]` を明記する。

## 民謡ナビの新設（2026-12-25 決定）

- `navi.html` を独立repo `bonsai/minyo-navi` へ切り出し（本repoの `src/pwa/navi.html` はテスター用として残置・今後は minyo-navi 側で開発）。
- 開発/テスト/体験の3ワークスペース（`?view=dev|test|ux`）はそのまま残し、一般ユーザーは既定 `ux`。
- 認証は #70-73 修正（`/notes` `/sessions` GET 認証必須）により安全化済み。トークン付きリンクを協力者に配る形（「記録には認証付きの専用リンクが必要です」の案内を維持）。
- minyou-projects の企画（kikakusho「入口の負担の階段」）と接続：紹介 → 名義後援 → アンケート → 資料提供 → **民謡ナビで歩く**、の一段目を担う。
- **repo新設の理由**：Worker接続（R2書き込み・認証）は他画面と性質が違い、repoを分けることで radar/map/scouter は「Workerに依存しない静的サイト」を保証できる。連携は spot JSON（データ契約）とURLリンクのみ。

## 提出への接続

- 12/27 提出：`app.html`（レーダー入り）+ GATE G1-G5 ✅ + エビデンス・マップ1枚
- 2/20 judging：スゴロク・note・5地域地図が「花」として見える。SEED（47県台帳・bodik・OSM）から継続追加

---

正本: `minyo-radar/docs/06-ops/recap-20261225-standup.md` · ダッシュボード: `dashboard-20261225.html`
