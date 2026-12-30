/** Mockup tool only: serves harness.tsx with the network edge stubbed (as scripts/shots/storm-shots.ts does) and the games' draw
 *  calls routed through window.__mechDraw, so a scene can set the pieces out and draw the new move into the real screen. The
 *  rewriting happens in the dev server's memory; no file of the app changes. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const STUBBED = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/lib\/duel\/api\.ts$/, /\/src\/lib\/duel\/useDuel\.ts$/, /\/src\/lib\/duel\/useRoomChat\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const ROUTER = `
export const createFileRoute = () => (options) => ({ options, useParams: () => ({}), useSearch: () => ({}) });
export const useNavigate = () => () => undefined;
export const useRouter = () => ({ navigate: () => undefined, invalidate: () => undefined });
export const useRouterState = (o) => { const s = { location: { pathname: "/", search: {} }, matches: [] }; return o && o.select ? o.select(s) : s; };
export const useLocation = (o) => { const s = { pathname: "/", search: {} }; return o && o.select ? o.select(s) : s; };
export const useParams = () => ({});
export const useSearch = () => ({});
export const useMatches = () => [];
export const useBlocker = () => ({});
export const redirect = () => ({});
export const Link = ({ children }) => children;
`;
const START = `
const builder = () => new Proxy(() => undefined, { get: () => builder, apply: () => builder() });
export const createServerFn = builder; export const createMiddleware = builder; export const createIsomorphicFn = builder;
export const createServerOnlyFn = builder; export const createClientOnlyFn = builder; export const useServerFn = (fn) => fn;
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
const H = "((window as any).__mechDraw)";
/** Where each kind of stage draws its state; every one passes through the hook. */
export function hookSource(file: string, code: string): string {
  let n = 0;
  const swap = (from: RegExp, to: string | ((...m: string[]) => string)) => { code = code.replace(from, (...m: any[]) => (n++, typeof to === "string" ? to.replace(/\$(\d)/g, (_, i) => m[+i]) : to(...m))); };
  if (file.endsWith("/ArcadeCanvasStage.tsx")) {
    swap(/game\.draw\(ctx, state\.current, (size|\{ width: worldW, height: worldH \})\);/g, `${H}((s: any) => game.draw(ctx, s, $1), ctx, state.current, $1);`);
    swap(/view3d\.overlay\(ctx, state\.current, size\);/g, `${H}((s: any) => view3d!.overlay(ctx, s, size), ctx, state.current, size);`);
    swap(/view3d!\.draw\(state\.current, size, canvasRatio\(\), time\)/g, `view3d!.draw((window as any).__mechState ? (window as any).__mechState(state.current) : state.current, size, canvasRatio(), time)`);
  } else if (/\/src\/puzzles\/\w+\.tsx$/.test(file)) {
    swap(/hudDraw\(\(\) => ([^\n]*?)\(context, state\.current, size([^\n]*)\);\n/g, (_a, pre, post) => `${H}((__s: any) => hudDraw(() => ${pre}(context, __s, size${post}), context, state.current, size);\n`);
    swap(/hudDraw\(\(\) => drawBubbleArt\(ctx, state\.current, size\)\);\s*drawBubbleAimTrail\(ctx, size, aim\.current, state\.current\);/g, `${H}((s: any) => { hudDraw(() => drawBubbleArt(ctx, s, size)); drawBubbleAimTrail(ctx, size, (window as any).__mechAim ?? aim.current, s); }, ctx, state.current, size);`);
    swap(/(drawMatchupArt(?:Animated)?)\(ctx, state\.current, size(, [^;]*)?\);/g, (_a, f, rest) => `${H}((s: any) => ${f}(ctx, s, size${rest ?? ""}), ctx, state.current, size);`);
    swap(/drawReactor\(context, state\.current, sz\)/g, `${H}((s: any) => drawReactor(context, s, sz), context, state.current, sz)`);
  }
  if (n) console.log(`hooked ${file.split("/").pop()} x${n}`);
  return code;
}
function page(): Plugin {
  return {
    name: "mechanics-harness",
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
      if (id === "\0stub-router") return ROUTER;
      if (id === "\0stub-start") return START;
      if (id.startsWith("\0stub:")) return stubSource(id.slice("\0stub:".length));
      return null;
    },
    transform(code, id) {
      const file = id.split("?")[0]!;
      if (file.endsWith("/ArcadeCanvasStage.tsx") || /\/src\/puzzles\/\w+\.tsx$/.test(file)) { const out = hookSource(file, code); return out === code ? null : { code: out, map: null }; }
      return null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/mech.html")) return next();
        const html = await server.transformIndexHtml(req.url, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0;background:#07070A"><div id="root"></div><script type="module" src="/docs/design/mockups-dec-2026/mechanics/claude/src/harness.tsx"></script></body></html>`);
        res.setHeader("content-type", "text/html");
        res.end(html);
      });
    },
  };
}
const { createServer } = await import("vite");
const react = (await import("@vitejs/plugin-react")).default;
const tailwind = (await import("@tailwindcss/vite")).default;
const port = Number(process.env.MECH_PORT ?? 6420);
const server = await createServer({
  configFile: false,
  root: resolve(import.meta.dir, "../../../../../.."),
  logLevel: "error",
  cacheDir: process.env.MECH_CACHE ?? "node_modules/.vite-mech",
  plugins: [page(), react(), tailwind()],
  resolve: { alias: { "@": resolve("src") }, dedupe: ["react", "react-dom"] },
  define: { __DUELZ_BUILD_ID__: JSON.stringify("mech") },
  server: { host: "127.0.0.1", port, strictPort: true, hmr: false },
  optimizeDeps: { entries: ["docs/design/mockups-dec-2026/mechanics/claude/src/harness.tsx"] },
});
await server.listen();
console.log(`up on ${port}`);
