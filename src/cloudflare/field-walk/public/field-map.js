(() => {
  'use strict';
  const rad=Math.PI/180, tiles=new Map(), rivers=[], pins=[];
  let pinHits=[];
  let grid=null, area=null, generation=0, scale=1, drawArgs=null;
  const xy=(lat,lon,z=15)=>{const n=256*2**z;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*n];};
  const $=id=>document.getElementById(id);
  fetch('data/waterways.geojson').then(r=>r.json()).then(d=>{rivers.push(...d.features); redraw();}).catch(()=>{});
  fetch('data/pins-20261224.json').then(r=>r.json()).then(d=>{pins.push(...(Array.isArray(d)?d:d.pins||[])); redraw();}).catch(()=>{});
  async function load(a) {
    if(area===a && grid) return;
    area=a; grid=null; tiles.clear(); const gen=++generation;
    try {
      const g=await (await fetch('/map-grid?area='+a)).json();
      if(gen!==generation)return; grid=g;
      const jobs=[];
      for(let y=g.ymin;y<=g.ymax;y++)for(let x=g.xmin;x<=g.xmax;x++)jobs.push([x,y]);
      async function worker(){
        while(jobs.length && gen===generation){
          const [x,y]=jobs.shift();
          await Promise.all(['std','pale'].map(style=>new Promise(resolve=>{
            const im=new Image(); im.onload=()=>{if(gen===generation){tiles.set(style+'/'+x+'/'+y,im);redraw();}resolve();};
            im.onerror=resolve; im.src='/map/'+style+'/'+g.z+'/'+x+'/'+y;
          })));
        }
      }
      await Promise.all(Array.from({length:6},worker));
    } catch (_) {grid=null;}
  }
  function draw(canvas,p,t,trail,sun,range) {
    if(!canvas || !t)return;
    const c=canvas.getContext('2d'), W=canvas.width,H=canvas.height;
    const goal=xy(t.lat,t.lng), me=p?xy(p.lat,p.lng):goal;
    const center=range?goal:[(goal[0]+me[0])/2,(goal[1]+me[1])/2];
    const mpp=40075016.686*Math.cos(t.lat*rad)/(256*2**15);
    const fit=range?Math.min(W,H)*0.72/(1000/mpp):Math.min(1,Math.min(W,H)*0.70/Math.max(80,Math.abs(goal[0]-me[0]),Math.abs(goal[1]-me[1])));
    const s=fit*(range?1:scale);
    const X=x=>W/2+(x-center[0])*s, Y=y=>H/2+(y-center[1])*s;
    const project=(lat,lon)=>{const [x,y]=xy(lat,lon);return [X(x),Y(y)];};
    c.fillStyle='#dfe6df';c.fillRect(0,0,W,H);
    const style=$('baseLayer').value;
    if(grid)for(let y=grid.ymin;y<=grid.ymax;y++)for(let x=grid.xmin;x<=grid.xmax;x++){
      const im=tiles.get(style+'/'+x+'/'+y);if(im)c.drawImage(im,X(x*256),Y(y*256),256*s+0.5,256*s+0.5);
    }
    if($('riverLayer').checked){
      c.strokeStyle='#0084bd';c.lineWidth=3;
      for(const f of rivers){c.beginPath();let first=true;for(const [lon,lat] of f.geometry.coordinates){
        const [x,y]=project(lat,lon);if(first){c.moveTo(x,y);first=false;}else c.lineTo(x,y);
      }c.stroke();}
    }
    pinHits=[];
    if($('pinLayer')?.checked&&pins.length){
      pins.forEach((pn,i)=>{const [x,y]=project(pn.lat,pn.lng);
        pinHits.push({x,y,i,pn});
        c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fillStyle='#1f8a5a';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
        c.fillStyle='#fff';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText(String(i+1),x,y+4);c.textAlign='start';
      });
    }
    const [gx,gy]=project(t.lat,t.lng);
    c.beginPath();c.arc(gx,gy,500/mpp*s,0,Math.PI*2);c.fillStyle='rgba(255,137,0,.12)';c.fill();
    c.strokeStyle='#df7200';c.lineWidth=3;c.setLineDash([8,5]);c.stroke();c.setLineDash([]);
    if($('trailLayer').checked && trail?.length>1){
      c.beginPath();trail.forEach((v,i)=>{const [x,y]=project(v.lat,v.lng);i?c.lineTo(x,y):c.moveTo(x,y);});
      c.strokeStyle='#1661d5';c.lineWidth=4;c.stroke();
    }
    function label(x,y,txt,color){
      c.font='bold 23px sans-serif';const w=c.measureText(txt).width+18;
      x=Math.max(3,Math.min(W-w-3,x));y=Math.max(32,Math.min(H-4,y));
      c.fillStyle='white';c.fillRect(x,y-26,w,32);c.fillStyle=color;c.fillText(txt,x+9,y-3);
    }
    c.fillStyle='#f58200';c.strokeStyle='#fff';c.lineWidth=3;c.fillRect(gx-12,gy-12,24,24);c.strokeRect(gx-12,gy-12,24,24);
    label(gx+15,gy-12,'目的地 '+t.short,'#9a4500');
    if(p){
      const [px,py]=project(p.lat,p.lng);
      c.beginPath();c.arc(px,py,16,0,Math.PI*2);c.fillStyle='#1769df';c.fill();c.strokeStyle='white';c.stroke();
      c.fillStyle='white';c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('人',px,py+6);c.textAlign='start';
      label(px+18,py+28,'自分','#1254b5');
      if($('sunLayer').checked && sun?.elevation>0){
        const a=sun.azimuth*rad;c.beginPath();c.moveTo(px,py);c.lineTo(px+75*Math.sin(a),py-75*Math.cos(a));
        c.strokeStyle='#c98700';c.lineWidth=5;c.stroke();label(px+75*Math.sin(a),py-75*Math.cos(a),'☀ 太陽','#825700');
      }
    }
    c.fillStyle='#172e32';c.font='bold 24px sans-serif';c.fillText('北 ↑',W-75,32);
  }
  function drawRange(p,t,trail,sun){
    const cv=$('rangeMap'),c=cv.getContext('2d'),W=cv.width,H=cv.height;
    const ky=110540,kx=111320*Math.cos(t.lat*rad);
    const distance=p?Math.hypot((p.lng-t.lng)*kx,(p.lat-t.lat)*ky):0;
    const s=Math.min(W,H)*.36/Math.max(500,distance*1.25);
    const project=(lat,lon)=>[W/2+(lon-t.lng)*kx*s,H/2-(lat-t.lat)*ky*s];
    c.fillStyle='#10251b';c.fillRect(0,0,W,H);
    c.strokeStyle='#294336';c.lineWidth=1;
    for(let i=0;i<W;i+=50){c.beginPath();c.moveTo(i,0);c.lineTo(i,H);c.stroke();}
    for(let i=0;i<H;i+=50){c.beginPath();c.moveTo(0,i);c.lineTo(W,i);c.stroke();}
    const [gx,gy]=project(t.lat,t.lng);
    if($('rangeRadius').checked){
      c.beginPath();c.arc(gx,gy,500*s,0,Math.PI*2);c.fillStyle='#ffad3420';c.fill();
      c.strokeStyle='#ffad42';c.lineWidth=3;c.setLineDash([9,6]);c.stroke();c.setLineDash([]);
    }
    if($('rangeTrail').checked&&trail?.length>1){
      c.beginPath();trail.forEach((v,i)=>{const [x,y]=project(v.lat,v.lng);i?c.lineTo(x,y):c.moveTo(x,y);});
      c.strokeStyle='#4da3ff';c.lineWidth=4;c.stroke();
    }
    const [px,py]=p?project(p.lat,p.lng):[gx,gy];
    if(p){
      c.beginPath();c.moveTo(px,py);c.lineTo(gx,gy);c.strokeStyle='#9fcdb0';c.lineWidth=2;c.setLineDash([6,7]);c.stroke();c.setLineDash([]);
    }
    function label(txt,x,y,color='#e7f4e9'){
      c.font='bold 22px sans-serif';c.fillStyle=color;c.textAlign='start';
      const w=c.measureText(txt).width;x=Math.max(8,Math.min(W-w-8,x));y=Math.max(26,Math.min(H-8,y));c.fillText(txt,x,y);
    }
    function ray(bearing,txt,color){
      const a=bearing*rad,x=px+105*Math.sin(a),y=py-105*Math.cos(a);
      c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=4;c.stroke();label(txt,x+8,y-8,color);
    }
    if(p&&$('rangeSun').checked&&sun?.elevation>0)ray(sun.azimuth,'太陽','#ffd05a');
    if(pins.length&&$('pinLayer')?.checked){
      pins.forEach((pn,i)=>{const [x,y]=project(pn.lat,pn.lng);
        c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fillStyle='#66d9a8';c.fill();
        c.fillStyle='#c9f5df';c.font='10px sans-serif';c.textAlign='center';c.fillText(String(i+1),x,y-8);c.textAlign='start';
      });
    }
    if($('rangeLandmarks').checked&&t.id==='wakayama-okubo-jitsuki'){
      const bearing=(lat,lon)=>{const a=(lon-p.lng)*rad;return (Math.atan2(Math.sin(a)*Math.cos(lat*rad),
        Math.cos(p.lat*rad)*Math.sin(lat*rad)-Math.sin(p.lat*rad)*Math.cos(lat*rad)*Math.cos(a))/rad+360)%360;};
      ray(bearing(34.125775,135.159975),'加茂郷駅','#b8dfbd');
      ray(bearing(34.1088028,135.1454611),'海側の目安','#71c9ef');
    }
    c.fillStyle='#f58200';c.strokeStyle='white';c.lineWidth=3;c.fillRect(gx-12,gy-12,24,24);c.strokeRect(gx-12,gy-12,24,24);
    label('目的地',gx+17,gy-15,'#ffbd70');
    if(p){
      c.beginPath();c.arc(px,py,15,0,Math.PI*2);c.fillStyle='#1769df';c.fill();c.strokeStyle='white';c.stroke();
      label('自分',px+18,py+25,'#80bcff');
    }else label('GPS 取得後に自分を表示',18,H-20);
    label('北 ↑',W-70,30);
  }
  function redraw(){if(!drawArgs)return;const [p,t,trail,sun]=drawArgs;draw($('guideMap'),p,t,trail,sun,false);drawRange(p,t,trail,sun);}
  $('zoomIn').onclick=()=>{scale=Math.min(4,scale*1.5);redraw();};
  $('zoomOut').onclick=()=>{scale=Math.max(.25,scale/1.5);redraw();};
  $('recenter').onclick=()=>{scale=1;redraw();};
  ['baseLayer','riverLayer','trailLayer','sunLayer','pinLayer'].forEach(id=>$(id).onchange=redraw);
  $('guideMap').addEventListener('click',e=>{
    const r=e.target.getBoundingClientRect();
    const mx=(e.clientX-r.left)*e.target.width/r.width, my=(e.clientY-r.top)*e.target.height/r.height;
    let best=null;
    for(const h of pinHits){const d=Math.hypot(h.x-mx,h.y-my);if(d<22&&(!best||d<best.d))best={...h,d};}
    if(best&&$('pinInfo'))$('pinInfo').textContent='ピン '+(best.i+1)+'｜緯度 '+best.pn.lat+'／経度 '+best.pn.lng+(best.pn.label?'｜'+best.pn.label:'');
  });
  ['rangeRadius','rangeTrail','rangeSun','rangeLandmarks'].forEach(id=>$(id).onchange=redraw);
  window.FieldMap={load,render:(...args)=>{drawArgs=args;redraw();}};
})();
