# 関連repo（疎結合連携）

この repo は民謡まわりの repo 群のひとつです。コードは import し合わず、共有するのは契約（キーと参照形式）とリンクだけです。登録簿と共有契約の正本は、全体のハブである bonsai/minyou-projects の `docs/registry/repo-map.json`（2026-12-01 に bonsai/neo-minyo-land から移転）。

| repo | 役割 |
|---|---|
| bonsai/minyou-projects | ハブ ― 全体の傘・登録簿と共有契約の正本 |
| bonsai/neo-minyo-land | デプロイ特化 ― ツールと公開物の実働置き場 |
| bonsai/kaidou-minyou | 場所 ― 街道・スポットのデータ正本 |
| bonsai/minyo-radar | アプリ ― 民謡レーダー本体（公式。この repo、2026-12-01にkaidou-minyouから分離） |
| bonsai/zenkoku-seiha | 曲と動き ― プレイリスト・音源・ボーンデータ |
| bonsai/min-yoh-abc | 出版 ― ZINE MIN'YO ABC monorepo |

- スポット参照の例：`kaidou-minyou:data/wakayama.json`
- ボーンデータの正本：`zenkoku-seiha:bone/<曲スラッグ>/poses.json`
- 共有契約の正本：`docs/registry/repo-map.json`