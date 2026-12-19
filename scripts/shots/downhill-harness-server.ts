/**
 * The Vite dev server behind Downhill's screenshot tool (scripts/shots/downhill-shots.ts) and its tilt test page
 * (scripts/dev/downhill-tilt.ts): serves one page, `/<name>.html`, that mounts a harness module with the app's CSS.
 * The network edge is stubbed as storm-shots and beat-hold-browser-check do (the stage needs none of it, but shared
 * components it imports reach server functions, Supabase and the router): every export defers to a no-op.
 *
 * A tool, not a check, and never part of the app build.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin, ViteDevServer } from "vite";

const STUBBED = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/lib\/duel\/api\.ts$/, /\/src\/lib\/duel\/useDuel\.ts$/, /\/src\/lib\/duel\/useRoomChat\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const ROUTER_STUB = `
export const createFileRoute = () => (options) => ({ options, useParams: () => ({}), useSearch: () => ({}) });
export const useNavigate = () => () => undefined;
export const useRouter = () => ({ navigate: () => undefined, invalidate: () => undefined });
export const useRouterState = () => ({ location: { pathname: "/" } });
export const useLocation = () => ({ pathname: "/" });
export const Link = ({ children }) => children;
`;
const START_STUB = `
const builder = () => new Proxy(() => undefined, { get: () => builder, apply: () => builder() });
export const createServerFn = builder;
export const createMiddleware = builder;
export const createIsomorphicFn = builder;
export const createServerOnlyFn = builder;
export const createClientOnlyFn = builder;
export const useServerFn = (fn) => fn;
`;
function stubSource(file: string): string {
  const text = readFileSync(file, "utf8");
  const names = new Set<string>();
  const lines: string[] = [];
  for (const m of text.matchAll(/^export\s+(?:async\s+)?(function|const|let|class)\s+(\w+)/gm)) {
    const [, kind, name] = m as unknown as [string, string, string];
    if (names.has(name)) continue;
    names.add(name);
    if (kind === "class") lines.push(`export class ${name} extends Error {}`);
    else if (name === "supabase") lines.push(`export const supabase = new Proxy({}, { get: () => () => undefined });`);
    else lines.push(`export function ${name}() { return undefined; }`);
  }
  return lines.join("\n");
}

function page(name: string, entry: string): Plugin {
  return {
    name: `${name}-harness-page`,
    enforce: "pre",
    async resolveId(source, importer) {
      if (source === "@tanstack/react-router") return "\0stub-router";
      if (source === "@tanstack/react-start") return "\0stub-start";
      if (source.startsWith("\0")) return null;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      if (resolved && STUBBED.some((re) => re.test(resolved.id.split("?")[0]!))) return `\0stub:${resolved.id.split("?")[0]}`;
      return null;
    },
    load(id) {
      if (id === "\0stub-router") return ROUTER_STUB;
      if (id === "\0stub-start") return START_STUB;
      if (id.startsWith("\0stub:")) return stubSource(id.slice("\0stub:".length));
      return null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(`/${name}.html`)) return next();
        const html = await server.transformIndexHtml(
          req.url,
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${name}</title></head><body style="margin:0;background:#07070A"><div id="root"></div><script type="module" src="/${entry}"></script></body></html>`,
        );
        res.setHeader("content-type", "text/html");
        res.end(html);
      });
    },
  };
}

export interface HarnessServer {
  server: ViteDevServer;
  origin: string;
}

/** Starts the dev server for `/<name>.html` mounting `entry` (a path from the repo root). */
export async function startHarnessServer(opts: { name: string; entry: string; host?: string; port?: number; https?: { key: string; cert: string } }): Promise<HarnessServer> {
  const { createServer } = await import("vite");
  const react = (await import("@vitejs/plugin-react")).default;
  const tailwind = (await import("@tailwindcss/vite")).default;
  const port = opts.port ?? 6100 + (process.pid % 800);
  const host = opts.host ?? "127.0.0.1";
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    logLevel: "error",
    plugins: [page(opts.name, opts.entry), react(), tailwind()],
    resolve: { alias: { "@": resolve("src") } },
    define: { __DUELZ_BUILD_ID__: JSON.stringify(`${opts.name}-harness`) },
    server: { host, port, strictPort: true, hmr: false, ...(opts.https ? { https: opts.https } : {}) },
    optimizeDeps: { entries: [opts.entry] },
    cacheDir: `node_modules/.vite-${opts.name}`,
  });
  await server.listen();
  const address = server.httpServer!.address();
  const bound = typeof address === "object" && address ? address.port : port;
  return { server, origin: `${opts.https ? "https" : "http"}://${host === "0.0.0.0" ? "127.0.0.1" : host}:${bound}` };
}
