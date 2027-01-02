/**
 * joulz-live, the live match server's Worker (Wave 0 PR 2; docs/wave-0/plan.md). Served on the app's own domain at
 * `joulz.uk/live/*` (a route Joe adds in the dashboard), never on workers.dev:
 *
 *   GET /live/supported                  the games and stamps it judges, as `<type>@<rev>` (plan 1.3, version skew)
 *   GET /live/ws?room=<uuid>&gi=<n>       Wave 0's judge of ordinary rounds: closed, and it stays closed once live games are on (`judged`)
 *   GET /live/health                      "ok"
 *   GET /live/field/supported             the live games it runs (docs/live/server-plan.md), and whether they are on
 *   GET /live/field/ws?room=&gi=&round=    a phone's WebSocket, handed to that match's Durable Object; 503 while off
 *   GET /live/crowd/supported             the games a whole room plays on one field (server plan section 12), and whether they are on
 *   GET /live/crowd/ws?room=&gi=&round=    a phone's or a TV's WebSocket, handed to that match's Durable Object; 503 while off
 *   GET /live/show/ws?room=                a room's TV or phone, handed to that room's show channel (section 13); 503 while off
 *
 * Everything else is 404. The objects are named `<room id>:<game index>` and `<room id>:<game index>:<round>`, and placed near London (`weur`).
 */
import { LIVE_SUPPORTED, LIVE_PROTOCOL_VERSION } from "@/lib/live/match";
import { CROWD_SUPPORTED } from "@/lib/live/crowd/games";
import { FIELD_SUPPORTED } from "@/lib/live/field/games";
import { fieldMatchName } from "@/lib/live/field/host";
import { FIELD_PROTOCOL_VERSION } from "@/lib/live/field/protocol";
import { LIVE_SETTLE_PATH } from "@/lib/live/field/settle";
import { settleUrl } from "@/lib/live/match/tell";
import type { Env } from "./object";

export { LiveRoomObject } from "./object";
export { LiveFieldMatch } from "./field";
export { LiveCrowdMatch, LiveShow } from "./rooms";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

/**
 * A match may be played: its switch is "on" or "drain", and there is a secret to sign with and a main app to tell how it ended.
 * "drain" is the way back (docs/live/server-plan.md section 16): rounds already dealt live are still played, and `supported`
 * says "off", so the app deals no more.
 */
const ready = (env: Env, on: string | undefined): boolean => (on === "on" || on === "drain") && (env.LIVE_HMAC_KEY ?? "").length >= 32 && settleUrl(env.APP_SETTLE_URL) !== null;

/**
 * Wave 0's judge of ordinary rounds may be used: there is an address that takes its calls. The main app has none yet, and the
 * live matches' own address (all APP_SETTLE_URL is ever set to for them) refuses them, so its object would call for ever.
 */
function judged(env: Env): boolean {
  const url = settleUrl(env.APP_SETTLE_URL);
  return (env.LIVE_HMAC_KEY ?? "").length >= 32 && url !== null && url.pathname !== LIVE_SETTLE_PATH;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "GET") return new Response("method not allowed", { status: 405 });
    switch (url.pathname) {
      case "/live/health":
        return new Response("ok", { headers: { "cache-control": "no-store" } });
      case "/live/supported":
        return json({ v: LIVE_PROTOCOL_VERSION, games: LIVE_SUPPORTED });
      case "/live/ws": {
        if ((request.headers.get("upgrade") ?? "").toLowerCase() !== "websocket") return new Response("expected a WebSocket", { status: 426 });
        const room = url.searchParams.get("room") ?? "";
        const gi = url.searchParams.get("gi") ?? "";
        if (!UUID.test(room) || !/^(0|[1-9][0-9]{0,5})$/.test(gi)) return new Response("bad room", { status: 400 });
        if (!judged(env)) return new Response("not configured", { status: 503 });
        const stub = env.LIVE_ROOM.get(env.LIVE_ROOM.idFromName(`${room}:${gi}`), { locationHint: "weur" });
        return stub.fetch(request);
      }
      case "/live/field/supported":
        return json({ v: FIELD_PROTOCOL_VERSION, on: env.LIVE_FIELD === "on" && ready(env, env.LIVE_FIELD), games: FIELD_SUPPORTED });
      case "/live/crowd/supported":
        return json({ v: FIELD_PROTOCOL_VERSION, on: env.LIVE_CROWD === "on" && ready(env, env.LIVE_CROWD), games: CROWD_SUPPORTED });
      case "/live/field/ws":
      case "/live/crowd/ws": {
        const crowd = url.pathname === "/live/crowd/ws";
        if (!ready(env, crowd ? env.LIVE_CROWD : env.LIVE_FIELD)) return new Response("off", { status: 503 });
        if ((request.headers.get("upgrade") ?? "").toLowerCase() !== "websocket") return new Response("expected a WebSocket", { status: 426 });
        const [room, gi, round] = ["room", "gi", "round"].map((k) => url.searchParams.get(k) ?? "") as [string, string, string];
        if (!UUID.test(room) || ![gi, round].every((n) => /^(0|[1-9][0-9]{0,5})$/.test(n))) return new Response("bad match", { status: 400 });
        const matches = crowd ? env.LIVE_CROWD_MATCH : env.LIVE_FIELD_MATCH;
        return matches.get(matches.idFromName(fieldMatchName(room, gi, round)), { locationHint: "weur" }).fetch(request);
      }
      case "/live/show/ws": {
        if (env.LIVE_SHOW !== "on" || (env.LIVE_HMAC_KEY ?? "").length < 32 || !env.APP_SETTLE_URL) return new Response("off", { status: 503 });
        if ((request.headers.get("upgrade") ?? "").toLowerCase() !== "websocket") return new Response("expected a WebSocket", { status: 426 });
        const room = url.searchParams.get("room") ?? "";
        if (!UUID.test(room)) return new Response("bad room", { status: 400 });
        return env.LIVE_SHOW_ROOM.get(env.LIVE_SHOW_ROOM.idFromName(room), { locationHint: "weur" }).fetch(request);
      }
      default:
        return new Response("not found", { status: 404 });
    }
  },
};
