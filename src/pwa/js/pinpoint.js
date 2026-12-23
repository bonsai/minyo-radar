// 民謡レーダー ピンポイント体験（全国6曲）POC
// データ: data/pinpoint-bon-odori.geojson（GeoJSON FeatureCollection）
// テストモード（派遣員・現地GPS不要）:
//   ?test=<spot-id>   … そのスポット座標に仮想配置（圏内体験を即確認）
//   ?lat=..&lng=..    … 任意座標に仮想配置
//   ?mock=waraji      … わらじモード（GPSなし歩行・app.html と同じ）
// 妖怪ガイド: バケ狸（ADR-002 ペルソナ）。距離に応じてセリフが変わる。

const SPOTS_PATH = "data/pinpoint-bon-odori.geojson";
const RANGE_KM = 32, CX = 200, CY = 200, R = 190;

// バケ狸ガイドのセリフ（創作ペルソナ。事実断定は避ける・ADR-002）
const GUIDE_LINES = {
  idle: "「この土地には、ある唄が残っている。近づくと、声が聞こえてくるかもしれない。」",
  far:  "「まだ遠い。レーダーの向こうに、かすかな唄声がする。」",
  mid:  "「近づいてきた。鼓の音が聞こえる。」",
  near: "「もうすぐだ。踊りの輪が見えてきた。」",
  in:   "「到着だ。この唄は、ここで生まれた。」"
};

const SPOT_FALLBACK = [
 {id:"osaka-kawachi-ondo",song:"河内音頭",place:"大阪府羽曳野市・藤井寺市周辺",lat:34.56,lng:135.60,radius_m:500,theme:"古市古墳群・盆踊り",memory:"古墳のあるほうに、盆踊りの音が聞こえる",hint:"古墳のあるほうに、盆踊りの音が聞こえる"},
 {id:"kumamoto-otemoyan",song:"おてもやん",place:"熊本県熊本市周辺",lat:32.80,lng:130.69,radius_m:500,theme:"熊本の盆踊り",memory:"熊本のほうから、掛け声が聞こえる",hint:"熊本のほうから、掛け声が聞こえる"},
 {id:"hokkaido-esashi-ojinku",song:"江差節",place:"北海道檜山郡江差町",lat:41.87,lng:140.13,radius_m:500,theme:"江差港・ニシン漁",memory:"港のにおいと、網の音がする",hint:"港のほうから、唄が聞こえる"},
 {id:"shimane-yasugi-bushi",song:"安来節",place:"島根県安来市",lat:35.43,lng:133.25,radius_m:500,theme:"安来節・盆踊り",memory:"安来の盆踊りの音が近づく",hint:"盆踊りの音が近づく"},
 {id:"shiga-goshu-ondo",song:"江州音頭",place:"滋賀県彦根市・東近江市周辺",lat:35.27,lng:136.26,radius_m:500,theme:"江州（琵琶湖東）・盆踊り",memory:"琵琶湖の東のほうから、唄が聞こえる",hint:"湖のほうから、唄が聞こえる"},
 {id:"hokkaido-hokkai-bon-uta",song:"北海盆唄",place:"北海道札幌市",lat:43.06,lng:141.35,radius_m:500,theme:"北海道の盆踊り",memory:"北の大地の盆踊りの気配",hint:"北のほうから、盆踊りの気配"}
];

let SPOTS = SPOT_FALLBACK;
async function loadSpots(){
  try{
    const res = await fetch(SPOTS_PATH);
    if(!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if(data.type === "FeatureCollection" && data.features){
      SPOTS = data.features.map(f => ({
        id: f.properties.id, song: f.properties.song, place: f.properties.place,
        lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0],
        radius_m: f.properties.radius_m || 500,
        theme: f.properties.theme || "", memory: f.properties.memory || "",
        hint: f.properties.hint || "", region: f.properties.region,
        prefecture: f.properties.prefecture, category: f.properties.category,
        nearby: f.properties.nearby, note: f.properties.note, source: f.properties.source,
        audioUrl: f.properties.audioUrl || f.properties.audio_url || "",
        knowledge: f.properties.knowledge || null
      }));
    } else {
      throw new Error("bad data format");
    }
    localStorage.setItem("minyo-spots-cache-pinpoint", JSON.stringify(SPOTS));
  }catch(e){
    const cached = localStorage.getItem("minyo-spots-cache-pinpoint");
    if(cached){ try{ SPOTS = JSON.parse(cached); }catch(_){} }
    console.warn("spots fetch failed, using fallback", e);
  }
  renderPrefFilters();
  renderMedals();
  if(myPos) render();
}

