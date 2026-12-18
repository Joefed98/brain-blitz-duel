/**
 * Strategy redesign gallery, round 2 (mockups only): exports TODAY's real art for the mockups to build on, so each
 * upgrade starts from the game as it is. Nothing in src/ changes and nothing here ships in the app.
 *
 *   bun scripts/shots/strategy-redesign-r2-art.ts
 *
 * It bundles the games' own renderers (src/lib/arcade/*.renderer.ts) for the browser with Bun.build, adding `export`s
 * for a few internal painters at load time (a build plugin; the files on disk are untouched), loads the bundle in
 * headless Chromium with public/strategy/ served beside it, and writes PNGs and a JSON of today's Tilt maze into
 * docs/mockups/strategy-redesign/round-2/assets/today/. scripts/shots/strategy-redesign-webp.py --art turns the PNGs
 * into WebP.
 */
import { chromium } from "playwright";
import { mkdirSync, rmSync, writeFileSync, cpSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const ROOT = resolve(import.meta.dir, "../..");
const OUT = join(ROOT, "docs/mockups/strategy-redesign/round-2/assets/today");
const TMP = join(tmpdir(), "strategy-redesign-r2-art");
rmSync(TMP, { recursive: true, force: true });
mkdirSync(join(TMP, "png"), { recursive: true });
mkdirSync(OUT, { recursive: true });

/** Internal painters each file gets an `export` for, in the bundle only. */
const INJECT: Record<string, string[]> = {
  "matchup.renderer.ts": ["paintSocket", "paintIce", "paintIceCrack"],
  "bubble.renderer.ts": ["paintReef"],
  "tiltArt.renderer.ts": ["paintWalnutDisc", "drawIce", "drawBrassStrips", "drawBrassBed", "discRadiusX", "drawWalnutTable", "tiltFillZoom"],
};
const A = (f: string) => join(ROOT, "src/lib/arcade", f);
writeFileSync(
  join(TMP, "entry.ts"),
  [
    `export * as matchupR from "${A("matchup.renderer.ts")}";`,
    `export * as matchup from "${A("matchup.ts")}";`,
    `export * as bubbleR from "${A("bubble.renderer.ts")}";`,
    `export * as bubble from "${A("bubble.ts")}";`,
    `export * as seas from "${A("seas.renderer.ts")}";`,
    `export * as tiltR from "${A("tiltArt.renderer.ts")}";`,
    `export * as tilt from "${A("tilt.ts")}";`,
    `export * as inkR from "${A("inkBridge.renderer.ts")}";`,
    `export * as strategyArt from "${A("strategyArt.ts")}";`,
  ].join("\n"),
);
const REACT_STUB =
  "export const useSyncExternalStore=()=>undefined,useEffect=()=>{},useLayoutEffect=()=>{},useState=(v)=>[typeof v==='function'?v():v,()=>{}],useRef=(v)=>({current:v}),useMemo=(f)=>f(),useCallback=(f)=>f;export default {};";
const built = await Bun.build({
  entrypoints: [join(TMP, "entry.ts")],
  target: "browser",
  format: "esm",
  tsconfig: join(ROOT, "tsconfig.json"),
  root: ROOT,
  plugins: [
    {
      name: "mockup",
      setup(b) {
        b.onResolve({ filter: /^react$/ }, () => ({ path: "react-stub", namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: REACT_STUB, loader: "js" }));
        b.onLoad({ filter: /src\/lib\/arcade\/[A-Za-z.]+\.ts$/ }, (a) => {
          const file = a.path.split("/").pop()!;
          const add = INJECT[file];
          const text = readFileSync(a.path, "utf8");
          return { contents: add ? `${text}\nexport { ${add.join(", ")} };\n` : text, loader: "ts" };
        });
      },
    },
  ],
});
if (!built.success) {
  for (const l of built.logs) console.error(l);
  process.exit(1);
}
writeFileSync(join(TMP, "today.js"), await built.outputs[0].text());
cpSync(join(ROOT, "public/strategy"), join(TMP, "strategy"), { recursive: true });
writeFileSync(join(TMP, "index.html"), `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><script type="module">import * as T from "./today.js"; window.TODAY = T;</script>`);

const server = Bun.serve({
  port: 0,
  fetch(req) {
    const p = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, "") || "index.html";
    const f = join(TMP, p);
    return existsSync(f) ? new Response(Bun.file(f)) : new Response("missing", { status: 404 });
  },
});
// The pre-installed Chromium when the project's Playwright pins another build.
const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }));
const page = await browser.newPage();
const problems: string[] = [];
page.on("pageerror", (e) => problems.push(e.message));
page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) problems.push(m.text()); });
page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("/favicon.ico")) problems.push(`${r.status()} ${r.url()}`); });
await page.goto(`http://127.0.0.1:${server.port}/index.html`);
await page.waitForFunction(() => typeof (window as any).TODAY === "object");
await page.evaluate(async () => {
  const T = (window as any).TODAY;
  // Load every rendered image the painters use, and wait until each one is ready.
  const all = ["bubble-red", "bubble-yellow", "bubble-green", "bubble-blue", "bubble-purple", "bubble-orange", "matchup-chest", "tilt-disc", "tilt-disc-gloss", "tilt-marble-blue", "marble-gloss", "inkbridge-coin"];
  for (let i = 0; i < 100; i++) {
    if (all.every((n) => T.strategyArt.strategyImage(n))) break;
    await new Promise((r) => setTimeout(r, 50));
  }
});

