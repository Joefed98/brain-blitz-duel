/**
 * Draws the gallery (a design tool, not a check, never run by CI):
 *
 *   bun docs/mockups/signature-2-dec-2026/source/capture.ts [games…] [--frames=a,b] [--no-clip] [--no-frames]
 *       [--no-sheet] [--reuse-runs]
 *
 * 1. Runs each game's `games/<id>.node.ts` (real deals, real sims, skill-band bots) into `.runs/<id>.json`, or copies
 *    its pinned run data (`pinned/<id>.json`) when there is one.
 * 2. Starts the gallery's own Vite server (vite.config.mjs, port 5193) and draws every frame of `games/<id>.page.ts` in
 *    the pre-installed Chromium at 390 × 844, 2× (`<id>/frames/<frame>.webp`), running the picture checks on each.
 * 3. Records the 8 s clip of the signature at 390 × 844, 30 fps (`<id>/clip.mp4`, ffmpeg).
 * --size=375x667 draws the frames and sheet at that size instead (no clip).
 * 4. Builds the sheet (`<id>/sheet-390x844.png`, sheet.html: today, new and the levels, 390 × 844 frames at 1×) and
 *    writes `<id>/checks.json`.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { toJson } from "./runs";

const HERE = dirname(fileURLToPath(import.meta.url));
const GALLERY = join(HERE, "..");
const ROOT = join(GALLERY, "../../..");
const ALL = ["fivehands", "tripeaks", "matchup", "wavefront", "snake", "burst"] as const;
const FRAMES = ["today-play", "today-moment", "today-win", "today-loss", "new-play", "new-signature", "new-win", "new-loss", "lv-easy", "lv-normal", "lv-hard", "lv-expert", "new-rival"];
const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const flag = (n: string) => args.includes(`--${n}`);
const games = args.filter((a) => !a.startsWith("--"));
const list = games.length ? games : [...ALL];
const frames = opt("frames")?.split(",") ?? FRAMES;
const PORT = 5193;
/** --size=375x667: the frames and sheet at another phone size (frames-<w>x<h>/, sheet-<w>x<h>.png, checks-<w>x<h>.json; no clip). */
const [SW, SH] = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
const BASE = SW === 390 && SH === 844;
const SUF = BASE ? "" : `-${SW}x${SH}`;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const PAGE = `${ORIGIN}/docs/mockups/signature-2-dec-2026/source/page.html`;

