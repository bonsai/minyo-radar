from pathlib import Path
import shutil
import json

root = Path(__file__).resolve().parent
source = root.parents[1] / 'pwa'
if not (source / 'app.html').exists():
    source = Path('C:/Users/dance/WORKSPACE/projects/minyo-radar/src/pwa')
public = root / 'public'
(public / 'css').mkdir(exist_ok=True)
(public / 'data').mkdir(exist_ok=True)
for name in ('tokens.css', 'layout.css', 'radar.css', 'collection.css', 'sheet.css', 'controls.css'):
    shutil.copy2(source / 'css' / name, public / 'css' / name)
for name in ('minyo-3pref.geojson', 'wakayama-poc.geojson', 'wakayama-mvp.geojson',
             'wakayama-50.geojson', 'pinpoint-bon-odori.geojson'):
    shutil.copy2(source / 'data' / name, public / 'data' / name)
data = json.loads((public / 'data' / 'minyo-3pref.geojson').read_text(encoding='utf-8'))
for feature in data['features']:
    if feature['properties'].get('id') == 'wakayama-shimozu-jitsuki':
        feature['properties']['id'] = 'wakayama-okubo-jitsuki'
        feature['properties']['field_coord_note'] = '代表地点は大窪集会場（34.112987, 135.207681・集会所/バス停）。元データの地域座標 34.1098, 135.2098 は誤り'
        feature['geometry']['coordinates'] = [135.207681, 34.112987]
(public / 'data' / 'field-okubo.geojson').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
page = (source / 'app.html').read_text(encoding='utf-8')
page = page.replace('"": "data/minyo-3pref.geojson"', '"": "data/field-okubo.geojson"')
page = page.replace('url: location.href', 'url: location.origin + location.pathname')
page = page.replace('"url: " + location.href', '"url: " + location.origin + location.pathname')
page = page.replace('if(!simMode) enterDemoMode("位置情報が使えないため、仮想位置でデモします（再読込で再試行）", err);',
                    'window.dispatchEvent(new CustomEvent("field-gps-error", {detail: {code:err?.code, message:err?.message}}));')
page = page.replace('navigator.geolocation.watchPosition(\n      p => onFix',
                    'window.fieldWatch = navigator.geolocation.watchPosition(\n      p => onFix')
page = page.replace('if(!simMode){ myPos = { lat, lng }; render(); }',
                    'window.fieldAccuracy = raw?.coords?.accuracy ?? null; if(!simMode){ myPos = { lat, lng }; render(); }')
page = page.replace('const newIn = best && best._dist * 1000 <= best.radius_m ? best : null;',
                    'const newIn = best && best._dist * 1000 <= best.radius_m && (simMode || (window.fieldAccuracy != null && window.fieldAccuracy <= 100)) ? best : null;')
page = page.replace('if(new URLSearchParams(location.search).get("mock") === "waraji") enableMockMode();\nelse startGeo();',
                    '// GPS starts from the field recorder controls.')
page = page.replace('<link rel="manifest" href="manifest.webmanifest">', '')
page = page.replace('<link rel="apple-touch-icon" href="icons/icon-192.png">', '')
page = page.replace('<script>\nif(\'serviceWorker\' in navigator)', '<script>\nif(false && \'serviceWorker\' in navigator)')
page = page.replace('</head>', '<link rel="stylesheet" href="field-panel.css">\n</head>')
panel = '''<section id="fieldPanel" aria-label="現地記録">
<div class="field-heading">現地テストと記録</div>
<p>大窪の地搗唄を対象に、レーダーの操作と GPS を記録します。判定中心は大窪集会場（34.112987, 135.207681・集会所/バス停）です。</p>
<label>記録モード <select id="fieldMode"><option value="field">現地 GPS</option><option value="test">仮想テスト</option></select></label>
<label><input type="checkbox" id="fieldCamera"> 到達時に写真と動画を撮影</label>
<small>カメラを選ぶと開始時に許可を求めます。画面を表示し、石碑にカメラを向けてください。</small>
<button id="fieldStart">レーダーと記録を開始</button><button id="fieldEnd" disabled>終了してクラウドに保存</button>
<div id="fieldState" role="status">開始前</div>
<div id="fieldMetrics"></div><video id="fieldPreview" autoplay muted playsinline hidden></video>
<details id="feedbackPanel"><summary>体験の記録・フィードバック</summary>
<div id="fieldEvents"><button data-kind="発見">発見</button><button data-kind="移動">移動</button><button data-kind="反応">反応</button><button data-kind="体験">体験</button></div>
<label>そのときの一言<textarea id="fieldNote" placeholder="気づいたことをそのまま記入"></textarea></label>
<div id="behaviorQuestions"></div>
<label>このアプリがなかったら石碑に立ち寄りましたか<textarea id="fieldJudge"></textarea></label>
<label>問題・改善点<textarea id="fieldIssue"></textarea></label>
<button id="fieldFeedback">フィードバックを保存</button><div id="feedbackState"></div>
</details>
<button id="fieldDownload" disabled>記録を ZIP で保存</button>
<button id="fieldNew" hidden>新しい記録を開始</button>
</section>'''
page = page.replace('</header>', '</header>\n' + panel, 1)
page = page.replace('</body>', '<script src="field-panel.js"></script>\n</body>')
(public / 'index.html').write_text(page, encoding='utf-8')
import subprocess, sys
subprocess.run([sys.executable, str(root / 'extend-fieldwalk.py')], check=True)
