/**
 * minyo-radar API — Cloudflare Workers
 * 和歌山県御当地ソング7曲の公開JSON API。
 * 正本データは src/pwa/data/quest7-wakayama7.json（重複コピーを持たない）。
 *
 * エンドポイント:
 *   GET /healthz                 or /v1/healthz
 *   GET /                        API情報・エンドポイント一覧
 *   GET /v1/spots                ?format=json|geojson &prefecture=wakayama &limit=N
 *   GET /v1/spots/{id}
 *   GET /v1/spots/{id}/audio     音源方針（G2権利対応・配信なし）と公式リンク
 *   GET /v1/events               イベント一覧（現状空）
 *   GET /v1/schema/spot          最小JSON Schema
 */

import spotsData from "../pwa/data/quest7-wakayama7.json";

const API_VERSION = "v1";
const SPOTS = Array.isArray(spotsData.spots) ? spotsData.spots : [];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      ...CORS,
    },
  });
}

function findSpot(id) {
  return SPOTS.find((s) => s.id === id) || null;
}

function toGeoJSON(spots) {
  return {
    type: "FeatureCollection",
    name: "wakayama-gochi-7",
    features: spots.map((s) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [s.lng, s.lat] },
      properties: s,
    })),
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "Method not allowed", allow: "GET, OPTIONS" }, 405);
    }

    if (path === "/") {
      return json({
        name: "minyo-radar-api",
        description: "和歌山県御当地ソング7曲の公開API（音源は配信しない）",
        version: API_VERSION,
        prefecture: "和歌山県",
        count: SPOTS.length,
        endpoints: [
          `/${API_VERSION}/spots`,
          `/${API_VERSION}/spots/{id}`,
          `/${API_VERSION}/spots/{id}/audio`,
          `/${API_VERSION}/events`,
          `/${API_VERSION}/schema/spot`,
          "/healthz",
        ],
      });
    }

    if (path === "/healthz" || path === `/${API_VERSION}/healthz`) {
      return json({ status: "ok", version: API_VERSION, count: SPOTS.length, timestamp: new Date().toISOString() });
    }

    if (path === `/${API_VERSION}/spots`) {
      const format = url.searchParams.get("format") || "json";
      const prefecture = url.searchParams.get("prefecture");
      const limit = parseInt(url.searchParams.get("limit"), 10);
      let spots = SPOTS;
      if (prefecture) spots = spots.filter((s) => s.pref === prefecture);
      if (Number.isFinite(limit) && limit > 0) spots = spots.slice(0, limit);
      if (format === "geojson") return json(toGeoJSON(spots));
      return json({ version: "1.0", prefecture: prefecture || "和歌山県", count: spots.length, spots });
    }

    const audioMatch = path.match(new RegExp(`^/${API_VERSION}/spots/([^/]+)/audio$`));
    if (audioMatch) {
      const id = decodeURIComponent(audioMatch[1]);
      const spot = findSpot(id);
      if (!spot) return json({ error: "not found", id }, 404);
      return json({
        id,
        available: false,
        audioUrl: "",
        message: "音源は配信しません（G2権利対応）。公式アーカイブ等のリンクは listen を参照してください。",
        listen: spot.listen || [],
      });
    }

    const spotMatch = path.match(new RegExp(`^/${API_VERSION}/spots/([^/]+)$`));
    if (spotMatch) {
      const id = decodeURIComponent(spotMatch[1]);
      const spot = findSpot(id);
      if (!spot) return json({ error: "not found", id }, 404);
      return json(spot);
    }

    if (path === `/${API_VERSION}/events`) {
      return json({ events: [], note: "イベントデータは未収録です" });
    }

    if (path === `/${API_VERSION}/schema/spot`) {
      return json({
        $schema: "http://json-schema.org/draft-07/schema#",
        title: "Spot",
        type: "object",
        required: ["id", "song", "place", "lat", "lng"],
        properties: {
          id: { type: "string" },
          song: { type: "string" },
          reading: { type: "string" },
          place: { type: "string" },
          adr: { type: "string" },
          postal: { type: "string" },
          lat: { type: "number" },
          lng: { type: "number" },
          acc: { type: "string" },
          pref: { type: "string" },
          busStop: { type: "object" },
          facility: { type: ["object", "array"] },
          sourcePoint: { type: "object" },
          listen: { type: "array" },
        },
      });
    }

    return json({ error: "not found", path }, 404);
  },
};
