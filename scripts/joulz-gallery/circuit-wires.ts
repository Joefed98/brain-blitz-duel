/**
 * Circuit Duel gallery, round 3: every wire sits inside its own tile (Joe, 14 Dec 2026). Not an app check.
 *
 * Opens the gallery's render.html (assets/cd.js, the real drawing code) and tests, for every wire shape (the six
 * two-sided tiles and the cross) at every tile size the mockups draw (the board's tall tiles at 390 × 844 and its tiles at
 * 375 × 667, and square run-picture cells from 30 to 80 px):
 *
 *  1. Geometry: each wire's path (CD.wireLines) sampled finely; at every sample, the stroke's cross-section at each
 *     width the gallery strokes a wire with (the cable's groove, the widest; the win's surge; the reveal's run; the route
 *     preview's dashes) must lie inside the tile's rectangle (0.01 px), and every end must land on the middle of a tile
 *     edge the tile's mask names, within 0.5 px, each named edge once.
 *  2. Pixels: the real drawing functions (CD.tileWire: cable and terminals, also mid-turn; CD.routeWire; CD.surgeWire;
 *     CD.runWire) painted alone on a canvas at device pixel ratio 2 with every shadow switched off (the soft glow halo is
 *     allowed past the edge; the wire and its core are not): no pixel lying wholly outside the tile may be painted.
 *  3. The pulse: every frame's pulse position in the gallery's data (both runs) lies inside its tile and on its wire
 *     (within 0.5 px) at both board sizes.
 *
 *   bun scripts/joulz-gallery/circuit-wires.ts [--root=<repo>]
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser } from "playwright";

export interface WireReport { fails: string[]; shapes: number; sizes: number; samples: number; pixels: number; pulses: number }

export async function wireContainment(browser: Browser, docs: string): Promise<WireReport> {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.goto(`${pathToFileURL(`${docs}/render.html`).href}?s=live&w=390&h=844`);
  await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true);
  const r = await page.evaluate(() => {
    type Pt = [number, number];
    const CD = (window as unknown as { CD: Record<string, any> }).CD;
    const N = 1, E = 2, S = 4, W = 8, CROSS = 15;
    const DX: Record<number, number> = { 1: 0, 2: 1, 4: 0, 8: -1 }, DY: Record<number, number> = { 1: -1, 2: 0, 4: 1, 8: 0 };
    const SHAPES = [N | E, N | S, N | W, E | S, E | W, S | W, CROSS];
    const fails: string[] = [];
    const sizes: { name: string; cw: number; ch: number; square: boolean }[] = [];
    for (const [w, h] of [[390, 844], [375, 667]]) {
      const L = CD.layout(w, h);
      sizes.push({ name: `board ${w}x${h} (${L.cw.toFixed(1)}x${L.ch.toFixed(1)})`, cw: L.cw, ch: L.ch, square: L.cw === L.ch });
    }
    for (let s = 30; s <= 80; s += 5) sizes.push({ name: `run cell ${s}`, cw: s, ch: s, square: true });
    let samples = 0, pixels = 0;
    const name = (m: number) => (m === CROSS ? "cross" : [N, E, S, W].filter((d) => m & d).map((d) => "NESW"[[N, E, S, W].indexOf(d)]).join(""));

    // 1. Geometry.
    for (const z of sizes) {
      const s = Math.min(z.cw, z.ch), hx = z.cw / 2, hy = z.ch / 2;
      const widths: [string, number][] = [["cable groove", s * CD.WIRE_W], ["surge", s * 0.16], ["route", 2.4]];
      if (z.square) widths.push(["run", z.cw * 0.15]);
      for (const m of SHAPES) {
        const lines: Pt[][] = CD.wireLines(m, z.cw, z.ch);
        const want = [N, E, S, W].filter((d) => m & d).map((d) => [DX[d]! * hx, DY[d]! * hy] as Pt);
        const ends: Pt[] = lines.flatMap((l) => [l[0]!, l[l.length - 1]!]);
        if (ends.length !== want.length) fails.push(`${z.name} ${name(m)}: ${ends.length} ends, want ${want.length}`);
        for (const w of want) {
          const hits = ends.filter((e) => Math.hypot(e[0] - w[0], e[1] - w[1]) <= 0.5).length;
          if (hits !== 1) fails.push(`${z.name} ${name(m)}: the edge middle (${w[0].toFixed(1)}, ${w[1].toFixed(1)}) has ${hits} wire ends`);
        }
        for (const line of lines)
          for (let i = 1; i < line.length; i++) {
            const a = line[i - 1]!, b = line[i]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
            for (let k = 0; k <= 8; k++) {
              const x = a[0] + ((b[0] - a[0]) * k) / 8, y = a[1] + ((b[1] - a[1]) * k) / 8;
              for (const [wn, wd] of widths) {
                samples++;
                for (const sg of [-1, 1]) {
                  const px = x + sg * nx * (wd / 2), py = y + sg * ny * (wd / 2);
                  if (Math.abs(px) > hx + 0.01 || Math.abs(py) > hy + 0.01) {
                    fails.push(`${z.name} ${name(m)} ${wn}: stroke edge at (${px.toFixed(2)}, ${py.toFixed(2)}) outside ±${hx.toFixed(2)} × ±${hy.toFixed(2)}`);
                    return { fails, samples, pixels, pulses: 0 };
                  }
                }
              }
            }
          }
      }
    }

    // 2. Pixels, shadows off.
    const look = { edge: "#5A3A08", body: "#F2C75C", hi: "#FFFCEC", glow: "#F2C75C", blur: 20, pad: "#C99A2E" };
    for (const z of sizes) {
      for (const m of SHAPES) {
        const draws: [string, (c: CanvasRenderingContext2D) => void][] = [
          ["tile wire", (c) => CD.tileWire(c, m, z.cw, z.ch, look, 0)],
          ["tile wire mid-turn", (c) => CD.tileWire(c, m, z.cw, z.ch, look, -Math.PI / 5)],
          ["surge", (c) => CD.surgeWire(c, m === CROSS ? N | S : m, z.cw, z.ch, 1)],
        ];
        if (m !== CROSS) draws.push(["route", (c) => CD.routeWire(c, m, z.cw, z.ch)]);
        if (z.square && m !== CROSS) {
          draws.push(["run", (c) => CD.runWire(c, m, z.cw, { fresh: 1, od: 0 })]);
          draws.push(["run overdrive", (c) => CD.runWire(c, m, z.cw, { fresh: 1, od: 1 })]);
        }
        for (const [dn, draw] of draws) {
          const pad = 30, dpr = 2;
          const cv = document.createElement("canvas");
          cv.width = Math.ceil((z.cw + 2 * pad) * dpr); cv.height = Math.ceil((z.ch + 2 * pad) * dpr);
          const c = cv.getContext("2d")!;
          Object.defineProperty(c, "shadowBlur", { get: () => 0, set: () => {} });
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          c.translate(pad + z.cw / 2, pad + z.ch / 2);
          draw(c);
          const d = c.getImageData(0, 0, cv.width, cv.height).data;
          const x0 = pad * dpr, x1 = (pad + z.cw) * dpr, y0 = pad * dpr, y1 = (pad + z.ch) * dpr;
          let out = 0, ex = "";
          for (let py = 0; py < cv.height; py++)
            for (let px = 0; px < cv.width; px++) {
              const wholly = px + 1 <= x0 || px >= x1 || py + 1 <= y0 || py >= y1;
              if (!wholly) continue;
              pixels++;
              if (d[(py * cv.width + px) * 4 + 3]! > 8) { out++; if (!ex) ex = `(${((px - x0) / dpr).toFixed(1)}, ${((py - y0) / dpr).toFixed(1)})`; }
            }
          if (out) fails.push(`${z.name} ${name(m)} ${dn}: ${out} device pixels painted outside the tile, first at ${ex} from its top left`);
        }
      }
    }

    // 3. The pulse, every frame of both runs.
    let pulses = 0;
    const D = CD.D;
    const frames: { p: { x: number; y: number; f: number; to: number; q: number[] } | null }[] = [];
    for (const run of [D.great, D.average]) {
      for (const k of Object.keys(run.moments)) for (const f of run.moments[k]) frames.push(f);
      frames.push(run.final);
    }
    for (const z of sizes.slice(0, 2))
      for (const f of frames) {
        if (!f.p || !f.p.q) continue;
        pulses++;
        const [qx, qy] = f.p.q as [number, number];
        if (qx < f.p.x - 0.001 || qx > f.p.x + 1.001 || qy < f.p.y - 0.001 || qy > f.p.y + 1.001) { fails.push(`${z.name}: a pulse at (${qx}, ${qy}) outside tile ${f.p.x},${f.p.y}`); continue; }
        const px = (qx - f.p.x - 0.5) * z.cw, py = (qy - f.p.y - 0.5) * z.ch;
        const line: Pt[] = CD.wireLines(f.p.f | f.p.to, z.cw, z.ch)[0];
        let best = 1e9;
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1]!, b = line[i]!, vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy;
          const t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / L2));
          best = Math.min(best, Math.hypot(a[0] + vx * t - px, a[1] + vy * t - py));
        }
        // The stored positions are rounded to 1/1000 of a tile (< 0.08 px here).
        if (best > 0.5) fails.push(`${z.name}: a pulse ${best.toFixed(2)} px off its wire in tile ${f.p.x},${f.p.y}`);
      }
    return { fails, samples, pixels, pulses };
  });
  await page.close();
  return { fails: r.fails, shapes: 7, sizes: 13, samples: r.samples, pixels: r.pixels, pulses: r.pulses };
}

if (import.meta.main) {
  const root = resolve(process.argv.find((a) => a.startsWith("--root="))?.slice(7) ?? ".");
  const { chromium } = await import("playwright");
  let browser;
  try { browser = await chromium.launch(); } catch { browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); }
  const r = await wireContainment(browser, `${root}/docs/mockups/joulz-games-gallery/circuit`);
  await browser.close();
  console.log(`wires: ${r.shapes} shapes × ${r.sizes} tile sizes, ${r.samples} stroke samples, ${r.pixels} outside pixels looked at, ${r.pulses} pulse positions`);
  if (r.fails.length) { console.log(`FAIL (${r.fails.length})\n${r.fails.slice(0, 40).join("\n")}`); process.exit(1); }
  console.log("OK: every wire inside its tile, every end on an edge middle, every pulse on its wire");
}