/* 1. the runs */
mkdirSync(join(HERE, ".runs"), { recursive: true });
for (const g of list) {
  const file = join(HERE, ".runs", `${g}.json`);
  if (flag("reuse-runs") && existsSync(file)) continue;
  // A game whose run data is pinned (source/pinned/<id>.json: the exact data its frames were first drawn from) uses it as
  // it is; delete the pin to draw from fresh runs.
  const pin = join(HERE, "pinned", `${g}.json`);
  if (existsSync(pin)) {
    copyFileSync(pin, file);
    console.log(`${g}: pinned run data`);
    continue;
  }
  const t0 = Date.now();
  const mod = (await import(join(HERE, "games", `${g}.node.ts`))) as { plan: () => Promise<unknown> };
  writeFileSync(file, toJson(await mod.plan()));
  console.log(`${g}: runs in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

/* 2. the server */
async function up(): Promise<boolean> {
  try {
    return (await fetch(`${ORIGIN}/docs/mockups/signature-2-dec-2026/source/page.html`)).ok;
  } catch {
    return false;
  }
}
let server: ChildProcess | null = null;
if (!(await up())) {
  server = spawn(join(ROOT, "node_modules/.bin/vite"), ["--config", join(HERE, "vite.config.mjs")], { cwd: ROOT, stdio: "ignore", detached: false });
  for (let i = 0; i < 120 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));
}

type Check = { name: string; pass: boolean; detail?: string };
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
try {
  for (const g of list) {
    const out = join(GALLERY, g);
    mkdirSync(join(out, `frames${SUF}`), { recursive: true });
    const checks: Record<string, Check[]> = {};
    if (!flag("no-frames")) {
      for (const f of frames) {
        const page = await browser.newPage({ viewport: { width: SW, height: SH }, deviceScaleFactor: 2 });
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        await page.goto(`${PAGE}?game=${g}&frame=${f}&w=${SW}&h=${SH}`);
        await page.waitForFunction(() => window.__done || window.__error, null, { timeout: 120_000 });
        const err = await page.evaluate(() => window.__error ?? null);
        if (err) throw new Error(`${g} ${f}: ${err}`);
        const png = join(out, `frames${SUF}`, `${f}.png`);
        await page.screenshot({ path: png });
        const m = await page.evaluate(() => {
          const texts = window.__texts ?? [];
          const dom: { text: string; px: number }[] = [];
          for (const el of document.querySelectorAll<HTMLElement>("#phone *")) {
            const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent!.trim()).map((n) => n.textContent!.trim()).join(" ");
            if (!own) continue;
            const cs = getComputedStyle(el);
            if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.05) continue;
            dom.push({ text: own, px: parseFloat(cs.fontSize) });
          }
          const cut = [...document.querySelectorAll<HTMLElement>("#phone *")].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow === "hidden" && el.textContent!.trim()).map((el) => el.textContent!.trim().slice(0, 30));
          const targets = [...document.querySelectorAll<HTMLElement>("#phone [data-target]")].map((el) => {
            const r = el.getBoundingClientRect();
            return { name: el.dataset.target!, w: r.width, h: r.height };
          });
          const c = document.querySelector<HTMLCanvasElement>("#phone canvas.world")!;
          const x = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
          const colours = new Set<number>();
          for (let i = 0; i < x.length; i += 4 * 97) colours.add((x[i]! >> 4) * 256 + (x[i + 1]! >> 4) * 16 + (x[i + 2]! >> 4));
          // Anything drawn or laid out past the phone's edge, and the phone's own size.
          const ph = document.getElementById("phone")!.getBoundingClientRect();
          const out = [...document.querySelectorAll<HTMLElement>("#phone .ui *")]
            .filter((el) => el.textContent!.trim() || el.dataset.target)
            .map((el) => ({ el, r: el.getBoundingClientRect() }))
            .filter(({ r }) => r.width > 0 && (r.left < ph.left - 1 || r.right > ph.right + 1 || r.top < ph.top - 1 || r.bottom > ph.bottom + 1))
            .map(({ el }) => el.textContent!.trim().slice(0, 30) || el.dataset.target!);
          return { texts: [...texts, ...dom], cut: [...cut, ...out.map((t) => `${t} (off the phone)`)], targets, colours: colours.size, phone: { w: ph.width, h: ph.height, cw: c.width, ch: c.height } };
        });
        const small = m.texts.filter((t) => t.text.trim() && t.px < 9.95);
        const dots = m.texts.filter((t) => /…|\.\.\./.test(t.text));
        const tiny = m.targets.filter((t) => t.w < 44 || t.h < 44);
        checks[f] = [
          { name: "frame-size", pass: Math.round(m.phone.w) === SW && Math.round(m.phone.h) === SH && m.phone.cw === SW * 2, detail: `phone ${m.phone.w} × ${m.phone.h}, world ${m.phone.cw / 2} wide, at 2×` },
          { name: "text-10px-floor", pass: small.length === 0, detail: small.length ? small.slice(0, 5).map((t) => `${t.text}@${t.px.toFixed(1)}`).join(", ") : `${m.texts.length} texts` },
          { name: "no-ellipsis", pass: dots.length === 0, detail: dots.map((t) => t.text).join(", ") || undefined },
          { name: "no-cut-text", pass: m.cut.length === 0, detail: m.cut.join(", ") || undefined },
          { name: "targets-44px", pass: tiny.length === 0, detail: tiny.length ? tiny.map((t) => `${t.name} ${t.w}×${t.h}`).join(", ") : `${m.targets.length} controls` },
          { name: "world-drawn", pass: m.colours > 12, detail: `${m.colours} colours` },
          { name: "page-errors", pass: errors.length === 0, detail: errors.slice(0, 3).join(" | ") || undefined },
        ];
        // Frames are kept as 2× WebP (the sheet is built from them); the PNG is only the screenshot's first form.
        spawnSync("python3", ["-c", `from PIL import Image; Image.open(${JSON.stringify(png)}).save(${JSON.stringify(png.replace(/\.png$/, ".webp"))}, quality=90, method=6)`]);
        rmSync(png);
        const bad = checks[f]!.filter((c) => !c.pass).map((c) => `${c.name}: ${c.detail}`);
        console.log(`${g} ${f}${bad.length ? `  FAIL ${bad.join("; ")}` : ""}`);
        await page.close();
      }
    }
    /* 3. the clip */
    if (!flag("no-clip") && BASE) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      await page.goto(`${PAGE}?game=${g}&frame=clip&t=0`);
      await page.waitForFunction(() => window.__done || window.__error, null, { timeout: 120_000 });
      const err = await page.evaluate(() => window.__error ?? null);
      if (err) throw new Error(`${g} clip: ${err}`);
      const dir = join(HERE, ".runs", `${g}-clip`);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      for (let i = 0; i < 240; i++) {
        await page.evaluate((t) => window.__drawAt!(t), i / 30);
        await page.screenshot({ path: join(dir, `${String(i).padStart(3, "0")}.png`) });
      }
      await page.close();
      const ff = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", join(dir, "%03d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24", "-preset", "slow", "-movflags", "+faststart", join(out, "clip.mp4")]);
      if (ff.status !== 0) throw new Error(`ffmpeg: ${ff.stderr}`);
      const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height", "-of", "json", join(out, "clip.mp4")]).stdout.toString();
      const p = JSON.parse(probe) as { format: { duration: string }; streams: { width: number; height: number }[] };
      checks.clip = [{ name: "clip-8s-390x844", pass: Math.abs(Number(p.format.duration) - 8) < 0.05 && p.streams[0]!.width === 390 && p.streams[0]!.height === 844, detail: `${Number(p.format.duration).toFixed(2)} s, ${p.streams[0]!.width} × ${p.streams[0]!.height}` }];
      console.log(`${g} clip ${checks.clip[0]!.detail}`);
    }
    /* 4. the sheet and checks */
    if (!flag("no-sheet")) {
      const page = await browser.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 1 });
      await page.goto(`${ORIGIN}/docs/mockups/signature-2-dec-2026/source/sheet.html?game=${g}&w=${SW}&h=${SH}`);
      await page.waitForFunction(() => (window as unknown as { __done?: boolean }).__done, null, { timeout: 60_000 });
      await page.locator("#sheet").screenshot({ path: join(out, `sheet-${SW}x${SH}.png`) });
      await page.close();
      console.log(`${g} sheet`);
    }
    if (!flag("no-frames") && frames.length === FRAMES.length) writeFileSync(join(out, `checks${SUF}.json`), JSON.stringify(checks, null, 1) + "\n");
  }
} finally {
  await browser.close();
  server?.kill();
}
