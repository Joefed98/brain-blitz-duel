/**
 * Draws the mockup frames: bun shoot.ts <game> <shot,shot|all> [--size=390x844] [--dpr=2] [--out=dir]
 * A picture tool for this folder only. Bundles scenes/ with bun, serves it, and photographs each frame in Chromium.
 */
import { existsSync, mkdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
const args = process.argv.slice(2),
  opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const [game, which] = args.filter((a) => !a.startsWith("--")) as [string, string];
const OUT = opt("out") ?? "out",
  dpr = Number(opt("dpr") ?? 2),
  extra = opt("q") ?? "";
mkdirSync(OUT, { recursive: true });
const HEADER = 52; // the app's own header, photographed by header.ts
const MODELS = (process.env.MODELS ?? "models").split(":"); // where blender/people.py wrote its GLBs
const root = import.meta.dir;
const entry = join(root, `scenes/.entry-${game}-${process.pid}.ts`);
await Bun.write(
  entry,
  `import { go } from "./main"; import { shots } from "./${game}"; go(shots);`,
);
const b = await Bun.build({
  entrypoints: [entry],
  target: "browser",
  define: { "import.meta.env.DEV": "true" },
  throw: false,
});
unlinkSync(entry);
if (!b.success) {
  console.error(b.logs);
  process.exit(1);
}
const js = await b.outputs[0]!.text();
const html = `<!doctype html><meta charset=utf8><style>${await Bun.file(join(root, "hud.css"))
  .text()
  .catch(
    () => "",
  )}*{margin:0;box-sizing:border-box}body{background:#04060c}#stage{position:relative;overflow:hidden}</style><div id=stage></div><script type=module src=/main.js></script>`;
const names = [...js.matchAll(/name: "([a-z0-9-]+)",\s+(?:async )?run/g)].map((m) => m[1]!);
const srv = Bun.serve({
  port: 0,
  idleTimeout: 200,
  fetch(r) {
    const p = new URL(r.url).pathname;
    if (p === "/main.js")
      return new Response(js, { headers: { "content-type": "text/javascript" } });
    if (p === "/") return new Response(html, { headers: { "content-type": "text/html" } });
    const files = p.startsWith("/models/")
      ? MODELS.map((d) => join(d, p.slice(8)))
      : [join(root, p), join(root, "../../../../../../../public", p)];
    for (const f of files) if (existsSync(f)) return new Response(Bun.file(f));
    return new Response("no", { status: 404 });
  },
});
const sizes = (opt("size") ?? "390x844")
  .split(",")
  .map((s) => s.split("x").map(Number) as [number, number]);
const br = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium",
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const jobs = sizes.flatMap(([w, h]) =>
  (which === "all" ? names : which.split(",")).map((s) => ({ w, h, s })),
);
const one = async ({ w, h, s }: (typeof jobs)[number]) => {
  const t = Date.now(),
    ph = args.includes("--full") ? h : h - HEADER;
  const p = await br.newPage({ viewport: { width: w, height: ph }, deviceScaleFactor: dpr });
  p.on("console", (m) => {
    if (/error|FAILED|warn/i.test(m.type() + m.text()) && !/GPU stall|swiftshader/i.test(m.text()))
      console.log(`[${s}]`, m.text().slice(0, 700));
  });
  p.on("pageerror", (e) => console.log(`[${s}] pageerror`, e.message));
  await p.goto(
    `http://localhost:${srv.port}/?game=${game}&shot=${s}&w=${w}&h=${ph}&dpr=${dpr}${extra}`,
  );
  await p.waitForFunction("window.__done", null, { timeout: 280000 });
  const info = await p.evaluate("JSON.stringify(window.__info ?? window.__err)");
  const f = join(OUT, `${game}-${w}-${s}.png`);
  await p.screenshot({ path: f });
  await p.close();
  console.log(f, info, `${((Date.now() - t) / 1000).toFixed(1)}s`);
};
const n = Number(opt("jobs") ?? 2);
await Promise.all(
  Array.from({ length: n }, async () => {
    while (jobs.length) await one(jobs.shift()!);
  }),
);
await br.close();
srv.stop(true);
process.exit(0);
