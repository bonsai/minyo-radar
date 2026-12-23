# ADR-006: CSS・SVG・JS のコンポーネント化

- Status: Proposed
- Date: 2026-12-23
- Scope: `src/pwa/app.html`, `src/pwa/scouter.html`, `src/pwa/demo.html` をコンポーネント単位に分解する

## Context

現状の民謡レーダーは単一HTMLファイルに CSS・SVG・JS が混在している。

- `src/pwa/app.html`: Apple HIG風タブUI + レーダー + コレクション
- `src/pwa/scouter.html`: フォスフォグリーン・音のみナビ
- `src/pwa/demo.html`: 段階開示 + 4層パネル

ADR-004 で TypeScript + Vite 移行を検討したが、
その前段階として **CSS/SVG/JS をコンポーネント単位で分離** することで、
将来的なフレームワーク移行を容易にする。

## Decision

### 1. ディレクトリ構成をコンポーネント指向にする

```
src/
├── index.html              # エントリ（app.html へリダイレクト）
├── app.html                # メインアプリのエントリ
├── scouter.html            # スカウター（音のみナビ）のエントリ
├── demo.html               # UDC 提出デモのエントリ
├── main.js                 # app.html のエントリJS
├── scouter.js              # scouter.html のエントリJS
├── demo.js                 # demo.html のエントリJS
├── css/
│   ├── tokens.css          # デザイントークン（色・フォント・半径）
│   ├── base.css            # リセット・body・ユーティリティ
│   ├── components/
│   │   ├── navbar.css
│   │   ├── tabbar.css
│   │   ├── radar.css
│   │   ├── sheet.css
│   │   ├── collection.css
│   │   ├── controls.css
│   │   └── scouter.css
│   └── themes/
│       ├── hig.css         # Apple HIG風（app 既定）
│       └── phosphor.css    # スカウター風フォスフォグリーン
├── js/
│   ├── lib/
│   │   ├── geo.js          # haversine, bearing, destination
│   │   ├── state.js        # GUIDE状態機械
│   │   ├── audio.js        # Web Audio API ラッパー
│   │   └── store.js        # localStorage メダル/設定
│   └── components/
│       ├── radar.js        # レーダーSVG生成・更新
│       ├── audio-nav.js    # 音のみナビ
│       ├── collection.js   # メダル/バッジ表示
│       ├── sheet.js        # ボトムシート
│       ├── navbar.js       # ナビゲーションバー
│       └── tabbar.js       # タブ切替
└── svg/
    ├── radar-rings.svg     # 同心円
    └── icons/
        ├── medal.svg
        └── badge.svg
```

### 2. 段階的移行

- **12/27前**: ADRのみ。単一HTMLを維持。
- **12/27後 Phase 1**: CSS を `css/components/` へ再配置。
- **12/27後 Phase 2**: 純粋関数（geo.js, state.js）を切り出し。
- **12/27後 Phase 3**: SVG生成を `components/radar.js` に切り出し。
- **12/27後 Phase 4**: UIコンポーネント（navbar, tabbar, sheet）を切り出し。
- **12/27後 Phase 5**: Vanilla JS + Vite でビルドし、最終的なフレームワーク選定へ。

### 3. コンポーネント単位の責務

| コンポーネント | 責務 |
|---|---|
| `tokens.css` | 色・フォント・半径・間隔の変数 |
| `base.css` | リセット・body・safe-area |
| `navbar.css` | ヘッダー・大見出し |
| `tabbar.css` | 底部タブナビ |
| `radar.css` | レーダーSVGの見た目 |
| `sheet.css` | ボトムシート・カード |
| `collection.css` | メダルグリッド・県フィルタ |
| `controls.css` | ボタン・モックパネル・デバッグ |
| `scouter.css` | スカウター専用スタイル |
| `geo.js` | 距離・方位計算 |
| `state.js` | GUIDE状態機械 |
| `audio.js` | 音源再生・Web Audio API |
| `store.js` | メダル・設定の永続化 |
| `radar.js` | SVG生成・点の更新 |
| `audio-nav.js` | ピング・ステレオパン |
| `collection.js` | メダル/バッジ描画 |
| `sheet.js` | ボトムシート開閉 |
| `navbar.js` | ヘッダー更新 |
| `tabbar.js` | タブ切替 |

## Reasoning

### なぜコンポーネント化するか

1. **再利用**
   - `radar.js` を app.html と scouter.html で共有。
2. **テスト容易性**
   - `geo.js`, `state.js` は単体テスト可能。
3. **テーマ切替**
   - `themes/hig.css` と `themes/phosphor.css` を切替可能にする（ADR-004）。
4. **段階的TS移行**
   - コンポーネント単位で `.js` → `.ts` に移行。

### なぜ 12/27前に実装しないか

- UDC提出デモを壊すリスク。
- 短期間で完全なコンポーネント化は困難。
- 設計とADRを先に固める。

## Consequences

### Positive

- コンポーネント単位での開発・テストが可能
- テーマ切替が容易
- 将来的なフレームワーク移行が容易

### Trade-offs

- ビルドステップが必要（Vite等）
- 初期コスト
- 単一HTMLの簡潔さが失われる

## Acceptance criteria

- [ ] CSS が components/ と themes/ に分離されている
- [ ] JS が lib/ と components/ に分離されている
- [ ] radar.js が app.html と scouter.html で再利用されている
- [ ] 単体テストが少なくとも2つ動いている
- [ ] GitHub Pages / Vercel / Cloudflare Pages にデプロイできる

## Revisit when

- ADR-004 の TS + Vite 移行が開始されたとき
- テーマ切替を実装するとき
- 単体テストを導入するとき

## Related

- ADR-004: TypeScript フレームワーク選定
- ADR-005: minyou-db リポジトリ分離
- `docs/03-tech/radar-architecture-ideas.md`
- `docs/03-tech/feature-toggle-spec.md`

## 採点

```text
[score]
axes: S1,S6
hypothesis: +2
evidence: docs/00-adr/ADR-006-componentization.md
trunk: 継続性
risk: ADRのみ。12/27前は実装しない。
```
