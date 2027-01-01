/**
 * The dev server of the race drawings (31 Dec 2026; a drawing tool, never part of the app): one page that mounts a game's real stage
 * under its real header, with the app's CSS. Nothing in src/ is changed: modules are opened up in this server only, so that a
 * picture can hold the sim still (clock.ts), set pieces out in a 3D scene with the game's own lights (three/host.ts), and call, hide or
 * wrap any drawing function of a renderer (its own art, never a copy): `__priv` on the module, and `hooks` on a scene.
 *   bun docs/design/mockups-dec-2026/races/_rig/server.ts [--port=6410]
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

const HERE = "docs/design/mockups-dec-2026/races/_rig";
const port = Number(process.argv.find((a) => a.startsWith("--port="))?.slice(7) ?? 6410);
const STUBBED = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/lib\/duel\/api\.ts$/, /\/src\/lib\/duel\/useDuel\.ts$/, /\/src\/lib\/duel\/useRoomChat\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const ROUTER = `import { createElement } from "react";
export const createFileRoute = () => (options) => ({ options, useParams: () => ({}), useSearch: () => ({}) });
export const useNavigate = () => () => undefined;
export const useRouter = () => ({ navigate: () => undefined, invalidate: () => undefined, history: { back() {}, canGoBack: () => false }, state: { location: { pathname: "/" } }, subscribe: () => () => undefined });
export const useRouterState = (o) => { const s = { location: { pathname: "/practice", search: {}, href: "/practice" }, matches: [] }; return o?.select ? o.select(s) : s; };
export const useLocation = () => ({ pathname: "/practice", search: {} });
export const useSearch = () => ({}); export const useParams = () => ({}); export const useMatches = () => []; export const useCanGoBack = () => false; export const useBlocker = () => ({});
export const redirect = () => undefined; export const notFound = () => undefined; export const Outlet = () => null; export const lazyRouteComponent = (f) => f;
export const Link = ({ children }) => createElement("a", null, typeof children === "function" ? null : children);`;
const START = `const builder = () => new Proxy(() => undefined, { get: () => builder, apply: () => builder() });
export const createServerFn = builder; export const createMiddleware = builder; export const createIsomorphicFn = builder;
export const createServerOnlyFn = builder; export const createClientOnlyFn = builder; export const useServerFn = (fn) => fn;`;

function stub(file: string): string {
  const names = new Set<string>(), out: string[] = [];
  for (const m of readFileSync(file, "utf8").matchAll(/^export\s+(?:async\s+)?(function|const|let|class)\s+(\w+)/gm)) {
    const [, kind, name] = m as unknown as [string, string, string];
    if (names.has(name)) continue;
    names.add(name);
    out.push(kind === "class" ? `export class ${name} extends Error {}` : name === "supabase" ? `const deep = new Proxy(function () {}, { get: (_, k) => (k === "then" ? undefined : deep), apply: () => deep }); export const supabase = deep;` : `export function ${name}() { return undefined; }`);
  }
  return out.join("\n");
}

/** The drawing modules: every top-level function can be hooked as "<file>.<function>", and all of them are readable at `__priv`. */
const OPENED = /\/src\/lib\/(arcade\/.*(\.renderer|\.art|Art|Look|View|Scene)\.ts|three\/games\/[^.]*\.ts)$/;
function opened(code: string, id: string): string {
  const file = id.split("?")[0]!.split("/").pop()!.replace(/\.ts$/, "").replace(/\.renderer$/, "");
  const names = new Set([...code.matchAll(/^(?:export )?(?:const|let|function|class) (\w+)/gm)].map((m) => m[1]!));
  const fns = [...code.matchAll(/^(export )?function (\w+)(?=[<(])/gm)].map((m) => m[2]!);
  const twice = new Set(fns.filter((n, i) => fns.indexOf(n) !== i));
  code = code.replace(/^(export )?function (\w+)(?=[<(])/gm, (all, ex, name) =>
    twice.has(name) ? all : `${ex ?? ""}function ${name}(...a: any[]): any { const h = (globalThis as any).__mechHooks?.["${file}.${name}"]; return h ? h((...b: any[]) => (__o_${name} as any)(...b), a) : (__o_${name} as any)(...a); }\nfunction __o_${name}`);
  return `${code}\nexport const __priv: any = { ${[...names].map((n) => `get ${n}() { return ${n}; }`).join(", ")} };\n`;
}

function rig(): Plugin {
  return {
    name: "mechanics-rig",
    enforce: "pre",
    async resolveId(source, importer) {
      if (source === "@tanstack/react-router") return "\0rig-router";
      if (source === "@tanstack/react-start") return "\0rig-start";
      if (source.startsWith("\0")) return null;
      const r = await this.resolve(source, importer, { skipSelf: true });
      return r && STUBBED.some((re) => re.test(r.id.split("?")[0]!)) ? `\0rig-stub:${r.id.split("?")[0]}` : null;
    },
    load(id) {
      if (id === "\0rig-router") return ROUTER;
      if (id === "\0rig-start") return START;
      return id.startsWith("\0rig-stub:") ? stub(id.slice(10)) : null;
    },
    transform(code, id) {
      const must = (from: string, to: string) => {
        if (!code.includes(from)) throw new Error(`${id}: "${from}" has moved`);
        code = code.replace(from, to);
      };
      if (id.endsWith("/src/lib/arcade/clock.ts")) {
        must("export function arcadeDelta(time: number, last: number): number {", "export function arcadeDelta(time: number, last: number): number {\n  if ((globalThis as any).__mech?.hold) return 0;");
        return code;
      }
      if (id.endsWith("/src/lib/three/host.ts")) {
        must("let lost = false;", "let lost = false;\n  ((globalThis as any).__mechHosts ??= []).push({ scene, camera, renderer, canvas });");
        must("renderer.render(scene, camera);", "(globalThis as any).__mech?.three?.({ scene, camera, renderer, canvas });\n      renderer.render(scene, camera);\n      (globalThis as any).__mech?.threeDone?.({ scene, camera, renderer, canvas });");
        return code;
      }
      if (id.split("?")[0]!.endsWith("/src/lib/arcade/downhill.ts")) return opened(code, id);
      if (OPENED.test(id.split("?")[0]!)) return opened(code, id);
      return null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/rig.html")) return next();
        res.setHeader("content-type", "text/html");
        res.end(await server.transformIndexHtml(req.url, `<!doctype html><html lang="en" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0;background:#070709"><div id="root"></div><script type="module" src="/${HERE}/page.tsx"></script></body></html>`));
      });
    },
  };
}

const server = await createServer({
  configFile: false,
  root: process.cwd(),
  logLevel: "error",
  plugins: [rig(), react(), tailwind()],
  resolve: { alias: { "@": resolve("src") } },
  define: { __DUELZ_BUILD_ID__: JSON.stringify("rig") },
  server: { host: "127.0.0.1", port, strictPort: true, hmr: false, watch: { ignored: ["**/.shots/**", "**/*.png", "**/*.jpg", "**/*.mp4"] } },
  optimizeDeps: { entries: [`${HERE}/page.tsx`] },
  cacheDir: `node_modules/.vite-races${port === 6410 ? "" : `-${port}`}`,
});
await server.listen();
console.log(`rig on http://127.0.0.1:${port}/rig.html`);
