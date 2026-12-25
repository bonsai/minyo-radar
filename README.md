# 民謡レーダー (minyo-radar)【公式】

位置情報をもとに、近くの民謡スポットをレーダー表示で探すアプリ「民謡レーダー」の repo です。
地図リストは見せず、近づくとスポットがレーダーの輪の中に映ってきます。

**この repo が民謡レーダーの公式（正本）です。** オープン民謡プロジェクト（ハブ＝bonsai/openMinyo）の配下にあります。

- **公式ページ（GitHub Pages）**: https://bonsai.github.io/minyo-radar/
- **メイン＝レーダーアプリ**: [app.html](https://bonsai.github.io/minyo-radar/src/pwa/app.html)（レーダー表示のアプリ）
- **動画**: 公式ページに組み込み済み ― 民謡レーダー15秒ナレーション（`src/pwa/cm/radar-narration-15s.mp4`）、スカウター紹介動画30秒（`src/pwa/cm/scouter-promo-30s.mp4`）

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

- **この repo（minyo-radar）**：レーダーアプリ本体（`src/pwa/`：`app.html`/`index.html`/`scouter.html`/`cm.html`/`demo.html`/`pinpoint.html`＋`css/`）、PWA（`manifest.webmanifest`/`sw.js`）、APK化（`src/pwa/android`、GitHub Actions）、UX/UI設計（`docs/`）、データ（`src/pwa/data/`）
- **スカウター（音のみナビ）（src/pwa/scouter.html）**：全36スポットをレーダー＋近い順リストで表示し、「音のみナビ」（距離でピング間隔・音程が変わり、方角をステレオパンで示す）モードを持つ。もとは bonsai/kaidou-minyou 側のモックとして作られたものを 2026-12-03 に移植した。スポットデータは `src/pwa/data/scouter-nearby.json`（36件＋近隣リスト：直線50km以内・近い順・最大5件）から読み込み、取得失敗時のみ最小フォールバックで動く。`app.html` のボトムタブ「スカウター」はこのページを iframe（`scouter.html?embed=1`）で埋め込み、初回表示時に遅延読み込みする。`app.html?data=scouter-nearby` で同じ36件をレーダー本体にも表示できる。
  - **音のみナビの設計意図**：目的は2つ。①サブちゃんが迷子になったとき、画面を見られない状況でも音声のみで辿って助けられること。②歩きながら、その土地の観光情報（スポット）を音で拾う仕組みでもあること。この着想は奈良の杉下さんとの話に由来する（要点を外さない指摘だった、という本人の評価）。
- **街道民謡（bonsai/kaidou-minyou）**：場所・スポットデータのプロジェクト（データの正本。data/*.json、ルート、ネットワーク）

## 呼称の峻別

混同を避けるため、呼称を次のとおり使い分ける。

- **街道民謡（bonsai/kaidou-minyou）**＝場所・スポットデータのプロジェクト（データの正本）
- **4ツール統合（和歌山版）**: ①レーダー（`src/pwa/app.html`＋quest7和歌山版）②マップ（field-walk index＋`minyo-map`）③ナビ（`bonsai/minyo-navi`）④XR（`src/pwa/field-recorder-xr.html`）
- **民謡レーダー（bonsai/minyo-radar）**＝レーダーアプリ本体（公式）。メインはレーダー表示のアプリ（`src/pwa/app.html`、ルート`app.html`は互換リダイレクト）。
- **スカウター（音のみナビ）**＝minyo-radar 内のページ（src/pwa/scouter.html）。本体ロジックは混ぜず、`app.html` からはタブ内 iframe と `data/scouter-nearby.json` の共有だけでつなぐ。

## 疎結合の契約

- スポットデータは複製しません。この repo のアプリは、kaidou-minyou の `data/*.json`（GitHub Pages 公開URL）を参照します。
- 連携の登録簿と共有契約の正本は、全体のハブである bonsai/openMinyo の `docs/registry/repo-map.json` です（2026-12-01 に bonsai/neo-minyo-land から移転）。街道民謡・民謡レーダー・全国制覇・サイケ民謡などはすべてオープン民謡の配下です。
- 都道府県キーは JIS 都道府県コード、相互参照は `<repo名>:<IDまたはパス>` 形式です。

## ドキュメント構成（2026-12-23 クラスタ再配置）

資料は `docs/` に一本化し、関心トピックごとの番号付きクラスタに再配置した（旧 `doc/`・`docs/spec/` は廃止）。
正本は `docs/docs-clustering.md`。

- `docs/00-adr/` — ADR-001〜007（設計決定の正本。ADR-006 コンポーネント化／ADR-007 データJSONスキーマは Proposed）
- `docs/01-strategy/` — 戦略・企画：`CONCEPT.md`（幹）／`MRD.md`／`PRD.md`／`cross-influence.md`／`spot-competition.md`
- `docs/02-ux-experience/` — UI/UX・体験設計：`ux.yaml`／`ui.yaml`／`learning-ux-organization.md`／`experiential-navigation.md`／`src-radar-memo.md`／`radar-variants.md`
- `docs/03-tech/` — 技術基盤：`radar-architecture-ideas.md`／`feature-toggle-spec.md`／`api-openapi.yaml`（Workers API仕様・ADR は `docs/00-adr/`）
- `docs/04-data/` — データ・スポット：`pinpoint-experience.md`／`feat-delivery.md`／`badge-spec.md`
- `docs/05-rights/` — 法務・権利：`audio-rights-memo.md`
- `docs/06-ops/` — 運用・検証：`TODO.md`／`test-sheet.md`／`field-verification-checklist.md`／`verification-log-20261223.md`／`commit-scoreboard.md`
- `docs/07-promotion/` — 販促・発表：`cm-30s.md`（CM脚本。ピッチページは `src/pwa/minyo-radar-pitch.html`）
- `docs/docs-clustering.md` — クラスタ定義の正本／`docs/issues.yaml` — 整理イシュー定義
- `scripts/verify-static.js` — 静的整合性検証スクリプト（`node scripts/verify-static.js`）
- `data/network-analysis.md` — スポット分析
- `cm/` — ナレーション・動画（GitHub Pages の公式ページから参照）

ミンヨウレーダー全体の位置づけ（歌を掘る／祭で踊るの接続インタフェース）は openMinyo [#103](https://github.com/bonsai/openMinyo/issues/103) が正本。

## 関連 repo

- 街道・スポットデータ: https://github.com/bonsai/kaidou-minyou
- ハブ（全体の傘・登録簿）: https://github.com/bonsai/openMinyo
- 曲と動き（全国制覇・ボーンデータ）: https://github.com/bonsai/zenkoku-seiha
- 出版（ZINE MIN'YO ABC）: https://github.com/bonsai/min-yoh-abc
