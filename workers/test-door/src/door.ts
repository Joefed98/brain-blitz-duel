/**
 * The door of the test address (docs/test-address.md): it stands in front of the app's own Worker code and lets nobody past
 * without the code Joe chose (TEST_DOOR_CODE, a Worker secret). With no code set, nobody gets in at all. It also:
 *
 *  - tells search engines to keep out, on every answer and in robots.txt;
 *  - hands `/live/*` to the test live server (the LIVE binding), which joulz.uk does with a route;
 *  - hosts the plain two-phone pages for the live games (plays.ts).
 *
 * Open without the code: what the two servers sign for themselves (`/live/*` and `/api/live/*`: a stranger has no ticket and no
 * signature), and the icon and manifest a phone fetches without cookies when the app is put on its home screen.
 * No Cloudflare import, so the check runs it as it is.
 */
import { playAnswer, type Play } from "./plays";

export interface Fetcher {
  fetch(request: Request): Promise<Response>;
}
export interface DoorEnv {
  TEST_DOOR_CODE?: string;
  LIVE_HMAC_KEY?: string;
  LIVE?: Fetcher;
  TABLES?: { idFromName(name: string): unknown; get(id: never): Fetcher };
}
export interface DoorApp<Env> {
  fetch(request: Request, env: Env, ctx: unknown): Promise<Response> | Response;
}

export const DOOR_COOKIE = "__Host-joulz_test";
export const DOOR_PATH = "/test-door";
/** Shorter codes could be guessed; scripts/deploy-test.sh refuses them as well. */
export const DOOR_CODE_MIN = 12;
const OPEN_FILES = /^\/(?:manifest\.webmanifest|app-icon-[a-z0-9-]+\.png|favicon-[a-z0-9-]+\.png)$/;
const YEAR = 365 * 24 * 60 * 60;
const encoder = new TextEncoder();

async function hmac(key: string, text: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", encoder.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, encoder.encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** The cookie a phone is given: made from the code, so a new code locks every phone out. */
export const doorPass = (code: string): Promise<string> => hmac(code, "joulz test door 1");

/** Equal, in the same time wherever they differ. */
function same(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1));
  return diff === 0;
}

function cookieOf(request: Request): string {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === DOOR_COOKIE) return value ?? "";
  }
  return "";
}

/** Kept out of every search engine. A socket's answer is passed on untouched: it can't be made again. */
function hidden(response: Response): Response {
  if (response.status === 101) return response;
  const out = new Response(response.body, response);
  out.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return out;
}

const page = (body: string, status: number): Response =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Private</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;color:#fff;font:600 17px/1.5 system-ui}main{width:min(300px,86vw);text-align:center}input,button{box-sizing:border-box;width:100%;min-height:48px;margin-top:12px;border-radius:12px;font:inherit;font-size:17px;text-align:center}input{border:1px solid #56607f;background:#151c33;color:#fff}button{border:0;background:#fff;color:#0b1020}</style><main>${body}</main></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'", "referrer-policy": "same-origin", "x-content-type-options": "nosniff" } },
  );
const escape = (text: string): string => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lock = (next: string, wrong = false): Response =>
  page(`<p>${wrong ? "That isn’t the code. Try again." : "This is a private page."}</p><form method="post" action="${DOOR_PATH}"><input type="hidden" name="next" value="${escape(next)}"><input name="code" type="password" autocomplete="current-password" aria-label="Code" placeholder="Code" required><button>Open</button></form>`, wrong ? 403 : 401);
/** Only ever a page of this site: never another address, nor `//one`. */
const inside = (next: string): string => (/^\/(?![/\\])[^\s\\]*$/.test(next) ? next : "/");

export function makeDoor<Env extends DoorEnv>(app: DoorApp<Env>, plays: Readonly<Record<string, Play>> = {}) {
  return async (request: Request, env: Env, ctx: unknown): Promise<Response> => {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === "/robots.txt") return hidden(new Response("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } }));
    const code = env.TEST_DOOR_CODE ?? "";
    if (code.length < DOOR_CODE_MIN) return hidden(page("<p>This page is closed.</p>", 503));
    if (path.startsWith("/live/")) return hidden(env.LIVE ? await env.LIVE.fetch(request) : new Response("no live server", { status: 404 }));
    if (path.startsWith("/api/live/") || OPEN_FILES.test(path)) return hidden(await app.fetch(request, env, ctx));
    const pass = await doorPass(code);
    if (path === DOOR_PATH && request.method === "POST") {
      const form = await request.formData().catch(() => new FormData());
      const next = inside(String(form.get("next") ?? "/"));
      // Compared as two hashes, so its length says nothing either.
      if (!same(await doorPass(String(form.get("code") ?? "").trim() || " "), pass)) return hidden(lock(next, true));
      return hidden(new Response(null, { status: 303, headers: { location: next, "cache-control": "no-store", "set-cookie": `${DOOR_COOKIE}=${pass}; Path=/; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax` } }));
    }
    if (!same(cookieOf(request), pass)) {
      // A page asks for the code; anything else (a picture, a call) is only refused.
      const wantsPage = request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html");
      return hidden(wantsPage ? lock(inside(path + url.search)) : new Response("locked", { status: 401, headers: { "cache-control": "no-store" } }));
    }
    return hidden((await playAnswer(request, env, plays)) ?? (await app.fetch(request, env, ctx)));
  };
}
