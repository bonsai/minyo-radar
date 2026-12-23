# ADR-004: TypeScript フレームワーク選定（12/27後検討）

- Status: Proposed
- Date: 2026-12-23
- Scope: 民謡レーダーのフロントエンド/クライアント実装を TypeScript フレームワークで再構築するかどうか

## Context

現状の民謡レーダーは `src/pwa/app.html`, `src/pwa/scouter.html`, `src/pwa/demo.html` といった
単一HTMLファイル + インラインJavaScriptで動作している。

今後、以下の要求が生じている。

1. **機能ブロックの付け外し**（`docs/03-tech/feature-toggle-spec.md`）
2. **プラグイン化**（`docs/03-tech/radar-architecture-ideas.md`）
3. **OpenAPI 的なデータ契約**（スポット・音源・知識項目・ペルソナ）
4. **状態機械のテスト可能性**（ADR-002 GUIDE体験）
5. **複数モード対応**（kids/standard/senior/inbound）

これらを満たすには、型安全性、コンポーネント分割、テスト容易性を持つ
TypeScript フレームワークの導入を検討する価値がある。
ただし、12/27 UDC提出までの短期間で全面移行は現実的ではない。

## Decision

### 1. 12/27前はフレームワーク移行を行わない

- `src/pwa/app.html` 等の単一HTML構成を維持
- 新機能は最小限の Vanilla JS で追加する
- ただし、新規ロジックは TypeScript 的な思考（型の明示、純粋関数）で書く

### 2. 12/27後に TypeScript + Vite ビルドの段階移行を開始する

- 最初は **Vanilla TypeScript + Vite** で既存HTMLを置き換える
- その後、必要に応じて軽量フレームワークを導入する
- 最初から Next.js 等の大規模フレームワークを入れない

### 3. フレームワーク候補を評価し、ADRとして記録する

| 候補 | 強み | 弱み | 採用判断 |
|---|---|---|---|
| **Next.js (App Router)** | TypeScriptネイティブ、SSG/SSR、エコシステム広大 | 学習コスト高、PWA/SW制御が煩雑、Vercel依存 | 12/27後の本格化時に再評価 |
| **SvelteKit** | 軽量、PWA対応しやすい、コンパイラ方式で小さい | 採用実縢が少ない、エコシステム小 | 有力候補 |
| **Remix** | Web標準重視、form/URL状態が強い | SSR前提、静的ホスティングで制約 | 現状には過剰 |
| **Fresh (Deno)** | 軽量、島アーキテクチャ | Deno環境、エコシステム小 | 却下 |
| **Vanilla TS + Vite** | 既存資産を活かせる、PWA/SW制御が直接できる、GitHub Pagesで動く | 自前実装が増える | **第一フェーズ採用** |

## Reasoning

### なぜ Vanilla TS + Vite を第一フェーズとするか

1. **既存PWA資産を壊さない**
   - ADR-001で PWA標準・APK補完を決定。
   - `src/pwa/manifest.webmanifest` と `src/pwa/sw.js` はそのまま活かせる。

2. **GitHub Pages / Cloudflare Pages で動く**
   - Vite は static ビルドが容易。
   - Next.js 等のSSRフレームワークは追加設定が必要。

3. **学習コストを抑えられる**
   - フレームワークのライフサイクルに縛られず、距離計算・状態機械・音声イベントを
     そのままTypeScript化できる。

4. **段階的にコンポーネント化できる**
   - まず `haversineKm`, `bearingDeg` 等の純粋関数をTS化
   - 次にレーダーSVG、カードUI、コレクションをモジュール化
   - 最後にフレームワーク導入を検討

### なぜ Next.js / Remix は第一フェーズで採用しないか

1. **過剰設計**
   - 民謡レーダーはサーバー不要。SSR/SSGのメリットが小さい。
2. **PWA/SW制御の複雑化**
   - Service Worker の precache 戦略が抽象化され、制御しにくい。
3. **移行コスト**
   - 12/27後も、まずはデータ整備・現地検証・音源権利処理が優先。
   - フレームワーク移行は追加リスクを生む。

## Consequences

### Positive

- TypeScript 化で型安全な距離計算・状態遷移が書ける
- Vite の HMR で開発体験が向上
- 既存HTMLを段階的に置き換えられる
- PWA/SW の既存資産を維持

### Trade-offs

- 自前のコンポーネント管理が必要
- フレームワークの恩恵（ルーティング、状態管理）を後回しにする
- 最終的にフレームワーク移行する場合、2度目の移行コストが発生

## Implementation plan

### Phase 1（12/27直後）: TypeScript 導入準備

- `package.json` に TypeScript + Vite を追加
- `tsconfig.json` を作成
- `src/lib/` に `geo.ts`, `state.ts`, `audio.ts` を作成
- 単体テスト（Vitest）を追加

### Phase 2（1月）: コアロジックのTS化

- `haversineKm`, `bearingDeg`, `destination` を TS 化
- ADR-002 の状態機械を TS 化
- スポットデータの型定義（Spot, Audio, KnowledgeItem, Persona）

### Phase 3（2月以降）: UIコンポーネント化

- レーダーSVG、カード、コレクションを Web Components または純粋関数で分割
- 必要に応じて SvelteKit 等のフレームワーク移行を検討

## Acceptance criteria

- [ ] TypeScript + Vite でビルドできる
- [ ] 既存の `src/pwa/app.html` と同等のレーダー表示ができる
- [ ] `src/pwa/manifest.webmanifest` と `src/pwa/sw.js` がそのまま使える
- [ ] GitHub Pages / Cloudflare Pages にデプロイできる
- [ ] 距離計算・状態遷移に単体テストがある

## Revisit when

- 機能ブロック/プラグイン化が本格化したとき
- 複数ページのルーティングが必要になったとき
- サーバー側処理（認証・データ更新）が必要になったとき
- PWA/SW の制御が自前では限界になったとき

## Related

- ADR-001: PWA標準・Android APK補完
- ADR-002: GUIDE探索体験を状態駆動・データ駆動で実装する
- ADR-003: XR実装に関する判断
- `docs/03-tech/feature-toggle-spec.md`
- `docs/03-tech/radar-architecture-ideas.md`

## 採点

```text
[score]
axes: S1,S6
hypothesis: +2
evidence: docs/00-adr/ADR-004-typescript-framework.md
trunk: 継続性
risk: ADRのみ。12/27前は実装しない。移行リスクを先送り。
```
