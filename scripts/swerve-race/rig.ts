/**
 * Films a computer player's race on the real view (swerveRev 6): what the camera, the ship and the thumbs really do.
 *   bun scripts/swerve-race/rig.ts <out dir> [--level=normal] [--deal=1] [--who=good|best|proof] [--at=300,420] [--from=600 --to=900 --every=3] [--flat] [--rev=6] [--log=<file>] [--scale=1] [--size=390x740]
 * `--at` takes stills at those ticks; `--from/--to/--every` a strip of frames (every 3 = 20 a second).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { SvrLevel, SvrRev } from "../../src/lib/arcade/swerveRaceCourse";
import { fly, prove, type Ev } from "./pilot";
import { PLAYERS, tuningSeed } from "./players";
import { proofRun } from "./proofs";

const arg = (k: string): string | undefined =>
  process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const out = process.argv[2]!,
  level = (arg("level") ?? "normal") as SvrLevel,
  deal = Number(arg("deal") ?? 1),
  who = arg("who") ?? "good",
  seed = Number(arg("seed") ?? tuningSeed(deal)),
  rev: SvrRev = arg("rev") === "6" ? 6 : arg("rev") === "7" ? 7 : 8,
  log = arg("log");
const [W, H] = (arg("size") ?? "390x740").split("x").map(Number) as [number, number];
const events: Ev[] =
  log && existsSync(log)
    ? JSON.parse(readFileSync(log, "utf8"))
    : who === "proof"
      ? proofRun(level, seed, rev)
      : who === "best"
        ? prove(seed, level, 24, undefined, 10, rev).events
        : fly(seed, level, PLAYERS[who as "good"], deal + 1, {}, rev).events;
if (log && !existsSync(log)) writeFileSync(log, JSON.stringify(events));
const built = await Bun.build({
  entrypoints: [new URL("rig-page.ts", import.meta.url).pathname],
  target: "browser",
  define: { "import.meta.env.DEV": "true", "import.meta.env": "({DEV:true})" },
});
if (!built.success) throw new Error(built.logs.map(String).join("\n"));
const js = await built.outputs[0]!.text(),
  root = new URL("../../public", import.meta.url).pathname;
const html = `<!doctype html><style>body{margin:0;background:#000;overflow:hidden}canvas{position:absolute;inset:0;width:100vw;height:100vh}</style><canvas id=deep></canvas><canvas id=flat></canvas><script>window.__DUELZ_3D_FULL__=${process.argv.includes("--soft") ? "false" : "true"}</script><script type=module src=/__rig.js></script>`;
const server = Bun.serve({
  port: 0,
  fetch(r) {
    const p = new URL(r.url).pathname;
    if (p === "/") return new Response(html, { headers: { "content-type": "text/html" } });
    if (p === "/__rig.js")
      return new Response(js, { headers: { "content-type": "text/javascript" } });
    const f = Bun.file(join(root, p));
    return f.size ? new Response(f) : new Response("no", { status: 404 });
  },
});
const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await (
    await browser.newContext({
      viewport: { width: W, height: H },
      deviceScaleFactor: Number(arg("scale") ?? 1),
    })
  ).newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 600)));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log("page:", m.text().slice(0, 600));
  });
  await page.goto(`http://127.0.0.1:${server.port}/`);
  await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready);
  const deep = await page.evaluate(
    ([s, l, e, t, r]) =>
      (window as unknown as { start: (...a: unknown[]) => Promise<boolean> }).start(s, l, e, t, r),
    [seed, level, events, !process.argv.includes("--flat"), rev] as const,
  );
  if (!deep && !process.argv.includes("--flat")) console.log("no 3D view");
  mkdirSync(out, { recursive: true });
  const at = arg("at")?.split(",").map(Number) ?? [],
    every = Number(arg("every") ?? 3);
  if (arg("from")) for (let t = Number(arg("from")); t <= Number(arg("to")); t += every) at.push(t);
  const strip = !!arg("from"),
    says: unknown[] = [];
  let last = 0;
  for (const [i, t] of at.entries()) {
    // Everything that is eased is run in for half a second before a still.
    const said = await page.evaluate(
      ([a, b]) => (window as unknown as { to: (a: number, b: number) => object }).to(a, b),
      [t, Math.max(last, t - (strip && i ? every - 1 : 24))] as const,
    );
    last = t;
    says.push(said);
    await page.screenshot({
      path: join(out, strip ? `f${String(i).padStart(4, "0")}.jpg` : `t${t}.jpg`),
      type: "jpeg",
      quality: 90,
    });
  }
  writeFileSync(join(out, "say.json"), JSON.stringify(says));
  console.log(out, at.length, "frames", JSON.stringify(says.at(-1)));
} finally {
  await browser.close();
  server.stop(true);
}
