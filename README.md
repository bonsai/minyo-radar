# 民謡レーダー (minyo-radar)【公式】

位置情報をもとに、近くの民謡スポットをレーダー表示で探すアプリ「民謡レーダー」の repo です。
地図リストは見せず、近づくとスポットがレーダーの輪の中に映ってきます。

**この repo が民謡レーダーの公式（正本）です。** オープン民謡プロジェクト（ハブ＝bonsai/openMinyo）の配下にあります。

- **公式ページ（GitHub Pages）**: https://bonsai.github.io/minyo-radar/
- **メイン＝レーダーアプリ**: [app.html](https://bonsai.github.io/minyo-radar/app.html)（レーダー表示のアプリ）
- **動画**: 公式ページに組み込み済み ― 民謡レーダー15秒ナレーション（`src/cm/radar-narration-15s.mp4`）、スカウター紹介動画30秒（`src/cm/scouter-promo-30s.mp4`）

## コンセプト（2026-12-03 本人定義）

民謡レーダーは**全国展開**のアプリで、オープン民謡プロジェクト（ハブ＝bonsai/openMinyo）の配下にあります。やることは4つ：

1. **盆踊りにたどり着く** ― ナビで現地へ案内する
2. **踊りを記録する** ― ボーンデータ化と UGC で踊りをデータに残す
3. **踊りを復活させる** ― 記録したデータから踊りを再構成する
4. **踊りを流通させる** ― データとして広く配る

手段は **3Dアバター**（VRM 等のアバターに踊らせる）。

UI について：民謡レーダーのメインはレーダー表示のアプリとする（2026-12-03 本人確定）。

## kaidou-minyou からの分離（2026-12-01）

もとは bonsai/kaidou-minyou に同居していましたが、役割を分けて管理するため分離しました。

- **この repo（minyo-radar）**：レーダーアプリ本体（`src/`：`app.html`/`index.html`/`scouter.html`/`cm.html`/`demo.html`＋`css/`）、PWA（`manifest.webmanifest`/`sw.js`）、APK化（`src/android`、GitHub Actions）、UX/UI設計（`docs/spec/`）、データ（`data/`）
- **スカウター（音のみナビ）（src/scouter.html）**：レーダー本体とは混ぜない独立ページ。全36スポットをレーダー＋近い順リストで表示し、「音のみナビ」（距離でピング間隔・音程が変わり、方角をステレオパンで示す）モードを持つ。もとは bonsai/kaidou-minyou 側のモックとして作られたものを 2026-12-03 に移植した。スポットデータはこのページ内に埋め込み（bonsai/kaidou-minyou＝街道民謡のデータのスナップショット）。
  - **音のみナビの設計意図**：目的は2つ。①サブちゃんが迷子になったとき、画面を見られない状況でも音声のみで辿って助けられること。②歩きながら、その土地の観光情報（スポット）を音で拾う仕組みでもあること。この着想は奈良の杉下さんとの話に由来する（要点を外さない指摘だった、という本人の評価）。
- **街道民謡（bonsai/kaidou-minyou）**：場所・スポットデータのプロジェクト（データの正本。data/*.json、ルート、ネットワーク）

## 呼称の峻別

混同を避けるため、呼称を次のとおり使い分ける。

- **街道民謡（bonsai/kaidou-minyou）**＝場所・スポットデータのプロジェクト（データの正本）
- **民謡レーダー（bonsai/minyo-radar）**＝レーダーアプリ本体（公式）。メインはレーダー表示のアプリ（`src/app.html`、ルート`app.html`は互換リダイレクト）。
- **スカウター（音のみナビ）**＝minyo-radar 内の独立ページ（src/scouter.html）。レーダー本体とは混ぜない。

## 疎結合の契約

- スポットデータは複製しません。この repo のアプリは、kaidou-minyou の `data/*.json`（GitHub Pages 公開URL）を参照します。
- 連携の登録簿と共有契約の正本は、全体のハブである bonsai/openMinyo の `docs/registry/repo-map.json` です（2026-12-01 に bonsai/neo-minyo-land から移転）。街道民謡・民謡レーダー・全国制覇・サイケ民謡などはすべてオープン民謡の配下です。
- 都道府県キーは JIS 都道府県コード、相互参照は `<repo名>:<IDまたはパス>` 形式です。

## ドキュメント構成（2026-12-22 統合）

資料は `docs/` に一本化した（旧 `doc/` は廃止）。

- `docs/adr/` — ADR-001 PWA/APK／ADR-002 ガイド体験／ADR-003 XR 実装／ADR-004 TSフレームワーク／ADR-005 minyou-db（設計決定の正本）
- `docs/spec/CONCEPT.md` — 企画（2026-11-25）／`docs/spec/MRD.md` — 市場要求／`docs/spec/PRD.md` — 製品要求／`docs/spec/TODO.md` — 作業計画
- `docs/radar-variants.md` — src/app.html / src/scouter.html / src/demo.html の3variant整理
- `docs/src-radar-memo.md` — src/ 内 radar HTML それぞれのいいところメモ
- `docs/docs-clustering.md` — docs/ ドキュメントのクラスタリング
- `docs/radar-architecture-ideas.md` — 分離理由とCSS/ブロック/プラグイン化のアーキテクチャ案
- `docs/learning-ux-organization.md` — UI/UX 整理：学習体験としての評価と spec↔実装差分表
- `docs/feature-toggle-spec.md` — 機能ブロックON/OFF仕様（ナラティブ/UI/UX中心・強み弱み明記）
- `docs/verification-log-20261223.md` — 提出前静的検証結果（21/21 PASS）
- `scripts/verify-static.js` — 静的整合性検証スクリプト（`node scripts/verify-static.js`）
- `data/network-analysis.md` / `docs/cross-influence.md` / `docs/spot-competition.md` — スポット分析
- `docs/spec/cm-30s.md` — CM 脚本／`docs/minyo-radar-pitch.html` — ピッチページ／`docs/*.svg` — 図版
- `docs/spec/` — UX/UI 設計（`ux.yaml` / `ui.yaml`）。README が役割を明記しているので残す
- `cm/` — ナレーション・動画（GitHub Pages の公式ページから参照）

ミンヨウレーダー全体の位置づけ（歌を掘る／祭で踊るの接続インタフェース）は openMinyo [#103](https://github.com/bonsai/openMinyo/issues/103) が正本。

## 関連 repo

- 街道・スポットデータ: https://github.com/bonsai/kaidou-minyou
- ハブ（全体の傘・登録簿）: https://github.com/bonsai/openMinyo
- 曲と動き（全国制覇・ボーンデータ）: https://github.com/bonsai/zenkoku-seiha
- 出版（ZINE MIN'YO ABC）: https://github.com/bonsai/min-yoh-abc
