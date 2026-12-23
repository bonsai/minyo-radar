/**
 * minyo-radar API — Cloudflare Workers
 * OpenAPI: docs/03-tech/api-openapi.yaml
 * New Relic: @newrelic/cloudflare-workers（ライセンスキーは wrangler secret）
 */

import spotsData from "./spots.json";

const API_VERSION = "v1";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// New Relic エージェント（オプション）
// 実際の使用時は @newrelic/cloudflare-workers を import してラップする
// import { withNewRelic } from '@newrelic/cloudflare-workers';

async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;

  // CORS preflight
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: CORS });
  }

  // Health check
  if (path === "/healthz" || path === `/${API_VERSION}/healthz`) {
    return json({ status: "ok", version: API_VERSION, timestamp: new Date().toISOString() });
  }

  // スポット一覧（wakayama-mvp 7件・static JSON）
  if (path === `/${API_VERSION}/spots`) {
    const format = url.searchParams.get("format") || "json";
    const prefecture = url.searchParams.get("prefecture");
    let spots = spotsData.spots;
    if (prefecture) spots = spots.filter((s) => s.pref === prefecture);
    const limit = parseInt(url.searchParams.get("limit"), 10);
    if (limit > 0) spots = spots.slice(0, limit);
    if (format === "geojson") {
      return json({
        type: "FeatureCollection",
        features: spots.map((s) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [s.lng, s.lat] },
          properties: s,
        })),
      });
    }
    return json({ version: "1.0", spots, format, prefecture });
  }

  // 単一スポット
  const spotMatch = path.match(new RegExp(`^/${API_VERSION}/spots/([^/]+)$`));
  if (spotMatch) {
    const id = decodeURIComponent(spotMatch[1]);
    const spot = spotsData.spots.find((s) => s.id === id);
    if (!spot) return json({ error: "not found", id }, 404);
    return json(spot);
  }

  // 音源メタデータ
  const audioMatch = path.match(new RegExp(`^/${API_VERSION}/spots/([^/]+)/audio$`));
  if (audioMatch) {
    const id = decodeURIComponent(audioMatch[1]);
    return json({ error: "not implemented", id }, 501);
  }

  // イベント一覧
  if (path === `/${API_VERSION}/events`) {
    return json({ events: [] });
  }

  // JSON Schema
  if (path === `/${API_VERSION}/schema/spot`) {
    return json({ $schema: "http://json-schema.org/draft-07/schema#", title: "Spot" });
  }

  return json({ error: "not found", path }, 404);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

export default {
  async fetch(request, env, ctx) {
    return handleRequest(request, env, ctx);
  },
};
