/**
 * The shared-field prototype's Worker (live server stage 1; docs/live/server-plan.md):
 *
 *   GET /live/field/health                          "ok"
 *   GET /live/field/supported                       the games it runs, as `<id>@<rev>`, and whether it is on
 *   GET /live/field/ws?room=<uuid>&gi=<n>&round=<n>  a phone's WebSocket, handed to that match's Durable Object
 *
 * Everything else is 404. One object a match, placed near London (`weur`). Off unless the LIVE_FIELD var is "on".
 */
import { FIELD_SUPPORTED } from "@/lib/live/field/games";
import { fieldMatchName } from "@/lib/live/field/host";
import { FIELD_PROTOCOL_VERSION } from "@/lib/live/field/protocol";
import type { Env } from "./object";

export { LiveFieldMatch } from "./object";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const COUNT = /^(0|[1-9][0-9]{0,5})$/;
const NO_STORE = { "cache-control": "no-store" };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "GET") return new Response("method not allowed", { status: 405 });
    const on = env.LIVE_FIELD === "on";
    switch (url.pathname) {
      case "/live/field/health":
        return new Response("ok", { headers: NO_STORE });
      case "/live/field/supported":
        return Response.json({ v: FIELD_PROTOCOL_VERSION, on, games: FIELD_SUPPORTED }, { headers: NO_STORE });
      case "/live/field/ws": {
        if (!on || (env.LIVE_HMAC_KEY ?? "").length < 32) return new Response("off", { status: 503 });
        if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("expected a WebSocket", { status: 426 });
        const [room, gi, round] = ["room", "gi", "round"].map((k) => url.searchParams.get(k) ?? "") as [string, string, string];
        if (!UUID.test(room) || !COUNT.test(gi) || !COUNT.test(round)) return new Response("bad match", { status: 400 });
        const id = env.LIVE_FIELD_MATCH.idFromName(fieldMatchName(room, gi, round));
        return env.LIVE_FIELD_MATCH.get(id, { locationHint: "weur" }).fetch(request);
      }
      default:
        return new Response("not found", { status: 404 });
    }
  },
};
