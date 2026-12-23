# ADR-009: 民謡データ API を Cloudflare Workers + OpenAPI で構築する

- Status: Proposed
- Date: 2026-12-23
- Scope: 民謡スポット・音源・コレクションデータを提供するバックエンド API

## Context

民謡レーダーは現状、GitHub Pages 上の静的 HTML/JS/GeoJSON で動作している。

しかし、以下のニーズが出てきている。

- スポットデータを動的に更新したい
- ユーザーごとのコレクション（メダル・バッジ）をサーバー側で管理したい
- 近隣スポット検索をサーバー側で効率化したい
- 音源メタデータや権利状態を一元管理したい
- 将来的に認証・投稿・イベント通知を追加したい

これらを満たすため、Cloudflare Workers 上に API を構築する。

## Decision

### 1. Cloudflare Workers を採用する

- 理由
  - エッジで動作し、低レイテンシ
  - GitHub Pages と同じく無料・低コストから始められる
  - KV / R2 / D1 でデータ永続化が可能
  - TypeScript/JavaScript で書ける

### 2. OpenAPI 3.0 で API を設計する

- 仕様ファイル: `docs/03-tech/api-openapi.yaml`
- 型安全性とドキュメント生成を両立
- クライアントコード生成（fetch/axios）が可能

### 3. データフロー

```
[minyou-db repo] --sync--> [Cloudflare R2/KV]
                                  │
                                  ▼
[民謡レーダー app] <--fetch--> [Cloudflare Workers API]
```

### 4. 提供 API（第一フェーズ）

| Method | Path | 説明 |
|---|---|---|
| GET | `/v1/spots` | 全スポット一覧（`?format=geojson` で FeatureCollection） |
| GET | `/v1/spots/{id}` | 単一スポット詳細（知識層・音源・イベント含む） |
| GET | `/v1/spots/{id}/audio` | 音源メタデータ＋ストリーミングURL |
| GET | `/v1/events` | 祭り・イベント情報一覧 |
| GET | `/v1/schema/spot` | JSON Schema（spot.schema.json） |
| GET | `/healthz` | ヘルスチェック |

### 5. New Relic 監視（2026-12-23 追加）

- **目的**: API の可用性・レイテンシ・エラー率を監視
- **実装**: Cloudflare Workers の `New Relic` ブラウザエージェントではなく、**Workers 向け New Relic APM エージェント**（`@newrelic/cloudflare-workers`）を使用
- **理由**: ブラウザエージェントはクライアント側の計測。API のサーバー側パフォーマンスは Workers APM で計測する
- **設定**: `wrangler.toml` の `[vars]` に `NEW_RELIC_LICENSE_KEY` を設定（シークレットは `wrangler secret` で管理）

## Consequences

### Positive

- スポットデータの動的更新が可能になる
- ユーザーコレクションをサーバー側で管理できる
- API の可用性・パフォーマンスを New Relic で監視できる
- OpenAPI で型安全なクライアントが生成できる

### Trade-offs

- Cloudflare Workers の実行時間制限（CPU 30秒/リクエスト）
- KV/R2/D1 の料金体系を理解する必要がある
- New Relic のライセンスキー管理が必要

## Implementation plan

### Phase 1（12/27後）: 基盤構築

- `src/worker/` に Workers プロジェクトを作成
- `wrangler.toml` + `src/worker/index.js`（Hono または素の fetch）
- `/healthz` `/v1/spots` `/v1/spots/{id}` を実装
- New Relic APM エージェントを組み込み

### Phase 2（1月）: データ連携

- `data/*.json`（構造化JSON）を R2/KV に同期するスクリプト
- `minyou-db` リポジトリとのデータ契約を確定

### Phase 3（2月）: 拡張

- `/v1/events` `/v1/spots/{id}/audio` を実装
- ユーザーコレクション API（認証付き）
- New Relic ダッシュボードで SLA 監視

## Related

- ADR-007: データJSONスキーマ（API が返すデータ形式）
- ADR-005: minyou-db リポジトリ分離（データ正本）
- `docs/03-tech/api-openapi.yaml` — API 仕様
- `docs/03-tech/feature-toggle-spec.md` — 機能ブロックON/OFF

## 採点

```text
[score]
axes: S1,S3,S6
hypothesis: +2
evidence: docs/00-adr/ADR-009-cf-workers-api.md, docs/03-tech/api-openapi.yaml
trunk: 継続性・出会い
risk: Workers 実装は12/27後。New Relic ライセンスキーの取得が必要。
```
