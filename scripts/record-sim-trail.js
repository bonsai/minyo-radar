// sim-trail 画面収録 CDP自動スクリプト
// 使い方: node scripts/record-sim-trail.js
// 出力: docs/udc2026/sim-trail-recording/frames_*.png + sim-trail.webm
// 前提: headless Chrome を起動済み（--remote-debugging-port=9222）
const CDP_PORT = process.env.CDP_PORT || '9222';
const OUT_DIR = process.env.OUT_DIR || 'docs/udc2026/sim-trail-recording';
const fs = require('fs');
const path = require('path');
const http = require('http');

const PAGE_URL = process.env.PAGE_URL || 'http://127.0.0.1:8082/pwa/sim-trail.html';
const AUTO_TARGET_S = 10; // AutoWalkの完走時間
const HOLD_S = 3;         // 到達後のホールド

function get(path){ return new Promise((res, rej)=>{
  http.get({host:'127.0.0.1', port:CDP_PORT, path}, r=>{
    let b=''; r.on('data',d=>b+=d); r.on('end',()=>res(JSON.parse(b)));
  }).on('error', rej);
}); }

(async()=>{
  fs.mkdirSync(OUT_DIR, {recursive:true});
  const targets = await get('/json/list');
  const page = targets.find(t=>t.type==='page' && t.url.includes('sim-trail'));
  if(!page){ console.error('sim-trail page not found. Open', PAGE_URL, 'in the headless chrome first.'); process.exit(1); }

  // WebSocket (node 22 has native WebSocket)
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r,j)=>{ ws.onopen=r; ws.onerror=(e)=>j(new Error('ws error: '+(e.message||e.type||'unknown'))); });
  console.log('ws opened:', page.id);
  let id=0; const pend={};
  ws.onmessage=(ev)=>{
    const m=JSON.parse(ev.data);
    if(m.id && pend[m.id]){ pend[m.id](m); delete pend[m.id]; }
  };
  const send=(method, params={})=>new Promise(res=>{ const i=++id; pend[i]=res; ws.send(JSON.stringify({id:i, method, params})); });
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));

  await send('Page.enable');
  await send('Runtime.enable');
  // 画面サイズをスマホ風に
  await send('Emulation.setDeviceMetricsOverride', {width:390, height:844, deviceScaleFactor:2, mobile:true});
  await sleep(500);

  const evaluate = async (expr)=> (await send('Runtime.evaluate', {expression:expr, returnByValue:true})).result?.result?.value;

  // AutoWalk開始
  const clickRes = await evaluate(`document.getElementById("autoWalkBtn").click(); "autowalk-on"`);
  console.log('AutoWalk click:', clickRes, '— Recording', AUTO_TARGET_S + HOLD_S, 's…');

  // screencast開始
  const frames=[];
  let frameCount=0;
  await send('Page.startScreencast', {format:'png', everyNthFrame:1});
  // NOTE: screencast frames come via events; we collect them here
  // Simpler: poll Page.captureScreenshot every 500ms
  const t0=Date.now();
  const totalMs = (AUTO_TARGET_S+HOLD_S)*1000;
  while(Date.now()-t0 < totalMs){
    const shot = await send('Page.captureScreenshot', {format:'png'});
    const b64 = shot && shot.result && shot.result.data;
    if(b64){
      const f = path.join(OUT_DIR, `frames_${String(frameCount++).padStart(4,'0')}.png`);
      fs.writeFileSync(f, Buffer.from(b64,'base64'));
      frames.push(f);
    } else {
      console.warn('no frame data:', JSON.stringify(shot).slice(0,120));
    }
    await sleep(500);
  }

  await send('Page.stopScreencast');

  // ffmpegでwebm化（フレームレート2fps）
  const webm = path.join(OUT_DIR, 'sim-trail.webm');
  const { execSync } = require('child_process');
  try{
    execSync(`ffmpeg -y -framerate 2 -i "${path.join(OUT_DIR,'frames_%04d.png')}" -c:v libvpx-vp9 -b:v 1M "${webm}"`, {stdio:'inherit'});
    console.log('Wrote', webm);
  }catch(e){
    console.warn('ffmpeg failed; PNG frames only.', e.message);
  }
  console.log('Total frames:', frameCount);
  ws.close();
})();
