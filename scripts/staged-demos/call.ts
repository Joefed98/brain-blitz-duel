/**
 * The app's own server functions, called over HTTP on a dev server (the staged intro demos' save and watcher). As
 * scripts/action-demos-save.ts calls them.
 */
import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** The recorder's built app (staged-demos-serve.ts), and its server functions' names by their ids. */
export const APP_DIR = process.env["STAGED_APP"] ?? join(tmpdir(), "staged-demos-app");
export const FN_NAMES = join(APP_DIR, "server-functions.json");

const MODULES = {
  practiceGenerateFn: "/src/lib/duel/practice.functions.ts",
  saveStagedDemoFn: "/src/lib/duel/practice.functions.ts",
  getIntroDemoFn: "/src/lib/duel/introDemo.functions.ts",
} as const;

export type DemoCall = (fn: keyof typeof MODULES, data: Record<string, unknown>) => Promise<unknown>;

/**
 * The dev server's server-function ids, read from its client modules (Vite serves each `*.functions.ts` compiled for the
 * browser, where every handler is `createClientRpc("<id>")`; a dev id is base64url JSON naming the file and export).
 */
async function functionIds(origin: string): Promise<Record<keyof typeof MODULES, string>> {
  const ids: Partial<Record<keyof typeof MODULES, string>> = {};
  if ((await fetch(`${origin}/@vite/client`)).status !== 200 && existsSync(FN_NAMES)) {
    const built = Object.entries(JSON.parse(readFileSync(FN_NAMES, "utf8")) as Record<string, string>);
    for (const name of Object.keys(MODULES) as (keyof typeof MODULES)[]) {
      const id = built.find(([, n]) => n === name)?.[0];
      if (!id) throw new Error(`the build has no server function ${name}`);
      ids[name] = id;
    }
    return ids as Record<keyof typeof MODULES, string>;
  }
  for (const path of new Set(Object.values(MODULES))) {
    const res = await fetch(origin + path);
    if (!res.ok) throw new Error(`${origin}${path}: HTTP ${res.status} (is this a dev server, bun run dev?)`);
    const js = await res.text();
    for (const m of js.matchAll(/createClientRpc\(\s*["']([A-Za-z0-9_-]+)["']/g)) {
      let exp = "";
      try {
        exp = String((JSON.parse(Buffer.from(m[1]!, "base64url").toString("utf8")) as { export?: string }).export ?? "");
      } catch {
        continue;
      }
      for (const name of Object.keys(MODULES) as (keyof typeof MODULES)[]) if (MODULES[name] === path && (exp === name || exp.startsWith(`${name}_`))) ids[name] = m[1]!;
    }
  }
  for (const name of Object.keys(MODULES) as (keyof typeof MODULES)[]) if (!ids[name]) throw new Error(`no server function id for ${name} on ${origin} (a production build? run a dev server)`);
  return ids as Record<keyof typeof MODULES, string>;
}

export async function devServerCall(origin: string): Promise<DemoCall> {
  const ids = await functionIds(origin);
  const { serverFnFetcher } = (await import("../../node_modules/@tanstack/start-client-core/dist/esm/client-rpc/serverFnFetcher.js")) as {
    serverFnFetcher: (url: string, args: unknown[], handler: typeof fetch) => Promise<unknown>;
  };
  // The app's CSRF middleware takes same-origin calls only, so each carries the Origin a page on the dev server sends.
  // Outside a browser the fetcher reads Start's options from the server-side context (none here: no serialization
  // adapters, the phone's defaults), so each call runs inside an empty one.
  const { runWithStartContext } = (await import("@tanstack/start-storage-context")) as unknown as {
    runWithStartContext: <T>(ctx: unknown, fn: () => Promise<T>) => Promise<T>;
  };
  const context = { request: new Request(origin), contextAfterGlobalMiddlewares: {}, executedRequestMiddlewares: new Set(), startOptions: {} };
  return async (fn, data) => {
    const sent = { data, method: fn === "getIntroDemoFn" ? "GET" : "POST", headers: { origin } };
    const reply = (await runWithStartContext(context, () => serverFnFetcher(`${origin}/_serverFn/${ids[fn]}`, [sent], fetch))) as { result?: unknown; error?: unknown };
    // As createServerFn's client does: the handler's error is thrown, its result returned.
    if (reply && typeof reply === "object" && "error" in reply && reply.error) throw reply.error;
    return reply && typeof reply === "object" && "result" in reply ? reply.result : reply;
  };
}
