# 民謡レーダー アーキテクチャ案 — 分離の理由とプラグイン化の方向

**本ドキュメントはアイデアを包含するものであり、12/27前に実装を開始しない。**
目的は、3つのレーダー実装がなぜ分離しているかを説明し、
今後の統合・拡張をどのような設計思想で進めるかを共有知として残すこと。

## 1. なぜ3variantが分離開発されているのか

### 1.1 歴史的分離

| variant | 由来 | 分離時期 |
|---|---|---|
| `src/pwa/app.html` | `bonsai/kaidou-minyou` から独立。レーダーアプリとして分離 | 2026-12-01 |
| `src/pwa/scouter.html` | kaidou-minyou側のモックを移植。音のみナビとして独立 | 2026-12-03 |
| `src/pwa/demo.html` | UDC2026提出用に、固定3スポット・段階開示デモとして分離 | 2026-12-20頃 |

### 1.2 設計的・運用的理由

1. **異なるユースケース**
   - `src/pwa/app.html`: 日常使いの「発見＋コレクション」
   - `src/pwa/scouter.html`: 歩行中・迷子時の「音のみナビ」
   - `src/pwa/demo.html`: 審査員・動画向けの「演出型デモ」

2. **異なるリリースサイクル**
   - `src/pwa/app.html`: 継続的に改善
   - `src/pwa/scouter.html`: 補助機能として必要に応じて更新
   - `src/pwa/demo.html`: 12/27まで凍結

3. **リスク分離**
   - 提出デモ（udc2026）に新機能を混ぜると、審査URLが崩れるリスクがある
   - 音のみナビは実験的なUX。失敗してもメインに影響しない
   - メイン（src/pwa/app.html）は安定性を優先

4. **並行的な検証**
   - 3variantは「出会い方」の異なる仮説を同時に走らせている
   - どの体験が効果的か、フィールドテストと応募結果で判断する

## 2. 将来アーキテクチャ案

### 2.1 CSSテーマ切替

現状:
- `src/pwa/app.html`: Apple HIG風（暗色・フォントスタック・ボトムシート）
- `src/pwa/scouter.html`: レーダー/軍事的なフォスフォグリーン
- `src/pwa/demo.html`: 民謡をイメージした暗緑・金

案:
```
assets/themes/
  default.css      # src/pwa/app.html 現在のApple HIG風
  scouter.css      # 音のみナビ向け高コントラスト（レーダーデザインは src/pwa/scouter.html が参照実装）
  udc2026.css      # 段階開示デモ向け
  retro.css        # 実験的テーマ
```

**scouterテーマの特徴**:
- フォスフォグリーン（`#22c55e`）のレーダー線と同心円
- 暗い背景に対する高コントラスト
- 方位カード（北南東西）を明示
- CSSベースのスイープアニメーション
- 歩行中・野外でも視認性が高い

`src/pwa/scouter.html` はこのデザインの参照実装であり、12/27後に `src/pwa/app.html` のテーマ切替に取り込む際の基盤になる。

切り替え:
- `<link rel="stylesheet" href="assets/themes/default.css" id="theme">`
- 設定またはURLパラメータ `?theme=scouter` で切替
- CSS変数で色・フォント・radiusを一元管理

### 2.2 機能ブロックの付け外し

コア（必須）とブロック（任意）に分離する案。

```
コア:
  - 位置取得（GPS or 仮想位置）
  - 距離・方角計算（haversine/bearing）
  - レーダーSVG描画
  - スポットデータ読み込み

ブロック（オン/オフ可能）:
  A. collection     — メダル・コレクション（localStorage）
  B. audioPlayer    — 権利確認済み音源の再生
  C. audioNav       — 音のみナビ（scouterのピング）
  D. stageHints     — 段階開示（udc2026の匂わせ/一節/圏内）
  E. clusterView    — 4kmクラスタ代表表示
  F. mockWalk       — わらじモック歩行
  G. prefectureFilter — 県フィルタ
  H. grandBadge     — 全県制覇バッジ
```

依存関係:
- `audioPlayer` は `audioUrl` を持つスポットがあれば動作
- `stageHints` は `hintVerse` を持つスポットがあれば動作
- `audioNav` は `audioPlayer` と排他または共存可能
- `clusterView` はスポット密度が高いデータセットで有効

URLパラメータ例:
```
src/pwa/app.html?blocks=core,audioNav,stageHints
src/pwa/app.html?blocks=core,collection,clusterView&theme=scouter
```

### 2.3 プラグイン化

より遠い将来案。ブロックを外部JSファイルとして追加できる機構。

```
plugins/
  stage-hints.js       # 段階開示
  audio-nav.js         # 音のみナビ
  collection-export.js # コレクションのエクスポート
```

プラグインAPI案:
```js
window.MinyoRadar.registerPlugin({
  name: "stage-hints",
  init: (core) => { /* コアAPIにアクセス */ },
  onSpotEnter: (spot) => { /* 圏内時の処理 */ },
  render: () => { /* UI要素を返す */ }
});
```

メリット:
- 新しい「出会い方」を追加してもコアを壊さない
- 権利未確認の機能をプラグインとして隔離
- コミュニティ参加型に拡張可能

デメリット:
- 単一HTML完結の簡潔さを失う
- キャッシュ・PWA設計が複雑化
- 12/27前に導入すると凍結違反のリスク

## 3. 統合の順序案（12/27後）

### Phase 1: コアの切り出し（低リスク）
- `haversineKm`, `bearingDeg`, `destination` を `src/geo.js` 等に分離
- 3variantから参照

### Phase 2: src/pwa/app.htmlへの段階開示統合（中リスク）
- `src/pwa/demo.html` の `stageHints` ブロックを src/pwa/app.html に移植
- `?demo=udc2026` 等で3スポット固定・段階開示モードを提供
- src/pwa/demo.html / UDC提出URLはリダイレクトまたは維持

### Phase 3: 音のみナビの統合検討（中〜高リスク）
- src/pwa/app.htmlの「ツール」タブに「音のみナビ」モードを追加
- ただし src/pwa/scouter.html も独立維持して並行運用

### Phase 4: テーマ切替（低〜中リスク）
- CSS変数化とテーマファイル分離
- src/pwa/app.htmlで `?theme=` 切替

### Phase 5: プラグインAPI（高リスク・長期）
- 利用実績・コミュニティ参加が見えてから検討

## 4. 制約と原則

- **12/27前**: 本ドキュメントのアイデアは実装しない。`src/pwa/demo.html` は凍結。
- **原則**: コアは薄く、ブロックは独立した依存を持つ。
- **原則**: 音源・権利・出典に関わる機能は、ブロック単位でON/OFFできる。
- **原則**: 新しい「出会い方」を追加する際は、既存の出会い方を壊さない。

## 5. 関連

- `docs/02-ux-experience/radar-variants.md` — 現状の3variant整理
- `docs/06-ops/TODO.md` — 12/27後のロードマップ
- `docs/00-adr/ADR-001-pwa-apk.md` — PWAを標準とする判断
- `docs/00-adr/ADR-003-xr-implementation.md` — 視点切替の設計判断
