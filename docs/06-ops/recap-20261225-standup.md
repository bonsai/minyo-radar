# RECAP 2026-12-25 朝礼 — 民謡レーダー提出スプリント

日付: 2026-12-25（金） / 締切 12/27 本応募・2/20 final judging
形式: TODO単位のRECAP（Muse space相当・md/svg構造化）

---

## RECAP 1: セッションの整理（WIP棚卸し）

**状態**: 完了 → 以下の資産・WIPを確認

| セッション（昨日） | 結果 |
|---|---|
| SAKURA（UDCデータ整備・1463msg） | 民謡イベント122件を minyo-db 正本化、47通信簿と疎結合連携済み・全push |
| HAINAN（field-walk実装・4000msg） | PR #69作成・デプロイ済み。共鳴ペア＋太陽と歩いた記録 |
| NAV / RADAR / MEGA / SPOT | field-walk検証・レーダー表示調整・スポット追加。补完済み |

**WIP（minyo-radar・未コミット18件）**:
- 変更4件: ADR-007 schema・検証ログ23行追記・presentation-draft（7賢人反映11行）・pinpoint-bon-odori.json
- 新規: sage-responses-20261225.md・evidence-map-20261225.html・bodik-scan-20261225/・cultural-admin-survey-47.md ほか

**リスク**: feature/ops-20261224-verification ブランチに main から2件先行コミットあり。push/マージ判断が必要。

---

## RECAP 2: イシューの同期と構造化（kanban↔Linear↔gh）

**状態**: 完了 → 同期点を確認

```svg
<svg viewBox="0 0 720 300" xmlns="http://www.w3.org/2000/svg" style="max-width:720px">
  <defs><marker id="a" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0L6,3L0,6z" fill="var(--muted)"/></marker></defs>
  <g font-size="13" fill="currentColor">
    <rect x="20" y="30" width="180" height="60" rx="8" fill="none" stroke="var(--border)"/>
    <text x="110" y="55" text-anchor="middle">kanban 45枚</text>
    <text x="110" y="75" text-anchor="middle" fill="var(--muted)">done 27</text>
    <rect x="270" y="30" width="180" height="60" rx="8" fill="none" stroke="var(--border)"/>
    <text x="360" y="55" text-anchor="middle">Linear VON-89〜124</text>
    <text x="360" y="75" text-anchor="middle" fill="var(--muted)">双方向シンク済</text>
    <rect x="520" y="30" width="180" height="60" rx="8" fill="none" stroke="var(--border)"/>
    <text x="610" y="55" text-anchor="middle">gh issues 30+ open</text>
    <text x="610" y="75" text-anchor="middle" fill="var(--muted)">#56 = 7賢人トリアージ</text>
    <path d="M200,60 L270,60" stroke="var(--muted)" marker-end="url(#a)" fill="none"/>
    <path d="M450,60 L520,60" stroke="var(--muted)" marker-end="url(#a)" fill="none"/>
  </g>
  <g font-size="12" fill="currentColor">
    <rect x="40" y="140" width="300" height="120" rx="8" fill="none" stroke="var(--border)"/>
    <text x="190" y="165" text-anchor="middle" font-weight="bold">PR #69（field-walk統合）</text>
    <text x="190" y="190" text-anchor="middle" fill="var(--success)">CodeRabbit ✓ GitGuardian ✓</text>
    <text x="190" y="215" text-anchor="middle" fill="var(--error)">Sourcery ✗ 28件（1セキュリティ）</text>
    <text x="190" y="240" text-anchor="middle" fill="var(--warning)">notes: R2無認証GET・innerHTML XSS懸念</text>
    <path d="M190,110 L190,140" stroke="var(--muted)" marker-end="url(#a)" fill="none"/>
  </g>
  <g font-size="12" fill="var(--muted)">
    <text x="610" y="160" text-anchor="middle">PR #66: docs更新</text>
    <text x="610" y="180" text-anchor="middle">未解決: Claude/DeepSeek/Copilot</text>
    <text x="610" y="200" text-anchor="middle">（ログイン壁・orochi-crxへ委譲）</text>
  </g>
</svg>
```

**構造化の結論**:
- #56（7賢人トリアージ）は回答取得済み（ChatGPT/Gemini/Qwen完全回答・3賢人比較トリアージも同md内で完成）→ イシューをクローズ可能状態
- 未同期: Sourcery 28件のうちブロッキング5件（nav.html:427・worker.js:93/108/127 ほか）→ gh issue化してから PR #69 対応判断

---

## RECAP 3: レビューを依頼するブラウザ操作

**状態**: 完了（昨日分の回収と差し込みまで）

| 項目 | 結果 |
|---|---|
| 回収済み | ChatGPT・Gemini・Qwen（3者とも完全回答） |
| トリアージ | 全員一致P0: ①検証エビデンス・マップ1枚 ②冒頭デモ先出し ③90秒動画字幕付き短縮版 ④大窪ストーリー一本化 |
| やめること | 凍結URLへの改修・47県329歌の規模トーク・sim/実GPS混在提示 |
| 未取得 | Grok（会員壁）・Claude/DeepSeek（未ログイン）・Copilot（orochi-crx委譲） |
| 成果物 | `docs/06-ops/sage-responses-20261225.md`（13.4KB・トリアージ込み）→ presentation-draft へ反映済み（未コミット） |

