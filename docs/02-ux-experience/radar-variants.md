# 民謡レーダー実装のvariant整理

## 概要

「民謡レーダー」という名称の下に、**現状3つのHTML実装**が存在する。それぞれ役割・データ・UIが異なり、混同を避けるため本ドキュメントで整理する。

## variant一覧

| ファイル | 役割 | データソース | スポット数 | UIモード | PWA | 凍結 |
|---|---|---|---|---|---|---|
| `src/pwa/app.html` | **メインレーダーアプリ** | `data/minyo-3pref.geojson` + `?data=` 切替 | 3県65件（POC:1 / MVP:7 / MAX:50） | Apple HIG風タブ（発見/コレクション/ツール） | 対応（manifest/sw.js） | 否 |
| `src/pwa/scouter.html` | **音のみナビ** | ページ内埋め込み（kaidou-minyouからのスナップショット） | 36件 | レーダー + 近い順リスト + オーディオナビ | 未対応 | 否 |
| `src/pwa/demo.html` | **UDC2026提出デモ** | ページ内埋め込み（3スポット固定） | 3件 | 段階開示（匂わせ→一節→圏内）+ 4層パネル | 未対応 | **是**（12/27提出まで回帰修正のみ） |

## それぞれの特徴と差分

### 1. src/pwa/app.html（メイン）
- **目的**: 一般ユーザーが位置情報を使って民謡スポットを発見する
- **強み**: PWA化、データ切替（POC/MVP/MAX）、4kmクラスタ表示、メダル/コレクション、仮想位置フォールバック
- **データ**: kaidou-minyouのGeoJSONをfetch（疎結合）
- **更新方針**: 12/27前も積極的に改善可。ただし提出URL `udc2026/` への影響を避ける。

### 2. src/pwa/scouter.html（音のみナビ）
- **目的**: 画面を見られない状況（歩行中・迷子時）でも音声だけでスポットへ辿り着く
- **強み**: 距離に応じたピング間隔・音程変化、方角をステレオパンで表現
- **データ**: ページ内埋め込み（kaidou-minyouのスナップショット）
- **更新方針**: 独立ページとして維持。必要に応じて src/pwa/app.html からの導線を貼る。

### 3. src/pwa/demo.html（提出デモ）
- **目的**: UDC2026本応募用の5分動画・審査員体験向けデモ
- **強み**: 3スポット固定で「匂わせ→一節→圏内」の段階開示、音声再生、4層情報パネル
- **データ**: ページ内埋め込み（デモ用3件）
- **更新方針**: **凍結**。12/27まで回帰修正のみ。12/27後は src/pwa/app.html の機能を統合して廃止を検討。

## 重複と共通化の可能性

### 重複しているもの
- `haversineKm()` / `bearingDeg()`: 3ファイルにほぼ同形で存在
- レーダーSVG描画（中心・輪・スイープ・点）: src/pwa/app.html と src/pwa/demo.html で類似
- 距離・方角計算ロジック

### 共通化の判断
| 統合対象 | 判断 | 理由 |
|---|---|---|
| src/pwa/app.html ↔ src/pwa/scouter.html | **ロジック統合は非推奨／画面導線のみ統合** | ユースケースが異なる（画面ありメイン vs 音声のみ補助）。2026-12-25、`app.html` に「スカウター」タブ（`scouter.html?embed=1` の iframe・遅延読込）を追加し、データは `data/scouter-nearby.json` で共有。コードは混ぜない |
| src/pwa/app.html ↔ src/pwa/demo.html | **12/27後に検討** | 提出デモは独立して凍結すべき。12/27後、段階開示UIを src/pwa/app.html に統合可能 |
| 共通ユーティリティ（haversine等） | **12/27後に検討** | 現状は単一ファイル完結の方がデプロイ・検証が簡単。大きなリファクタリングは提出後 |

## 12/27までの運用ルール（veto防止）

1. **`src/pwa/demo.html` は回帰修正のみ**（例: epsilon修正 #a0cc852）。新機能追加は禁止。
2. **`src/pwa/app.html` と `src/pwa/scouter.html` は独立して進化**させる（共有は `data/scouter-nearby.json` と iframe タブのみ）。呼称を混同させない。
3. **新しい「レーダー」実装を追加しない**。必要なら既存variantの拡張で対応。
4. 審査員・テスター向け導線は、提出URL `https://openminyo-udc2026.pages.dev/` と公式URL `https://bonsai.github.io/minyo-radar/src/pwa/app.html` を峻別して案内する。

## 関連

- `docs/01-strategy/CONCEPT.md` — 民謡レーダーの位置づけ
- `docs/01-strategy/PRD.md` — 製品要求
- `docs/00-adr/ADR-003-xr-implementation.md` — 視点切替（レーダー/俯瞰）の設計判断
- `README.md` — 公式URLと各ページの説明
