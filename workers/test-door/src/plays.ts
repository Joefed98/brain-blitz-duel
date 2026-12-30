/**
 * The two-phone pages for the live games on the test address: `/test-live` lists them. They are the plain pages of
 * scripts/live-*-play.ts, built in by scripts/test-address/door.ts, until each game has its real screens in the app. Two phones
 * open the same one, each is given a ticket to a match in a made-up room, and they play it on the test live server.
 */
import { FIELD_SETUP } from "@/lib/live/field/game";
import { LIVE_RULES } from "@/lib/live/match/rules";
import { signLiveTicket } from "@/lib/live/match/ticket";
import type { DoorEnv } from "./door";

export interface Play {
  title: string;
  /** The game's id and stamp, as in its ticket. */
  id: string;
  rev: number;
  /** Its numbers, for the page. */
  data: unknown;
  /** The page's script. */
  client: string;
}
interface Seat {
  room: string;
  seed: number;
  seat: 1 | 2;
}

export const PLAYS_PATH = "/test-live";
const NO_STORE = { "cache-control": "no-store" };
const html = (body: string): Response => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">${body}</html>`, { headers: { "content-type": "text/html; charset=utf-8", ...NO_STORE } });

/** One for each game: holds the first phone's question until a second asks. Kept in memory only, as the question is. */
export class TestTables {
  private waiting: ((seat: Seat) => void) | null = null;
  async fetch(_request: Request): Promise<Response> {
    const first = this.waiting;
    this.waiting = null;
    if (first) {
      const table = { room: crypto.randomUUID(), seed: crypto.getRandomValues(new Uint32Array(1))[0]! >>> 1 };
      first({ ...table, seat: 1 });
      return Response.json({ ...table, seat: 2 } satisfies Seat);
    }
    return Response.json(await new Promise<Seat>((resolve) => (this.waiting = resolve)));
  }
}

/** The answer to a two-phone page's own addresses, or null: it is the app's. */
export async function playAnswer(request: Request, env: DoorEnv, plays: Readonly<Record<string, Play>>): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== PLAYS_PATH && !url.pathname.startsWith(`${PLAYS_PATH}/`)) return null;
  const [name = "", part] = url.pathname.slice(PLAYS_PATH.length + 1).split("/");
  if (!name) {
    const list = Object.entries(plays).map(([key, { title }]) => `<a href="${PLAYS_PATH}/${key}">${title}</a>`);
    return html(`<title>Live games, plain pages</title><style>body{margin:0;padding:24px 16px;background:#0d1020;color:#fff;font:600 17px/1.5 system-ui}a{display:block;margin:12px 0;padding:14px;border-radius:12px;background:#1c2440;color:#fff;text-decoration:none}</style><p>${list.length ? "Open the same game on both phones. These are plain test pages, not finished screens." : "This branch has no two-phone pages."}</p>${list.join("")}`);
  }
  const play = Object.hasOwn(plays, name) ? plays[name]! : null;
  if (!play) return new Response("not found", { status: 404 });
  if (part === "client.js") return new Response(play.client, { headers: { "content-type": "text/javascript; charset=utf-8", ...NO_STORE } });
  if (part === "seat") {
    if (!env.TABLES || !env.LIVE_HMAC_KEY) return new Response("no live server", { status: 503 });
    const { room, seed, seat } = (await (await env.TABLES.get(env.TABLES.idFromName(name) as never).fetch(new Request(url))).json()) as Seat;
    const ticket = await signLiveTicket(
      { room, gi: 0, round: 1, seat, role: "player", type: play.id, seed, rev: play.rev, level: FIELD_SETUP.level, t0: 0, dark: false, quiet: 1000, exp: Date.now() + 15 * 60_000, field: { decider: false, ranked: false, slots: [1, 2], rules: LIVE_RULES } },
      env.LIVE_HMAC_KEY,
    );
    return Response.json({ url: `${url.origin.replace(/^http/, "ws")}/live/field/ws?room=${room}&gi=0&round=1`, ticket }, { headers: NO_STORE });
  }
  if (part) return new Response("not found", { status: 404 });
  const data = JSON.stringify(play.data).replaceAll("<", "\\u003c");
  // The page's script asks for `/seat?…` once; the note stands until the other phone is there.
  return html(`<title>${play.title}</title>
<style>html,body{margin:0;height:100%;background:#0d1020;color:#fff;font:600 16px system-ui;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}canvas{display:block;margin:0 auto}#note{position:fixed;inset:auto 16px 45%;text-align:center}</style><canvas data-real></canvas><p id="note">Waiting for the other phone. Open this page on it.</p><script type="application/json" id="data">${data}</script>
<script>(function(){var ask=window.fetch;window.fetch=function(u,o){if(typeof u!=="string"||u.indexOf("/seat?")!==0)return ask.call(window,u,o);return ask.call(window,"${PLAYS_PATH}/${name}"+u,o).then(function(r){document.getElementById("note").remove();return r})}})()</script><script type="module" src="${PLAYS_PATH}/${name}/client.js"></script>`);
}
