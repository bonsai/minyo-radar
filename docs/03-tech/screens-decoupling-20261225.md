# 画面構成と疎結合 — diff明記版（2026-12-25）

## 4画面＋地図の役割分担

| 画面 | ファイル | 役割 | データ依存 |
|---|---|---|---|
| **ミンヨウマップ** | `src/cloudflare/field-walk/public/index.html`（GSIオープン地図） | 石碑・河川・公開地図レイヤー。全国展開の「地平」を見せる | `waterways.geojson`・GSIタイル（外部） |
| **レーダー** | `src/pwa/app.html`（内蔵）・`pinpoint.html` | 8里圏の気配・近傍3件フォーカス。発見の入口 | spot JSON（`wakayama-mvp`等） |
| **スゴロク** | `src/pwa/sugoroku/`（→`dist-sugoroku/`にビルド） | 旅の記録を遊びに変換。到達の記憶を積む | 独立（`source.json`） |
| **スカウター** | `src/pwa/scouter.html` | 音のみ・視線不要。歩く体験の本体 | spot JSON（音源はリンクのみ） |
| **navi** | `src/pwa/navi.html` | テスター用対話ナビ・7道具 | Worker `/notes` `/sessions` `/spots` |

## diff明記（凍結境界）

| ファイル | 12/27提出 | 2月展開 |
|---|---|---|
| `demo.html` + openminyo-udc2026.pages.dev | **凍結**（回帰修正のみ・G1） | 凍結解除後も公開正本として維持 |
| `app.html` / `scouter.html` / `index.html` | 改善可（証拠化・S3/S4安定化） | 5地域地図・レイヤー拡張 |
| `sugoroku/` | 見せない（フィルタ判定済み） | 体験拡張の柱 |
| `navi.html` + field-walk Worker | テスター限定・認証必須（#70-73修正済み） | 協力者入口（note・芳名帳） |

## 疎結合の設計

```mermaid
flowchart TD
  SPOT["spot JSON<br/>(minyo-db 正本 122件)"] --> MAP[ミンヨウマップ]
  SPOT --> RADAR[レーダー]
  SPOT --> SCOUTER[スカウター]
  SPOT --> NAVI[navi]
  SUGO[スゴロク] -.独立.-> SPOT
  Worker["field-walk Worker<br/>(R2・認証付き)"] --> NAVI
  Worker -.未使用.-> RADAR
  MAP --> SEED["5地域地図<br/>(SEED地平・全国展開)"]
```

- **spot JSON が唯一の正本**：4画面はすべて読むだけ。画面側で座標を書き換えない（大窪4.3kmズレ修正は正本側で実施済み・#73参照）。
- **Worker は navi だけが使う**：レーダー・スカウターはオフライン成立（G3の単一障害点を避ける）。
- **スゴロクは完全独立**：`source.json` だけで動く。提出スコープ外だが2月の体験拡張の受け皿。
- **diffの明記ルール**：凍結境界をまたぐ変更は commit message に `[freeze-safe]` / `[frozen-no-touch]` を明記する。

## 提出への接続

- 12/27 提出：`app.html`（レーダー入り）+ GATE G1-G5 ✅ + エビデンス・マップ1枚
- 2/20 judging：スゴロク・note・5地域地図が「花」として見える。SEED（47県台帳・bodik・OSM）から継続追加

---

正本: `minyo-radar/docs/06-ops/recap-20261225-standup.md` · ダッシュボード: `dashboard-20261225.html`
