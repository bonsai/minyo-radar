# UDC・オープンデータ戦略調査（2026-12-23）

調査日: 2026-12-23。出典はすべてWeb検索・公式ドキュメント確認済み。未確認の点は都度※未確認と明記。

## A. アーバンデータチャレンジ（UDC）のscope

**結論: 「アーバン＝都市部限定」ではない。地方自治体中心の公共データ活用が主体だが、交通系は公式テーマ・重点分野であり、応募主体は個人・法人・グループ（企業・大学・NPO含む）で無制限。**

| 項目 | UDC2026の仕様 | 出典 |
|---|---|---|
| 主催 | 一般社団法人社会基盤情報流通推進協議会（AIGID）＋東大空間情報科学研究センター等（2013年〜） | https://urbandata-challenge.jp/ |
| 応募主体 | 個人・法人・任意のグループいずれも可。同一主体の応募数上限なし。商用サービス・学術研究も「ビジネス・プロフェッショナル部門」で応募可 | https://urbandata-challenge.jp/udc2026_entry |
| 作品タイプ | アプリケーション／データ／アイデア／アクティビティの4類型 | 同上 |
| 作品テーマ | 道路・交通／河川・港湾・上下水道／住宅・土地・公園・公共施設／まちづくり・都市計画／農業・林業・漁業／産業・観光／医療・健康／生活・文化・地域アーカイブ／教育・政治／防犯・防災。**重点分野は「道路・交通」「生活・文化・地域アーカイブ」**（要領の赤字表記）※PDF原票で色確認は未実施 | 同上 |
| 交通系の公式裏付け | **GTFS賞**（総額10万円）: GTFSデータリポジトリ https://gtfs-data.jp/ （186社232件、API・Webから一元的取得）のデータ・APIを使う作品は優遇。受賞者は「公共交通オープンデータ最前線2026」で発表 | 同上 |
| 参加要件 | オープンデータ等の活用が前提。アクセスID・ライセンスは応募主体が準備・負担（最低4件程度） | 同上 |
| 規模 | UDC2026応募438件（前年229件の約2倍）。2026年度は全国22都道府県で地域拠点認定、活動経費の支援あり。高校・大学連携（学生支援・活動証明書）も開始 | https://urbandata-challenge.jp/news/2026apply / https://urbandata-challenge.jp/about2026 / https://geo-news.jp/archives/7983 |
| 日程 | 作品概要エントリー2026-11-15、本応募2026-12-27、最終審査2027-02-20（東大駒場） | https://urbandata-challenge.jp/udc2026_entry |

**示唆**: minyo-radarは「道路・交通」×「生活・文化・地域アーカイブ」の両重点分野にまたがる作品で、GTFS賞・BODIK賞（apps.bodik.jp登録作品）の副賞要件にも合致し得る。データは公共データ中心が前提だが、GTFS・BODIK・文化遺産系はすべて民営・学術系プロバイダを含む。

## B. 中央省庁のスキーマ付き公開API

