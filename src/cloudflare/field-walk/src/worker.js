const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_RECORD = 1024 * 1024;
const Z = 15;
function tile(lat, lon) {
  const n = 2 ** Z, r = lat * Math.PI / 180;
  return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n)];
}
function makeGrid(north,west,south,east) {
  const [xmin,ymin]=tile(north,west), [xmax,ymax]=tile(south,east);
  return {z:Z,xmin,xmax,ymin,ymax};
}
const grids={kainan:makeGrid(34.155,135.145,34.09,135.235),arida:makeGrid(34.105,135.105,34.06,135.15)};
const inside=(g,x,y)=>x>=g.xmin&&x<=g.xmax&&y>=g.ymin&&y<=g.ymax;
const json = (v, status=200) => Response.json(v, {status, headers:{'Cache-Control':'no-store'}});
async function authorized(request, secret) {
  if (!secret) return false;
  const enc = s => new TextEncoder().encode(s);
  const [a,b] = await Promise.all([request.headers.get('Authorization') || '', 'Bearer '+secret].map(s=>crypto.subtle.digest('SHA-256',enc(s))));
  const x=new Uint8Array(a), y=new Uint8Array(b); let d=0;
  for(let i=0;i<x.length;i++) d|=x[i]^y[i];
  return d===0;
}
const valid = (id,mode) => UUID.test(id || '') && ['field','test'].includes(mode);
const prefix = (mode,id) => `records/${mode}/${id}/`;
export default {
  async fetch(request, env) {
    const url=new URL(request.url), path=url.pathname;
    if(path==='/map-grid' && request.method==='GET') return json(grids[url.searchParams.get('area')==='arida'?'arida':'kainan']);
    const m=path.match(/^\/map\/(std|pale)\/(\d+)\/(\d+)\/(\d+)$/);
    if(m && request.method==='GET') {
      const [,style,zs,xs,ys]=m, z=+zs,x=+xs,y=+ys;
      if(z!==Z || !Object.values(grids).some(g=>inside(g,x,y))) return new Response('Outside map',{status:404});
      const r=await fetch(`https://cyberjapandata.gsi.go.jp/xyz/${style}/${z}/${x}/${y}.png`);
      return new Response(r.body,{status:r.status,headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'}});
    }
    if(path.startsWith('/api/')) {
      if(!await authorized(request,env.UPLOAD_TOKEN)) return json({error:'Forbidden'},403);
      if(path==='/api/check' && request.method==='POST') return json({ok:true});
      if(request.method!=='POST') return json({error:'Method'},405);
      if(!['/api/records','/api/finalize'].includes(path)) return json({error:'Not found'},404);
      if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json') return json({error:'JSON required'},415);
      const length=Number(request.headers.get('Content-Length'));
      if(!Number.isSafeInteger(length)||length<1||length>MAX_RECORD) return json({error:'Size'},413);
      const bytes=await request.arrayBuffer();
      if(bytes.byteLength>MAX_RECORD) return json({error:'Size'},413);
      let r; try {r=JSON.parse(new TextDecoder().decode(bytes));} catch {return json({error:'JSON'},400);}
      if(!valid(r.session_id,r.mode)) return json({error:'Session'},400);
      const p=prefix(r.mode,r.session_id);
      if(path==='/api/records') {
        if(!Number.isSafeInteger(r.seq)||r.seq<0||r.seq>9999999999||
          !['session_start','gps','radar','feedback','media','navigation','session_end','error'].includes(r.kind)||
          typeof r.at!=='string'||!r.data||typeof r.data!=='object') return json({error:'Record'},400);
        const key=p+String(r.seq).padStart(10,'0')+'.json';
        const old=await env.EVIDENCE.get(key);
        if(old) {
          const previous=new Uint8Array(await old.arrayBuffer()), incoming=new Uint8Array(bytes);
          if(previous.length!==incoming.length || previous.some((v,i)=>v!==incoming[i])) return json({error:'Sequence conflict'},409);
        } else await env.EVIDENCE.put(key,bytes,{httpMetadata:{contentType:'application/json'}});
        return json({ok:true,seq:r.seq});
      }
      if(!Number.isSafeInteger(r.count)||r.count<1||r.count>100000) return json({error:'Count'},400);
      const objects=[]; let cursor;
      do {
        const page=await env.EVIDENCE.list({prefix:p,limit:1000,...(cursor?{cursor}:{})});
        objects.push(...page.objects); cursor=page.truncated?page.cursor:undefined;
        if(objects.length>r.count) return json({error:'Unexpected records'},409);
      } while(cursor);
      objects.sort((a,b)=>a.key.localeCompare(b.key));
      if(objects.length!==r.count || objects.some((o,i)=>o.key!==p+String(i).padStart(10,'0')+'.json')) return json({error:'Missing records'},409);
      const enc=new TextEncoder(), head=enc.encode(JSON.stringify({version:1,session_id:r.session_id,mode:r.mode}).slice(0,-1)+',"records":['), tail=enc.encode(']}');
      const size=head.length+tail.length+objects.reduce((n,o)=>n+o.size,0)+objects.length-1;
      const {readable,writable}=new FixedLengthStream(size), writer=writable.getWriter();
      const pump=(async()=>{
        try {
          await writer.write(head);
          for(let i=0;i<objects.length;i++){
            if(i) await writer.write(enc.encode(','));
            const obj=await env.EVIDENCE.get(objects[i].key);
            if(!obj) throw Error('Missing record');
            const reader=obj.body.getReader();
            while(true){const v=await reader.read();if(v.done)break;await writer.write(v.value);}
          }
          await writer.write(tail); await writer.close();
        } catch(e) {await writer.abort(e); throw e;}
      })();
      const key=`sessions/${r.mode}/${r.session_id}.json`;
      await Promise.all([pump,env.EVIDENCE.put(key,readable,{httpMetadata:{contentType:'application/json'}})]);
      return json({ok:true,key,count:r.count});
    }
    if(!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405});
    const response=await env.ASSETS.fetch(request), headers=new Headers(response.headers);
    headers.set('Permissions-Policy','geolocation=(self), camera=(self), microphone=()');
    headers.set('Referrer-Policy','no-referrer');
    headers.set('X-Content-Type-Options','nosniff');
    return new Response(response.body,{status:response.status,headers});
  }
};
