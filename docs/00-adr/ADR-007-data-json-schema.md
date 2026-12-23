# ADR-007: 民謡スポットデータを構造化 JSON で管理する

- Status: Proposed
- Date: 2026-12-23
- Scope: `data/*.geojson` を拡張可能な JSON スキーマに移行する

## Context

現状の民謡スポットデータは GeoJSON 形式で管理している。

- `data/minyo-3pref.geojson`
- `data/wakayama-*.geojson`
- `data/pinpoint-bon-odori.geojson`

GeoJSON は地理情報を持つ点・線・面を表現するのに優れているが、
民謡レーダーが必要とする以下の情報を `properties` に押し込むと拡張性に限界がある。

- 歌詞全文と翻訳
- 音源メタデータ（アーティスト、録音年月、権利状態）
- 出典・参考文献
- 地誌・歴史・暮らしの多層解説
- イベント・祭り情報
- 現地検証ログ

## Decision

### 1. 12/27後に `data/*.geojson` を拡張 JSON に移行する

GeoJSON の座標部分は維持しつつ、
`properties` 内を構造化された JSON スキーマで定義する。

### 2. 新しいデータ形式

```json
{
  "version": "1.0",
  "spots": [
    {
      "id": "osaka-kawachi-ondo",
      "song": { "ja": "河内音頭", "en": "Kawachi Ondo" },
      "location": {
        "name": "大阪府羽曳野市・藤井寺市周辺",
        "coordinates": [135.60, 34.56],
        "accuracy": "area",
        "radius_m": 500
      },
      "category": "盆踊り唄",
      "tags": ["盆踊り", "古市古墳群"],
      "knowledge": {
        "geography": "古市古墳群周辺の地誌",
        "song": "河内音頭の歌詞と由来",
        "life": "昔の暮らしと盆踊り",
        "source": "出典・参考文献",
        "memory": "土地の記憶"
      },
      "audio": {
        "sources": [
          {
            "url": "https://example.com/kawachi-ondo.mp3",
            "title": "河内音頭（公式アーカイブ）",
            "artist": "...",
            "license": "...",
            "rights_status": "rights-cleared"
          }
        ],
        "fallback_text": "権利確認中のため外部リンクをご案内します"
      },
      "events": [
        { "name": "古市盆踊り大会", "month": 8, "url": "..." }
      ],
      "verification_logs": [
        { "date": "2026-12-27", "gps_offset_m": 12, "memo": "..." }
      ]
    }
  ]
}
```

### 3. JSON Schema で型を定義する

`data/schema/spot.schema.json` に JSON Schema を置き、
データの検証を行う。

主要な型：

- `Spot`
- `LocalizedString`（`{ "ja": "...", "en": "..." }`）
- `Location`
- `KnowledgeLayer`
- `AudioSource`
- `Event`
- `VerificationLog`

## Reasoning

### なぜ GeoJSON から移行するか

1. **プロパティの型安全性**
   - GeoJSON は `properties` が自由なオブジェクト。
   - JSON Schema で検証すれば、必須フィールド・型を保証できる。
2. **多言語対応**
   - `{ "ja": "...", "en": "..." }` の構造が自然。
3. **音源権利管理**
   - `audio.sources[].rights_status` で「確認済み」「未確認」「外部リンク」の
     状態を明示。
4. **minyou-db 連携**
   - ADR-005 で検討した `minyou-db` リポジトリとの連携に適している。

### なぜ GeoJSON を完全に廃止しないか

- 多くの地図ライブラリ（Leaflet, Mapbox, deck.gl）が GeoJSON をネイティブで扱う。
- ビルド時に構造化 JSON から GeoJSON を生成できる。
- 座標データの互換性を保つ。

## Consequences

### Positive

- データ構造が明確
- 型安全性向上
- 多言語・音源権利・イベント情報を自然に追加可能
- minyou-db との連携が容易

### Trade-offs

- 既存 GeoJSON からの移行コスト
- ビルドステップで GeoJSON 生成が必要
- スキーマ変更時の互換性管理

## Implementation plan

### Phase 1（12/27後）: スキーマ設計

- `data/schema/spot.schema.json` を作成
- `data/pinpoint-bon-odori.json` をサンプルとして作成

### Phase 2（1月）: 変換スクリプト

- `scripts/geojson-to-json.js`: GeoJSON → 構造化 JSON
- `scripts/json-to-geojson.js`: 構造化 JSON → GeoJSON

### Phase 3（2月）: 移行

- `data/minyo-3pref.geojson` を構造化 JSON に変換
- `src/pwa/app.html` を新 JSON 形式で読み込むように変更

### Phase 4（3月）: 検証

- GitHub Actions で JSON Schema 検証
- PR時にデータの正当性を自動チェック

## Example

### GeoJSON

```json
{
  "type": "Feature",
  "geometry": { "type": "Point", "coordinates": [135.60, 34.56] },
  "properties": {
    "id": "osaka-kawachi-ondo",
    "song": "河内音頭",
    "place": "大阪府羽曳野市・藤井寺市周辺"
  }
}
```

### 構造化 JSON

```json
{
  "id": "osaka-kawachi-ondo",
  "song": { "ja": "河内音頭", "en": "Kawachi Ondo" },
  "location": {
    "name": "大阪府羽曳野市・藤井寺市周辺",
    "coordinates": [135.60, 34.56]
  }
}
```

## Acceptance criteria

- [ ] `data/schema/spot.schema.json` が作成される
- [ ] サンプル JSON `data/pinpoint-bon-odori.json` が作成される
- [ ] 変換スクリプトが動作する
- [ ] GitHub Actions で JSON Schema 検証が動作する
- [ ] `src/pwa/app.html` が新 JSON 形式で読み込める

## Revisit when

- minyou-db リポジトリが作成されたとき
- 多言語対応を本格化するとき
- 音源権利管理を自動化するとき

## Related

- ADR-005: minyou-db リポジトリ分離
- ADR-006: CSS・SVG・JS のコンポーネント化
- `docs/04-data/pinpoint-experience.md`
- `data/pinpoint-bon-odori.geojson`

## 採点

```text
[score]
axes: S1,S6
hypothesis: +2
evidence: docs/00-adr/ADR-007-data-json-schema.md
trunk: 継続性・出典
risk: ADRのみ。12/27前は実装しない。既存GeoJSONとの互換性維持が課題。
```
