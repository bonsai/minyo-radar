# 関連repo（疎結合連携）

この repo は民謡まわりの4+1 repo のひとつです。コードは import し合わず、共有するのは契約（キーと参照形式）とリンクだけです。登録簿と共有契約の正本は bonsai/neo-minyo-land の `docs/repo-map.json`。

| repo | 役割 |
|---|---|
| bonsai/neo-minyo-land | ハブ ― 全体の台帳・登録簿 |
| bonsai/kaidou-minyou | 場所 ― 街道・スポットのデータ正本 |
| bonsai/minyo-radar | アプリ ― 民謡レーダー本体（この repo、2026-12-01 に kaidou-minyou から分離） |
| bonsai/zenkoku-seiha | 曲と動き ― プレイリスト・音源・ボーンデータ |
| bonsai/min-yoh-abc | 出版 ― ZINE MIN'YO ABC monorepo |

- スポット参照の例：`kaidou-minyou:data/wakayama.json`
- ボーンデータの正本：`zenkoku-seiha:bone/<曲スラッグ>/poses.json`
