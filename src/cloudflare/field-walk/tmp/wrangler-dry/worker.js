var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/worker.js
var MAX_BYTES = 100 * 1024 * 1024;
var MAX_JSON_BYTES = 8 * 1024 * 1024;
async function authorized(request, secret) {
  if (!secret) return false;
  const supplied = request.headers.get("Authorization") || "";
  const encode = /* @__PURE__ */ __name((s) => new TextEncoder().encode(s), "encode");
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encode(supplied)),
    crypto.subtle.digest("SHA-256", encode("Bearer " + secret))
  ]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
__name(authorized, "authorized");
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ingest") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      if (!await authorized(request, env.UPLOAD_TOKEN)) return new Response("Forbidden", { status: 403 });
      if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
        return new Response("Expected JSON", { status: 415 });
      const length = Number(request.headers.get("Content-Length"));
      if (!Number.isSafeInteger(length) || length <= 0 || length > MAX_JSON_BYTES)
        return new Response("Invalid size", { status: 413 });
      const id = request.headers.get("X-Session-Id") || "";
      const mode = request.headers.get("X-Session-Mode") || "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || !["field", "test"].includes(mode))
        return new Response("Invalid session", { status: 400 });
      let body;
      try {
        body = await request.json();
      } catch {
        return new Response("Bad JSON", { status: 400 });
      }
      if (typeof body !== "object" || body === null || Array.isArray(body))
        return new Response("Bad JSON", { status: 400 });
      body.rev = (body.rev | 0) + 1;
      body.savedAt = (/* @__PURE__ */ new Date()).toISOString();
      const key = `sessions/${mode}/${id}.json`;
      await env.EVIDENCE.put(key, JSON.stringify(body), { httpMetadata: { contentType: "application/json" } });
      return Response.json({ ok: true, key, rev: body.rev }, { headers: { "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/receive") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      if (!await authorized(request, env.UPLOAD_TOKEN)) return new Response("Forbidden", { status: 403 });
      if (request.headers.get("Content-Type")?.split(";")[0] !== "application/zip")
        return new Response("Expected ZIP", { status: 415 });
      const length = Number(request.headers.get("Content-Length"));
      if (!Number.isSafeInteger(length) || length <= 0 || length > MAX_BYTES)
        return new Response("Invalid size", { status: 413 });
      const id = request.headers.get("X-Session-Id") || "";
      const mode = request.headers.get("X-Session-Mode") || "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) || !["field", "test"].includes(mode))
        return new Response("Invalid session", { status: 400 });
      const key = `walks/${mode}/${id}.zip`;
      await env.EVIDENCE.put(key, request.body, { httpMetadata: { contentType: "application/zip" } });
      return Response.json({ ok: true, key }, { headers: { "Cache-Control": "no-store" } });
    }
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("Permissions-Policy", "geolocation=(self), camera=(self), microphone=()");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(response.body, { status: response.status, headers });
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
