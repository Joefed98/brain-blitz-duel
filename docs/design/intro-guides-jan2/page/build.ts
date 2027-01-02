/**
 * Builds the two treatments as two small static sites (out/board, out/ladder), ready to publish as private pages. They run
 * the app's real play screens from src/ with the network left out: every server function answers nothing.
 *
 *   bun docs/design/intro-guides-jan2/page/build.ts [--out=<dir>]
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { build, type Plugin } from "vite";

const here = import.meta.dir;
const root = resolve(here, "../../../..");
process.chdir(root);
process.env["NODE_ENV"] = "production";
const out = resolve(process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? join(here, "../out"));
const bundle = join(out, "bundle");

const SERVER = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/lib\/duel\/(api|useDuel|useRoomChat)\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const offline: Plugin = {
  name: "offline",
  enforce: "pre",
  async resolveId(source, importer) {
    if (source === "@tanstack/react-router" || source === "@tanstack/react-start") return `\0${source}`;
    if (source.startsWith("\0")) return null;
    const found = await this.resolve(source, importer, { skipSelf: true });
    const file = found?.id.split("?")[0];
    return file && SERVER.some((re) => re.test(file)) ? `\0none:${file.slice(root.length)}` : null;
  },
  load(id) {
    if (id === "\0@tanstack/react-router") return "export const redirect = (to) => to; export const createFileRoute = () => (options) => ({ options, useParams: () => ({}), useSearch: () => ({}) }); export const useNavigate = () => () => undefined; export const useRouter = () => ({ navigate: () => undefined, invalidate: () => undefined }); export const useRouterState = () => null; export const useLocation = () => ({ pathname: '/' }); export const Link = ({ children }) => children;";
    if (id === "\0@tanstack/react-start") return "const b = () => new Proxy(() => undefined, { get: () => b, apply: () => b() }); export const createServerFn = b; export const createMiddleware = b; export const useServerFn = (fn) => fn;";
    if (!id.startsWith("\0none:")) return null;
    const names = [...new Set([...readFileSync(root + id.slice(6), "utf8").matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+)/gm)].map((m) => m[1]!))];
    return names.map((n) => (n === "supabase" ? "export const supabase = null;" : /^[A-Z]/.test(n) ? `export class ${n} extends Error {}` : `export const ${n} = () => Promise.resolve(null);`)).join("\n");
  },
};

rmSync(bundle, { recursive: true, force: true });
await build({
  configFile: false,
  root,
  base: "./",
  mode: "production",
  logLevel: "warn",
  publicDir: false,
  plugins: [offline, react(), tailwind()],
  resolve: { alias: { "@": join(root, "src") } },
  define: { __DUELZ_BUILD_ID__: JSON.stringify("guides") },
  build: { outDir: bundle, emptyOutDir: true, manifest: "manifest.json", modulePreload: false, chunkSizeWarningLimit: 9000, reportCompressedSize: false, rollupOptions: { input: join(here, "main.tsx"), output: { codeSplitting: false, entryFileNames: "assets/guide.js", assetFileNames: "assets/[name][extname]" }, external: [/^\/(fonts|textures|art|sounds|sports|tiles|cards)\//] } },
});
type Chunk = { file: string; css?: string[]; isEntry?: boolean };
const manifest = JSON.parse(readFileSync(join(bundle, "manifest.json"), "utf8")) as Record<string, Chunk>;
const entry = Object.values(manifest).find((c) => c.isEntry)!;
const css = [...new Set(Object.values(manifest).flatMap((c) => (c.isEntry ? (c.css ?? []) : [])))];
// The stylesheets' pictures and fonts are asked for from the site's root: here they sit one folder up from the sheet.
for (const file of readdirSync(join(bundle, "assets")).filter((f) => f.endsWith(".css"))) {
  const at = join(bundle, "assets", file);
  writeFileSync(at, readFileSync(at, "utf8").replace(/url\((["']?)\/(?!\/)/g, "url($1../"));
}
const wanted = existsSync(join(here, "public-files.json")) ? (JSON.parse(readFileSync(join(here, "public-files.json"), "utf8")) as string[]) : [];
// The pictures go in one file the page reads first (clock.js looks them up), so a page is a handful of files; fonts, the 3D
// model and anything a stylesheet asks for stay files of their own.
const sheets = readdirSync(join(bundle, "assets")).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(bundle, "assets", f), "utf8")).join("");
const packed = wanted.filter((f) => f.endsWith(".webp") && !sheets.includes(f));
writeFileSync(join(bundle, "assets/art.js"), `window.__art = ${JSON.stringify(Object.fromEntries(packed.map((f) => [`/${f}`, `data:image/webp;base64,${readFileSync(join(root, "public", f)).toString("base64")}`])))};\n`);
const TITLES = { board: "Joulz guides A, one thing at a time", ladder: "Joulz guides B, the whole lesson" } as const;
for (const [name, title] of Object.entries(TITLES)) {
  const dir = join(out, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  cpSync(join(bundle, "assets"), join(dir, "assets"), { recursive: true });
  for (const file of wanted.filter((f) => !packed.includes(f))) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    cpSync(join(root, "public", file), join(dir, file));
  }
  writeFileSync(
    join(dir, "index.html"),
    `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="claude:search" content="A mockup of step by step game guides, tried on a phone. Pick one of six games and who is watching, then follow four or five short moving steps from the goal to the master's skill. Dark screens with the real game pictures. Also known as a how to play guide, tutorial or game intro.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script src="./assets/art.js"></script>
<script>${readFileSync(join(here, "clock.js"), "utf8")}window.__treatment = ${JSON.stringify(name)};</script>
${css.map((f) => `<link rel="stylesheet" href="./${f}">`).join("\n")}
</head>
<body>
<div id="root"><p style="margin:0;padding:45vh 16px 0;text-align:center;font:700 17px/22px Archivo,system-ui,sans-serif">Loading the six guides</p></div>
<script type="module" src="./${entry.file}"></script>
</body>
</html>
`,
  );
}
console.log(`built ${out}: ${readdirSync(join(bundle, "assets")).length} files`);