let myPos = null, inRangeSpot = null, simOffset = null, currentPref = null;
let medalfFilter = "";
const got = new Set(JSON.parse(localStorage.getItem("minyo-medals-pinpoint") || "[]"));

// 都道府県名は place 文字列から簡易抽出（例: "大阪府羽曳野市…" → "大阪府"）
function prefOf(place){
  const m = place && place.match(/^(.+?[都道府県])/);
  return m ? m[1] : "全国";
}
const PREF_NAMES = {}; // 動的生成

function haversineKm(a,b,c,d){ const Rk=6371, rad=x=>x*Math.PI/180;
  const dLat=rad(c-a), dLng=rad(d-b);
  const h=Math.sin(dLat/2)**2 + Math.cos(rad(a))*Math.cos(rad(c))*Math.sin(dLng/2)**2;
  return 2*Rk*Math.asin(Math.sqrt(h)); }
function bearingDeg(a,b,c,d){ const rad=x=>x*Math.PI/180;
  const y=Math.sin(rad(d-b))*Math.cos(rad(c));
  const x=Math.cos(rad(a))*Math.sin(rad(c))-Math.sin(rad(a))*Math.cos(rad(c))*Math.cos(rad(d-b));
  return (Math.atan2(y,x)*180/Math.PI+360)%360; }
function destination(lat,lng,bearingDeg,distKm){
  const Rk=6371, rad=x=>x*Math.PI/180, deg=x=>x*180/Math.PI;
  const d=distKm/Rk, b=rad(bearingDeg);
  const lat2=Math.asin(Math.sin(rad(lat))*Math.cos(d)+Math.cos(rad(lat))*Math.sin(d)*Math.cos(b));
  const lng2=rad(lng)+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(rad(lat)), Math.cos(d)-Math.sin(rad(lat))*Math.sin(lat2));
  return {lat:deg(lat2), lng:deg(lng2)};
}

// ---------- 妖怪ガイド ----------
// TTS: Web Speech API。距離ティアが変わった時だけ読み上げる（連続発話を防ぐ）。
// ブラウザの自動再生制限があるため、最初のユーザー操作で音声を有効化する。
let ttsEnabled = localStorage.getItem("minyo-tts") !== "off"; // 既定ON
let lastSpokenTier = null;
function ttsSupported(){ return "speechSynthesis" in window; }
function speakTier(line, tier){
  if(!ttsEnabled || !ttsSupported()) return;
  // 「」を除去して読み上げ
  const text = line.replace(/[「」]/g, "");
  try{
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP"; u.rate = 0.95; u.pitch = 1.0;
    // 日本語音声を優先選択
    const voices = window.speechSynthesis.getVoices();
    const ja = voices.find(v => v.lang && v.lang.toLowerCase().startsWith("ja"));
    if(ja) u.voice = ja;
    window.speechSynthesis.speak(u);
  }catch(e){ /* TTS失敗は無視 */ }
}
function updateYokaiGuide(distKm){
  const el = document.getElementById("yokaiLine");
  if(!el) return;
  let line = GUIDE_LINES.idle, tier = "idle";
  if(distKm != null){
    if(distKm <= 0.5){ line = GUIDE_LINES.in;   tier = "in"; }
    else if(distKm <= 3){ line = GUIDE_LINES.near; tier = "near"; }
    else if(distKm <= 12){ line = GUIDE_LINES.mid; tier = "mid"; }
    else { line = GUIDE_LINES.far; tier = "far"; }
  }
  el.textContent = line;
  if(tier !== lastSpokenTier){
    lastSpokenTier = tier;
    if(tier !== "idle") speakTier(line, tier);
  }
}
// TTSトグルボタン
(function(){
  const btn = document.getElementById("ttsBtn");
  if(!btn) return;
  const paint = () => { btn.textContent = ttsEnabled ? "🔊" : "🔇"; btn.classList.toggle("off", !ttsEnabled); };
  paint();
  btn.addEventListener("click", (e)=>{
    e.stopPropagation();
    ttsEnabled = !ttsEnabled;
    localStorage.setItem("minyo-tts", ttsEnabled ? "on" : "off");
    paint();
    if(!ttsEnabled && ttsSupported()) window.speechSynthesis.cancel();
    else if(ttsEnabled) speakTier(document.getElementById("yokaiLine").textContent, "manual");
  });
  // 音声リストの遅延ロード対策
  if(ttsSupported()) window.speechSynthesis.onvoiceschanged = ()=>{};
})();