| 府省・機関 | データ／API | 形式・ステータス | 出典 |
|---|---|---|---|
| 文化庁 | **文化遺産オンライン**（文化庁＋NII共同運営、2026-12時点で参加館1,093館・作品308,746件） | 検索用APIあり（bunkaedit.nii.ac.jp、e-Gov APIカタログNo.56）。民謡関連の音楽遺産・図録も収録 | https://online.bunka.go.jp/ / https://api-catalog.e-gov.go.jp/info/ja/apicatalog/view/56 / https://api.online.bunka.go.jp/docs/culturalheritageonline_A4_202510.pdf |
| 文化庁 | 民謡緊急調査（1979–1989、国庫補助）の成果「日本民謡データベース」は**国立歴史民俗博物館**が公開（2007年〜）。文化庁公式のAPIは存在せず、成果は県報告書＋録音テープとして各所に分散 | DB公開あり、API未確認※ | https://www.rekihaku.ac.jp/doc/gaiyou/miny.html |
| 国立国会図書館 | NDLサーチ API（検索用SRU/OpenSearch/OpenURL、ハーベスト用OAI-PMH）。全国書誌＋各所提供プロバイダAPIあり。『日本民謡大観』等の録音資料の書誌も検索可能 | REST・無料、申請制（利用申請フォームあり） | https://ndlsearch.ndl.go.jp/help/api/specifications / https://ndlsearch.ndl.go.jp/help/api/provider |
| デジタル庁 | **e-Gov APIカタログ**（行政APIの目録、2026年時点で38件）、e-Govデータポータル（中央行政ODポータル、人口・世帯／運輸・観光等のカテゴリ）、**ABR＋ABRジオコーダー**（住所の標準化・位置付与、行政機関向け無料提供を予定） | カタログはAPI自体は提供せず、各府省APIへの目録 | https://api-catalog.e-gov.go.jp/ / https://data.e-gov.go.jp/ / https://www.digital.go.jp/resources/data_questionnaire（設問57） |
| デジタル庁 | **gBizINFO（G-Keizai系）**: 法人情報REST API（利用申請・トークン制、無料）、SPARQL APIは2025年8月廃止 | 法人番号・補助金・調達実績の突合に利用可 | https://content.info.gbiz.go.jp/api/index.html / https://metidx-gov.note.jp/n/n940aa810ab83 |
| 国土交通省 | **G空間情報センター／地理院地図（GSI）**: 地理院タイル（地形図・標高DEM・写真等、cyberjapandata.gsi.go.jp）、標高取得プログラム、基盤地図情報。3D都市モデル（PLATEAU）も公開 | タイル＋API的アクセス、無料・出典明記条件 | https://maps.gsi.go.jp/development/ichiran.html / https://front.geospatial.jp/ |
| 国土交通省 | **国土交通DPF（data-platform.mlit.go.jp）利用者API**: 検索・データ取得・全データ取得・カタログ情報取得の4種。道路（xROAD https://www.xroad.mlit.go.jp/）、河川、不動産情報ライブラリ、DIPS（ドローン）等のAPIを束ねる。MLITは「インフラ分野オープンデータ取組方針」（2025）で地理院データ・3D都市モデルを明記 | REST APIあり | https://data-platform.mlit.go.jp/api_docs/usage/introduction.html / https://www.xroad.mlit.go.jp/ / https://www.mlit.go.jp/tec/content/001883971.pdf |
| 国税庁（補足） | 法人番号システムWeb-API（Ver.4.0、基本3情報の検索・差分取得） | XML/CSV、無料 | https://www.houjin-bangou.nta.go.jp/webapi |

**注意**: e-Taxは関係なし（税務申告系）。文化財系は「文化遺産オンライン」が唯一のスキーマ付き大規模APIで、民謡は未指定文化財を含むため収録される可能性が高いが、民謡特化の中央APIは存在しない。

## C. 自治体のオープンデータ予算・公開の実態

**結論: 「予算が thin」というより「専任職員不在＋ランニングコスト説明不能」が構造的課題。ただし県主導の広域公開（福井・和歌山・青森等）とUDC地域拠点経費支援は実在し、パートナー候補になる。**

| 証拠 | 内容 | 出典 |
|---|---|---|
| デジタル庁「地方公共団体へのオープンデータの取組に関するアンケート」（R6年度、2025年2月公表、対象1,788団体・回答1,449団体・回答率81%） | 未着手団体の自由記述に「人的リソースがない」「予算がない」「費用対効果が未検証」「マンパワー不足および他事業の予算計上が優先され、予算がつかない」「町村レベルでかかかる費用・労力が効果に合わない」が多数。Q14の支援要求にも「人的リソースと予算」「ランニングコストを含めた財政面の支援」「補助金等の財政的支援」「人員増員の法整備」が並ぶ | https://www.digital.go.jp/resources/data_questionnaire（PDF内Q5・Q12–15） |
| 日本都市センター「都市自治体のデジタル化・DXの実態に関するアンケート」（2024年3月、815市区） | オープンデータ関連業務を**専任で遂行する職員の配置**を問うQ21で、専任配置は少数（数%規模）※数値は資料編PDFの図表で正確未確認 | https://www.toshi.or.jp/app-def/wp/wp-content/uploads/2024/03/01_digital_shiryo.pdf |
| デジタル庁「令和7年度 地方公共団体の保有するデータの流通の活性化に関する調査研究報告書」（西村あさひ、2026年3月） | 「オープンデータ化の推進には多大な費用や労力がかかるが、コストを利活用者に転嫁できない」等、制度面の課題を指摘。ヒアリング対象: 会津若松・渋谷・横浜・横須賀・福井・神戸＋つくば・和歌山・姫路・北九州 | https://www.digital.go.jp/assets/contents/node/basic_page/field_ref_resources/82a1ea56-128f-4cf6-bbd5-9ef6d4b7bafc/26f18bd7/20261204_policies_budget_entrustment_deliverables_report_02.pdf |
| 先進自治体（実在の取組） | 渋谷区: SHIBUYA OPEN DATA 112データセット＋CITY DASHBOARD。横浜市: 約640データセット＋官民データ活用推進基本条例（2017）。福井県: 県＋17市町共同公開（GTFS-JPバス情報・避難所・公共施設・ごみ収集日、CSV/RDF）。神戸市: 庁内データ連携基盤＋データエキスパート約900人育成 | 同上報告書 p.11–49 |
| 和歌山県・海南市（minyo-radar PoC地域） | 和歌山県: 統計データ利活用センター（2018年〜、総務省統計局・統計センターと連携）＋和歌山県データ利活用推進センター、ODカタログ（odcs.bodik.jp/300004）、官民データ利活用推進計画（2023）。海南市: BODIK CKAN（data.bodik.jp/organization/302023）に**44データセット・179リソース**（地域・年齢別人口、学級数等）、市公式OD推進ページあり | https://www.pref.wakayama.lg.jp/prefg/020300/data/index.html / https://data.bodik.jp/organization/302023 / https://www.city.kainan.lg.jp/kakubusho/soumubu/kanzaijohoka/opendata.html |
| 予算の直接例 | 埼玉県令和7年度予算見積調書に「行政・デジタル改革課 DX推進事業（内部管理経費）」の項目あり（OD単独の予算線は確認できず※）。大阪府スマートシティ戦略部にも当初予算計上 | https://www.pref.saitama.lg.jp/yosan-info/ST2025-10/pdf/044107.pdf / https://www.pref.osaka.lg.jp/documents/125646/r8tousyoyosan-smartcity.pdf |

