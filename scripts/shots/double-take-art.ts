/**
 * Double Take's painted scenes, one review sheet a scene: the base, the base with all 12 changes, and every change at phone
 * size beside the same spot on the base, with the squares where a tap counts. Loaded, placed and drawn by the game's own
 * code (src/puzzles/doubleTakePictures.ts), so a file that would not load or sit right in the game does not here either.
 * A review tool, not a check. Needs the page server: `bun scripts/shots/attention-looks.ts serve`.
 *
 *   bun scripts/shots/double-take-art.ts [--zoom] [--out=<folder>]     # --zoom: each change three times larger, for judging
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const zoom = args.includes("--zoom");
const out = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "docs/design/build-sheets-dec-2026/spotdiff";
const origin = readFileSync(".shots/attention-looks/origin", "utf8").trim();
const exe = "/opt/pw-browsers/chromium";
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe, args: ["--no-sandbox"] } : {});
const page = await browser.newPage();
await page.goto(`${origin}/attention-looks.html`, { waitUntil: "commit" });
mkdirSync(out, { recursive: true });
let bad = 0;
for (const scene of ["harbour", "market", "camp"] as const) {
  const r = await page.evaluate(
    async ([id, big]) => {
      const pics = await import(/* @vite-ignore */ `${location.origin}/src/puzzles/doubleTakePictures.ts`);
      const rules = await import(/* @vite-ignore */ `${location.origin}/src/lib/duel/doubleTakePainted.ts`);
      const kind: string = await pics.SCENE_SETS[id].load();
      const info = rules.PAINT_SCENES[id];
      const rows: string[] = [];
      for (const [name, w, h] of [["base", 1200, 1290], ...info.diffs.map((d: { id: string }) => { const q = pics.patchRect(id, d); return [d.id, q.w * 3, q.h * 3]; })] as [string, number, number][]) {
        const got = await fetch(`/attention/spotdiff/${id}/${name}.webp`).then((x) => (x.ok ? x.blob() : null)).then((b) => (b ? createImageBitmap(b) : null)).catch(() => null);
        rows.push(`${name}: ${got ? `${got.width} x ${got.height}` : "missing"}${got && got.width === w && got.height === h ? "" : ` (spec ${w} x ${h}) WRONG`}`);
      }
      /** The scene in the game's own drawing, `s` px a world unit (the whole canvas is 400 x 430 units from y -90). */
      const draw = (changes: string[], s: number) => {
        const c = document.createElement("canvas");
        c.width = 400 * s;
        c.height = 430 * s;
        const g = c.getContext("2d")!;
        g.setTransform(s, 0, 0, s, 0, 90 * s);
        pics.drawScene(g, id, changes, kind);
        return c;
      };
      const PX = big ? 5.85 : 1.95; // a 390 px phone at two (six) device px each
      const CROP = 128;
      const tile = Math.round(CROP * PX);
      const cols = big ? 1 : 3;
      const cell = tile * 3 + 16 + 34;
      const W = Math.max(cols * cell + 26, big ? 0 : 2400);
      const head = big ? 0 : Math.round(((W - 78) / 2) * 1.075) + 130;
      const sheet = document.createElement("canvas");
      sheet.width = W;
      sheet.height = head + Math.ceil(info.diffs.length / cols) * (tile + 58) + 30;
      const g = sheet.getContext("2d")!;
      g.fillStyle = "#04060c";
      g.fillRect(0, 0, W, sheet.height);
      const say = (t: string, x: number, y: number, size: number, colour = "#fff") => {
        g.fillStyle = colour;
        g.font = `700 ${size}px Archivo, sans-serif`;
        g.fillText(t, x, y);
      };
      await document.fonts.ready;
      if (!big) {
        const w = (W - 78) / 2;
        say(`Double Take: ${info.title} (${kind})`, 26, 50, 34);
        say("The base", 26, 92, 22, "#ffd873");
        say("The base with all 12 changes", 52 + w, 92, 22, "#ffd873");
        g.imageSmoothingQuality = "high";
        g.drawImage(draw([], 3), 26, 106, w, w * 1.075);
        g.drawImage(draw(info.diffs.map((d: { id: string }) => d.id), 3), 52 + w, 106, w, w * 1.075);
      }
      info.diffs.forEach((d: { id: string; x: number; y: number; r: number }, i: number) => {
        const x0 = 26 + (i % cols) * cell;
        const y0 = head + Math.floor(i / cols) * (tile + 58) + 40;
        const left = Math.max(0, Math.min(400 - CROP, d.x - CROP / 2));
        const top = Math.max(-90, Math.min(340 - CROP, d.y - CROP / 2));
        say(`${d.id}.webp: base, changed, and where a tap counts`, x0, y0 - 12, 18);
        [[], [d.id], [d.id]].forEach((changes, n) => {
          const x = x0 + n * (tile + 8);
          g.drawImage(draw(changes, PX), left * PX, (top + 90) * PX, tile, tile, x, y0, tile, tile);
          if (n < 2) return;
          g.save();
          g.beginPath();
          g.rect(x, y0, tile, tile);
          g.clip();
          const C = rules.PAINT_CELL;
          const cells = new Set<number>(rules.paintCellsOf(d));
          g.strokeStyle = "#7dff9a";
          g.lineWidth = big ? 4 : 2;
          for (const c of cells) {
            const cx = c % rules.PAINT_COLS;
            const cy = Math.floor(c / rules.PAINT_COLS);
            const px = x + (cx * C - left) * PX;
            const py = y0 + (cy * C - top) * PX;
            const line = (a: number, b: number, e: number, f: number) => { g.beginPath(); g.moveTo(a, b); g.lineTo(e, f); g.stroke(); };
            if (!cells.has(c - rules.PAINT_COLS)) line(px, py, px + C * PX, py);
            if (!cells.has(c + rules.PAINT_COLS)) line(px, py + C * PX, px + C * PX, py + C * PX);
            if (cx === 0 || !cells.has(c - 1)) line(px, py, px, py + C * PX);
            if (cx === rules.PAINT_COLS - 1 || !cells.has(c + 1)) line(px + C * PX, py, px + C * PX, py + C * PX);
          }
          g.strokeStyle = "#ffd873";
          g.beginPath();
          g.arc(x + (d.x - left) * PX, y0 + (d.y - top) * PX, d.r * PX, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        });
      });
      return { kind, rows, image: sheet.toDataURL("image/jpeg", 0.9) };
    },
    [scene, zoom] as const,
  );
  const wrong = r.rows.filter((x) => /WRONG|missing/.test(x));
  if (r.kind !== "painted" || wrong.length) bad++;
  const file = `${out}/art-${scene}${zoom ? "-zoom" : ""}.jpg`;
  writeFileSync(file, Buffer.from(r.image.split(",")[1]!, "base64"));
  console.log(`${scene}: ${r.kind}, ${r.rows.length - wrong.length} of 13 files at their size -> ${file}`);
  for (const w of wrong) console.log(`  ${w}`);
}
await browser.close();
process.exit(bad ? 1 : 0);
