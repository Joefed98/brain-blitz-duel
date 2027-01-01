/** The course maps: maps.ts [game…] → <game>/map-<level>.jpg. Every road, rock and gate from the course itself; every line from a recorded paper run. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
GlobalFonts.registerFromPath(resolve("public/fonts/archivo-var-latin.woff2"), "Archivo");
type C = SKRSContext2D; type XY = [number, number];
const R = "docs/design/mockups-dec-2026/races", table = JSON.parse(readFileSync(".shots/races/table.json", "utf8")), W = 1080, PAD = 28;
const WHO = [["beginner", "Beginner", "#FF7A5C"], ["good", "Good player", "#5BD1FF"], ["master", "Master", "#FFC83D"]] as const;
const INK = "#F2F5FF", SOFT = "#A9B4CF", BG = "#0B1020", CARD = "#141C33", LINE = "#2A3658";
const text = (g: C, s: string, x: number, y: number, size = 24, colour = INK, weight = 700, align: "left" | "center" | "right" = "left") => { g.font = `${weight} ${size}px Archivo`; g.fillStyle = colour; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(s, x, y); return g.measureText(s).width; };
const wrap = (g: C, s: string, x: number, y: number, w: number, size: number, colour = SOFT, lead = 1.28) => { g.font = `500 ${size}px Archivo`; let l = ""; for (const q of s.split(" ")) { if (g.measureText(l + q).width > w && l) { text(g, l.trim(), x, y, size, colour, 500); y += size * lead; l = ""; } l += q + " "; } text(g, l.trim(), x, y, size, colour, 500); return y + size * lead; };
const path = (g: C, p: XY[], colour: string, w: number, dash: number[] = []) => { if (p.length < 2) return; g.save(); g.setLineDash(dash); g.lineJoin = g.lineCap = "round"; g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); g.restore(); };
const card = (g: C, x: number, y: number, w: number, h: number, c = CARD) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, 18); g.fill(); };
const tag = (g: C, s: string, x: number, y: number, bg: string, ink = "#0B1020", size = 17) => { g.font = `800 ${size}px Archivo`; const w = g.measureText(s).width + 14; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - size * 0.75, w, size * 1.5, 7); g.fill(); text(g, s, x, y + size * 0.36, size, ink, 800, "center"); };
const cross = (g: C, x: number, y: number, colour: string) => { for (const [c, w] of [["#0B1020", 9], [colour, 4.5]] as const) { path(g, [[x - 9, y - 9], [x + 9, y + 9]], c, w); path(g, [[x + 9, y - 9], [x - 9, y + 9]], c, w); } };

interface Run { t: number | null; splits: (number | null)[]; states: any[]; seed: number; take?: number[] }
/** The middle run of the five. */
function middle(game: string, level: string, who: string): Run { const q = [...table[game][level][who]].sort((a: any, b: any) => (a.t ?? 999) - (b.t ?? 999)), m = q[q.length >> 1]; return JSON.parse(readFileSync(`.shots/races/${game}-${level}-${who}-${m.seed}.json`, "utf8")); }
const clock = (q: any) => q.clock ?? q.t;
const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "–" : n.toFixed(1));

