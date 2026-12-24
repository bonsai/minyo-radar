(() => {
  'use strict';
  const $=id=>document.getElementById(id), rad=Math.PI/180;
  let grid=null, rivers=[], images=new Map(), generation=0, frame=0;
  const tileLon=x=>x/2**15*360-180;
  const tileLat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**15)))/rad;
  function repaint(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(typeof myPos==='undefined'||!myPos)return;
      const best=nearestSpot();if(!best)return;
      const d=Math.round(best.d*1000), b=bearingDeg(myPos.lat,myPos.lng,best.s.lat,best.s.lng);
      renderNavMap(best,b,d);renderNavInner(best,b,d);renderStoneMap(best.s);
    });
  }
  async function load(){
    const gen=++generation, area=$('openArea').value, style=$('openStyle').value;
    grid=null;images.clear();$('openMapStatus').textContent='公開地図を読み込み中…';
    try{
      const res=await fetch('/map-grid?area='+area);if(!res.ok)throw Error();
      const g=await res.json();if(gen!==generation)return;grid=g;
      const jobs=[];for(let y=g.y0;y<=g.y1;y++)for(let x=g.x0;x<=g.x1;x++)jobs.push([x,y]);
      let failed=0;
      async function worker(){
        while(jobs.length && gen===generation){
          const [x,y]=jobs.shift();
          await new Promise(resolve=>{
            const img=new Image();
            img.onload=()=>{if(gen===generation){images.set(x+'/'+y,img);repaint();}resolve();};
            img.onerror=()=>{failed++;resolve();};
            img.src='/map-tile/'+style+'/'+g.z+'/'+x+'/'+y;
          });
        }
      }
      await Promise.all(Array.from({length:6},worker));
      if(gen===generation)$('openMapStatus').textContent=failed?'一部の地図を取得できません。再読込できます。':'公開地図を表示中。対象範囲外は概略表示です。';
    }catch(_){if(gen===generation)$('openMapStatus').textContent='地図を取得できません。概略表示を使用します。';}
    repaint();
  }
  fetch('data/waterways.geojson').then(r=>r.json()).then(d=>{rivers=d.features;repaint();})
    .catch(()=>{$('riverStatus').textContent='河川データを取得できません。';});
  function background(cv,X,Y,kx,ky,origin){
    if(!cv||!myPos)return;
    const ctx=cv.getContext('2d'), W=cv.width,H=cv.height;
    const px=lon=>X((lon-origin.lng)*kx), py=lat=>Y((lat-origin.lat)*ky);
    ctx.save();ctx.globalCompositeOperation='destination-over';
    if($('showRivers').checked){
      ctx.strokeStyle='#3baee8';ctx.lineWidth=4;
      for(const f of rivers){
        ctx.beginPath();f.geometry.coordinates.forEach(([lon,lat],i)=>i?ctx.lineTo(px(lon),py(lat)):ctx.moveTo(px(lon),py(lat)));ctx.stroke();
      }
    }
    if($('showBase').checked && grid){
      ctx.fillStyle='rgba(9,25,21,.48)';ctx.fillRect(0,0,W,H);
      for(let y=grid.y0;y<=grid.y1;y++)for(let x=grid.x0;x<=grid.x1;x++){
        const im=images.get(x+'/'+y);if(!im)continue;
        const l=px(tileLon(x)),r=px(tileLon(x+1)),t=py(tileLat(y)),b=py(tileLat(y+1));
        if(r>=0&&l<=W&&b>=0&&t<=H)ctx.drawImage(im,l,t,r-l+.5,b-t+.5);
      }
    }
    ctx.restore();
  }
  const map=renderNavMap, inner=renderNavInner, stone=renderStoneMap;
  renderNavMap=function(best,brg,d){
    map(best,brg,d);if(!myPos)return;
    const cv=$('navMapCanvas'),W=cv.width,scale=(W-60)/Math.max(800,d*2.4),c=W/2;
    const kx=111320*Math.cos(myPos.lat*rad),ky=110540;
    background(cv,x=>c+x*scale,y=>c-y*scale,kx,ky,myPos);
  };
  renderNavInner=function(best,brg,d){
    inner(best,brg,d);if(!myPos||d>1200)return;
    const cv=$('navInnerCanvas'),W=cv.width,scale=(W-80)/Math.max(150,d*1.8),c=W/2;
    background(cv,x=>c+x*scale,y=>c-y*scale,111320*Math.cos(myPos.lat*rad),110540,myPos);
  };
  renderStoneMap=function(best){
    stone(best);if(!myPos||!best)return;
    const cv=$('stoneMap'),W=cv.width,H=cv.height, kx=111320*Math.cos((myPos.lat+best.lat)/2*rad),ky=110540;
    const dx=(best.lng-myPos.lng)*kx,dy=(best.lat-myPos.lat)*ky,d=Math.hypot(dx,dy);
    const scale=Math.min(W,H*1.25)/Math.max(600,d*1.5,(best.radius_m||500)*2.4);
    const cx=W/2-dx/2*scale,cy=H/2+dy/2*scale;
    background(cv,x=>cx+x*scale,y=>cy-y*scale,kx,ky,myPos);
  };
  ['openArea','openStyle'].forEach(id=>$(id).addEventListener('change',load));
  ['showBase','showRivers'].forEach(id=>$(id).addEventListener('change',repaint));
  $('reloadOpenMap').onclick=load;
  load();
})();
