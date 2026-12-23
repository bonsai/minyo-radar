# Commit Scoreboard（行動経済学×ゲーム理論）

目的: commit を「採点シミュレーション上の加点単位」として競争させ、証拠のある変更だけを残す。  
ルール: AGENTS.md の `COMMIT SCORING` に従う。`[score] axes=... hypothesis=+1|+2|+3 evidence=... trunk=... risk=...`

## トーナメント基準

- **支配戦略**: 期待加点が高く、vetoリスクが低く、evidenceが実物の commit が勝つ。
- **損失回避（veto）**: 権利未確認音源公開 / 幹(現地性・出会い・遡及)崩壊 / デモURL崩壊 / 12/27前凍結違反は即失格。
- **現状バイアス対策**: 「今ある表示」を守る理由ではなく、計測（4kmペア等）で判断。
- **コミットメント装置**: 着手前に score 仮宣言、完了後に evidence を確定。
- **シグナリング**: evidence URL/ファイル/テストがある commit のみ価値を主張できる。

## 採点軸（100点・内部シミュレーション）

| 軸 | 配点 | 判定 |
|---|---:|---|
| S1 幹・課題の明確さ | 15 | 幹(現地で出会い、歌から土地の記憶へ遡る)に接続するか |
| S2 データ・根拠 | 15 | 座標/距離/出典/件数が検証可能か |
| S3 実装・動作デモ | 20 | URL/手順で動作確認できるか |
| S4 現地性・検証 | 15 | 現地/実機証拠があるか |
| S5 体験・新規性 | 15 | リスト消費でない出会いを強めるか |
| S6 継続性・公開性・連携 | 20 | 公開・再現・権利配慮・引き継ぎ可能か |

## 2026-12-23 ローカルトーナメント（origin/main..main）

| commit | score宣言 | axes | 判定 | evidence | リスク |
|---|---|---|---|---|---|
| `4bfca72` feat(app): `?data=wakayama-max` alias + test-sheet更新 | 暗黙(本来必須) | S2,S3,S6 | **採用候補** (+1) | `src/pwa/app.html` DATASETSに `wakayama-max` 追加、`docs/06-ops/test-sheet.md` URL表更新 | 既定は `minyo-3pref` のまま（#37未決） |
| `50afd09` feat(pwa): SW追加 | 本文にscoreあり | S3,S5,S6 | **採用候補** (+2) | `src/src/pwa/sw.js`、`app/index/cm/src/pwa/scouter.html` SW登録、precache対象明示 | キャッシュ更新ずれ/Pages配下scope確認が必要 |
| `a0cc852` fix(udc2026): 距離epsilon | 本文にscoreあり | S3 | **保留(veto)** | `src/pwa/demo.html` diff | **12/27前凍結/提出URL影響のため main から revert。内容は `hold/udc2026-epsilon-112` に保存** |
| `8341212` docs(index): CTA表記修正 | 本文にscoreあり | S1,S6 | **採用候補** (+1) | `src/pwa/index.html` CTA文言修正 | 軽微 |
| `d6a1be1` docs(radar-variants): 3variant整理 | 本文にscoreあり | S1,S2,S6 | **採用候補** (+1) | `docs/02-ux-experience/radar-variants.md` | 棚卸しのみ |
| `4205fc5` docs(adr-001): PWA Accepted更新 | 本文にscoreあり | S3,S6 | **採用候補** (+1) | `docs/00-adr/ADR-001-pwa-apk.md` evidence追記 | 実機確認は未完 |
| `1503853` docs(todo): ロードマップ更新 | 本文にscoreあり | S1,S6 | **採用候補** (+1) | `docs/06-ops/TODO.md` | 計画のみ |
| `bfe92e1` docs(uiux): 学習体験としてのUI/UX整理 (#41) | 本文にscoreあり | S1,S2,S6 | **採用** (+2) | `docs/02-ux-experience/learning-ux-organization.md`（spec↔`src/pwa/app.html`差分表＋6ステップ）、verify 21/21、#41 | 設計のみ・実装は凍結明け |

## 競争結果（現時点）

- **勝ち筋**: S3(動作デモ) + S6(公開/再現) + 低リスク。`50afd09` は加点大だが実機確認が残る。
- **失格/保留**: `a0cc852` はS3加点仮説があっても凍結vetoで main から分離して扱う（価値は提出後に再評価）。
- **ナッシュ均衡**: 以後の commit は `[score]` と evidence を持たないと採用されない、という運用を固定する。

## 次の候補（自律バックログ）

| 候補 | axes | 期待 | リスク | evidenceの出し方 |
|---|---|---:|---:|---|
| SW/Pages実機確認ログ追記 | S3,S6 | +2 | 低 | 手順・結果・スクショ/ログを issue/comment |
| #37 既定データセット決定メモ | S1,S2 | +1 | 低 | #23結果 or 密度根拠リンク |
| POC/MVP/MAX 切替の自動スモーク | S3 | +2 | 中 | node script + 実行結果 |
| udc2026 epsilon (#112) | S3 | +1 | **凍結veto** | 12/27後に `hold/udc2026-epsilon-112` から再投入 |
| `5bfa7b6` revert(udc2026): epsilon修正をmainから分離 | S6 | +1 | 低 | `git log`, `hold/udc2026-epsilon-112` | 凍結ルールを守るための運用コミット |