function head(g: C, title: string, level: string, runs: Run[], note: string) {
  text(g, title, PAD, 62, 46, INK, 800); text(g, level === "normal" ? "Normal" : "Expert", W - PAD, 62, 34, "#FFC83D", 800, "right");
  let x = PAD; WHO.forEach(([, n, c], i) => { const t = runs[i]!.t!, left = 90 - t, s = i === 0 ? (left >= 0 ? `home with ${left.toFixed(1)} s left` : `not home at 90 s`) : `home at ${t.toFixed(1)} s, ${left.toFixed(1)} to spare`; card(g, x, 86, 334, 74); g.fillStyle = c; g.beginPath(); g.roundRect(x + 14, 100, 8, 46, 4); g.fill(); text(g, n, x + 34, 119, 23, c, 800); text(g, s, x + 34, 146, 18, INK, 600); x += 345; });
  return wrap(g, note, PAD, 192, W - PAD * 2, 19);
}
/** How far each is ahead of the good player at the end of every section: where the gaps open. */
function gaps(g: C, y: number, parts: any[], runs: Run[], len: number, at: number[]) {
  const h = 250; card(g, PAD, y, W - PAD * 2, h); text(g, "Where the gaps open: seconds ahead of or behind the good player at the end of each section", PAD + 18, y + 32, 19, INK, 700);
  const x0 = PAD + 60, x1 = W - PAD - 110, d = [0, 2].map((i) => [0, ...runs[i]!.splits.map((s, k) => (s === null ? null : runs[1]!.splits[k]! - s))]), all = d.flat().filter((v): v is number => v !== null), hi = Math.max(...all, 5), lo = Math.min(...all, -5), Y = (v: number) => y + 58 + (hi - v) * ((h - 96) / (hi - lo)), X = (i: number) => x0 + ((i ? at[i - 1]! : 0) / len) * (x1 - x0);
  for (let v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) { path(g, [[x0, Y(v)], [x1, Y(v)]], v ? LINE : "#5BD1FF", v ? 1.5 : 3); text(g, v > 0 ? `+${v}` : `${v}`, x0 - 10, Y(v) + 6, 16, v ? SOFT : "#5BD1FF", 700, "right"); }
  parts.forEach((_, i) => text(g, `${i + 1}`, X(i + 1), y + h - 12, 17, SOFT, 700, "center"));
  ([[0, 0], [1, 2]] as const).forEach(([k, w]) => { const p = d[k]!.map((v, i) => (v === null ? null : [X(i), Y(v)] as XY)).filter(Boolean) as XY[]; path(g, p, WHO[w]![2], 5); p.forEach((q) => { g.fillStyle = WHO[w]![2]; g.beginPath(); g.arc(...q, 5.5, 0, 7); g.fill(); }); const v = d[k]!.at(-1); if (v !== null && v !== undefined) text(g, `${v > 0 ? "+" : ""}${v.toFixed(1)} s`, x1 + 12, Y(v) + 7, 21, WHO[w]![2], 800); });
  return y + h + 22;
}
/** A section's own heading and the clock of each player where it ends. */
function rowHead(g: C, y: number, i: number, p: any, runs: Run[]) {
  const n = text(g, `${i + 1}  ${p.name}`, PAD + 18, y + 38, 29, INK, 800); text(g, p.skill, PAD + 34 + n, y + 38, 20, "#FFC83D", 700);
  let x = W - PAD - 18; for (const k of [2, 1, 0]) { const s = runs[k]!.splits[i], before = i ? runs[k]!.splits[i - 1] : 0, t = `${fmt(s)}`; x -= text(g, t, x, y + 38, 24, WHO[k]![2], 800, "right") + 22; void before; }
}
const ways = (p: any) => (p.ways.length < 2 ? "" : `${p.ways.length === 2 ? "Two ways" : "Three ways"}: ${p.ways.map((w: any) => w.name).join(", ")}`);
/** Which way each player took in a section. */
const took = (p: any, i: number, takes: number[][]) => WHO.map(([, n], k) => `${n.replace(" player", "")}: ${p.ways[Math.min(p.ways.length - 1, takes[k]![i]!)]!.name}`).join("  ·  ");
async function save(cv: any, h: number, file: string) { const out = createCanvas(W, Math.ceil(h)); out.getContext("2d").drawImage(cv, 0, 0); mkdirSync(resolve(file, ".."), { recursive: true }); writeFileSync(file, await out.encode("jpeg", 86)); console.log(file, W, Math.ceil(h)); }
/** The marks of a skill along the master's line: [state's code, letters]. */
function marks(run: Run, codes: Record<number, [string, string]>, gap = 0.35) { const out: { q: any; s: string; c: string }[] = []; let last = -9, t = -9; for (const q of run.states) { if (q.hit !== last && q.hit > 0) { last = q.hit; const m = codes[q.what ?? q.hitKind]; if (m && q.t - t > gap) { out.push({ q, s: m[0], c: m[1] }); t = q.t; } } } return out; }
const falls = (run: Run) => run.states.filter((q, i) => q.hold > 0 && !((run.states[i - 1]?.hold ?? 0) > 0));
const load = async (game: string) => (await import(resolve(R, game, "model.ts"))) as any;

