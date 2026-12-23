# ADR-008: SNS基盤の選定（OpenPNE4 / Django / TypeScript）

- Status: Proposed
- Date: 2026-12-23
- Scope: neo-minyo-land（ゲーム＋SNS）および minyou-projects 配下のコミュニティ機能のバックエンド選定

## Context

neo-minyo-land を「ゲーム＋SNS」に方向転換する方針が決まった（2026-12-23）。
SNS機能には以下の要件がある。

1. **ActivityPub / Fediverse 対応** — 分散SNSとして他のfediverseと接続できることが望ましい
2. **日本語UI・コミュニティ運用** — 地域の担い手・保存会・学習者が使える敷居の低さ
3. **既存資産との親和性** — minyo-radar / minyo-quest / minyo-sugoroku / minyo-db とのデータ連携
4. **運用コスト** — 個人〜小規模チームで維持できること
5. **ゲーム連携** — ゲーム内の実績・メダル・チェックインをSNSの投稿・プロフィールに反映できること

候補：

- **OpenPNE4** — 日本発のSNSエンジン。コミュニティ機能が充実しているが、ActivityPub非対応・レガシーな技術スタック
- **Django** — 汎用Webフレームワーク。ActivityPub実装は自前または既存ライブラリ（django-activitypub等）頼み。日本語コミュニティの知見は豊富
- **TypeScript（Fedify等）** — ActivityPubサーバーフレームワーク。フロントエンドと型を共有できるが、エコシステムが若い

## Decision

### 採用：TypeScript + Fedify（ActivityPub）を第一候補とする

**理由：**

1. **Fediverse接続** — FedifyはActivityPubサーバーフレームワークとして成熟しており、Mastodon等との連携が標準で可能。分散SNSとしての拡張性が最も高い
2. **フロントエンド統一** — minyo-radar / minyo-quest 等が既にTypeScript/Vanilla JSで構成されており、型定義・APIクライアントを共有できる
3. **軽量運用** — Node.js/Bun/Denoで動作し、Djangoのような重いフルスタックではない。個人運用に適する
4. **ゲーム連携** — ゲームの実績データをActivityPubのActivity/Actorとして自然に表現できる

### 代替案：Django（ActivityPub非対応の独自SNS）

- **利点**: 日本語コミュニティ運用の知見が豊富、管理画面が充実、プラグインエコシステムが成熟
- **欠点**: ActivityPub非対応のため、fediverseとの相互運用ができない。将来的にfediverse接続が必要になった場合、別途プロキシ/ブリッジが必要

### 不採用：OpenPNE4

- **理由**: レガシーな技術スタック（PHP）、ActivityPub非対応、カスタマイズ性が低い。新規プロジェクトには不向き

## Consequences

### Positive

- Fediverseとの相互運用が可能になり、既存のfediverseコミュニティ（Mastodon等）にリーチできる
- TypeScriptでフロントエンド・バックエンド・APIクライアントを統一できる
- 軽量なため、個人〜小規模チームでの運用が現実的

### Trade-offs

- Fedifyのエコシステムは若く、ドキュメント・事例が限られる
- 日本語コミュニティ運用のノウハウはDjango/OpenPNE4に比べて少ない
- ActivityPubの複雑さ（署名・配送・冪等性）を自前で扱う必要がある

### 実装方針（案）

1. **Phase 1（12/27後）**: Fedifyで最小限のActivityPubサーバーを立て、actor（ユーザー/団体）の作成・フォロー・投稿を実装
2. **Phase 2（1月）**: ゲーム実績（メダル・チェックイン・ランキング）をActivityとして投稿する連携を実装
3. **Phase 3（2月）**: UIを整備し、地域コミュニティ（保存会・自治体・学習者）が参加できる導線を作る

## Related

- ADR-002: GUIDE体験・バケ狸ペルソナ（SNSのガイド役として応用可能）
- ADR-004: TypeScriptフレームワーク選定（フロントエンド側の技術選定）
- ADR-007: データJSONスキーマ（SNSの投稿・プロフィール・実績データのスキーマ設計に応用）
- `docs/02-ux-experience/bake-tanuki-persona.md` — SNS上のガイドキャラとしてのバケ狸
- `docs/00-adr/ADR-005-minyou-db-repository.md` — 共通データ基盤との連携

## 採点

```text
[score]
axes: S1,S3,S6
hypothesis: +2
evidence: docs/00-adr/ADR-008-sns-platform.md（本書）
trunk: 継続性・出会い
risk: Fedifyの成熟度は要検証。12/27前は実装しない。
```
