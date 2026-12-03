# 民謡レーダー (minyo-radar)【公式】

位置情報をもとに、近くの民謡スポットをレーダー表示で探すアプリ「民謡レーダー」の repo です。
地図リストは見せず、近づくとスポットがレーダーの輪の中に映ってきます。

**この repo が民謡レーダーの公式（正本）です。** オープン民謡プロジェクト（ハブ＝bonsai/open-minyo）の配下にあります。

- **公式ページ（GitHub Pages）**: https://bonsai.github.io/minyo-radar/
- **メイン＝レーダーアプリ**: [app.html](https://bonsai.github.io/minyo-radar/app.html)（レーダー表示のアプリ）
- **動画**: 公式ページに組み込み済み ― 民謡レーダー15秒ナレーション（`cm/radar-narration-15s.mp4`）、スカウター紹介動画30秒（`cm/scouter-promo-30s.mp4`）

## 音声とレーダーの完全分離（2026-12-03 本人確定・差し替え）

民謡レーダー（レーダー表示）と音声ナビ（ボイスナビ）は、**repo ごと完全に分離**します。音声UIはこの repo には混ぜません。

- **レーダー表示** ＝ この repo（bonsai/minyo-radar）が公式。メインはレーダーアプリ（app.html）。
- **音声ナビ「迷っていいとも！」** ＝ bonsai/kaidou-minyou の voice-navi.html（街道民謡・当面は奈良のみ）。ピング誘導・GPS inform・読み上げ・音声コマンドはすべてそちら側。

## コンセプト（2026-12-03 本人定義）

民謡レーダーは**全国展開**のアプリで、オープン民謡プロジェクト（ハブ＝bonsai/open-minyo）の配下にあります。やることは4つ：

1. **盆踊りにたどり着く** ― ナビで現地へ案内する
2. **踊りを記録する** ― ボーンデータ化と UGC で踊りをデータに残す
3. **踊りを復活させる** ― 記録したデータから踊りを再構成する
4. **踊りを流通させる** ― データとして広く配る

手段は **3Dアバター**（VRM 等のアバターに踊らせる）。

UI について：当初は「全国版レーダーにも音声UIを適用する」案だったが、2026-12-03 の差し替えで **「音声とレーダーの完全分離（repo ごと）」に確定**した。民謡レーダーのメインはレーダー表示のアプリとし、音声UI（ボイスナビ）は bonsai/kaidou-minyou の「迷っていいとも！」側に分離する（上記「音声とレーダーの完全分離」参照）。

## kaidou-minyou からの分離（2026-12-01）

もとは bonsai/kaidou-minyou に同居していましたが、役割を分けて管理するため分離しました。

- **この repo（minyo-radar）**：レーダーアプリ本体（src/www）、Web版（app.html）、APK化（src/android、GitHub Actions）、UX/UI設計（spec/）、CM・ピッチ資料
- **スカウター（音のみナビ）（scouter.html）**：レーダー本体とは混ぜない独立ページ。全36スポットをレーダー＋近い順リストで表示し、「音のみナビ」（距離でピング間隔・音程が変わり、方角をステレオパンで示す）モードを持つ。もとは bonsai/kaidou-minyou 側のモックとして作られたものを 2026-12-03 に移植した。スポットデータはこのページ内に埋め込み（bonsai/kaidou-minyou＝街道民謡のデータのスナップショット）。
  - **【2026-12-03 統合】**：同日の方針転換により、スカウターは **bonsai/kaidou-minyou（街道民謡）の「音声ナビ」（voice-navi.html）として統合**された（奈良の民謡データを主対象に、曲名の音声合成案内を追加）。この scouter.html は残置するが、今後の正本は kaidou-minyou 側の voice-navi.html。
  - **音のみナビの設計意図**：目的は2つ。①サブちゃんが迷子になったとき、画面を見られない状況でも音声のみで辿って助けられること。②歩きながら、その土地の観光情報（スポット）を音で拾う仕組みでもあること。この着想は奈良の杉下さんとの話に由来する（要点を外さない指摘だった、という本人の評価）。
- **街道民謡（bonsai/kaidou-minyou）**：場所・スポットデータのプロジェクト（データの正本。data/*.json、ルート、ネットワーク）

## 呼称の峻別

混同を避けるため、呼称を次のとおり使い分ける。

- **街道民謡（bonsai/kaidou-minyou）**＝場所・スポットデータのプロジェクト（データの正本）
- **民謡レーダー（bonsai/minyo-radar）**＝レーダーアプリ本体（公式）。メインはレーダー表示のアプリ（app.html）。音声UIは含まない。
- **スカウター（音のみナビ）**＝もとは minyo-radar 内の独立ページ（scouter.html）だったが、2026-12-03 の方針転換で **街道民謡（kaidou-minyou）の「音声ナビ」**として統合された（正本は kaidou-minyou:voice-navi.html）。scouter.html は残置。

## 疎結合の契約

- スポットデータは複製しません。この repo のアプリは、kaidou-minyou の `data/*.json`（GitHub Pages 公開URL）を参照します。
- 連携の登録簿と共有契約の正本は、全体のハブである bonsai/open-minyo の `docs/repo-map.json` です（2026-12-01 に bonsai/neo-minyo-land から移転）。街道民謡・民謡レーダー・全国制覇・サイケ民謡などはすべてオープン民謡の配下です。
- 都道府県キーは JIS 都道府県コード、相互参照は `<repo名>:<IDまたはパス>` 形式です。

## 関連 repo

- 街道・スポットデータ: https://github.com/bonsai/kaidou-minyou
- ハブ（全体の傘・登録簿）: https://github.com/bonsai/open-minyo
- 曲と動き（全国制覇・ボーンデータ）: https://github.com/bonsai/zenkoku-seiha
- 出版（ZINE MIN'YO ABC）: https://github.com/bonsai/min-yoh-abc