// ---------- レーダー描画 ----------
function render(){
  const g = document.getElementById("dots"); g.innerHTML = "";
  const status = document.getElementById("status"), nearest = document.getElementById("nearest");
  if(!myPos){ status.textContent = "位置情報を待っています…"; updateYokaiGuide(null); return; }
  let best = null, bestDist = null;
  for(const s of SPOTS){
    const dist = haversineKm(myPos.lat, myPos.lng, s.lat, s.lng);
    s._dist = dist;
    if(!best || dist < best._dist) best = s;
    if(dist > RANGE_KM) continue;
    const brg = bearingDeg(myPos.lat, myPos.lng, s.lat, s.lng) * Math.PI/180;
    const rr = (dist / RANGE_KM) * R;
    const x = CX + rr * Math.sin(brg), y = CY - rr * Math.cos(brg);
    const c = document.createElementNS("http://www.w3.org/2000/svg","circle");
    c.setAttribute("cx",x); c.setAttribute("cy",y);
    c.setAttribute("r", Math.max(6, 14 - dist/4));
    c.setAttribute("class","dot" + (got.has(s.id) ? " got" : ""));
    g.appendChild(c);
    const t = document.createElementNS("http://www.w3.org/2000/svg","text");
    t.setAttribute("x", x+12); t.setAttribute("y", y+4); t.setAttribute("class","dotLabel");
    t.textContent = dist < 1 ? Math.round(dist*1000) + "m" : dist.toFixed(1) + "km";
    g.appendChild(t);
  }
  const newIn = best && best._dist * 1000 <= best.radius_m ? best : null;
  if(newIn && (!inRangeSpot || inRangeSpot.id !== newIn.id)) enterRange(newIn);
  if(!newIn && inRangeSpot) exitRange();
  if(best){
    bestDist = best._dist;
    nearest.textContent = inRangeSpot ? "" : "いちばん近い気配まで " + (best._dist < 1 ? Math.round(best._dist*1000)+"m" : best._dist.toFixed(1)+"km");
    if(!inRangeSpot) status.textContent = best._dist <= RANGE_KM ? best.hint : "レーダーの輪（8里）の外。もっと近づくと何か出てくる";
  } else {
    status.textContent = "スポットが見つかりません";
  }
  updateYokaiGuide(bestDist);
  renderMedals();
}

function beep(){ try{ const ctx = new (window.AudioContext||window.webkitAudioContext)();
  [0,0.18,0.36].forEach((d,i)=>{ const o=ctx.createOscillator(), gn=ctx.createGain();
    o.frequency.value = 660 + i*220; o.connect(gn); gn.connect(ctx.destination);
    gn.gain.setValueAtTime(0.15, ctx.currentTime+d); o.start(ctx.currentTime+d); o.stop(ctx.currentTime+d+0.14); }); }catch(e){} }

function setupAudio(s){
  const player = document.getElementById("spotAudio");
  const btn = document.getElementById("audioBtn");
  const status = document.getElementById("audioStatus");
  player.pause(); player.removeAttribute("src"); player.load(); player.style.display = "none";
  if(s.audioUrl){
    player.src = s.audioUrl; player.style.display = "block";
    btn.disabled = false; btn.textContent = "▶ 音源を再生";
    status.textContent = "音源あり（タップで再生）";
  } else {
    btn.disabled = true; btn.textContent = "音源準備中";
    status.textContent = "このスポットの音源はまだありません（外部リンク案内予定）";
  }
}

