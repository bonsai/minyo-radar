# docs/ ドキュメントクラスタリング

民謡レーダーのドキュメントは増えてきたので、
**関心（トピック）ごとにクラスタリング**して見つけやすくする。

## クラスタ一覧

```
docs/
├── 01-strategy/        # 戦略・企画（幹）
├── 02-ux-experience/   # UI/UX・体験設計
├── 03-tech/            # 技術基盤・アーキテクチャ
├── 04-data/            # データ・スポット・コレクション
├── 05-rights/          # 法務・権利
├── 06-ops/             # 運用・検証・プロセス
└── 07-promotion/       # 販促・発表
```

## 01 戦略・企画（幹）

| ファイル | 役割 |
|---|---|
| `docs/spec/CONCEPT.md` | プロダクトの幹。「現地で出会い、歌から土地の記憶へ遡る」 |
| `docs/spec/MRD.md` | 市場要求仕様。誰のための何を解決するか |
| `docs/spec/PRD.md` | 製品要求仕様。機能・非機能要件 |
| `docs/cross-influence.md` | 他作品・競合との差異 |
| `docs/spot-competition.md` | スポット選定の競合分析 |

## 02 UI/UX・体験設計

| ファイル | 役割 |
|---|---|
| `docs/spec/ux.yaml` | UXパラメータ（ペルソナ・モード・感情曲線） |
| `docs/spec/ui.yaml` | UIパラメータ（画面・コンポーネント・状態） |
| `docs/learning-ux-organization.md` | 学習体験としてのUI/UX整理 |
| `docs/experiential-navigation.md` | 「言葉のリアリティ」体験ナビ |
| `docs/src-radar-memo.md` | src/ 内 radar HTML それぞれのいいところ |
| `docs/radar-variants.md` | 3 variant（app/scouter/demo）の整理 |

## 03 技術基盤・アーキテクチャ

| ファイル | 役割 |
|---|---|
| `docs/adr/ADR-001-pwa-apk.md` | PWA標準・APK補完 |
| `docs/adr/ADR-002-guide-experience.md` | GUIDE体験の状態機械実装 |
| `docs/adr/ADR-003-xr-implementation.md` | XR実装判断 |
| `docs/adr/ADR-004-typescript-framework.md` | TSフレームワーク選定 |
| `docs/adr/ADR-005-minyou-db-repository.md` | フル情報の別リポ分離 |
| `docs/radar-architecture-ideas.md` | variant分離・テーマ切替・プラグイン化 |
| `docs/feature-toggle-spec.md` | 機能ブロックON/OFF設計 |

## 04 データ・スポット・コレクション

| ファイル | 役割 |
|---|---|
| `docs/pinpoint-experience.md` | ピンポイント民謡体験（全国6曲） |
| `docs/feat-delivery.md` | 機能の優先順位と届け方 |
| `docs/badge-spec.md` | メダル・県章バッジ仕様 |

## 05 法務・権利

| ファイル | 役割 |
|---|---|
| `docs/audio-rights-memo.md` | 音源権利状況と外部リンク方針 |

## 06 運用・検証・プロセス

| ファイル | 役割 |
|---|---|
| `docs/spec/TODO.md` | タスクリスト（12/27前後） |
| `docs/test-sheet.md` | 静的・動作テスト項目 |
| `docs/field-verification-checklist.md` | 現地検証チェックリスト |
| `docs/verification-log-20261223.md` | 静的検証ログ |
| `docs/commit-scoreboard.md` | commit採点スコアボード |

## 07 販促・発表

| ファイル | 役割 |
|---|---|
| `docs/spec/cm-30s.md` | 30秒CM・ナレーション原稿 |
| `src/minyo-radar-pitch.html` | ピッチ資料（src/ に移動済み） |

## 使い方

- **新しいドキュメント**は、このクラスタリングに従って配置する。
- **クラスタ間を跨ぐ話題**は、両方のドキュメントから相互リンクを張る。
- **議論を始める前**は、まずこのクラスタリングを見て「どのトピックに属するか」を決める。

## 今後の整理案

- `docs/spec/` は「企画・要求・UX/UI」の正本を置く場所にする。
- `docs/adr/` は「技術的・制度的決定」を置く場所にする。
- クラスタごとに `README.md` を置いて、入口を明確にする（任意）。

## 採点

```text
[score]
axes: S1,S6
hypothesis: +1
evidence: docs/docs-clustering.md
trunk: 継続性
risk: クラスタ名や配置は運用してから調整が必要。
```
