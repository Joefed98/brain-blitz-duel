/**
 * GET /health (L2, load and safety audit, Dec 2026): one small address an uptime monitor can call (UptimeRobot,
 * Better Stack, Cloudflare's health checks). Answered by the server entry before the app, so it never renders a page
 * or loads the app's server bundle.
 *
 * 200 {"ok":true,"db":"ok","build":"<commit>"} when the Worker answers and one read of the database succeeds;
 * 503 {"ok":false,"db":"down"|"not_configured",…} otherwise. The database answer is kept HEALTH_CACHE_MS per Worker
 * instance, so a monitor (or anyone) calling it every second costs at most one tiny read a minute or so per instance.
 * It says nothing else: no counts, no names, no error text.
 */
import { APP_BUILD_ID } from "@/lib/appVersion";

export const HEALTH_PATH = "/health";
export const HEALTH_CACHE_MS = 30_000;

type DbState = "ok" | "down" | "not_configured";

let cached: { at: number; state: DbState } | null = null;

/** Test hook: forget the cached answer. */
export function resetHealth(): void {
  cached = null;
}

/** One read: the newest room's id (an index lookup on the primary key). */
async function probe(): Promise<DbState> {
  if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) return "not_configured";
  try {
    const { adminDb } = await import("@/lib/data/db.server");
    const db = await adminDb();
    const { error } = await db.from("duels").select("id").limit(1);
    return error ? "down" : "ok";
  } catch {
    return "down";
  }
}

export async function handleHealth(request: Request, now: number = Date.now()): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  if (!cached || now - cached.at >= HEALTH_CACHE_MS) cached = { at: now, state: await probe() };
  const ok = cached.state === "ok";
  const body = JSON.stringify({ ok, db: cached.state, build: APP_BUILD_ID.split("-")[0] || APP_BUILD_ID });
  return new Response(request.method === "HEAD" ? null : body, {
    status: ok ? 200 : 503,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