function enterRange(s){
  inRangeSpot = s; document.body.classList.add("inrange");
  document.getElementById("status").textContent = "圏内だよ。何かある";
  updateYokaiGuide(0);
  if(navigator.vibrate) navigator.vibrate([120,60,120,60,240]);
  beep();
  document.getElementById("cardSong").textContent = s.song;
  document.getElementById("cardPlace").textContent = s.place;
  document.getElementById("cardTheme").textContent = "メダルのモチーフ：" + (s.theme || "");
  document.getElementById("cardMemory").textContent = s.memory || "";
  // 知識パネル（4層：地誌/歌/暮らし/出典）
  const kp = document.getElementById("knowledgePanel");
  if(s.knowledge){
    kp.innerHTML = "";
    const rows = [
      ["地誌", s.knowledge.geography],
      ["歌",   s.knowledge.song],
      ["暮らし", s.knowledge.life],
      ["出典", s.knowledge.source],
      ["記憶", s.knowledge.memory]
    ].filter(r => r[1]);
    for(const [label, text] of rows){
      const d = document.createElement("div"); d.className = "krow";
      d.innerHTML = `<span class="klabel">${label}</span><span class="ktext"></span>`;
      d.querySelector(".ktext").textContent = text;
      kp.appendChild(d);
    }
    kp.style.display = "block";
  } else {
    kp.style.display = "none"; kp.innerHTML = "";
  }
  document.getElementById("medalBtn") && (document.getElementById("medalBtn").textContent = got.has(s.id) ? "獲得済みのメダル" : "メダルを手に入れる");
  setupAudio(s);
  document.getElementById("card").style.display = "block";
}
function exitRange(){
  inRangeSpot = null;
  document.body.classList.remove("inrange");
  const player = document.getElementById("spotAudio");
  if(player){ player.pause(); player.removeAttribute("src"); player.load(); player.style.display = "none"; }
  const btn = document.getElementById("audioBtn");
  if(btn){ btn.disabled = true; btn.textContent = "音源準備中"; }
  document.getElementById("card").style.display = "none";
}

// ---------- コレクション ----------
function renderPrefFilters(){
  const prefs = [...new Set(SPOTS.map(s => prefOf(s.place)))].sort();
  const box = document.getElementById("prefFilter");
  box.innerHTML = `<button class="sub prefBtn active" data-pref="">全て</button>`;
  for(const p of prefs){
    const b = document.createElement("button");
    b.className = "sub prefBtn"; b.dataset.pref = p; b.textContent = p;
    box.appendChild(b);
  }
  box.querySelectorAll(".prefBtn").forEach(btn => {
    btn.addEventListener("click", () => {
      box.querySelectorAll(".prefBtn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active"); medalfFilter = btn.dataset.pref; renderMedals();
    });
  });
}
function renderMedals(){
  const m = document.getElementById("medals"); m.innerHTML = "";
  const filtered = medalfFilter ? SPOTS.filter(s => prefOf(s.place) === medalfFilter) : SPOTS;
  for(const s of filtered){
    const d = document.createElement("div");
    d.className = "medal" + (got.has(s.id) ? "" : " empty");
    d.title = s.song + "（" + s.place + "）";
    d.textContent = got.has(s.id) ? (s.theme || s.song) : "？";
    m.appendChild(d);
  }
  const gotInPref = filtered.filter(s => got.has(s.id)).length;
  const prefName = medalfFilter || "全国";
  const allDone = SPOTS.length > 0 && SPOTS.every(s => got.has(s.id));
  document.getElementById("badgeLine").textContent =
    allDone ? "🏆 全国制覇！ グランドバッジ獲得"
            : `メダル ${gotInPref} / ${filtered.length} ― ${prefName}の唄を集めよう`;
}

// ---------- 位置情報・テストモード ----------
function enterDemoMode(reason, pos){
  document.body.classList.add("simmode");
  myPos = pos || { lat: 35.0, lng: 136.0 }; // 日本中央付近
  document.getElementById("status").textContent = reason;
  render();
}
async function startGeo(){
  const params = new URLSearchParams(location.search);
  const testId = params.get("test");
  const lat = parseFloat(params.get("lat")), lng = parseFloat(params.get("lng"));
  // 派遣員テスト: ?test=<spot-id> または ?lat=&lng=
  if(testId){
    const s = SPOTS.find(x => x.id === testId || x.id.endsWith(testId) || x.song.includes(testId));
    if(s){ enterDemoMode(`テストモード：${s.song}（${s.place}）の位置に仮想配置`, {lat:s.lat, lng:s.lng}); return; }
    // データ未ロード時はフォールバック後に再試行するため保留
    window.__pendingTest = testId;
  }
  if(!isNaN(lat) && !isNaN(lng)){ enterDemoMode(`テストモード：仮想位置 ${lat},${lng}`, {lat,lng}); return; }
  if(params.get("mock") === "waraji"){ enableMockMode(); return; }

  const onFix = (la,ln) => { myPos = { lat: la, lng: ln }; render(); };
  const onErr = () => { enterDemoMode("位置情報が使えないため、仮想位置でデモします（?test=<spot-id> で個別確認可）"); };
  const Cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Geolocation;
  if(Cap){
    try{ await Cap.requestPermissions(); }catch(e){}
    try{ Cap.watchPosition({ enableHighAccuracy:true }, (pos)=>{ if(pos && pos.coords) onFix(pos.coords.latitude, pos.coords.longitude); else onErr(); }); }
    catch(e){ onErr(); }
  } else if(navigator.geolocation){
    navigator.geolocation.watchPosition(
      p => onFix(p.coords.latitude, p.coords.longitude), onErr,
      { enableHighAccuracy:true, maximumAge:5000, timeout:20000 });
  } else {
    enterDemoMode("この端末では位置情報が使えないため、仮想位置でデモします");
  }
}

