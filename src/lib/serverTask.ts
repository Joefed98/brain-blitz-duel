/**
 * Speed fix L1 (Dec 2026, docs/audit-dec-2026/load-and-safety.md section 2): a Cron Trigger task that needs the app's
 * own server code runs it inside the app's bundle (`src/server.ts`, built into `_ssr/`) instead of importing it. Nitro
 * builds each task file into its own chunks, so the tournaments tick, which reaches the puzzle generator and its banks,
 * put a second copy of them (about 19 MB raw, 5 MB gzipped) in the Worker.
 *
 * The task hands the app bundle a Request it made itself (`taskRequest`); the app runs the task only for that exact
 * object (`isTaskRequest`, a WeakSet on this isolate's global), so no request from outside, whatever its path or
 * headers, can start one.
 */
const KEY = Symbol.for("joulz.serverTaskRequests");

type Holder = { [KEY]?: WeakSet<Request> };

function requests(): WeakSet<Request> {
  const g = globalThis as unknown as Holder;
  return (g[KEY] ??= new WeakSet<Request>());
}

/** The tasks the app bundle runs this way. */
export const SERVER_TASKS = ["tournaments:tick", "rated:settle"] as const;
export type ServerTaskName = (typeof SERVER_TASKS)[number];

/** A request naming `name`, recognised by the app bundle as this isolate's own task call. */
export function taskRequest(name: ServerTaskName): Request {
  const request = new Request(`http://joulz.internal/__joulz-task/${encodeURIComponent(name)}`, { method: "POST" });
  requests().add(request);
  return request;
}

/** The task `request` names, only when it is one `taskRequest` made in this isolate; otherwise null. */
export function serverTaskOf(request: Request): ServerTaskName | null {
  if (!requests().has(request)) return null;
  const name = decodeURIComponent(new URL(request.url).pathname.replace(/^\/__joulz-task\//, ""));
  return (SERVER_TASKS as readonly string[]).includes(name) ? (name as ServerTaskName) : null;
}

type FetchableEnv = { fetch: (request: Request) => Response | Promise<Response> };

/** Runs `name` in the app bundle (nitro's `ssr` environment) and returns what it answered. */
export async function runInAppBundle(name: ServerTaskName): Promise<{ result: unknown }> {
  const env = (globalThis as unknown as { __nitro_vite_envs__?: Record<string, FetchableEnv | undefined> })
    .__nitro_vite_envs__?.["ssr"];
  if (!env) throw new Error(`[server-task] ${name}: the app bundle isn't available`);
  const response = await env.fetch(taskRequest(name));
  if (!response.ok) throw new Error(`[server-task] ${name}: the app bundle answered ${response.status}`);
  return (await response.json()) as { result: unknown };
}
