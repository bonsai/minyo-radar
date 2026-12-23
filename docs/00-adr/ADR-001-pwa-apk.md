# ADR-001: PWAを標準配布面とし、Android APKを補完チャネルにする

- Status: Accepted（PWA最小構成実装済み: manifest + Service Worker + icons）
- Date: 2026-12-21
- Scope: 民謡レーダー（GUIDE / GAME）。XRはWebXRを第一候補とする方針までを定め、ネイティブARの採否・実装方式は別ADRで判断する。

## Context

現状のリポジトリには、GitHub Pagesで公開するWebアプリと、Capacitor 6系のAndroidプロジェクトが存在する。src/package.json は @capacitor/android と @capacitor/geolocation を依存に持ち、.github/workflows/build-apk.yml はGitHub Actionsでdebug APKを生成する。一方、確認時点でWeb側のWeb App ManifestとService Workerは見つかっていない。

利用者は、現地を歩くGUIDEと、移動せずに遊べるGAMEの両方を使う。現地ではGPS・通信不安定・画面を見続けられない状況があり、配布と更新の負担も抑えたい。

## Options

| 観点 | PWA | Android APK（Capacitor） |
|---|---|---|
| 導入 | URLから利用・ホーム画面追加。ストア不要 | ダウンロード／ストア等の配布導線が必要 |
| 更新 | Web配信で更新可能。キャッシュ更新設計が必要 | APK更新・署名・配布経路の運用が必要 |
| GPS | HTTPS上のブラウザ位置情報。許可・ブラウザ差異あり | ネイティブGeolocationプラグインで権限導線を制御 |
| オフライン | Service Worker・Cache Storage・IndexedDBで設計 | アプリ内Web資産＋ローカル保存を設計可能 |
| バックグラウンド | OS・ブラウザ制約が大きい | ネイティブAPIで拡張余地。ただし権限・電池消費・審査対応が必要 |
| XR/AR | WebXRは端末・ブラウザ依存 | APK化だけではAR機能は増えない。ARCore等の別実装が必要 |
| 対応範囲 | Android/iOS/PCを同じURLで提供しやすい | Androidに限定。iOSは別途ラッパー等が必要 |
| 開発・保守 | Webを単一実装として保ちやすい | Webとの二重実装を避け、Capacitorを薄い殻に保つ必要 |
| 配布計測 | Web解析・リンク共有が容易 | インストール・更新・端末別配布の管理が必要 |

## Decision

1. **PWAを標準の利用・配布面**とする。URLを開けば使え、インストールは任意とする。
2. **Android APKは補完チャネル**として維持する。既存のCapacitorプロジェクトを活用し、Web UIとドメインロジックを重複実装しない。
3. GUIDEとGAMEは同一のWebアプリ基盤を共有する。GPS拒否・非対応・屋内でもGAME／デモ／手動選択で体験を完結させる。
4. オフラインはPWAとAPKの双方で、アプリ本体・必要な地図／スポット・選択済み音声等を段階的に利用可能にする。権利未確認の音源はキャッシュ・配布対象にしない。
5. バックグラウンド追跡や常時位置送信は初期スコープに含めない。位置情報は明示操作中に限り、目的・保存有無を説明する。
6. **WebXR First、Native AR Later** とする。PWA/Webを主軸に、WebXRを没入型XRの第一候補として段階的に検証する。ただしWebXR対応を全端末で保証しない。
7. WebXR非対応・権限拒否・性能不足の端末でも、2D地図・通常の3D表示・音声・手動選択でGUIDE/GAMEの主要体験を完結させる。カメラ権限はXR利用時にのみ要求する。
8. 初期実験は和歌山の1スポットを対象に、まずXR-0（2D地図＋時間レイヤー）、次にXR-1（カメラ方向マーカー等の非没入型表現）を検証し、端末対応が確認できた範囲でXR-2/3（WebXR）へ進む。WebXRの具体的API・ブラウザ対応は実装時に確認する。
9. ARCore等のネイティブARは、WebXRでは満たせない要件（追跡品質、端末対応、性能等）が実測で明確になった場合に限り、別ADRで費用対効果を判断する。

## Consequences

### Positive
- URL共有による導入障壁を下げ、iOSを含む幅広い端末で試せる。
- Webを共通実装にして、APKはGPS等のネイティブ連携に集中できる。
- PoCを先に公開し、APK化の投資対効果を利用実績から判断できる。

### Trade-offs
- PWAの位置情報・バックグラウンド・オフライン・WebXR挙動はOS／ブラウザ／端末差がある。
- Android APKは署名済みreleaseビルド、更新導線、プライバシー説明が別途必要。
- PWAキャッシュとAPK内Web資産のバージョンずれを防ぐ仕組みが必要。

## Acceptance criteria for this decision

- Android ChromeとiOS Safariで、インストールなしの基本利用とホーム画面追加の動作を確認する。
- HTTPSでGPS許可／拒否／取得失敗をテストし、拒否時にもGAMEが利用できる。
- オフライン時にアプリ起動とキャッシュ済みコンテンツの表示ができ、古いキャッシュからの復帰手順がある。
- APKは実機で起動し、位置情報の許可・拒否・再許可を検証する。
- APKの署名鍵をリポジトリに置かず、Actions Secrets等で管理する。
- 画面・スポット・音源データの正本を複製せず、Web／APK間で同じデータ契約を使う。
- WebXR対応端末・ブラウザと非対応端末の両方でテストし、非対応時に主要機能が失われない。
- カメラ権限拒否・XR初期化失敗・性能不足から、2D/音声等の代替体験へ戻れる。

## Revisit when

- WebXRで満たせないネイティブAR要件が実測され、ARCore等の導入効果が明確になったとき。
- バックグラウンドナビ、通知、Bluetooth等のネイティブ機能が必須になったとき。
- PWAで実用上のGPS精度・オフライン要件を満たせないことが実測されたとき。
- ストア配布が利用者獲得や継続利用に明確な利点をもたらすと確認できたとき。

## Repository evidence

- `src/pwa/manifest.webmanifest`: Web App Manifest（start_url=src/pwa/app.html, icons 192/512, theme_color）
- `src/src/pwa/sw.js`: Service Worker v1 — 静的資産・geojson・CM動画のprecache + cache-first戦略
- `icons/`: 丸「民」アイコン（192x192/512x512, any + maskable）
- `src/pwa/index.html` / `src/pwa/app.html`: manifestリンク・apple-touch-icon・Service Worker登録
- src/package.json: Capacitor Android / Geolocation dependencies
- src/capacitor.config.json: Capacitor app configuration
- .github/workflows/build-apk.yml: debug APK build workflow
- README.md: GitHub Pages and APK project roles
