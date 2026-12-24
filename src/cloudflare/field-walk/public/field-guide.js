(() => {
  'use strict';
  const $=id=>document.getElementById(id), names={dev:'開発',test:'テスト',ux:'ユーザー体験'};
  const tokenPresent=()=>new URLSearchParams(location.hash.slice(1)).has('token');
  let view='ux';
  const recording=()=>!$('fieldEnd').disabled;
  const finished=()=>!$('fieldNew').hidden;
  function update(){
    const status=recording()?'記録中':finished()?'記録終了':'開始前';
    $('guideNow').textContent='現在　'+names[view]+' ・ '+status;
    let next,action;
    if(view==='dev'){next='地図と Worker の接続を診断し、テストへ進みます。';action='環境を診断';}
    else if(recording()){next='記録を続けます。終了するときは記録状況から保存してください。';action='記録状況へ';}
    else if(finished()){next='保存状態を確認し、体験の感想を送信できます。';action='記録と感想へ';}
    else if(!tokenPresent()){next='記録には認証付きの専用リンクが必要です。';action='記録の入口を確認';}
    else if(view==='test'){next='仮想位置で案内と保存を確認します。';action='仮想テストを開始';}
    else {next='必要に応じて撮影を選び、現地案内を開始します。';action='現地案内を開始';}
    $('guideNext').textContent='次　'+next;$('guideAction').textContent=action;
  }
  function select(v,push=true){
    view=names[v]?v:'ux';document.body.dataset.workspace=view;
    $('devGuide').hidden=view!=='dev';$('testGuide').hidden=view!=='test';
    document.querySelectorAll('button[data-workspace]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.workspace===view)));
    if(!recording()&&!finished()&&!$('fieldMode').disabled){
      $('fieldMode').value=view==='test'?'test':'field';
      $('fieldMode').dispatchEvent(new Event('change'));
    }
    if(push){const u=new URL(location.href);u.searchParams.set('view',view);history.pushState({view},'',u);}
    update();
  }
  async function check(){
    $('guideCheck').disabled=true;$('guideCheckResult').textContent='診断中…';
    const results=[];
    try{
      const r=await fetch('/map-grid?area=kainan',{cache:'no-store'});if(!r.ok)throw Error();
      const g=await r.json();results.push('地図構成 正常');
      const tile=await fetch('/map-tile/std/'+g.z+'/'+g.x0+'/'+g.y0,{method:'GET'});
      results.push('地理院タイル '+(tile.ok?'正常':'失敗'));
    }catch(_){results.push('地図接続 失敗');}
    try{const r=await fetch('data/waterways.geojson');const d=await r.json();
      results.push('河川データ '+(r.ok&&d.type==='FeatureCollection'?'正常':'失敗'));
    }catch(_){results.push('河川データ 失敗');}
    results.push(tokenPresent()?'認証リンクあり（保存権限は記録時に確認）':'認証リンクなし');
    $('guideCheckResult').textContent=results.join(' ／ ');$('guideCheck').disabled=false;
  }
  function start(){
    if(recording()||finished()){ $('fieldPanel').scrollIntoView({block:'start'});return;}
    $('fieldMode').value=view==='test'?'test':'field';
    if(!tokenPresent()){
      $('fieldState').textContent='認証付きの専用リンクまたは QR から開いてください。';
      $('fieldPanel').scrollIntoView({block:'start'});return;
    }
    $('fieldStart').click();
    if(typeof switchTab==='function')switchTab('navmap');
  }
  document.querySelectorAll('button[data-workspace]').forEach(b=>b.onclick=()=>select(b.dataset.workspace));
  $('guideToTest').onclick=()=>select('test');
  $('guideCheck').onclick=check;$('guideTestStart').onclick=start;
  $('guideAction').onclick=()=>{
    if(view==='dev'){check();return;}
    if(recording()||finished()){$('fieldPanel').scrollIntoView({block:'start'});if(finished())$('feedbackPanel').open=true;return;}
    start();
  };
  $('btnOpenData')?.addEventListener('click',()=>$('mapLayers').scrollIntoView({block:'start'}));
  new MutationObserver(update).observe($('fieldState'),{childList:true,subtree:true,characterData:true});
  new MutationObserver(update).observe($('fieldEnd'),{attributes:true,attributeFilter:['disabled']});
  new MutationObserver(update).observe($('fieldNew'),{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('popstate',()=>select(new URLSearchParams(location.search).get('view'),false));
  select(new URLSearchParams(location.search).get('view'),false);
})();
