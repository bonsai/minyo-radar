const MAX_BYTES = 100 * 1024 * 1024;
const MAX_JSON_BYTES = 8 * 1024 * 1024; // 1リクエストのJSON上限（base64添付込み）
const MAP_ZOOM = 15;
const boardRate = new Map(); // 置き手紙の簡易連投抑止（同一isolate内のみ）
function havM(lat1, lng1, lat2, lng2) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(lat2 - lat1), dLng = r(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
async function questSpots(env, url) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL('/data/quest7-wakayama7.json', url).toString()));
    if (!r.ok) return [];
    const j = await r.json();
    return j.spots || [];
  } catch { return []; }
}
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

// CORS: minyo-navi（独立repo・GitHub Pages）からのクロスオリジン利用を許可する
// 認証付きエンドポイントはBearer必須のまま・ originは許可リスト制
const CORS_ORIGINS = [
  'https://bonsai.github.io',
  'http://127.0.0.1:8891', 'http://localhost:8891'
];
function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  if (!CORS_ORIGINS.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Session-Id, X-Session-Mode',
    'Access-Control-Max-Age': '86400'
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: corsHeaders(request)});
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
    // セッション一覧（要認証）: 現地ログのリアルタイム解析用
    if (url.pathname === '/sessions' && request.method === 'GET') {
      if (!await authorized(request, env.UPLOAD_TOKEN)) return new Response('Forbidden', {status: 403});
      // 個別取得: /sessions/<key> または /sessions?key=<key> でセッションJSONをそのまま返す（解析用）
      const sub = url.pathname.slice('/sessions/'.length) || url.searchParams.get('key') || '';
      if (sub && /^[a-zA-Z0-9/_.-]+$/.test(sub)) {
        const full = sub.startsWith('sessions/') ? sub : 'sessions/' + sub;
        const r = await env.EVIDENCE.get(full);
        if (!r) return Response.json({error: 'not found', key: full}, {status: 404});
        return new Response(r.body, {headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
      }
      const list = await env.EVIDENCE.list({prefix: 'sessions/', limit: 50}).catch(() => ({objects: []}));
      const sessions = await Promise.all((list.objects || []).map(async o => {
        try {
          const r = await env.EVIDENCE.get(o.key);
          if (!r || !r.body) return {key: o.key, uploaded: o.uploaded, size: o.size};
          const j = await r.json();
          return {key: o.key, uploaded: o.uploaded, size: o.size, rev: j.rev ?? null, savedAt: j.savedAt ?? null,
            points: Array.isArray(j.points) ? j.points.length : null,
            events: Array.isArray(j.events) ? j.events.length : null,
            mode: j.mode ?? null, started: j.started ?? null};
        } catch { return {key: o.key, uploaded: o.uploaded, size: o.size}; }
      }));
      sessions.sort((a,b) => String(b.uploaded ?? '').localeCompare(String(a.uploaded ?? '')));
      return Response.json({sessions}, {headers: {'Cache-Control': 'no-store'}});
    }
    // ライトなSNS: 地点にnoteを残す。R2に notes/<spotId>/<ts>_<rand>.json で保存・GETで一覧
      if (url.pathname === '/notes') {
      const ch = corsHeaders(request);
      if (request.method === 'POST') {
        if (!await authorized(request, env.UPLOAD_TOKEN)) return new Response('Forbidden', {status: 403, headers: ch});
        let body;
        try { body = await request.json(); } catch { return new Response('Bad JSON', {status: 400}); }
        const spotId = String(body.spotId || '').slice(0, 80);
        const text = String(body.text || '').slice(0, 500);
        const name = String(body.name || '匿名').slice(0, 40);
        if (!spotId || !text.trim()) return Response.json({error: 'spotId and text required'}, {status: 400});
        // 投稿者のGPS座標は保存しない（地域データとしての場所は spotId に紐づく・#70/#73）
        const note = {spotId, text, name, ts: new Date().toISOString()};
        const key = `notes/${spotId}/${Date.now()}_${crypto.randomUUID().slice(0, 8)}.json`;
        await env.EVIDENCE.put(key, JSON.stringify(note), {httpMetadata: {contentType: 'application/json'}});
        return Response.json({ok: true, key, note}, {headers: {'Cache-Control': 'no-store', ...ch}});
      }
      if (request.method === 'GET') {
        // 一覧（要認証）: spotId 指定でその地点のnote・未指定は全体（最大200件）
        if (!await authorized(request, env.UPLOAD_TOKEN)) return new Response('Forbidden', {status: 403, headers: ch});
        const spotId = url.searchParams.get('spotId');
        const prefix = spotId ? `notes/${spotId}/` : 'notes/';
        const limit = Math.min(Number(url.searchParams.get('limit')) || 200, 200);
        const list = await env.EVIDENCE.list({prefix, limit});
        const notes = (await Promise.all(list.objects.map(o =>
          env.EVIDENCE.get(o.key).then(r => r ? r.json() : null).catch(() => null)
        ))).filter(Boolean).sort((a, b) => b.ts.localeCompare(a.ts));
        return Response.json({notes}, {headers: {'Cache-Control': 'no-store', ...ch}});
      }
      return new Response('Method not allowed', {status: 405});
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
      // Overpassは頻繁に過負荷になるため、最後の成功応答をR2にキャッシュして過負荷時にも提供する
      const cacheKey = `spots-cache/${lat.toFixed(2)}_${lng.toFixed(2)}_${radius}.json`;
      try {
        const cached = await env.EVIDENCE.get(cacheKey);
        if (cached) {
          const j = await cached.json();
          // 6時間以内のキャッシュはそのまま・それより古いものは過負荷時のフォールバックとして使う
          const ageH = (Date.now() - new Date(j.fetchedAt).getTime()) / 3600000;
          if (ageH < 6) return Response.json(j.data, {headers: {'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600', 'X-Cache': 'fresh'}});
          env.EVIDENCE.get(cacheKey).then(() => {}); // 古いキャッシュは後で利用するため保持
          var staleCache = j;
        }
      } catch (e) { /* キャッシュ読み取り失敗は無視 */ }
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
            if (res.ok) {
              const text = await res.text();
              // 成功応答をR2にキャッシュ（次回の過負荷時に使う）
              try {
                await env.EVIDENCE.put(cacheKey, JSON.stringify({fetchedAt: new Date().toISOString(), data: JSON.parse(text)}));
              } catch (e) { /* キャッシュ書き込み失敗は応答に影響させない */ }
              return new Response(text, {headers: {'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600'}});
            }
            lastErr = res.status;
          } catch (e) { lastErr = null; }
          if (round === 0 && lastErr !== 504 && lastErr !== 521 && lastErr !== null) break outer; // 過負荷以外なら再試行しない
        }
      }
      // すべて失敗 → 古いキャッシュがあればそれを返す（stalenessを明示）
      if (typeof staleCache !== 'undefined') {
        return Response.json(staleCache.data, {headers: {'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600', 'X-Cache': 'stale'}});
      }
      return Response.json({error: 'Overpass unavailable', status: lastErr}, {status: 502});
    }
    // 置き手紙（公開・認証不要）: 地点につぶやきを残し、その地点の近くにいる人だけが読める
    // 読み書きとも lat/lng 必須（サーバ側で半径判定）。GPS座標は保存せず、sim-gps等の仮想位置も同じ判定を通る。
    if (url.pathname === '/letters') {
      const letterCors = {'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store'};
      const spots = await questSpots(env, url);
      if (request.method === 'GET') {
        const latQ = url.searchParams.get('lat'), lngQ = url.searchParams.get('lng');
        const lat = Number(latQ), lng = Number(lngQ);
        if (latQ === null || lngQ === null || latQ === '' || lngQ === '' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
          return Response.json({error: 'lat と lng が必要です（近くにいる位置で読みます）'}, {status: 400, headers: letterCors});
        const nearby = spots.map(s => ({s, d: havM(lat, lng, s.lat, s.lng)})).filter(x => x.d <= (x.s.radius_m || 500));
        if (!nearby.length) return Response.json({nearby: [], notes: []}, {headers: letterCors});
        const all = [];
        for (const {s, d} of nearby) {
          try {
            const list = await env.EVIDENCE.list({prefix: `letters/${s.id}/`, limit: 100});
            const rows = await Promise.all(list.objects.map(o => env.EVIDENCE.get(o.key).then(r => r ? r.json() : null).catch(() => null)));
            for (const n of rows) if (n) all.push(n);
          } catch { /* 個別失敗は無視 */ }
        }
        const notes = all.sort((a, b) => String(b.ts).localeCompare(String(a.ts))).slice(0, 100);
        const near = nearby.map(({s, d}) => ({id: s.id, song: s.song, place: s.place, lat: s.lat, lng: s.lng, radius_m: s.radius_m || 500, distance_m: Math.round(d)}));
        return Response.json({nearby: near, notes}, {headers: letterCors});
      }
      if (request.method === 'POST') {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        const last = boardRate.get(ip) || 0;
        if (Date.now() - last < 15000) return Response.json({error: '少し待ってから置いてください'}, {status: 429, headers: letterCors});
        let body;
        try { body = await request.json(); } catch { return Response.json({error: 'Bad JSON'}, {status: 400, headers: letterCors}); }
        const spotId = String(body.spotId || '').replace(/[^a-z0-9-]/gi, '').slice(0, 80);
        const lat = Number(body.lat), lng = Number(body.lng);
        const text = String(body.text || '').trim().slice(0, 400);
        const name = (String(body.name || '').trim().slice(0, 30)) || '匿名';
        if (!spotId || !text) return Response.json({error: 'spotId と本文を入力してください'}, {status: 400, headers: letterCors});
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return Response.json({error: '近くにいる位置が必要です'}, {status: 400, headers: letterCors});
        const spot = spots.find(s => s.id === spotId);
        if (!spot) return Response.json({error: 'その地点はありません'}, {status: 404, headers: letterCors});
        if (havM(lat, lng, spot.lat, spot.lng) > (spot.radius_m || 500))
          return Response.json({error: 'その地点の近くにいるときだけ置けます'}, {status: 403, headers: letterCors});
        const note = {id: crypto.randomUUID().slice(0, 8), spotId, name, text, ts: new Date().toISOString()};
        try {
          await env.EVIDENCE.put(`letters/${spotId}/${Date.now()}_${note.id}.json`, JSON.stringify(note), {httpMetadata: {contentType: 'application/json'}});
        } catch { return Response.json({error: '保存できませんでした'}, {status: 502, headers: letterCors}); }
        boardRate.set(ip, Date.now());
        if (boardRate.size > 2000) boardRate.clear();
        return Response.json({ok: true, note}, {status: 201, headers: letterCors});
      }
      return Response.json({error: 'Method not allowed'}, {status: 405, headers: letterCors});
    }
    // 公開API（一般観光客・小学生親子向け）: 郵便番号 → フル住所・緯度経度をJSONで返す
    // 住所: zipcloud（日本郵便データ）／座標: OpenStreetMap Nominatim、失敗時は国土地理院 住所検索
    if (url.pathname === '/api/geo' && request.method === 'GET') {
      const publicCors = {'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=86400'};
      const rawZip = (url.searchParams.get('zip') || '').replace(/[^0-9]/g, '');
      if (!/^[0-9]{7}$/.test(rawZip)) return Response.json({error: 'zip must be 7 digits', example: '/api/geo?zip=6490155'}, {status: 400, headers: publicCors});
      let addr = null;
      try {
        const r = await fetch('https://zipcloud.ibsnet.co.jp/api/search?zipcode=' + rawZip, {signal: AbortSignal.timeout(8000)});
        const j = await r.json();
        addr = (j.results || [])[0] || null;
      } catch { /* 住所API失敗 */ }
      if (!addr) return Response.json({error: 'postal code not found', zip: rawZip}, {status: 404, headers: publicCors});
      const fullAddress = (addr.address1 || '') + (addr.address2 || '') + (addr.address3 || '');
      let lat = null, lng = null, geoSrc = null;
      try {
        const q = new URLSearchParams({q: fullAddress, format: 'json', limit: '1', countrycodes: 'jp'});
        const r = await fetch('https://nominatim.openstreetmap.org/search?' + q, {
          headers: {'User-Agent': 'minyo-quest-api/1.0 (https://github.com/bonsai/minyo-radar)'},
          signal: AbortSignal.timeout(9000)
        });
        const j = await r.json();
        if (Array.isArray(j) && j[0]) { lat = Number(j[0].lat); lng = Number(j[0].lon); geoSrc = 'OpenStreetMap Nominatim'; }
      } catch { /* Nominatim失敗 */ }
      if (lat === null || lng === null) {
        try {
          const r = await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(fullAddress), {signal: AbortSignal.timeout(9000)});
          const j = await r.json();
          if (Array.isArray(j) && j[0]?.geometry?.coordinates) { lng = j[0].geometry.coordinates[0]; lat = j[0].geometry.coordinates[1]; geoSrc = '国土地理院 住所検索'; }
        } catch { /* GSI失敗 */ }
      }
      return Response.json({
        zip: rawZip,
        prefecture: addr.address1 || '',
        city: addr.address2 || '',
        town: addr.address3 || '',
        fullAddress,
        lat, lng,
        sources: {address: 'zipcloud（日本郵便データ）', coordinates: geoSrc || 'unavailable'}
      }, {headers: publicCors});
    }
    // 公開API: 和歌山県御当地ソング7曲（郵便番号・住所・バス停・施設・公式リンク付き）
    if (url.pathname === '/api/spots' && request.method === 'GET') {
      const publicCors = {'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600'};
      try {
        const asset = await env.ASSETS.fetch(new Request(new URL('/data/quest7-wakayama7.json', url).toString()));
        if (!asset.ok) return Response.json({error: 'spots unavailable'}, {status: 502, headers: publicCors});
        const j = await asset.json();
        return Response.json({prefecture: '和歌山県', count: (j.spots || []).length, spots: j.spots || []}, {headers: publicCors});
      } catch (e) {
        return Response.json({error: 'spots unavailable'}, {status: 502, headers: publicCors});
      }
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', {status: 405, headers: corsHeaders(request)});
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    Object.entries(corsHeaders(request)).forEach(([k, v]) => headers.set(k, v));
    headers.set('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=()');
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, {status: response.status, headers});
  }
};
