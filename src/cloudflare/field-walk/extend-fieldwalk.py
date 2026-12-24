from pathlib import Path
import re

root=Path(__file__).resolve().parent
path=root/'public'/'index.html'
page=path.read_text(encoding='utf-8')
page=re.sub(r'<section id="fieldPanel".*?</section>',lambda _: (root/'field-controls.html').read_text(encoding='utf8'),page,count=1,flags=re.S)
if 'id="fieldPanel"' not in page or 'id="view-navmap"' not in page or 'const NAV' not in page:
    page=re.sub(r'<section id="fieldPanel".*?</section>',lambda _: (root/'field-controls.html').read_text(encoding='utf8'),page,count=1,flags=re.S)
    if 'id="view-navmap"' not in page:
        page=page.replace('<main>','<main>\n'+(root/'nav-view.html').read_text(encoding='utf8'),1)
    if 'data-view="navmap"' not in page:
        page=page.replace('<nav id="tabbar">','<nav id="tabbar">\n'+(root/'nav-tab.html').read_text(encoding='utf8'),1)
    if 'const NAV' not in page:
        page=page.replace('</body>',(root/'nav-script.html').read_text(encoding='utf8')+'\n</body>')
page=page.replace('<link rel="stylesheet" href="open-map.css">','')
page=page.replace('<script src="open-map.js"></script>','').replace('<script src="field-guide.js"></script>','')
page=re.sub(r'<!-- field-workspace-start -->.*?<!-- field-workspace-end -->','',page,flags=re.S)
page=re.sub(r'<!-- open-map-start -->.*?<!-- open-map-end -->','',page,flags=re.S)
guide='''<!-- field-workspace-start -->
<section id="workspaceGuide" aria-label="作業ガイド">
  <nav aria-label="作業の入口">
    <button data-workspace="dev">開発</button><button data-workspace="test">テスト</button><button data-workspace="ux">ユーザー体験</button>
  </nav>
  <div class="guideCard" aria-live="polite">
    <strong id="guideNow">現在　ユーザー体験</strong>
    <p id="guideNext">次　案内と記録を開始します。</p>
    <button id="guideAction">記録を開始</button>
  </div>
  <section id="devGuide" hidden>
    <h2>開発</h2><p>画面、地図データ、Worker の接続状態を確認します。</p>
    <button id="guideCheck">環境を診断</button><p id="guideCheckResult" role="status">未診断</p>
    <button id="guideToTest">テストへ進む</button>
  </section>
  <section id="testGuide" hidden>
    <h2>テスト</h2><p>仮想位置で距離別表示と記録を確認します。実際の GPS は使用しません。</p>
    <ol><li>仮想テストを開始</li><li>地図とレーダーの切替を確認</li><li>終了後にクラウド保存状態を確認</li></ol>
    <button id="guideTestStart">仮想テストを開始</button>
  </section>
  <section id="mapLayers">
    <h2>スポットマップのレイヤー</h2>
    <label>公開地図の範囲 <select id="openArea"><option value="kainan">海南</option><option value="arida">有田</option></select></label>
    <label>背景 <select id="openStyle"><option value="std">標準地図</option><option value="pale">淡色地図</option></select></label>
    <label><input id="showBase" type="checkbox" checked> 地理院地図</label>
    <label><input id="showRivers" type="checkbox" checked> 河川</label>
    <p id="openMapStatus" role="status">公開地図を読み込みます。</p><span id="riverStatus" role="status"></span>
    <button id="reloadOpenMap">地図を再読込</button>
    <small><a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">背景　国土地理院</a> /
    <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-W05.html" target="_blank" rel="noopener">河川　国土数値情報 W05（2009年）</a>を加工</small>
  </section>
</section>
<!-- field-workspace-end -->'''
page=page.replace('</header>', '</header>\n'+guide,1)
page=page.replace('<link rel="stylesheet" href="field-panel.css">','<link rel="stylesheet" href="field-panel.css">\n<link rel="stylesheet" href="open-map.css">')
page=page.replace('<script src="field-panel.js"></script>','<script src="field-panel.js"></script>\n<script src="open-map.js"></script>\n<script src="field-guide.js"></script>')
page=page.replace('オープンデータから石碑を読み込む','公開地図レイヤーを設定')
page=page.replace('OpenStreetMap の記念碑データ','国土地理院・国土数値情報')
path.write_text(page,encoding='utf-8')