## 示唆（minyo-radar戦略への意味）

1. **funded/partner候補**:
   - **UDC2026/2027への応募**（締切2026-12-27は直近だが、GTFS賞・BODIK賞・重点分野「道路・交通」「生活・文化・地域アーカイブ」と適合。地域拠点の活動経費支援＝都道府県ごとに1拠点、という構造に乗りやすい）。
   - **和歌山県データ利活用推進センター／統計データ利活用センター**: 県が既にOD推進計画・PoC（wakayama-poc.geojson等）と整合。県の「広域公開」モデル（福井の17市町共同公開）を民謡×交通（GTFS）に複製する提案が刺さる。
   - **UDC地域拠点自治体＋海南市**: 海南市は44 ODセットを公開済みの小規模自治体で、UDC拠点・学校連携（2025年度から高校・大学連携開始）の枠にそのまま乗る。
   - 文化庁への直接資金源は薄い（民謡緊急調査は1989年終了・成果分散）。文化遺産オンラインは「データ供給源」として位置づけ、資金源は自治体・UDC・企業スポンサー（協賛頁あり）が現実的。
2. **統合すべきAPI（優先順）**:
   - **GTFSデータリポジトリ（gtfs-data.jp）**: 祭り・民謡イベントへのアクセス経路の可視化に直結。UDC GTFS賞の要件にも合致。
   - **文化遺産オンライン検索用API**: 民謡所蔵情報・画像の埋め込み（参加館のHP埋め込みが公式用途）。
   - **NDLサーチAPI**: 『日本民謡大観』等の書誌・録音メタデータの裏付け。
   - **地理院タイル／標高API・国土交通DPF**: 地図基盤（既存実装に追加するだけ）。
   - **gBizINFO／法人番号Web-API**: 伝承会・保存会の法人格検証（任意）。
   - ABRジオコーダー: 住所→座標の正規化（行政機関向け無料提供予定。※提供開始状況は未確認）。
3. **ギャップ＝機会**: 自治体は「公開する資金・人員がない」が共通課題であり、一方で**文化・地域アーカイブ系データ（民謡含む）はOD未整備**。minyo-radarが「民間側から作るデータセット」（UDCのデータ部門類型）として提出すれば、自治体には「公開の負担なく利活用実績を見せる」手段になる。県主導の広域公開モデル（福井・和歌山）＋GTFS＋文化遺産APIの組み合わせが、現時点で誰もやっていない空白地帯。
4. **注意点**: 文化遺産オンラインAPIは「参加館のHP埋め込み」想定で大量バッチ利用の規約は要確認※。UDCは「公共データ中心」のため、民謡データは行政・学術（民博・県立芸術大等）由来のプロバイダと組むのが安全。
