/**
 * A Vite page server for the new games' review pictures (Dec 2026: Rummy Rush, Hundred Metres; the same file in both
 * first-half PRs). It serves one page entry with the app's CSS and stubs the network edge the way
 * beat-hold-browser-check does (the router, TanStack Start's server functions, every `*.functions.ts` module and the
 * Supabase client), so an unregistered stage can be drawn on its own: every stubbed call answers null and changes
 * nothing.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const STUBBED = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const ROUTER_STUB = `
export const createFileRoute = () => (options) => ({ options, useParams: () => ({}), useSearch: () => ({}) });
export const useNavigate = () => () => undefined;
export const useRouter = () => ({ navigate: () => undefined, invalidate: () => undefined, state: { location: { pathname: "/" } } });
export const useLocation = () => ({ pathname: "/", search: {} });
export const Link = ({ children }) => children;
`;
const START_STUB = `
const builder = () => new Proxy(() => undefined, { get: () => builder, apply: () => builder() });
export const createServerFn = builder;
export const createMiddleware = builder;
export const createIsomorphicFn = builder;
export const createClientOnlyFn = (fn) => fn;
export const createServerOnlyFn = (fn) => fn;
export const useServerFn = (fn) => fn;
`;

function stubSource(file: string): string {
  const text = readFileSync(file, "utf8");
  const names = new Set<string>();
  const lines = [`const quiet = new Proxy(() => Promise.resolve(null), { get: (_t, k) => (k === "then" ? undefined : quiet), apply: () => Promise.resolve(null) });`];
  for (const m of text.matchAll(/^export\s+(?:async\s+)?(function|const|let|class)\s+(\w+)/gm)) {
    const [, kind, name] = m as unknown as [string, string, string];
    if (names.has(name)) continue;
    names.add(name);
    if (kind === "class") lines.push(`export class ${name} extends Error {}`);
    else lines.push(`export const ${name} = quiet;`);
  }
  return lines.join("\n");
}

function edge(route: string, entry: string): Plugin {
  return {
    name: "new-games-page",
    enforce: "pre",
    async resolveId(source, importer) {
      if (source === "@tanstack/react-router") return "\0ng-router";
      if (source === "@tanstack/react-start") return "\0ng-start";
      if (source.startsWith("\0")) return null;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      if (resolved && STUBBED.some((re) => re.test(resolved.id.split("?")[0]!))) return `\0ng-stub:${resolved.id.split("?")[0]}`;
      return null;
    },
    load(id) {
      if (id === "\0ng-router") return ROUTER_STUB;
      if (id === "\0ng-start") return START_STUB;
      if (id.startsWith("\0ng-stub:")) return stubSource(id.slice("\0ng-stub:".length));
      return null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(route)) return next();
        const html = await server.transformIndexHtml(
          req.url,
          `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0"><div id="root"></div><script type="module" src="/${entry}"></script></body></html>`,
        );
        res.setHeader("content-type", "text/html");
        res.end(html);
      });
    },
  };
}

/** Starts the page server for `entry` (a path under the repo) at `route`; returns its origin and a close. */
export async function newGamesPage(route: string, entry: string): Promise<{ origin: string; close: () => Promise<void> }> {
  const { createServer } = await import("vite");
  const react = (await import("@vitejs/plugin-react")).default;
  const tailwind = (await import("@tailwindcss/vite")).default;
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    logLevel: "error",
    plugins: [edge(route, entry), react(), tailwind()],
    resolve: { alias: { "@": resolve("src") } },
    define: { __DUELZ_BUILD_ID__: JSON.stringify("new-games-shots") },
    server: { host: "127.0.0.1", port: 0, hmr: false },
    optimizeDeps: { entries: [entry], exclude: ["@tanstack/react-start", "@tanstack/react-router"] },
    cacheDir: "node_modules/.vite-new-games-shots",
  });
  await server.listen();
  const address = server.httpServer!.address();
  const origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
  return { origin, close: () => server.close() };
}