/** Each export: a name and a painter run in the page on a fresh canvas of w × h. */
const out: Record<string, string> = await page.evaluate(() => {
  const T = (window as any).TODAY;
  const res: Record<string, string> = {};
  const canvas = (w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d")!] as const;
  };
  const save = (name: string, c: HTMLCanvasElement) => (res[name] = c.toDataURL("image/png"));

  // Gemstone: the seven gems, the two velvet sockets, ice and cracked ice, from today's painters.
  for (let k = 0; k < 7; k++) {
    const [c, x] = canvas(256, 256);
    T.matchupR.drawMatchupGem(x, k, 128, 128, 104, 0);
    save(`gem-${k}`, c);
  }
  const CELL = T.matchup.MATCHUP_CELL_PX as number;
  for (const parity of [0, 1]) {
    const [c, x] = canvas(256, 256);
    x.scale(256 / CELL, 256 / CELL);
    T.matchupR.paintSocket(x, 0, 0, parity);
    save(`socket-${parity}`, c);
  }
  {
    const [c, x] = canvas(256, 256);
    x.scale(256 / CELL, 256 / CELL);
    T.matchupR.paintIce(x, CELL);
    save("ice", c);
    const [c2, x2] = canvas(256, 256);
    x2.scale(256 / CELL, 256 / CELL);
    T.matchupR.paintIce(x2, CELL);
    T.matchupR.paintIceCrack(x2, 0, 0, CELL);
    save("ice-cracked", c2);
  }
  // Coral Pop: each colour's bubble with its creature, the sixth colour, and the treasure chest's own bubble.
  for (let v = 1; v <= 5; v++) {
    const [c, x] = canvas(192, 192);
    T.bubbleR.paintBubble(v)(x, 192);
    save(`bubble-${v}`, c);
  }
  {
    const [c, x] = canvas(192, 192);
    T.bubbleR.paintBubble(T.bubble.BUB_SIXTH)(x, 192);
    save("bubble-6", c);
    const [c2, x2] = canvas(192, 192);
    T.bubbleR.paintBubble(T.bubble.BUB_CHEST)(x2, 192);
    save("bubble-chest", c2);
  }
  // Coral Pop's reef (water, sand, rocks, coral and shells) and kelp at each phone size, at 2× pixels.
  for (const [w, h] of [[375, 667], [390, 844]]) {
    const [c, x] = canvas(w * 2, h * 2);
    x.scale(2, 2);
    const sy = h / 730;
    T.bubbleR.paintReef(x, w, h, 6, sy);
    const floor = h - 40 * sy;
    T.seas.seaKelp(x, w * 0.04, floor + 3 * sy, 58 * sy, 3.2, 1.2);
    T.seas.seaKelp(x, w * 0.95, floor + 3 * sy, 50 * sy, 2.8, 3.4);
    T.seas.seaKelp(x, w * 0.25, floor + 6 * sy, 34 * sy, 2.4, 0.4);
    T.seas.seaKelp(x, w * 0.76, floor + 6 * sy, 38 * sy, 2.4, 2.2);
    save(`reef-${w}x${h}`, c);
  }
  return res;
});