const draw: Record<string, (level: "normal" | "expert") => Promise<void>> = {
  async hover(level) {
    const m = await load("hover"), c = m.course(level), runs = WHO.map(([w]) => middle("hover", level, w)), takes = WHO.map(([w]) => m.PLAYERS[w].take), cv = createCanvas(W, 7000), g = cv.getContext("2d"); g.fillStyle = BG; g.fillRect(0, 0, W, 7000);
    let y = head(g, "Hover", level, runs, "Left to right, one row a section. Glowing edges can be skimmed. Marks on the master's line: S a skim, P a power skim (rolled over and driven down first), × a crash. Numbers on the right are each player's clock where the section ends."); y = gaps(g, y, c.parts, runs, c.len, c.parts.map((p: any) => p.x1));
    c.parts.forEach((p: any, i: number) => {
      const w = W - PAD * 2 - 24, k = Math.min(w / (p.x1 - p.x0), 0.62), h = m.HIGH * k, X = (x: number) => PAD + 12 + (x - p.x0) * k, top = y + (p.ways.length > 1 ? 88 : 60), Y = (v: number) => top + v * k; card(g, PAD, y, W - PAD * 2, top - y + h + 14); rowHead(g, y, i, p, runs); if (p.ways.length > 1) text(g, took(p, i, takes), PAD + 18, y + 70, 18, SOFT, 600);
      g.save(); g.beginPath(); g.rect(PAD + 12, top, (p.x1 - p.x0) * k, h); g.clip(); const f = g.createLinearGradient(0, top, 0, top + h); f.addColorStop(0, "#0a0620"); f.addColorStop(1, "#1c0d3d"); g.fillStyle = f; g.fillRect(PAD, top, W, h);
      for (const s of c.solids) if (s.x + s.w > p.x0 && s.x < p.x1) { g.fillStyle = s.col + "3a"; g.fillRect(X(s.x), Y(s.y), s.w * k, s.h * k); g.fillStyle = s.col; if (s.lit.includes("t")) g.fillRect(X(s.x), Y(s.y), s.w * k, 3.5); if (s.lit.includes("b")) g.fillRect(X(s.x), Y(s.y + s.h) - 3.5, s.w * k, 3.5); }
      runs.forEach((r, n) => { const q = r.states.filter((s, j) => j % 3 === 0 && s.x >= p.x0 - 40 && s.x <= p.x1 + 40).map((s) => [X(s.x), Y(s.y)] as XY); path(g, q, "#0B1020", 6.5); path(g, q, WHO[n]![2], 3.6); });
      g.restore(); g.save(); g.beginPath(); g.rect(PAD, top - 6, W - PAD * 2, h + 12); g.clip();
      for (const q of marks(runs[2]!, { 1: ["S", "#FFC83D"], 4: ["P", "#FFFFFF"] })) if (q.q.x >= p.x0 && q.q.x < p.x1) tag(g, q.s, X(q.q.x), Y(q.q.y) - 20, q.c, "#0B1020", 15);
      runs.forEach((r, n) => falls(r).forEach((q) => q.x >= p.x0 && q.x < p.x1 && cross(g, X(q.x), Y(q.y), WHO[n]![2]))); flag90(g, runs[0]!, (q) => (q.x >= p.x0 && q.x < p.x1 ? [X(q.x), Y(q.y)] : null)); g.restore(); y = top + h + 28;
    });
    await save(cv, y, `${R}/hover/map-${level}.jpg`);
  },
  async vertigo(level) {
    const m = await load("vertigo"), c = m.course(level), runs = WHO.map(([w]) => middle("vertigo", level, w)), takes = WHO.map(([w]) => m.PLAYERS[w].take as number[]), cv = createCanvas(W, 9000), g = cv.getContext("2d"); g.fillStyle = BG; g.fillRect(0, 0, W, 9000);
    const LV = ["#2F6E6B", "#7A6B45", "#8C7FB5"], LN = ["low", "middle", "high"];
    /** A road from above: its middle line, from where a section starts. */
    const trace = (pieces: any[], x = 0, y = 0, h = 0) => { const out: { x: number; y: number; h: number; p: any; o: number }[] = []; for (const p of pieces) { const n = Math.max(2, Math.ceil(p.len / 0.25)); for (let i = 0; i < n; i++) { out.push({ x, y, h, p, o: (i * p.len) / n }); const d = p.len / n; h += p.k * d; x += Math.sin(h) * d; y -= Math.cos(h) * d; } } out.push({ x, y, h, p: pieces.at(-1), o: pieces.at(-1).len }); return out; };
    const main = [0, 0, 0, 0, 0, 0, 0, 0, 0], starts: { x: number; y: number; h: number }[] = [], tr = runs.map((_, k) => m.track(c, takes[k]!)); let at = { x: 0, y: 0, h: 0 };
    c.parts.forEach((p: any) => { starts.push(at); const e = trace(p.ways[p.ways.length === 3 ? 1 : 0].pieces, at.x, at.y, at.h).at(-1)!; at = { x: e.x, y: e.y, h: e.h }; }); void main;
    let y = head(g, "Vertigo", level, runs, "From above, one box a section; the ball rolls up the page. Road colour is its height: green low, stone middle, lilac high. Gold edges are kerbs, orange a boost strip, a gap is a drop to hop. A dashed line is a ball on the underside. K a kerb shot, F a forward spin, B back, H a side spin, U under the road, × a fall.");
    y = gaps(g, y, c.parts, runs, m.track(c, takes[1]!).len, m.track(c, takes[1]!).partEnd);
    const half = (W - PAD * 2 - 20) / 2; let col = 0, rowH = 0; void starts;
    c.parts.forEach((p: any, i: number) => {
      const wide = p.ways.length === 3, cw = wide ? W - PAD * 2 : half; if (wide && col) { y += rowH + 20; col = 0; rowH = 0; }
      const tracks = p.ways.map((w: any, wi: number) => { const q = trace(w.pieces), a = -Math.atan2(q.at(-1)!.x - q[0]!.x, -(q.at(-1)!.y - q[0]!.y)), rot = (x: number, yy: number): XY => [x * Math.cos(a) - yy * Math.sin(a), x * Math.sin(a) + yy * Math.cos(a)]; return { w, wi, q: q.map((o) => { const [x, yy] = rot(o.x, o.y); return { ...o, x, y: yy, h: o.h + a }; }) }; });
      const span = Math.max(...tracks.map((t: any) => t.w.pieces.reduce((n: number, q: any) => n + q.len, 0))), k = Math.min(wide ? 13 : 13, 620 / span), box = span * k + 150, x0 = PAD + col * (half + 20); card(g, x0, y, cw, box); const n = text(g, `${i + 1}  ${p.name}`, x0 + 16, y + 34, 25, INK, 800); void n; text(g, p.skill, x0 + 16, y + 59, 18, "#FFC83D", 700); let tx = x0 + 16; WHO.forEach(([, , cc], j) => { tx += text(g, fmt(runs[j]!.splits[i]), tx, y + 86, 21, cc, 800) + 18; }); if (wide) text(g, took(p, i, takes), x0 + cw - 16, y + 34, 17, SOFT, 600, "right"); 
      tracks.forEach(({ w, wi, q }: any) => {
        if (p.ways.length === 2 && JSON.stringify(p.ways[0].pieces) === JSON.stringify(p.ways[1].pieces) && wi) return; const same = p.ways.length === 2 && JSON.stringify(p.ways[0].pieces) === JSON.stringify(p.ways[1].pieces), lanes = same ? 1 : p.ways.length, xs = q.map((o: any) => o.x), mid = (Math.min(...xs) + Math.max(...xs)) / 2, cx = x0 + (cw * (wi + 0.5)) / lanes, base = y + box - 22, S = (x: number, yy: number): XY => [cx + (x - mid) * k, base + yy * k], side = (o: any, u: number): XY => S(o.x + Math.cos(o.h) * u, o.y + Math.sin(o.h) * u);
        for (let j = 1; j < q.length; j++) { const a = q[j - 1], b = q[j], z = a.p; if (z.kind === "gap") continue; const hw = z.hw * 1.45; g.fillStyle = LV[w.level]!; g.beginPath(); g.moveTo(...side(a, -hw)); g.lineTo(...side(b, -hw)); g.lineTo(...side(b, hw)); g.lineTo(...side(a, hw)); g.fill(); if (z.strip) path(g, [side(a, ((z.strip[0] + z.strip[1]) / 2) * 1.45), side(b, ((z.strip[0] + z.strip[1]) / 2) * 1.45)], "#F28A1E", 6); if (z.kerb) for (const e of [-1, 1]) path(g, [side(a, e * hw), side(b, e * hw)], "#E2B23C", 3); if (z.kind === "round") for (const e of [-1, 1]) path(g, [side(a, e * hw), side(b, e * hw)], "#C9D6F2", 2, [3, 4]); if (z.wall && a.o <= z.wall.at && b.o > z.wall.at) { path(g, [side(a, -hw), side(a, (z.wall.door - 0.3) * 1.45)], "#F2F5FF", 9); path(g, [side(a, (z.wall.door + 0.3) * 1.45), side(a, hw)], "#F2F5FF", 9); } }
        if (lanes > 1) text(g, w.name, cx, base + 17, 16, SOFT, 700, "center"); else if (same) text(g, "underneath, or through the door", cx, base + 17, 16, SOFT, 700, "center");
        runs.forEach((r, n) => { if (!same && Math.min(p.ways.length - 1, takes[n]![i]!) !== wi) return; const T = tr[n]!, s0 = i ? T.partEnd[i - 1] : 0, s1 = T.partEnd[i]; const pos = (z: any): XY => { const o = q[Math.min(q.length - 1, Math.max(0, Math.round(((z.s - s0) / (s1 - s0)) * (q.length - 1))))], pc = T.pieces[z.i]; let u = z.u; if (pc.kind === "round") { u = m.ring(z.u, pc.hw); if (Math.abs(u) > pc.hw) { const a = Math.abs(u) - pc.hw, G = m.girth(pc.hw) / 2 - pc.hw; u = Math.sign(u) * pc.hw * (1.12 - 1.12 * Math.max(0, (a - 0.4) / (G - 0.4))); } } return side(o, u * 1.45); };
          let run: XY[] = [], un = false; const put = () => { path(g, run, "#0B1020", 6.5, un ? [9, 8] : []); path(g, run, WHO[n]![2], 3.8, un ? [9, 8] : []); }; for (const z of r.states) { if (z.s < s0 || z.s > s1 || z.hold > 0) continue; const pc = T.pieces[z.i], uu = pc.kind === "round" && m.under(z.u, pc.hw); if (uu !== un && run.length) { put(); run = [run.at(-1)!]; un = uu; } run.push(pos(z)); } put();
          falls(r).forEach((z) => z.s >= s0 && z.s < s1 && cross(g, ...pos(z), WHO[n]![2])); if (n === 2) { let pv = 0, was = false; for (const z of r.states) { if (z.s < s0 || z.s >= s1) { pv = z.spin; was = false; continue; } if (z.spin && !pv) { const [a, b] = pos(z); tag(g, ["", "F", "B", "H", "H"][z.spin]!, a + 30, b, "#FFC83D", "#0B1020", 15); } pv = z.spin; const pc = T.pieces[z.i], uu = pc.kind === "round" && m.under(z.u, pc.hw); if (uu && !was) { const [a, b] = pos(z); tag(g, "U", a + 34, b, "#FFFFFF", "#0B1020", 15); } was = uu; } for (const z of marks(r, { 1: ["K", "#FFC83D"] }, 0.5)) if (z.q.s >= s0 && z.q.s < s1) { const [a, b] = pos(z.q); tag(g, "K", a + (z.q.u > 0 ? 26 : -26), b, "#FFC83D", "#0B1020", 15); } }
          if (n === 0) flag90(g, r, (z) => (z.s >= s0 && z.s < s1 ? pos(z) : null)); });
      });
      rowH = Math.max(rowH, box); if (wide || col) { y += rowH + 20; col = 0; rowH = 0; } else col = 1;
    });
    if (col) y += rowH + 20; void LN; await save(cv, y, `${R}/vertigo/map-${level}.jpg`);
  },
  async downhill(level) {
    const m = await load("downhill"), c = m.course(level), runs = WHO.map(([w]) => middle("downhill", level, w)), takes = WHO.map(([w]) => m.PLAYERS[w].take as number[]), cv = createCanvas(W, 7000), g = cv.getContext("2d"); g.fillStyle = BG; g.fillRect(0, 0, W, 7000);
    let y = head(g, "Downhill", level, runs, "The mountain from above, drawn wider than it is so that the lines can be read. Marks on the master's line: P the pushes, B a pole blocked, L a jump kept low, T where he folds into a tuck, – a skid. × is a fall, ! a missed gate (+2 s)."); y = gaps(g, y, c.parts, runs, c.len, c.parts.map((p: any) => p.s1));
    const k = 2.55, kx = 11.2, cx = 505, Y = (s: number) => y + 20 + s * k, X = (x: number) => cx + x * kx, hh = c.len * k + 40; g.fillStyle = "#DCE5F7"; g.beginPath(); g.roundRect(X(-m.HALF), y, m.HALF * 2 * kx, hh, 18); g.fill();
    // Steeper snow is drawn deeper blue.
    for (let s = 0; s < c.len; s += 4) { const v = c.slope(s); g.fillStyle = `rgba(70,120,205,${Math.max(0, (v - 0.1) * 1.55)})`; g.fillRect(X(-m.HALF), Y(s), m.HALF * 2 * kx, 4 * k + 0.6); }
    { const p = c.parts[3]!; for (let i = 0; i < 24; i++) { const s = p.s0 + 14 + (i / 24) * (p.s1 - p.s0 - 40), x = 2.2 + Math.sin(i * 5.1) * 1.3 + (i % 3) * 0.9; g.fillStyle = "#2F6B4F"; g.beginPath(); g.moveTo(X(x), Y(s) - 14); g.lineTo(X(x) + 9, Y(s) + 9); g.lineTo(X(x) - 9, Y(s) + 9); g.fill(); } }
    c.parts.forEach((p: any, i: number) => {
      if (i) path(g, [[PAD, Y(p.s0)], [W - PAD, Y(p.s0)]], "#6D7EA8", 2, [10, 8]); const ty = Y(p.s0) + 34; text(g, `${i + 1}  ${p.name}`, PAD, ty, 25, INK, 800); let yy = wrap(g, p.skill, PAD, ty + 26, 215, 18, "#FFC83D"); if (p.ways.length > 1) yy = wrap(g, ways(p), PAD, yy + 4, 215, 17); text(g, `${Math.round(p.s1 - p.s0)} m · ${Math.round(c.slope((p.s0 + p.s1) / 2) * 100)}% steep`, PAD, yy + 4, 16, SOFT, 600);
      const ry = Y(p.s1) - 78; WHO.forEach(([, n, cc], j) => { text(g, n.replace(" player", ""), W - 262, ry + j * 27, 18, cc, 700); text(g, fmt(runs[j]!.splits[i]), W - PAD, ry + j * 27, 23, cc, 800, "right"); }); if (p.ways.length > 1) { const all = WHO.map(([, n], j) => `${n.replace(" player", "")}: ${p.ways[Math.min(p.ways.length - 1, takes[j]![i]!)]!.name}`); all.forEach((s, j) => text(g, s, W - 262, ty + j * 24, 16, SOFT, 600)); }
      p.ways.forEach((w: any) => { for (const q of w.gates) { const col = q.col === "r" ? "#D0202E" : "#1E5BD0"; for (const e of [-1, 1]) { g.fillStyle = col; g.fillRect(X(q.x + e * q.hw) - (e < 0 ? 15 : 0), Y(q.s) - 4, 15, 8); } path(g, [[X(q.x - q.hw), Y(q.s)], [X(q.x + q.hw), Y(q.s)]], col + "66", 2); } for (const l of w.lips) path(g, [[X(-9), Y(l.s)], [X(9), Y(l.s)]], "#5570AA", 6); });
    });
    runs.forEach((r, n) => { const q = r.states.filter((_, j) => j % 3 === 0).map((s) => [X(s.x), Y(s.s)] as XY); path(g, q, "#0B1020", 7); path(g, q, WHO[n]![2], 4); });
    const M = runs[2]!; for (const q of marks(M, { 2: ["B", "#FFC83D"], 7: ["L", "#FFC83D"], 1: ["–", "#FF9A8A"] }, 0.2)) tag(g, q.s, X(q.q.x) + (q.q.x > 0 ? 28 : -28), Y(q.q.s), q.c, "#0B1020", 15); tag(g, "P × " + M.states.at(-1).pushes, X(0) + 70, Y(24), "#FFC83D", "#0B1020", 15);
    { let was = 0, last = -99; for (const q of M.states) { if (q.tuck && !was && q.s - last > 26) { tag(g, "T", X(q.x) + 30, Y(q.s) + 16, "#FFFFFF", "#0B1020", 14); last = q.s; } was = q.tuck; } }
    runs.forEach((r, n) => { falls(r).forEach((q) => cross(g, X(q.x), Y(q.s), WHO[n]![2])); let mi = 0; for (const q of r.states) { if (q.missed > mi) { mi = q.missed; tag(g, "!", X(q.x) + (n - 1) * 24, Y(q.s) - 18, WHO[n]![2], "#0B1020", 17); } } }); flag90(g, runs[0]!, (q) => [X(q.x), Y(q.s)], "clock"); y += hh + 20;
    // The hill from the side.
    const sh = 230, sx = (s: number) => PAD + 20 + (s / c.len) * (W - PAD * 2 - 40), all = -c.y(c.len), sy = (s: number) => y + 50 + (-c.y(s) / all) * (sh - 80); card(g, PAD, y, W - PAD * 2, sh); text(g, `The hill from the side: ${Math.round(all)} m down over ${Math.round(c.len)} m`, PAD + 18, y + 32, 19, INK, 700); const pr: XY[] = []; for (let s = 0; s <= c.len; s += 4) pr.push([sx(s), sy(s)]); path(g, pr, "#DCE5F7", 5); c.parts.forEach((p: any, i: number) => { if (i) path(g, [[sx(p.s0), sy(p.s0) - 12], [sx(p.s0), sy(p.s0) + 12]], "#FFC83D", 3); text(g, `${i + 1}`, sx((p.s0 + p.s1) / 2), sy((p.s0 + p.s1) / 2) + 30, 18, SOFT, 700, "center"); }); y += sh + 20;
    await save(cv, y, `${R}/downhill/map-${level}.jpg`);
  },
  async swerve(level) {
    const m = await load("swerve"), c = m.course(level), runs = WHO.map(([w]) => middle("swerve", level, w)), takes = WHO.map(([w]) => m.PLAYERS[w].take as number[]), cv = createCanvas(W, 9500), g = cv.getContext("2d"); g.fillStyle = BG; g.fillRect(0, 0, W, 9500);
    let y = head(g, "Swerve", level, runs, "First the whole course, from above and from the side; then every section, from above on the left and from the side on the right. Marks on the master's line: D the engine off and turned (a burn follows), R a roll, F a flip, B a boost, × a crash. Yellow bars are a slot or a ridge."); const mid = middle("swerve", level, "good"); void mid; const L = m.line(c, takes[1]!); y = gaps(g, y, c.parts, runs, L.len, L.partEnd);
    const starts = c.parts.map((_: any, i: number) => (i ? c.parts[i - 1].ways[0].posts.at(-1).p : [0, 0, 0]));
    const proj = (view: 0 | 1) => (p: number[]): XY => (view === 0 ? [p[0]!, -p[2]!] : [p[2]!, -p[1]!]);
    const pic = (view: 0 | 1, x: number, yy: number, w: number, h: number, part: number | null, keepK?: number) => {
      const P = proj(view), posts = c.parts.flatMap((p: any, i: number) => (part === null || i === part ? [starts[i], ...p.ways.flatMap((q: any) => q.posts.map((o: any) => o.p))] : [])).map(P) as XY[], pad = part === null ? 40 : 26, a = Math.min(...posts.map((q) => q[0])) - pad, b = Math.max(...posts.map((q) => q[0])) + pad, d = Math.min(...posts.map((q) => q[1])) - pad, e = Math.max(...posts.map((q) => q[1])) + pad, k = keepK ?? Math.min(w / (b - a), h / (e - d)), S = (p: number[]): XY => { const q = P(p); return [x + w / 2 + (q[0] - (a + b) / 2) * k, yy + h / 2 + (q[1] - (d + e) / 2) * k]; };
      g.save(); g.beginPath(); g.roundRect(x, yy, w, h, 12); g.clip(); const f = g.createLinearGradient(0, yy, 0, yy + h); f.addColorStop(0, "#1a0f45"); f.addColorStop(1, "#120a30"); g.fillStyle = f; g.fillRect(x, yy, w, h);
      for (const r of c.rocks) if (part === null || r.part === part || Math.abs(r.part - part) === 1) { const [u, v] = S(r.p), q = r.r * k, ff = g.createRadialGradient(u - q * 0.35, v - q * 0.4, q * 0.1, u, v, q); const t = r.kind === "teal"; ff.addColorStop(0, t ? "#6f8f92" : "#9aa0b4"); ff.addColorStop(1, t ? "#2a3444" : "#3c4056"); g.globalAlpha = part === null || r.part === part ? 0.92 : 0.35; g.fillStyle = ff; g.beginPath(); g.arc(u, v, q, 0, 7); g.fill(); if (t) { g.strokeStyle = "rgba(56,240,208,.55)"; g.lineWidth = 1.4; g.stroke(); } g.globalAlpha = 1; }
      c.parts.forEach((p: any, i: number) => { if (part !== null && i !== part) return; p.ways.forEach((q: any) => { path(g, [starts[i], ...q.posts.map((o: any) => o.p)].map(S), "rgba(207,196,255,.35)", part === null ? 2 : Math.max(8, 9 * k), part === null ? [4, 6] : []); if (part !== null) q.posts.forEach((o: any) => { if (o.kind === "slot" || o.kind === "ridge") { const [u, v] = S(o.p); path(g, o.kind === "slot" ? [[u, v - 13], [u, v + 13]] : [[u - 13, v], [u + 13, v]], "#FFE27A", 5); } }); }); });
      runs.forEach((r, n) => { const s0 = part === null || !part ? 0 : r.splits[part - 1] ?? 999, s1 = part === null ? 999 : r.splits[part] ?? 999; const q = r.states.filter((s, j) => j % 3 === 0 && s.t >= s0 - 0.1 && s.t <= s1 + 0.1).map((s) => S(s.p)); path(g, q, "#0B1020", part === null ? 4.5 : 6.5); path(g, q, WHO[n]![2], part === null ? 2.6 : 3.8); falls(r).forEach((s) => s.t >= s0 && s.t < s1 && cross(g, ...S(s.p), WHO[n]![2])); if (n === 0) flag90(g, r, (s) => (s.t >= s0 && s.t < s1 ? S(s.p) : null)); if (n === 2 && part !== null) for (const z of marks(r, { 3: ["D", "#FFFFFF"], 4: ["R", "#FFC83D"], 6: ["F", "#FFC83D"], 8: ["B", "#7CF29A"] }, 0.3)) if (z.q.t >= s0 && z.q.t < s1) { const [u, v] = S(z.q.p); tag(g, z.s, u + 20, v - 14, z.c, "#0B1020", 14); } });
      if (part === null) c.parts.forEach((p: any, i: number) => { const [u, v] = S(starts[i]); g.fillStyle = "#F2F5FF"; g.beginPath(); g.arc(u, v, 14, 0, 7); g.fill(); text(g, `${i + 1}`, u, v + 7, 19, "#0B1020", 800, "center"); void p; });
      text(g, view === 0 ? "from above" : "from the side", x + 12, yy + h - 12, 16, SOFT, 700); if (part !== null) { path(g, [[x + w - 14 - 50 * k, yy + h - 16], [x + w - 14, yy + h - 16]], INK, 3); text(g, "50 m", x + w - 14, yy + h - 24, 14, INK, 700, "right"); } g.restore();
    };
    pic(0, PAD, y, 560, 1160, null); pic(1, PAD + 576, y, W - PAD * 2 - 576, 500, null); let ly = y + 540; c.parts.forEach((p: any, i: number) => { text(g, `${i + 1}`, PAD + 590, ly, 22, "#FFC83D", 800); text(g, p.name, PAD + 622, ly, 22, INK, 800); text(g, `${runs.map((r) => fmt(r.splits[i])).join("   ")}`, W - PAD, ly, 18, SOFT, 700, "right"); wrap(g, p.skill, PAD + 622, ly + 23, 380, 17, SOFT); ly += 66; }); y += 1180;
    c.parts.forEach((p: any, i: number) => { const P0 = proj(0), P1 = proj(1), pts = [starts[i], ...p.ways.flatMap((q: any) => q.posts.map((o: any) => o.p))], ex = (f: any, a: 0 | 1) => { const v = pts.map((q: any) => f(q)[a]); return Math.max(...v) - Math.min(...v) + 60; }, w = (W - PAD * 2 - 36) / 2, k = Math.min(w / Math.max(ex(P0, 0), ex(P1, 0)), 440 / Math.max(ex(P0, 1), ex(P1, 1)), 2), h = Math.max(190, Math.max(ex(P0, 1), ex(P1, 1)) * k), top = y + (p.ways.length > 1 ? 84 : 58); card(g, PAD, y, W - PAD * 2, top - y + h + 12); rowHead(g, y, i, p, runs); if (p.ways.length > 1) text(g, took(p, i, takes), PAD + 18, y + 68, 18, SOFT, 600); pic(0, PAD + 12, top, w, h, i, k); pic(1, PAD + 24 + w, top, w, h, i, k); y = top + h + 30; });
    await save(cv, y, `${R}/swerve/map-${level}.jpg`);
  },
};
/** Where the beginner is when the ninety seconds are up. */
function flag90(g: C, r: Run, at: (q: any) => XY | null, key = "t") { const q = r.states.find((s) => s[key] >= 90); if (!q) return; const p = at(q); if (!p) return; path(g, [[p[0], p[1]], [p[0], p[1] - 34]], "#FFFFFF", 4); tag(g, "90 s: clock out", Math.min(W - 110, Math.max(100, p[0])), p[1] - 44, "#FF7A5C", "#0B1020", 17); }
void clock; for (const game of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(draw)) for (const l of ["normal", "expert"] as const) await draw[game]!(l);
