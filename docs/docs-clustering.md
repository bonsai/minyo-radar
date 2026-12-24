# docs/ ドキュメントクラスタリング

民謡レーダーのドキュメントは増えてきたので、
**関心（トピック）ごとにクラスタリング**して見つけやすくする。

> 2026-12-23 実施済み: 実ファイルを番号付きクラスタへ `git mv` で再配置した。
> 本ファイルは配置の正本。ファイルを追加・移動したら表を更新すること。

## クラスタ一覧

```
docs/
├── adr/                  # 設計決定記録（ADR-001〜007・MADR 標準）
├── 01-strategy/          # 戦略・企画（幹）
├── 02-ux-experience/     # UI/UX・体験設計
├── 03-tech/              # 技術基盤・アーキテクチャ（ADR 以外）
├── 04-data/              # データ・スポット・コレクション
├── 05-rights/            # 法務・権利
├── 06-ops/               # 運用・検証・プロセス
└── 07-promotion/         # 販促・発表
```

## adr/ — 設計決定記録

| ファイル | 決定 |
|---|---|
| `ADR-001-pwa-apk.md` | PWA標準・APK補完 |
| `ADR-002-guide-experience.md` | GUIDE体験の状態機械実装 |
| `ADR-003-xr-implementation.md` | XR実装判断 |
| `ADR-004-typescript-framework.md` | TSフレームワーク選定 |
| `ADR-005-minyou-db-repository.md` | フル情報の別リポ分離 |
| `ADR-006-componentization.md` | CSS・SVG・JS のコンポーネント化（Proposed） |
| `ADR-007-data-json-schema.md` | スポットデータの構造化JSONスキーマ（Proposed） |

## 01 戦略・企画（幹）

| ファイル | 役割 |
|---|---|
| `docs/01-strategy/CONCEPT.md` | プロダクトの幹。「現地で出会い、歌から土地の記憶へ遡る」 |
| `docs/01-strategy/MRD.md` | 市場要求仕様。誰のための何を解決するか |
| `docs/01-strategy/PRD.md` | 製品要求仕様。機能・非機能要件 |
| `docs/01-strategy/cross-influence.md` | 他作品・競合との差異 |
| `docs/01-strategy/spot-competition.md` | スポット選定の競合分析 |

## 02 UI/UX・体験設計

| ファイル | 役割 |
|---|---|
| `docs/02-ux-experience/ux.yaml` | UXパラメータ（ペルソナ・モード・感情曲線） |
| `docs/02-ux-experience/ui.yaml` | UIパラメータ（画面・コンポーネント・状態） |
| `docs/02-ux-experience/learning-ux-organization.md` | 学習体験としてのUI/UX整理 |
| `docs/02-ux-experience/experiential-navigation.md` | 「言葉のリアリティ」体験ナビ |
| `docs/02-ux-experience/src-radar-memo.md` | src/ 内 radar HTML それぞれのいいところ |
| `docs/02-ux-experience/radar-variants.md` | 3 variant（app/scouter/demo）の整理 |
| `docs/02-ux-experience/bake-tanuki-persona.md` | バケ狸ペルソナ：つかず離れず・べたべた甘やかさない案内者の声質 |

## 03 技術基盤・アーキテクチャ（ADR 以外）

| ファイル | 役割 |
|---|---|
| `docs/03-tech/radar-architecture-ideas.md` | variant分離・テーマ切替・プラグイン化 |
| `docs/03-tech/feature-toggle-spec.md` | 機能ブロックON/OFF設計 |
| `docs/03-tech/api-openapi.yaml` | Cloudflare Workers API 仕様（OpenAPI 3.1・スポット/音源/イベント配信） |

## 04 データ・スポット・コレクション

| ファイル | 役割 |
|---|---|
| `docs/04-data/pinpoint-experience.md` | ピンポイント民謡体験（全国6曲） |
| `docs/04-data/feat-delivery.md` | 機能の優先順位と届け方（ウタ配達設計メモ） |
| `docs/04-data/badge-spec.md` | メダル・県章バッジ仕様 |\n| `docs/04-data/okubo-source-research.md` | 大窪の民謡・民俗文化の出典・資料調査・レーダー反映計画 |

## 05 法務・権利

| ファイル | 役割 |
|---|---|
| `docs/05-rights/audio-rights-memo.md` | 音源権利状況と外部リンク方針 |

## 06 運用・検証・プロセス

| ファイル | 役割 |
|---|---|
| `docs/06-ops/TODO.md` | タスクリスト（12/27前後） |
| `docs/06-ops/test-sheet.md` | 静的・動作テスト項目 |
| `docs/06-ops/field-verification-checklist.md` | 現地検証チェックリスト |
| `docs/06-ops/verification-log-20261223.md` | 静的検証ログ |
| `docs/06-ops/commit-scoreboard.md` | commit採点スコアボード |

## 07 販促・発表

| ファイル | 役割 |
|---|---|
| `docs/07-promotion/cm-30s.md` | 30秒CM・ナレーション原稿 |

ピッチページはドキュメントではなくページ実装のため `src/pwa/minyo-radar-pitch.html` に置く。

## ルート直下（docs/ 直下）

| ファイル | 役割 |
|---|---|
| `docs/docs-clustering.md` | 本ファイル。クラスタ定義の正本 |
| `docs/issues.yaml` | docs/ 整理イシュー定義（作成済み・Issue化は任意） |

## 使い方

- **新しいドキュメント**は、このクラスタリングに従って配置する。
- **クラスタ間を跨ぐ話題**は、両方のドキュメントから相互リンクを張る。
- **議論を始める前**は、まずこのクラスタリングを見て「どのトピックに属するか」を決める。
- ADR は `docs/00-adr/` に連番で追加（Status: Proposed → Accepted/Deprecated）。

## 採点

```text
[score]
axes: S1,S6
hypothesis: +1
evidence: docs/docs-clustering.md（実配置と一致・2026-12-23 git mv 済み）
trunk: 継続性
risk: クラスタ名や配置は運用してから調整が必要。
```