// わらじモック（app.html と同じ・GPSなし歩行）
let mockMode = false, mockTrail = [], mockWalkTimer = null;
const MOCK_START = {lat:35.0, lng:136.0};
function enableMockMode(){
  mockMode = true; myPos = {...MOCK_START}; mockTrail = [{...MOCK_START}];
  document.getElementById("status").textContent = "わらじモード：タップして歩き始めてください";
  render();
}
function mockStep(){
  if(!mockMode || !myPos) return;
  let best = null;
  for(const s of SPOTS){ const d = haversineKm(myPos.lat, myPos.lng, s.lat, s.lng); if(!best || d < best.d) best = {s,d}; }
  if(!best) return;
  if(best.d * 1000 <= best.s.radius_m) return;
  const brg = bearingDeg(myPos.lat, myPos.lng, best.s.lat, best.s.lng);
  myPos = destination(myPos.lat, myPos.lng, brg, 0.0008);
  mockTrail.push({...myPos});
  if(mockTrail.length > 24) mockTrail.shift();
  render();
}
function startMockWalking(e){ if(e && e.preventDefault) e.preventDefault(); if(mockWalkTimer) return; mockStep(); mockWalkTimer = setInterval(mockStep, 360); }
function stopMockWalking(){ if(mockWalkTimer){ clearInterval(mockWalkTimer); mockWalkTimer = null; } }
// pinpoint.html にはわらじUIを置いていないため、?mock=waraji はコンソール/長押しで代替せず
// ここでは自動歩行を開始する（派遣員テスト用：最寄りスポットへ自動接近）

// ---------- 初期化 ----------
function switchTab(name){
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === name));
}
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => switchTab(t.dataset.view)));

const medalBtn = document.getElementById("medalBtn");
if(medalBtn) medalBtn.addEventListener("click", ()=>{
  if(!inRangeSpot) return;
  got.add(inRangeSpot.id);
  localStorage.setItem("minyo-medals-pinpoint", JSON.stringify([...got]));
  medalBtn.textContent = "獲得済みのメダル";
  if(navigator.vibrate) navigator.vibrate(200);
  render();
});
document.getElementById("audioBtn").addEventListener("click", async ()=>{
  const player = document.getElementById("spotAudio");
  if(!inRangeSpot || !inRangeSpot.audioUrl) return;
  try{
    if(player.paused){ await player.play(); document.getElementById("audioBtn").textContent = "■ 停止"; }
    else { player.pause(); document.getElementById("audioBtn").textContent = "▶ 音源を再生"; }
  }catch(e){ document.getElementById("audioStatus").textContent = "再生できませんでした"; }
});
document.getElementById("spotAudio").addEventListener("ended", ()=>{
  document.getElementById("audioBtn").textContent = "▶ 音源を再生";
});

renderMedals();
loadSpots().then(()=>{
  // ?test= がデータロード前に指定されていた場合の再試行
  if(window.__pendingTest){
    const s = SPOTS.find(x => x.id === window.__pendingTest || x.id.endsWith(window.__pendingTest) || x.song.includes(window.__pendingTest));
    if(s) enterDemoMode(`テストモード：${s.song}（${s.place}）の位置に仮想配置`, {lat:s.lat, lng:s.lng});
    delete window.__pendingTest;
  }
});
startGeo();
