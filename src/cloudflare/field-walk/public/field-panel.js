(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const token = new URLSearchParams(location.hash.slice(1)).get('token');
  const target = {id:'wakayama-okubo-jitsuki', lat:34.112987, lng:135.207681};
  const questions = ['自分から音を再生した','もう一度タップした','歌の背景に興味を持った','誰かに話したくなった','踊ってみたいと思った'];
  // VON-70: 端末の永続保存を使わない。sessionはメモリのみ・Cloudflare R2にJSONで逐次送信する。
  // ナビのデータ掛け合わせ（太陽×歩行）から参照できるよう、セッション参照だけ公開する
  let session = null, active = false, timer = null, wake = null, stream = null;
  window.__fieldSessionRef = {points: []}; // セッション開始時に差し替える生の参照（同一配列を保つ）
  let media = null, mediaDone = Promise.resolve(), mediaTimer = null, photoTimers = [], captured = false;
  let exitSince = null, arrivedAt = null, lastPoint = 0, uploadQueue = Promise.resolve(), ingestRev = 0, ingestPending = false, ingestQueued = false, cloudOk = true;
  const stamp = () => new Date().toISOString();
  const state = text => { $('fieldState').textContent = text; };
  const event = (type, data = {}) => {
    if (!session) return;
    session.events.push({ts:stamp(), type, ...data});
    save();
  };
  // 逐次送信: 画面を開いている間だけメモリに保持し、イベントのたびにJSONでR2へ送る。
  // 失敗時もメモリに残るので、次の送信で上書き保存される（再送は最新状態の上書きで足りる）。
  function save() {
    if (!session || !token) return Promise.resolve();
    if (ingestPending) { ingestQueued = true; return Promise.resolve(); } // 送信中なら直後の再送のみ予約
    ingestPending = true;
    return uploadQueue = uploadQueue.then(async()=>{
      try {
        const payload = {id:session.id, mode:session.mode, started:session.started, ended:session.ended||null,
          points:session.points, events:session.events, feedback:session.feedback,
          files:session.files, rev:ingestRev};
        const res = await fetch('/ingest',{method:'POST',
          headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Session-Id':session.id,'X-Session-Mode':session.mode},
          body:JSON.stringify(payload)});
        if (!res.ok) throw Error('HTTP '+res.status);
        const j = await res.json(); ingestRev = j.rev || ingestRev+1; cloudOk = true;
      } catch(e) { cloudOk = false; }
      finally {
        ingestPending = false;
        // 送信中に更新が来ていたら最新状態をもう一度送る（終了イベントの取りこぼし防止）
        if (ingestQueued) { ingestQueued = false; save(); }
      }
      if (!cloudOk) state('クラウド保存に失敗しました。画面を開いたまま再送します。');
    });
  }
  // Record the same events that drive the radar, including arrival and medal actions.
  const originalLog = FieldLog.log.bind(FieldLog);
  FieldLog.log = (type, data = {}, force = false) => {
    const row = originalLog(type, data, force);
    if (active && row && type !== 'geo') event('radar', {row});
    return row;
  };
  const originalGeo = FieldLog.logGeo.bind(FieldLog);
  FieldLog.logGeo = (raw, source) => {
    if (active && session.mode === 'field' && raw?.coords) {
      const c = raw.coords;
      point({lat:c.latitude,lng:c.longitude,acc:c.accuracy,t:raw.timestamp || Date.now(),
        speed:c.speed,heading:c.heading,altitude:c.altitude,source:'gps'});
    }
    return originalGeo(raw, source);
  };
  function point(p) {
    if (!active || Date.now() - lastPoint < 1000) return;
    lastPoint = Date.now();
    const d = haversineKm(p.lat,p.lng,target.lat,target.lng)*1000;
    session.points.push({...p, distance_m:d});
    $('fieldMetrics').textContent = `大窪まで ${Math.round(d)}m / 精度 ±${Math.round(p.acc)}m / ${session.points.length}点`;
    if (d <= 500 && p.acc <= 100 && arrivedAt === null) { arrivedAt = Date.now(); event('target_range', {distance_m:d, accuracy_m:p.acc, source:p.source}); }
    if (arrivedAt !== null && d > 700 && p.acc <= 100 && session.mode === 'field') {
      if (exitSince === null) exitSince = Date.now();
      if (Date.now()-exitSince > 60000 && Date.now()-arrivedAt > 95000) setTimeout(finish,0);
    } else exitSince = null;
    save().catch(() => state('端末内の保存に失敗しました。'));
  }
  window.addEventListener('field-gps-error', e => {
    event('gps_error', e.detail);
    state('GPS を取得できません。位置情報の許可と通信を確認してください。');
  });
  document.addEventListener('visibilitychange', () => {
    if (active) event('visibility', {value:document.visibilityState});
    if (active && document.visibilityState === 'visible') keepAwake();
  });
  async function keepAwake() { try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch (_) {} }
  async function cameraStart() {
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    const v = $('fieldPreview'); v.srcObject = stream; v.hidden = false; await v.play();
  }
  // 写真・動画は端末に保持しない。base64化してJSON経由でR2へ送る。
  const b64 = blob => new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.readAsDataURL(blob);});
  async function pushFile(name, blob) {
    if (!session) return;
    session.files.push({name, ts:stamp(), b64:await b64(blob)});
    state(`クラウドに保存中…（${name}）`);
    await save();
  }
  function photo(n) {
    const v = $('fieldPreview');
    if (!stream || !v.videoWidth) return;
    const c = document.createElement('canvas'); c.width=v.videoWidth; c.height=v.videoHeight;
    c.getContext('2d').drawImage(v,0,0);
    c.toBlob(blob => { if (blob) pushFile(`l9-ishizaki-${n}.jpg`, blob); },'image/jpeg',0.85);
  }
  function capture() {
    if (!stream || captured) return;
    captured = true; photo(1); photoTimers = [setTimeout(()=>photo(2),5000),setTimeout(()=>photo(3),10000)];
    if (!window.MediaRecorder) {event('video_unavailable'); return;}
    try {
      const mime = ['video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
      media = new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
      const chunks = [];
      mediaDone = new Promise(resolve => {
      media.ondataavailable = e => {if(e.data.size) chunks.push(e.data);};
      media.onstop = async () => {
        const type = media.mimeType || 'video/webm';
        await pushFile('l10-demo-video.'+(type.includes('mp4')?'mp4':'webm'), new Blob(chunks,{type})).catch(()=>{});
        resolve();
      };
      });
      media.start(1000); mediaTimer=setTimeout(()=>{if(media.state==='recording')media.stop();},90000);
    } catch (e) { mediaDone=Promise.resolve(); event('video_error',{message:String(e)}); }
  }
  async function captureRadarImage(n) {
    if (!active || session.mode!=='field' || inRangeSpot?.id!==target.id) return;
    if (session.files.some(f=>f.name===`g4-arrival-${n}.png`)) return;
    const svg=$('radar').cloneNode(true), original=$('radar').querySelectorAll('*'), copy=svg.querySelectorAll('*');
    const styles=['fill','stroke','stroke-width','font-size','font-family','font-weight','opacity'];
    original.forEach((el,i)=>{const css=getComputedStyle(el);styles.forEach(k=>copy[i].style.setProperty(k,css.getPropertyValue(k)));});
    svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('width','400');svg.setAttribute('height','400');
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
    try {
      const img=new Image();img.src=url;await img.decode();
      const canvas=document.createElement('canvas');canvas.width=800;canvas.height=620;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#10251b';ctx.fillRect(0,0,800,620);ctx.drawImage(img,200,8,400,400);
      ctx.fillStyle='#effaf0';ctx.font='bold 30px sans-serif';ctx.fillText('民謡レーダー  到達',28,445);
      ctx.font='23px sans-serif';
      const lines=[$('cardSong').textContent+' / '+$('cardPlace').textContent,
        `距離 ${Math.round((inRangeSpot?._dist||0)*1000)}m / 精度 ±${Math.round(window.fieldAccuracy||0)}m`,stamp(),'レーダー表示から生成した画像'];
      lines.forEach((t,i)=>ctx.fillText(t,28,484+i*34,744));
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(blob && active) await pushFile(`g4-arrival-${n}.png`, blob);
    } catch(e) {event('radar_image_error',{message:String(e)});} finally {URL.revokeObjectURL(url);}
  }
  // The radar's own range event starts capture.
  const logEvent = FieldLog.logEvent.bind(FieldLog);
  FieldLog.logEvent = (name, data = {}, force = false) => {
    const row = logEvent(name,data,force);
    if (active && session.mode === 'field' && name === 'enter_range' && data.spotId === target.id) {
      capture();
      setTimeout(()=>captureRadarImage(1),100);
      photoTimers.push(setTimeout(()=>captureRadarImage(2),10000));
    }
    return row;
  };
  function runSimulation() {
    simMode = true; document.body.classList.add('simmode');
    $('simBadge').textContent = '仮想テスト中';
    let i = 0;
    const tick = () => {
      const fraction = i <= 10 ? (10-i)/10 : (i-10)/10;
      myPos = {lat:target.lat-0.01*fraction,lng:target.lng-0.01*fraction};
      point({lat:myPos.lat,lng:myPos.lng,acc:0,t:Date.now(),source:'simulation'});
      render();
      if (++i > 20) {clearInterval(timer); timer=null; finish();}
    };
    tick(); timer = setInterval(tick,2000);
  }
  $('fieldStart').onclick = async () => {
    if (active) return;
    const mode = $('fieldMode').value;
    if (mode==='field' && (!navigator.geolocation || !isSecureContext)) {state('HTTPS と GPS が必要です。');return;}
    try {
      if (mode==='field' && $('fieldCamera').checked) await cameraStart();
      window.__fieldSessionRef.points = []; // 掛け合わせ表示と配列を共有
      session = {id:crypto.randomUUID(),mode,started:stamp(),points:window.__fieldSessionRef.points,events:[],files:[],feedback:{beh:questions.map(()=>null),judge:'',issue:''}};
      active=true; arrivedAt=null; exitSince=null; lastPoint=0; captured=false; ingestRev=0;
      $('fieldStart').disabled=true; $('fieldMode').disabled=true; $('fieldCamera').disabled=true;
      $('fieldEnd').disabled=false; $('fieldDownload').disabled=true;
      event('session_start',{mode}); await keepAwake();
      state(mode==='test'?'仮想テストを記録中':'GPS とレーダーを記録中');
      if (mode==='test') runSimulation(); else await startGeo();
    } catch (e) {
      stream?.getTracks().forEach(t=>t.stop()); stream=null; $('fieldPreview').hidden=true;
      state('開始できませんでした。権限を確認してください。 '+e.message);
    }
  };
  async function finish() {
    if (!active) return;
    active=false; clearInterval(timer); clearTimeout(mediaTimer); photoTimers.forEach(clearTimeout);
    if (window.fieldWatch != null) {navigator.geolocation.clearWatch(window.fieldWatch); window.fieldWatch=null;}
    if (media?.state==='recording') media.stop();
    await mediaDone;
    stream?.getTracks().forEach(t=>t.stop()); stream=null; $('fieldPreview').hidden=true;
    try {await wake?.release();} catch (_) {}
    session.ended=stamp(); event('session_end'); await save(); await uploadQueue; // 送信予約済みの分も含めて完了を待つ
    $('fieldEnd').disabled=true;
    $('fieldNew').hidden=false;
    $('feedbackPanel').open=true;
    state(cloudOk ? '記録終了。クラウドに保存しました。' : '記録終了。クラウド保存に失敗・画面を開いたまま待つと再送します。');
  }
  $('fieldEnd').onclick = finish;
  $('fieldNew').onclick = () => location.reload();
  const eventBox = $('fieldEvents');
  eventBox.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (!session) { $('feedbackState').textContent='先に記録を開始してください。'; return; }
    event('feedback_event',{kind:b.dataset.kind,note:$('fieldNote').value}); $('fieldNote').value='';
    $('feedbackState').textContent='体験を記録しました。';
  });
  const behaviorBox = $('behaviorQuestions');
  questions.forEach((q,i) => {
    const row=document.createElement('div'); row.className='behavior';
    const label=document.createElement('div'); label.textContent=q; row.append(label);
    ['Yes','No'].forEach(v=>{
      const b=document.createElement('button'); b.textContent=v; b.dataset.index=i; b.dataset.value=v; b.setAttribute('aria-pressed','false');
      b.onclick=()=>{if(!session)return;session.feedback.beh[i]=v;restoreFeedback();save().catch(()=>{});}; row.append(b);
    }); behaviorBox.append(row);
  });
  function restoreFeedback() {
    if (!session?.feedback) return;
    behaviorBox.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(session.feedback.beh[+b.dataset.index]===b.dataset.value)));
    $('fieldJudge').value=session.feedback.judge||''; $('fieldIssue').value=session.feedback.issue||'';
  }
  $('fieldFeedback').onclick=async()=>{
    if (!session) return;
    session.feedback.judge=$('fieldJudge').value; session.feedback.issue=$('fieldIssue').value;
    event('feedback_saved',{feedback:structuredClone(session.feedback)}); await save().catch(()=>{});
    $('feedbackState').textContent='フィードバックを保存しました。';
    if (session.ended) await upload();
  };
  ['fieldJudge','fieldIssue'].forEach(id=>$(id).addEventListener('input',()=>{
    if (!session) return;
    session.feedback.judge=$('fieldJudge').value; session.feedback.issue=$('fieldIssue').value;
    save().catch(()=>{});
  }));
  function crc32(bytes) {
    let c=0xffffffff; for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;
  }
  async function zip() {
    const enc=new TextEncoder(), s=session;
    const clean={...s,files:s.files.map(f=>({name:f.name,ts:f.ts}))}; // b64実体はJSON送信済み・ZIPにはメタのみ
    const geo={type:'FeatureCollection',features:s.points.length>=2?[{type:'Feature',properties:{mode:s.mode,spot_id:target.id},geometry:{type:'LineString',coordinates:s.points.map(p=>[p.lng,p.lat])}}]:[]};
    const trail={points:[...s.points].sort((a,b)=>a.t-b.t).map(p=>({lat:p.lat,lon:p.lng,
      tst:new Date(p.t).toISOString(),acc:p.acc,src:s.mode==='test'?'sim':'latlng'}))};
    const files=[{name:'g5-gps-log.json',data:new TextEncoder().encode(JSON.stringify(clean,null,2))},
      {name:'radar-events.jsonl',data:new TextEncoder().encode(s.events.map(e=>JSON.stringify(e)).join('\n')+'\n')},
      {name:'trailme-points.json',data:new TextEncoder().encode(JSON.stringify(trail,null,2))},
      {name:'g5-track.geojson',data:new TextEncoder().encode(JSON.stringify(geo))},
      ...s.files.filter(f=>f.b64).map(f=>({name:f.name,data:new Uint8Array(atob(f.b64))}))];
    const parts=[],central=[];let offset=0,clen=0;
    for(const f of files){
      const name=enc.encode(f.name),data=f.data,crc=crc32(data);
      const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);parts.push(h,data);
      const z=new Uint8Array(46+name.length),w=new DataView(z.buffer);
      w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);z.set(name,46);central.push(z);offset+=h.length+data.length;clen+=z.length;
    }
    const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,clen,true);e.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:'application/zip'});
  }
  // VON-70: uploadは /ingest への最新状態の上書き送信。フィードバック保存時に呼ばれる。
  function upload() {
    if (!token || !session?.ended) {state('送信用リンクから開くとクラウドに保存できます。');return Promise.resolve();}
    uploadQueue = uploadQueue.then(() => save());
    return uploadQueue.then(()=>{
      state('クラウドに保存しました。フィードバックの保存で更新できます。');
      $('fieldFeedback').disabled = true;
    });
  }
  // 予備の端末内ダウンロード（クラウド不通時のバックアップ用・filesはメタのみ）
  $('fieldDownload').onclick=async()=>{
    if(!session)return;const url=URL.createObjectURL(await zip()),a=document.createElement('a');
    a.href=url;a.download=`minyo-${session.mode}-${session.id}.zip`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
})();
