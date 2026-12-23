# ADR-005: 各地点のフル情報を `minyou-db` リポジトリに分離する

- Status: Proposed
- Date: 2026-12-23
- Scope: 民謡スポットの詳細データ（地誌・歌詞・由来・暮らし・出典・音源・イベント）の管理場所

## Context

民謡レーダーは当初、GeoJSONファイルにスポット情報を埋め込んで運用していた。

- `data/minyo-3pref.geojson`（大阪・奈良・和歌山 65件）
- `data/wakayama-*.geojson`（POC/MVP/MAX）
- `data/pinpoint-bon-odori.geojson`（全国盆踊り 6曲）

しかし、今後以下の情報を追加していくと、GeoJSONの `properties` では限界が出る。

- 歌詞全文と翻訳（子供向け/一般/シニア/インバウンド）
- 地誌・歴史・暮らしの詳細な解説
- 音源メタデータ（アーティスト、録音年月、権利状態、ライセンス）
- 出典・参考文献リスト
- 祭り・イベント情報（開催日時、場所、公式URL）
- 現地検証ログ（GPSオフセット、写真、動画、証言）
- 地域コミュニティからの寄稿・修正履歴

これらは「アプリの見せ方」とは別に、「民謡・土地の知識ベース」として独立した
価値を持つ。

## Decision

### 1. `minyou-db` リポジトリを新設する

- 用途：各地点のフル情報を正本として管理
- 形式：JSON / YAML / GeoJSON の組み合わせ
- 責務：データの正確性、出典、権利状態、翻訳、履歴

### 2. `minyo-radar` は表示ロジック・UI・PWAを担当する

- `minyo-radar` から `minyou-db` のデータを参照・キャッシュする
- 表示に必要な最小限のフィールド（id, song, place, coordinates, radius_m）を
  ローカルに持つか、ビルド時に取り込む

### 3. 分離の境界

| 項目 | `minyou-db` | `minyo-radar` |
|---|---|---|
| スポット基本情報（id, name, coords） | 正本 | キャッシュ/参照 |
| 歌詞・解説・出典 | 正本 | 表示のみ |
| 音源メタデータ・権利状態 | 正本 | 再生/リンク制御 |
| イベント情報 | 正本 | 表示/通知 |
| レーダーSVG/UIレイアウト | 不要 | 正本 |
| 状態機械・距離計算 | 不要 | 正本 |
| PWA/SW/マニフェスト | 不要 | 正本 |

## Reasoning

### なぜ分離するか

1. **関心の分離（Separation of Concerns）**
   - UI/UXの変更とデータの変更が独立する。
2. **複数クライアントでの再利用**
   - レーダーアプリ以外にも、Webサイト、研究用途、API、CMS、教育コンテンツで使える。
3. **出典・権利管理の一元化**
   - 音源権利や出典は、データ側で厳密に管理すべき。
   - 問題があった場合、`minyou-db` 側で修正すればすべてのクライアントに反映される。
4. **コミュニティ寄稿を受けやすくする**
   - データリポジトリは非エンジニア（地域の方、研究者）も貢献しやすい構造にできる。
5. **肥大化したGeoJSONを避ける**
   - GeoJSONは地理情報を持つが、長文解説や翻訳を含めると扱いにくくなる。

### なぜ今すぐ分離しないか

- 12/27 UDC提出まで時間がない。
- 当面は `minyo-radar/data/*.geojson` に仮データを置き、12/27後に移行する。

## Consequences

### Positive

- データとUIのライフサイクルが分離
- 出典・権利の追跡が容易
- 複数プロダクトでデータを共有可能
- GeoJSONファイルの肥大化を防げる

### Trade-offs

- レポ間の同期コスト
- オフライン対応のためのキャッシュ戦略が必要
- ビルド/デプロイフローが複雑化
- `minyo-radar` 単独で動かなくなる（データが別リポに必要）

## Implementation plan

### Phase 1（12/27後）: スキーマ設計

`minyou-db` に以下のスキーマを定義。

- `Spot`: 基本情報 + 座標 + 半径
- `Song`: 歌名、別名、歌詞（多言語）、解説
- `KnowledgeLayer`: 地誌 / 歌 / 暮らし / 出典 / 記憶
- `AudioSource`: URL, artist, license, rights_status, memo
- `Event`: 祭り名、開催日、場所、公式URL
- `VerificationLog`: 現地検証日、GPSオフセット、証言、写真
- `Translation`: 言語コード、対象フィールド、翻訳文

### Phase 2（1月）: データ移行

- `data/pinpoint-bon-odori.geojson` のフル情報を `minyou-db/spots/pinpoint-bon-odori/` へ移行
- `data/minyo-3pref.geojson` のフル情報を `minyou-db/spots/kansai-3pref/` へ移行
- `minyo-radar` 側には `id`, `song`, `place`, `coordinates`, `radius_m` のみ残す

### Phase 3（2月）: 連携実装

- ビルド時または実行時に `minyou-db` からJSONを取得
- キャッシュ戦略を決定（Service Worker precache / オンデマンド fetch）
- `minyo-radar` の `src/www/index.html` が `minyou-db` のデータを参照する

## Data flow

```
[地域の方・研究者] --PR--> [minyou-db] --release--> [minyo-radar build/fetch]
                                                           |
                                                           v
                                                 [src/www/index.html]
                                                           |
                                                           v
                                                 [User device / PWA cache]
```

## Acceptance criteria

- [ ] `minyou-db` リポジトリが作成される
- [ ] 少なくとも1スポットのフル情報が `minyou-db` で管理される
- [ ] `minyo-radar` が `minyou-db` のデータを表示できる
- [ ] オフライン時に最低限の情報が表示される
- [ ] 出典・権利状態が `minyou-db` 側で追跡できる

## Revisit when

- スポット数が100件を超えたとき
- 歌詞・解説・翻訳を追加し始めたとき
- 音源権利の管理が複雑になったとき
- 他のプロダクト/研究用途で民謡データが必要になったとき

## Related

- ADR-004: TypeScript フレームワーク選定
- `docs/04-data/pinpoint-experience.md`
- `data/pinpoint-bon-odori.geojson`
- `docs/03-tech/feature-toggle-spec.md`

## 採点

```text
[score]
axes: S1,S6
hypothesis: +3
evidence: docs/00-adr/ADR-005-minyou-db-repository.md
trunk: 継続性・出典
risk: 別リポ運用の同期コスト。12/27前は実装せずADRのみ。
```
