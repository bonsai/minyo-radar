(() => {
  'use strict';
  const $=id=>document.getElementById(id), token=new URLSearchParams(location.hash.slice(1)).get('token');
  const targets={
    kainan:{id:'wakayama-okubo-jitsuki',lat:34.112987,lng:135.207681,short:'海南・大窪',name:'大窪の地搗唄'},
    arida:{id:'wakayama-arida-mikan',lat:34.0831,lng:135.1276,short:'有田',name:'有田みかん摘み唄'}
  };
  let area='kainan', target=targets.kainan, session=null, active=false, seq=0, queue=[], draining=null;
  let trail=[], lastGps=0, lastVoice=0, lastPhrase='', voice=false, automatic=true, stage='map', timer=null, wake=null;
  let stream=null, recorder=null, mediaWork=Promise.resolve(), mediaDone=Promise.resolve(), mediaTimer=null, photos=[], captured=false;
  let heading=null, orientationHandler=null, cameraUsers=new Set(), ending=false, retryTimer=null, retryDelay=1500;
  let walkAnchor=null, walked=0, nextWalk=20, walkCount=0, lastReaction=0, initialDistance=null;
  let cameraFacing='environment';
  let veiled=false, safetyMap=false, clueTier=-1, clueSpeech='';
  let gpsPreview=false;
  let lastSuggested=null;
  const cheers=[
    'いいペースです。周りを見ながら進みましょう。',
    '歩みが記録されています。安全な道を選んでください。',
    'その調子です。川や橋の位置も確かめてみましょう。',
    '一歩ずつ進んでいます。疲れたら休んでください。',
    '景色の変化も楽しんでください。'
  ];
  function walkingReaction(p){
    if(p.acc==null||p.acc>100)return;
    const distance=haversineKm(p.lat,p.lng,target.lat,target.lng)*1000;
    if(initialDistance===null)initialDistance=Math.max(1,distance);
    const progress=Math.max(0,Math.min(1,1-distance/initialDistance));
    $('tanukiTrail').hidden=false;
    $('tanukiTrail').style.setProperty('--walk-progress',(progress*100)+'%');
    $('tanukiTrail').setAttribute('aria-label','目的地への近さ '+Math.round(progress*100)+'%');
    if(!walkAnchor){walkAnchor=p;return;}
    const delta=haversineKm(walkAnchor.lat,walkAnchor.lng,p.lat,p.lng)*1000;
    const seconds=(p.t-walkAnchor.t)/1000;
    if(seconds<=0)return;
    const simulated=p.source==='simulation';
    if(!simulated && delta>Math.max(35,seconds*4+Math.min(p.acc,40))) {walkAnchor=p;return;}
    const threshold=simulated?10:Math.max(12,Math.min(30,p.acc*0.6));
    if(delta<threshold)return;
    walkAnchor=p;walked+=delta;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches && $('tanuki').animate)
      $('tanuki').animate([{transform:'translateY(0) rotate(0)'},{transform:'translateY(-7px) rotate(-7deg)'},
        {transform:'translateY(0) rotate(0)'}],{duration:480,easing:'ease-out'});
    if(walked<nextWalk)return;
    if(!simulated && Date.now()-lastReaction<15000)return;
    const msg=cheers[walkCount%cheers.length];walkCount++;lastReaction=Date.now();
    $('walkBubble').textContent=(simulated?'仮想歩行 ':'歩行 ')+Math.round(walked)+'m　'+msg;
    record('navigation',{reaction:msg,walked_m:Math.round(walked),source:p.source});
    if(voice && Date.now()-lastVoice>45000){speak(msg);lastVoice=Date.now();}
    nextWalk=walked<75?75:walked<150?150:walked<300?300:Math.ceil((walked+1)/250)*250;
  }
  const now=()=>new Date().toISOString(), rad=Math.PI/180, norm=x=>(x%360+360)%360, signed=x=>((x+540)%360)-180;
  $('radarPanel').append($('view-discover'));
  $('rangePanel').append($('card'));
  const state=s=>$('fieldState').textContent=s;
  function positionStatus(p){
    if(!p){$('positionStatus').textContent='GPS 未取得';$('positionCoords').textContent='未取得';return;}
    const simulated=simMode, acc=window.fieldAccuracy;
    $('positionStatus').textContent=simulated?'仮想位置':('GPS 取得済み・'+(acc==null?'精度不明':'精度 ±'+Math.round(acc)+'m'));
    $('positionCoords').textContent=p.lat.toFixed(6)+', '+p.lng.toFixed(6);
    $('positionBtn').textContent=active?'GPS 記録中':'位置取得を停止';
    $('positionBtn').disabled=active;
  }
  $('positionBtn').onclick=async()=>{
    if(active)return;
    if(gpsPreview){
      if(window.fieldWatch!=null)navigator.geolocation.clearWatch(window.fieldWatch);
      window.fieldWatch=null;gpsPreview=false;myPos=null;
      $('positionBtn').textContent='現在位置を取得';positionStatus(null);render();return;
    }
    if(!navigator.geolocation||!isSecureContext){$('positionStatus').textContent='HTTPS と位置情報が必要です。';return;}
    gpsPreview=true;$('positionStatus').textContent='位置情報の許可を確認中…';$('positionBtn').textContent='位置取得を停止';
    await startGeo();
  };
  window.addEventListener('field-gps-error',()=>{
    $('positionStatus').textContent='GPS を取得できません。端末とブラウザーの位置情報許可を確認してください。';
  });
  const dirs=['北','北東','東','南東','南','南西','西','北西'];
  const direction=b=>dirs[Math.round(norm(b)/45)%8];
  function solar(lat,lon,date=new Date()){
    const start=Date.UTC(date.getUTCFullYear(),0,0), day=Math.floor((date-start)/86400000);
    const g=2*Math.PI/365*(day-1+(date.getUTCHours()-12)/24);
    const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
    const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
    const minutes=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
    const h=(norm((minutes+eq+4*lon)/4)-180)*rad, l=lat*rad;
    const elevation=Math.asin(Math.max(-1,Math.min(1,Math.sin(l)*Math.sin(dec)+Math.cos(l)*Math.cos(dec)*Math.cos(h))))/rad;
    const azimuth=norm(Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(l)-Math.tan(dec)*Math.cos(l))/rad+180);
    return {azimuth,elevation};
  }
  function guidance(p){
    if(!p)return null;
    const distance=haversineKm(p.lat,p.lng,target.lat,target.lng)*1000;
    const bearing=bearingDeg(p.lat,p.lng,target.lat,target.lng);
    const sun=solar(p.lat,p.lng), delta=signed(bearing-sun.azimuth);
    return {distance,bearing,sun,delta};
  }
  function record(kind,data){
    if(!session)return;
    queue.push({session_id:session.id,mode:session.mode,seq:seq++,kind,at:now(),data});
    drain();
  }
  async function post(path,body){
    const res=await fetch(path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!res.ok)throw Error('HTTP '+res.status);
    return res.json();
  }
  function drain(){
    if(draining)return draining;
    clearTimeout(retryTimer);
    draining=(async()=>{
      while(queue.length){
        try {await post('/api/records',queue[0]);queue.shift();retryDelay=1500;}
        catch(e){state('クラウド送信待ち '+queue.length+' 件。画面を閉じずに通信を確認してください。');
          retryTimer=setTimeout(()=>drain(),retryDelay);retryDelay=Math.min(30000,retryDelay*2);return false;}
      }
      return true;
    })().finally(()=>{draining=null;});
    return draining;
  }
  window.addEventListener('online',()=>drain());
  window.addEventListener('beforeunload',e=>{if(active||queue.length||ending){e.preventDefault();e.returnValue='';}});
  const originalLog=FieldLog.log.bind(FieldLog);
  FieldLog.log=(type,data={},force=false)=>{
    const row=originalLog(type,data,force);
    if(active && row && type!=='geo') record('radar',{row});
    return row;
  };
  const originalGeo=FieldLog.logGeo.bind(FieldLog);
  FieldLog.logGeo=(raw,source)=>{
    if(active && session.mode==='field' && raw?.coords){
      const c=raw.coords;
      point({lat:c.latitude,lng:c.longitude,acc:c.accuracy,t:raw.timestamp||Date.now(),
        heading:c.heading,speed:c.speed,altitude:c.altitude,source:'gps'});
    }
    return originalGeo(raw,source);
  };
  function point(p){
    if(!active || p.t-lastGps<1000)return;
    lastGps=p.t;
    walkingReaction(p);
    const g=guidance(p);
    trail.push({lat:p.lat,lng:p.lng});if(trail.length>5000)trail.shift();
    record('gps',{...p,distance_m:g.distance,trailme:{lat:p.lat,lon:p.lng,tst:new Date(p.t).toISOString(),
      acc:p.acc,src:p.source==='gps'?'latlng':'sim'}});
    $('fieldMetrics').textContent='GPS・トレイル '+trail.length+' 点 / 精度 '+(p.acc==null?'不明':'±'+Math.round(p.acc)+'m')+
      ' / 送信待ち '+queue.length+' 件';
  }
  function selectStage(s,manual=false){
    if(veiled&&!safetyMap&&s==='map')s='radar';
    if(stage!==s){stage=s;if(active)record('navigation',{stage:s,automatic});}
    document.body.dataset.stage=s;
    $('mapPanel').hidden=s!=='map';$('radarPanel').hidden=s!=='radar'||(veiled&&!safetyMap);$('rangePanel').hidden=s!=='range';$('xrPanel').hidden=s!=='xr';
    $('cluePanel').hidden=!(veiled&&!safetyMap&&['radar','range','xr'].includes(s));
    $('safetyMap').hidden=!veiled;
    document.body.dataset.veiled=String(veiled);document.body.dataset.safetyMap=String(safetyMap);
    document.querySelectorAll('#guideTabs button').forEach(b=>{
      b.hidden=veiled&&!safetyMap&&b.dataset.stage==='map';
      if(b.dataset.stage==='radar')b.textContent=veiled&&!safetyMap?'手掛かり':'レーダー';
    });
    if(veiled&&!safetyMap&&s!=='range')$('cluePanel').append($('card'));else $('rangePanel').append($('card'));
    document.querySelectorAll('#guideTabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.stage===s)));
    $('autoBtn').setAttribute('aria-pressed',String(automatic));
    $('autoBtn').textContent='AUTO '+(automatic?'ON':'OFF');
    if(s!=='xr')releaseCamera('xr');
  }
  document.querySelectorAll('#guideTabs button').forEach(b=>b.onclick=()=>selectStage(b.dataset.stage,true));
  $('autoBtn').onclick=()=>{
    automatic=!automatic;lastSuggested=null;
    $('autoBtn').setAttribute('aria-pressed',String(automatic));
    $('autoBtn').textContent='AUTO '+(automatic?'ON':'OFF');
    if(active)record('navigation',{automatic});
    if(automatic)updateGuide();
  };
  const relativeClue=(from,to)=>{
    const a=signed(to-from), n=Math.abs(a), side=a>=0?'右':'左';
    return n<25?'ほぼ正面':n<70?side+'斜め前':n<115?side+'側':n<155?side+'斜め後ろ':'ほぼ後ろ';
  };
  function updateClues(p,g){
    const day=g.sun.elevation>0, coast=bearingDeg(p.lat,p.lng,34.1088028,135.1454611);
    const station=bearingDeg(p.lat,p.lng,34.125775,135.159975);
    const sun=day?'影が伸びる向きを正面にすると、目的地は'+relativeClue(norm(g.sun.azimuth+180),g.bearing)+'。':
      '太陽は地平線の下です。方位と目印を参考にしてください。';
    const sea='海側の目安は下津駅方面（'+direction(coast)+'）。その向きを正面にすると目的地は'+relativeClue(coast,g.bearing)+'。';
    const landmark='加茂郷駅は'+direction(station)+'方面。目印が見えなくても無理に進まず、標識や安全な道を確認してください。';
    $('clueSun').textContent='☀ '+sun;$('clueSea').textContent='🌊 '+sea;$('clueLandmark').textContent='🚉 '+landmark;
    const tier=g.distance<=100?3:g.distance<=500?2:g.distance<=1000?1:0;
    if(area==='arida'){
      $('clueSea').textContent='🌊 有田の仮想テストです。海南の海側目印は使用しません。';
      $('clueLandmark').textContent='🚉 仮想位置で太陽の手掛かりを確認してください。';
    }
    clueSpeech=(day?sun:'太陽は地平線の下です。')+' '+(area==='kainan'?sea:'')+' '+
      (tier>=2?'周囲の安全を確かめてください。':area==='kainan'?landmark:'');
    if(tier!==clueTier){
      clueTier=tier;
      $('walkBubble').textContent=tier===3?'そろそろ到着圏内。足元と周囲を確かめよう。':
        tier===2?'気配が近づいたよ。目印と影を重ねてみよう。':'地図をしまって、影と海側の手掛かりを見てみよう。';
      if(voice&&active){speak(clueSpeech);lastVoice=Date.now();}
      if(active)record('navigation',{clue_tier:tier,mode:'landmark_sun_sea'});
    }
    $('guideText').textContent=tier>=2?'狸の手掛かりを確認してください。':'地図をしまいました。狸の手掛かりで進みましょう。';
    $('sunText').textContent=day?'☀ 太陽は'+direction(g.sun.azimuth)+'。影は'+direction(norm(g.sun.azimuth+180))+'。太陽を直接見ないでください。':'太陽は地平線の下です。';
    $('goalNeedle').style.display='none';
    $('xrOverlay').textContent='狸の手掛かりを確認。'+(tier===3?'周囲を見渡してください。':'安全な場所で方位を確認してください。');
    $('xrOverlay').classList.remove('has-heading');$('xrGoal').hidden=true;$('xrSun').hidden=true;
  }
  $('listenClue').onclick=()=>{speak(clueSpeech);lastVoice=Date.now();};
  $('safetyMap').onclick=()=>{
    safetyMap=!safetyMap;lastSuggested=null;
    $('safetyMap').textContent=safetyMap?'手掛かりに戻る':'安全のため地図を開く';
    selectStage(safetyMap?'map':'radar');
    if(active)record('navigation',{safety_map:safetyMap});
    updateGuide();
  };
  function updateGuide(){
    const p=myPos, g=guidance(p);
    if(p)positionStatus(p);
    $('targetInfo').textContent=target.name+'（'+target.short+'）'+(area==='arida'?'・仮想テスト':'・目的地は概略座標');
    if(!g){FieldMap.render(null,target,trail,null);return;}
    const good=simMode || (window.fieldAccuracy!=null && window.fieldAccuracy<=100);
    const d=g.distance, distance=d<1000?Math.round(d)+'m':(d/1000).toFixed(1)+'km';
    if(active&&!veiled&&good&&d<=500){
      veiled=true;safetyMap=false;clueTier=-1;lastSuggested=null;
      if(stage==='map')selectStage('radar');
    }
    $('guideText').textContent='目的地まで '+distance+'・'+direction(g.bearing)+'（真北から '+Math.round(g.bearing)+'°）'+(good?'':'・GPS精度を確認中');
    const sunVisible=g.sun.elevation>0;
    $('sunNeedle').setAttribute('transform','rotate('+g.sun.azimuth+' 90 90)');
    $('sunNeedle').style.display=sunVisible?'':'none';
    $('goalNeedle').setAttribute('transform','rotate('+g.bearing+' 90 90)');
    $('goalNeedle').style.display='';
    const relative=Math.abs(g.delta)<12?'ほぼ太陽の方向':('太陽の方向から'+(g.delta>0?'右':'左')+'へ約'+Math.round(Math.abs(g.delta))+'°');
    $('sunText').textContent=sunVisible?'☀ 太陽 '+direction(g.sun.azimuth)+'（'+Math.round(g.sun.azimuth)+'°） / 影は'+direction(norm(g.sun.azimuth+180))+
      ' / 目的地は'+relative+'。影を目印にし、太陽を直接見ないでください。':'太陽は地平線の下です。地図の北と方位を確認してください。';
    $('rangeStatus').textContent=good && d<=500?'圏内です。周囲と目的地を確認してください。':'圏外または GPS 精度不足です。';
    $('xrOverlay').textContent='目的地 '+distance+'・'+direction(g.bearing)+' '+Math.round(g.bearing)+'°'+
      (heading==null?' / 端末方位を取得できません':(' / カメラ方向から '+Math.round(signed(g.bearing-heading))+'°'))+
      (sunVisible?' / 太陽 '+Math.round(g.sun.azimuth)+'°':'');
    $('xrOverlay').style.setProperty('--arrow-angle',Math.max(-75,Math.min(75,signed(g.bearing-(heading??g.bearing))))+'deg');
    $('xrOverlay').classList.toggle('has-heading',heading!=null);
    function cameraMark(id,bearing,visible){
      const el=$(id),delta=heading==null?180:signed(bearing-heading);
      el.hidden=!visible || Math.abs(delta)>30;
      el.style.left=(50+delta/60*100)+'%';
    }
    cameraMark('xrGoal',g.bearing,true);cameraMark('xrSun',g.sun.azimuth,sunVisible);
    FieldMap.render(p,target,trail,g.sun);
    if(veiled&&!safetyMap)updateClues(p,g);
    const next=veiled&&!safetyMap?(good&&d<=100?'xr':good&&d<=500?'range':'radar'):
      good && d<=100 && (simMode || window.fieldAccuracy<=50)?'xr':good && d<=500?'range':d<=2000?'radar':'map';
    if(automatic&&!safetyMap&&next!==lastSuggested){lastSuggested=next;if(next!==stage)selectStage(next);}
    if(voice && active && !veiled){
      const phrase='目的地まで'+(d<1000?Math.round(d/10)*10+'メートル':(d/1000).toFixed(1)+'キロメートル')+
        '。'+direction(g.bearing)+'方向。'+(sunVisible?'太陽の方向から'+(g.delta>0?'右':'左')+'へ約'+Math.round(Math.abs(g.delta)/10)*10+'度。':'');
      if(d<=1000 && Date.now()-lastVoice>45000 && phrase!==lastPhrase){
        speak(phrase);lastVoice=Date.now();lastPhrase=phrase;
      }
    }
  }
  const originalRender=render;
  render=function(){originalRender();updateGuide();};
  function speak(s){
    if(!('speechSynthesis' in window))return;
    speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='ja-JP';speechSynthesis.speak(u);
  }
  $('voiceBtn').onclick=()=>{
    if(!('speechSynthesis' in window)){state('この端末は音声案内に対応していません。');return;}
    voice=!voice;$('voiceBtn').setAttribute('aria-pressed',String(voice));
    $('voiceBtn').textContent=voice?'音声案内を停止':'音声案内を有効にする';
    if(voice){speak('音声案内を有効にしました。目的地の近くで案内します。');lastVoice=0;}
    else speechSynthesis.cancel();
    if(active)record('navigation',{voice});
  };
  async function acquireCamera(user){
    if(!navigator.mediaDevices?.getUserMedia)throw Error('カメラを利用できません');
    if(!stream){
      cameraFacing=user==='record'?$('cameraFacing').value:'environment';
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:cameraFacing}},audio:false});
      cameraFacing=stream.getVideoTracks()[0]?.getSettings().facingMode||cameraFacing;
      $('fieldPreview').srcObject=stream;await $('fieldPreview').play();
    }
    cameraUsers.add(user);
  }
  function releaseCamera(user){
    cameraUsers.delete(user);
    if(!cameraUsers.size && stream){
      stream.getTracks().forEach(t=>t.stop());stream=null;$('fieldPreview').srcObject=null;
    }
    if(user==='xr'){
      $('xrStart').disabled=false;$('xrStop').disabled=true;
      if(orientationHandler){
        window.removeEventListener('deviceorientationabsolute',orientationHandler);
        window.removeEventListener('deviceorientation',orientationHandler);orientationHandler=null;heading=null;
      }
    }
  }
  async function orientation(){
    if(orientationHandler)return;
    if(typeof DeviceOrientationEvent==='undefined')return;
    if(typeof DeviceOrientationEvent.requestPermission==='function'){
      try{if(await DeviceOrientationEvent.requestPermission()!=='granted')return;}catch(_){return;}
    }
    let lastOrientation=0;
    orientationHandler=e=>{
      if(Date.now()-lastOrientation<150)return;lastOrientation=Date.now();
      if(e.beta==null||e.gamma==null)return;
      const b=e.beta*rad,g=e.gamma*rad;
      // Rear camera optical axis projected onto the horizontal plane.
      const x=-Math.sin(g),y=Math.sin(b)*Math.cos(g);
      if(Math.hypot(x,y)<0.25)return;
      let a;
      if(typeof e.webkitCompassHeading==='number'){
        // Safari reports the device top's magnetic heading.
        const topX=-Math.sin(e.alpha*rad)*Math.cos(b)+Math.cos(e.alpha*rad)*Math.sin(g)*Math.sin(b);
        const topY=Math.cos(e.alpha*rad)*Math.cos(b)+Math.sin(e.alpha*rad)*Math.sin(g)*Math.sin(b);
        const topHeading=Math.atan2(topX,topY)/rad;
        const rawCamera=Math.atan2(Math.cos(e.alpha*rad)*x-Math.sin(e.alpha*rad)*y,
          Math.sin(e.alpha*rad)*x+Math.cos(e.alpha*rad)*y)/rad;
        a=rawCamera+e.webkitCompassHeading-topHeading;
      } else if(e.absolute && e.alpha!=null){
        const alpha=e.alpha*rad;
        a=Math.atan2(Math.cos(alpha)*x-Math.sin(alpha)*y,Math.sin(alpha)*x+Math.cos(alpha)*y)/rad;
      } else return;
      heading=norm(a+(cameraFacing==='user'?180:0));updateGuide();
    };
    window.addEventListener('deviceorientationabsolute',orientationHandler);
    window.addEventListener('deviceorientation',orientationHandler);
  }
  $('xrStart').onclick=async()=>{
    try{
      const permission=orientation();
      await acquireCamera('xr');await permission;
      $('xrStart').disabled=true;$('xrStop').disabled=false;
      if(active)record('navigation',{camera:'started'});
    }catch(e){state('カメラを開始できません。許可を確認してください。 '+e.message);}
  };
  $('xrStop').onclick=()=>{releaseCamera('xr');if(active)record('navigation',{camera:'stopped'});};
  function base64(bytes){
    let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(s);
  }
  function saveMedia(blob,type,id,index){
    mediaWork=mediaWork.then(async()=>{
      const chunk=192*1024;
      for(let off=0;off<blob.size;off+=chunk){
        const bytes=new Uint8Array(await blob.slice(off,off+chunk).arrayBuffer());
        record('media',{type,id,index,offset:off,mime:blob.type,bytes:bytes.length,
          final_chunk:off+chunk>=blob.size,base64:base64(bytes)});
      }
    }).catch(e=>{record('error',{source:'media',message:String(e)});});
    return mediaWork;
  }
  function photo(n){
    const v=$('fieldPreview');if(!stream||!v.videoWidth){record('error',{source:'photo',message:'映像なし'});return;}
    const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;
    c.getContext('2d').drawImage(v,0,0);
    const p=new Promise(resolve=>c.toBlob(b=>{if(b)saveMedia(b,'photo','l9-'+n,0);resolve();},'image/jpeg',.88));
    photos.push(p);
  }
  function capture(){
    if(captured||!stream)return;captured=true;
    photo(1);[2,3].forEach(n=>{const id=setTimeout(()=>photo(n),(n-1)*5000);photoTimers.push(id);});
    if(recorder?.state==='recording')return;
    if(!window.MediaRecorder){record('error',{source:'video',message:'MediaRecorder unavailable'});return;}
    try{
      const mime=['video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
      recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);let i=0;
      mediaDone=new Promise(resolve=>{
        recorder.ondataavailable=e=>{if(e.data.size)saveMedia(e.data,'video','l10-video',i++);};
        recorder.onstop=()=>resolve();
        recorder.onerror=e=>record('error',{source:'video',message:String(e.error||e)});
      });
      recorder.start(5000);mediaTimer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop();},90000);
    }catch(e){record('error',{source:'video',message:String(e)});}
  }
  function startWalkVideo(){
    if(!stream||!window.MediaRecorder){record('error',{source:'walk_video',message:'動画記録非対応'});return;}
    try{
      const mime=['video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
      recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
      let index=0;
      mediaDone=new Promise(resolve=>{
        recorder.ondataavailable=e=>{if(e.data.size)saveMedia(e.data,'video','walk-video',index++);};
        recorder.onstop=()=>resolve();
        recorder.onerror=e=>record('error',{source:'walk_video',message:String(e.error||e)});
      });
      recorder.start(5000);
      $('walkPreviewVideo').srcObject=stream;$('walkPreview').hidden=false;
      $('walkPreviewVideo').play().catch(()=>{});
      record('navigation',{walk_video:'started',facing:cameraFacing,audio:false});
    }catch(e){mediaDone=Promise.resolve();record('error',{source:'walk_video',message:String(e)});}
  }
  const photoTimers=[];
  const originalEvent=FieldLog.logEvent.bind(FieldLog);
  FieldLog.logEvent=(name,data={},force=false)=>{
    const row=originalEvent(name,data,force);
    if(active && session.mode==='field' && name==='enter_range' && data.spotId===target.id){
      if($('fieldCamera').checked)capture();
      record('navigation',{arrival:true,spot_id:target.id});
    }
    return row;
  };
  async function awake(){
    try{if('wakeLock' in navigator)wake=await navigator.wakeLock.request('screen');}catch(_){}
  }
  document.addEventListener('visibilitychange',()=>{
    if(active){record('navigation',{visibility:document.visibilityState});if(document.visibilityState==='visible')awake();}
  });
  function simulate(){
    simMode=true;document.body.classList.add('simmode');$('simBadge').textContent='仮想テスト中';
    let i=0;
    const tick=()=>{
      const f=Math.max(0,(24-i)/24);
      myPos={lat:target.lat-.025*f,lng:target.lng-.015*f};window.fieldAccuracy=0;
      point({lat:myPos.lat,lng:myPos.lng,acc:0,t:Date.now(),source:'simulation'});render();
      if(++i>24){clearInterval(timer);timer=null;state('仮想到達。終了してクラウドに保存できます。');}
    };
    tick();timer=setInterval(tick,1200);
  }
  function updateArea(){
    area=$('fieldMode').value==='test'?$('testArea').value:'kainan';target=targets[area];window.fieldTargetId=target.id;
    $('testAreaLabel').hidden=$('fieldMode').value!=='test';
    $('fieldCamera').disabled=$('fieldMode').value==='test';
    $('walkVideo').disabled=$('fieldMode').value==='test';
    if($('walkVideo').disabled)$('walkVideo').checked=false;
    if($('fieldCamera').disabled)$('fieldCamera').checked=false;
    FieldMap.load(area);updateGuide();
  }
  $('fieldMode').onchange=updateArea;$('testArea').onchange=updateArea;
  $('fieldStart').onclick=async()=>{
    if(active||ending)return;
    if(!token){state('認証付きの専用リンクまたは QR から開いてください。');return;}
    const mode=$('fieldMode').value;
    if('speechSynthesis' in window && !voice){
      voice=true;$('voiceBtn').setAttribute('aria-pressed','true');
      $('voiceBtn').textContent='音声案内を停止';speak('案内を準備します。安全に歩きましょう。');
    }
    $('fieldStart').disabled=true;
    try{
      await post('/api/check',{check:true});
      if(mode==='field' && (!navigator.geolocation||!isSecureContext))throw Error('HTTPS と GPS が必要です');
      if(mode==='field' && ($('fieldCamera').checked||$('walkVideo').checked))await acquireCamera('record');
      updateArea();await loadSpots();
      session={id:crypto.randomUUID(),mode};seq=0;queue=[];trail=[];lastGps=0;captured=false;
      walkAnchor=null;walked=0;nextWalk=20;walkCount=0;lastReaction=0;initialDistance=null;
      veiled=false;safetyMap=false;clueTier=-1;clueSpeech='';
      $('safetyMap').textContent='安全のため地図を開く';
      $('tanukiTrail').hidden=true;
      $('walkBubble').textContent='準備できました。安全を確認して歩き始めましょう。';
      mediaWork=Promise.resolve();mediaDone=Promise.resolve();photos=[];photoTimers.length=0;
      active=true;ending=false;lastSuggested=null;simMode=false;
      const reuseGps=mode==='field'&&gpsPreview&&window.fieldWatch!=null;
      if(!reuseGps){if(window.fieldWatch!=null){navigator.geolocation.clearWatch(window.fieldWatch);window.fieldWatch=null;}myPos=null;}
      gpsPreview=false;inRangeSpot=null;
      $('positionBtn').disabled=true;$('positionBtn').textContent='GPS 記録中';
      $('fieldMode').disabled=true;$('testArea').disabled=true;$('fieldCamera').disabled=true;$('fieldEnd').disabled=false;
      $('walkVideo').disabled=true;$('cameraFacing').disabled=true;
      record('session_start',{area,target_id:target.id,target_lat:target.lat,target_lng:target.lng,
        coordinate_status:'approximate',mode,voice,camera:$('fieldCamera').checked,walk_video:$('walkVideo').checked});
      if(mode==='field' && $('walkVideo').checked)startWalkVideo();
      await awake();state(mode==='test'?'仮想テストを記録中':'GPS と案内を記録中');
      if(mode==='test')simulate();else if(!reuseGps)await startGeo();
    }catch(e){
      releaseCamera('record');$('fieldStart').disabled=false;state('開始できませんでした。 '+e.message);
    }
  };
  async function finalize(){
    if(!session||active)return;
    const ok=await drain();
    if(!ok||queue.length){$('retryUpload').hidden=false;return;}
    try{
      const result=await post('/api/finalize',{session_id:session.id,mode:session.mode,count:seq});
      state('クラウド JSON に保存しました。 '+result.key);$('retryUpload').hidden=true;
    }catch(e){state('集約保存を再試行してください。 '+e.message);$('retryUpload').hidden=false;}
  }
  $('fieldEnd').onclick=async()=>{
    if(!active||ending)return;
    ending=true;active=false;clearInterval(timer);clearTimeout(mediaTimer);
    $('walkBubble').textContent='おつかれさまでした。クラウド保存を確認しています。';
    if(window.fieldWatch!=null){navigator.geolocation.clearWatch(window.fieldWatch);window.fieldWatch=null;}
    gpsPreview=false;$('positionBtn').disabled=false;$('positionBtn').textContent='現在位置を取得';
    if(recorder?.state==='recording')recorder.stop();
    await mediaDone;
    // Let scheduled photos finish while the camera is still available.
    if(captured)for(let n=0;n<11000 && photoTimers.length;n+=250)await new Promise(r=>setTimeout(r,250));
    photoTimers.forEach(clearTimeout);await Promise.all(photos);await mediaWork;
    releaseCamera('record');releaseCamera('xr');
    $('walkPreviewVideo').srcObject=null;$('walkPreview').hidden=true;
    try{await wake?.release();}catch(_){}
    if(voice && 'speechSynthesis' in window)speechSynthesis.cancel();
    record('session_end',{});
    $('fieldEnd').disabled=true;$('feedbackPanel').open=true;state('クラウドに保存中…');
    await finalize();ending=false;
  };
  $('retryUpload').onclick=finalize;
  function feedback(data){
    if(!session){$('feedbackState').textContent='先に記録を開始してください。';return;}
    record('feedback',data);$('feedbackState').textContent='送信中…';
    (async()=>{const ok=await drain();$('feedbackState').textContent=ok?'送信しました。':'送信待ちです。通信を確認してください。';
      if(!active)await finalize();})();
  }
  $('fieldEvents').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    feedback({kind:b.dataset.kind,note:$('fieldNote').value});$('fieldNote').value='';
  });
  $('fieldFeedback').onclick=()=>feedback({kind:'summary',judge:$('fieldJudge').value,issue:$('fieldIssue').value});
  updateArea();selectStage('map');
  setInterval(updateGuide,15000);
})();