---

## RECAP 4: 開発トリアージと発表資料作成

**状態**: 完了 → 3本の疎結合を整理

```svg
<svg viewBox="0 0 760 340" xmlns="http://www.w3.org/2000/svg" style="max-width:760px">
  <g font-size="13" fill="currentColor">
    <rect x="15" y="20" width="235" height="240" rx="10" fill="none" stroke="var(--border)"/>
    <rect x="260" y="20" width="235" height="240" rx="10" fill="none" stroke="var(--border)"/>
    <rect x="505" y="20" width="240" height="240" rx="10" fill="none" stroke="var(--border)"/>
    <text x="132" y="45" text-anchor="middle" font-weight="bold">① 資料作成</text>
    <text x="377" y="45" text-anchor="middle" font-weight="bold">② 現地確認</text>
    <text x="625" y="45" text-anchor="middle" font-weight="bold">③ 懸念事項</text>
    <g font-size="12" fill="var(--muted)">
      <text x="132" y="75" text-anchor="middle">slides-12.md 未用意4点:</text>
      <text x="132" y="95" text-anchor="middle">石碑写真選定（27枚あり）</text>
      <text x="132" y="115" text-anchor="middle">通信簿・出典キャプチャ</text>
      <text x="132" y="135" text-anchor="middle">候補5地域地図・QRコード</text>
      <text x="377" y="75" text-anchor="middle">12/24検証は完了</text>
      <text x="377" y="95" text-anchor="middle">9セッション・225点・416m</text>
      <text x="377" y="115" text-anchor="middle">EXIF重心で石碑二重確認</text>
      <text x="377" y="140" text-anchor="middle">残: 追加検証不要なら</text>
      <text x="377" y="160" text-anchor="middle">データ正本化のみ</text>
      <text x="625" y="75" text-anchor="middle">Sourcery 28件</text>
      <text x="625" y="95" text-anchor="middle">→ XSS/R2 GET 5件は</text>
      <text x="625" y="115" text-anchor="middle">gh issue化→PR #69判断</text>
      <text x="625" y="140" text-anchor="middle">動画未着（Dropbox監視）</text>
      <text x="625" y="160" text-anchor="middle">90秒→字幕30-45s版 待ち</text>
      <text x="625" y="185" text-anchor="middle">分岐なし: 座標ズレ修正済</text>
    </g>
    <path d="M250,140 L260,140" stroke="var(--muted)" marker-end="url(#a)" fill="none"/>
    <path d="M495,140 L505,140" stroke="var(--muted)" marker-end="url(#a)" fill="none"/>
  </g>
  <g font-size="12" fill="currentColor">
    <text x="380" y="300" text-anchor="middle">共通正本: minyou-projects/docs/udc2026/field-evidence-20261224/VERIFICATION-REPORT-20261224.md</text>
    <text x="380" y="322" text-anchor="middle" fill="var(--muted)">疎結合を保つ: 資料はレポートを参照するだけ・現地データ変更はレポート更新で止める</text>
  </g>
</svg>
```

**今日のタイムボックス（残り）**:

| 時間 | 作業 | 依存 |
|---|---|---|
| 09:00-10:30 | 石碑写真27枚から2枚選定→slides-12 2枚目へ差し込み | 現地データ（完了済み） |
| 10:30-11:30 | Sourcery 28件をgh issue化（ブロッキング5件を先頭） | PR #69 |
| 11:30-12:00 | WIP 18件コミット＆push・PR #69 再レビュー依頼（@codex review） | Sourcery起票後 |
| 13:00-14:00 | 通信簿・出典キャプチャ・QR生成（slides 4/9/12枚目） | デモURL生存確認 |
| 14:00-15:00 | 候補5地域地図（cultural-admin-survey-47.md から） | bodik-scan |
| 15:00-16:00 | 応募文 #10 最終整備・README出典反映 | 全部 |
| 16:00-17:00 | 予備（GATE再確認・提出リハ） | — |

**判定**:
- 現地確認は追加不要（12/24でG4/G5とも✅確定）→ 今日は資料と懸念処理に集中
- 動画未着は3本のうち唯一の外生ブロッカー → 届いたら `accept-video-20261224.py --apply`、未着なら資料側は字幕スケルトンのまま提出可とする
- Sourceryのセキュリティ5件はPR #69のマージ判断に直結 → 朝イチでissue化

---

## 正本リンク

- 検証レポート: `minyou-projects/docs/udc2026/field-evidence-20261224/VERIFICATION-REPORT-20261224.md`
- 7賢人回答: `minyo-radar/docs/06-ops/sage-responses-20261225.md`
- エビデンスマップ: `minyo-radar/docs/07-promotion/evidence-map-20261225.html`
- スライド正本: `minyou-projects/docs/presentations/udc2026-slides-12.md`