// Tilt: today's walnut disc with its maze, ice and pits, and the maze itself for the 3D walls.
const tiltOut: { img: Record<string, string>; maze: unknown } = await page.evaluate(() => {
  const T = (window as any).TODAY;
  const game = T.tiltR.tiltArtGameFor(T.tilt.TILT_REV_THREE);
  const state = game.init(7);
  const m = state.list[0];
  const FP = 256;
  const cs = m.cs / FP;
  const o = (m.n * cs) / 2;
  const R = T.tiltR.discRadiusX(m, true);
  const S = 2048;
  const k = S / (2 * (R + 2));
  const make = (walls: boolean) => {
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const x = c.getContext("2d")!;
    x.translate(S / 2, S / 2);
    x.scale(k, k);
    x.save();
    x.beginPath();
    x.arc(0, 0, R + 2, 0, Math.PI * 2);
    x.clip();
    T.tiltR.paintWalnutDisc(x, R);
    T.tiltR.drawIce(x, m, o);
    // Pits are drawn by the 3D page as real holes; walls by the 3D page too, unless asked here.
    if (walls) T.tiltR.drawBrassStrips(x, m, false);
    x.restore();
    return c.toDataURL("image/png");
  };
  const bed = document.createElement("canvas");
  bed.width = S;
  bed.height = S;
  {
    const x = bed.getContext("2d")!;
    const kk = S / (2 * (R + 30));
    x.translate(S / 2, S / 2);
    x.scale(kk, kk);
    T.tiltR.drawBrassBed(x, R);
  }
  const table = document.createElement("canvas");
  table.width = 1024;
  table.height = 1024;
  T.tiltR.drawWalnutTable(table.getContext("2d")!, 1024, 1024);
  return {
    img: { "tilt-disc-floor": make(false), "tilt-disc-walls": make(true), "tilt-bed": bed.toDataURL("image/png"), "tilt-table": table.toDataURL("image/png") },
    maze: {
      n: m.n, cs, R, bedR: R + 30, inside: m.inside, wallR: m.wallR, wallD: m.wallD, pits: m.pits, start: m.start,
      exit: m.exit, exitDir: m.exitDir, ice: m.ice ?? [], br: m.br / FP, keys: m.keys ?? null, lock: m.lock,
      ballX: state.x / FP, ballY: state.y / FP,
    },
  };
});

for (const [name, url] of Object.entries({ ...out, ...tiltOut.img })) {
  writeFileSync(join(TMP, "png", `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
}
writeFileSync(join(OUT, "tilt-maze.json"), JSON.stringify(tiltOut.maze));
await browser.close();
server.stop();
if (problems.length) {
  console.log("page problems:\n  " + problems.join("\n  "));
  process.exit(1);
}
execFileSync("python3", ["-I", join(ROOT, "scripts/shots/strategy-redesign-webp.py"), "--art", join(TMP, "png"), OUT], { stdio: "inherit" });
// WebGL refuses images read from file:// (a tainted canvas), so Tilt's 3D page takes its three textures as data URLs.
const dataUrl = (n: string) => "data:image/webp;base64," + readFileSync(join(OUT, `${n}.webp`)).toString("base64");
writeFileSync(
  join(OUT, "tilt-art.js"),
  `/* Today's Tilt art for the 3D mockup, as data URLs (written by scripts/shots/strategy-redesign-r2-art.ts). */\nwindow.TILT_ART = ${JSON.stringify({ floor: dataUrl("tilt-disc-floor"), bed: dataUrl("tilt-bed"), table: dataUrl("tilt-table") })};\n`,
);
