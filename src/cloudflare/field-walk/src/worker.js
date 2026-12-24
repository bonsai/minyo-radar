const MAX_BYTES = 100 * 1024 * 1024;
const MAX_JSON_BYTES = 8 * 1024 * 1024; // 1リクエストのJSON上限（base64添付込み）
const MAP_ZOOM = 15;
function tileAt(lat, lng) {
  const n = 2 ** MAP_ZOOM;
  return [Math.floor((lng + 180) / 360 * n),
    Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n)];
}
function mapBounds(north, west, south, east) {
  const [x0,y0] = tileAt(north,west), [x1,y1] = tileAt(south,east);
  return {x0,y0,x1,y1};
}
// 固定範囲の公開タイルのみを配信する。端末の位置は地図提供元へ送らない。
const MAP_AREAS = {
  kainan: mapBounds(34.155,135.145,34.09,135.235),
  arida: mapBounds(34.105,135.105,34.06,135.15)
};

async function authorized(request, secret) {
  if (!secret) return false;
  const supplied = request.headers.get('Authorization') || '';
  const encode = s => new TextEncoder().encode(s);
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encode(supplied)),
    crypto.subtle.digest('SHA-256', encode('Bearer ' + secret))
  ]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/map-grid' && request.method === 'GET') {
      const area = url.searchParams.get('area') === 'arida' ? 'arida' : 'kainan';
      return Response.json({z:MAP_ZOOM, ...MAP_AREAS[area]});
    }
    const tile = url.pathname.match(/^\/map-tile\/(std|pale)\/(\d+)\/(\d+)\/(\d+)$/);
    if (tile && request.method === 'GET') {
      const [,style,zs,xs,ys] = tile, z=Number(zs), x=Number(xs), y=Number(ys);
      if (z !== MAP_ZOOM || !Object.values(MAP_AREAS).some(b => x>=b.x0 && x<=b.x1 && y>=b.y0 && y<=b.y1))
        return new Response('Outside map area', {status:404});
      try {
        const upstream = await fetch(`https://cyberjapandata.gsi.go.jp/xyz/${style}/${z}/${x}/${y}.png`);
        if (!upstream.ok) return new Response('Tile unavailable', {status:502});
        return new Response(upstream.body, {headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'}});
      } catch { return new Response('Tile unavailable', {status:502}); }
    }
    // JSON逐次保存: GPS・操作・感想・写真（base64）を1オブジェクトに追記保存する
    // R2キー: sessions/<mode>/<id>.json（ZIPとは別系統・実測/テストの区別はmodeで維持）
    if (url.pathname === '/ingest') {
      if (request.method !== 'POST') return new Response('Method not allowed', {status: 405});
      if (!await authorized(request, env.UPLOAD_TOKEN)) return new Response('Forbidden', {status: 403});
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
        return new Response('Expected JSON', {status: 415});
      const length = Number(request.headers.get('Content-Length'));
      if (!Number.isSafeInteger(length) || length <= 0 || length > MAX_JSON_BYTES)
        return new Response('Invalid size', {status: 413});
      const id = request.headers.get('X-Session-Id') || '';
      const mode = request.headers.get('X-Session-Mode') || '';
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || !['field','test'].includes(mode))
        return new Response('Invalid session', {status: 400});
      let body;
      try { body = await request.json(); } catch { return new Response('Bad JSON', {status: 400}); }
      if (typeof body !== 'object' || body === null || Array.isArray(body))
        return new Response('Bad JSON', {status: 400});
      body.rev = (body.rev | 0) + 1; // 逐次上書き保存の版数（クライアント送信値を上書き）
      body.savedAt = new Date().toISOString();
      const key = `sessions/${mode}/${id}.json`;
      await env.EVIDENCE.put(key, JSON.stringify(body), {httpMetadata: {contentType: 'application/json'}});
      return Response.json({ok: true, key, rev: body.rev}, {headers: {'Cache-Control': 'no-store'}});
    }
    if (url.pathname === '/receive') {
      if (request.method !== 'POST') return new Response('Method not allowed', {status: 405});
      if (!await authorized(request, env.UPLOAD_TOKEN)) return new Response('Forbidden', {status: 403});
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/zip')
        return new Response('Expected ZIP', {status: 415});
      const length = Number(request.headers.get('Content-Length'));
      if (!Number.isSafeInteger(length) || length <= 0 || length > MAX_BYTES)
        return new Response('Invalid size', {status: 413});
      const id = request.headers.get('X-Session-Id') || '';
      const mode = request.headers.get('X-Session-Mode') || '';
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || !['field','test'].includes(mode))
        return new Response('Invalid session', {status: 400});
      const key = `walks/${mode}/${id}.zip`;
      await env.EVIDENCE.put(key, request.body, {httpMetadata: {contentType: 'application/zip'}});
      return Response.json({ok: true, key}, {headers: {'Cache-Control': 'no-store'}});
    }
    // オープンデータ（OpenStreetMap Overpass API）のプロキシ: 石碑・記念碑などスポット候補を取得
    // 公共データ活用・CORSとUA問題はサーバ側で解決。応答はOverpass JSONをそのまま返す
    if (url.pathname === '/spots') {
      if (request.method !== 'GET') return new Response('Method not allowed', {status: 405});
      const lat = Number(url.searchParams.get('lat')), lng = Number(url.searchParams.get('lng'));
      const radius = Math.min(Number(url.searchParams.get('r')) || 3000, 10000);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
        return Response.json({error: 'Invalid coordinates'}, {status: 400});
      const query = `[out:json][timeout:15];node(around:${radius},${lat},${lng})["historic"="memorial"];out body;`;
      // 本家は過負荷で521になることが多い → ミラー3系統×2巡を試す（過負荷は数分で解ける）
      let lastErr = null;
      const hosts = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
      outer: for (let round = 0; round < 2; round++) {
        for (const host of hosts) {
          if (round > 0) await new Promise(r => setTimeout(r, 3000)); // 2巡目は少し待つ
          try {
            const res = await fetch(host, {
              method: 'POST',
              headers: {'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'minyo-radar-fieldwalk/1.0'},
              body: 'data=' + encodeURIComponent(query),
              signal: AbortSignal.timeout(25000)
            });
            if (res.ok) return new Response(res.body, {headers: {'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600'}});
            lastErr = res.status;
          } catch (e) { lastErr = null; }
          if (round === 0 && lastErr !== 504 && lastErr !== 521 && lastErr !== null) break outer; // 過負荷以外なら再試行しない
        }
      }
      return Response.json({error: 'Overpass unavailable', status: lastErr}, {status: 502});
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', {status: 405});
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=()');
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, {status: response.status, headers});
  }
};
