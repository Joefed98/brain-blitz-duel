import { type Env, type P, type Scene, along, block, clamp, curve, disc, lerp, light, line, outCubic, ring, seg, smooth, sparks, thumb, within } from "../kit";
type C = CanvasRenderingContext2D;
const FL: P = [112, 727], FR: P = [248, 727], JACK: P = [190, 366], CY = "#36E2F5", GOLD = "#FFD84A";
interface Leg { t0: number; t1: number; pts: P[]; ease?: (k: number) => number }
/** A ball that flies set legs, each one eased as a throw or a fall is. */
const fly = (legs: readonly Leg[], t: number): P => { const l = legs.find((q) => t <= q.t1) ?? legs[legs.length - 1]!, k = clamp((t - l.t0) / (l.t1 - l.t0)), q = along(l.pts, l.ease ? l.ease(k) : k); return [q.x, q.y]; };
const rise = (k: number) => 1 - (1 - k) ** 1.7, drop = (k: number) => k ** 1.6;
function ball(c: C, at: (t: number) => P, t: number, from = 0, r = 8) { const p = at(t); within(c, () => { for (let i = 10; i > 0; i--) { const q = t - i * 0.009; if (q < from) continue; const a = at(q), b = at(q + 0.009); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) continue; c.strokeStyle = `rgba(74,226,255,${0.62 * (1 - i / 11)})`; c.lineWidth = r * 1.7 * (1 - i / 13); c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } }); light(c, p[0], p[1], 26, "150,220,255", 0.5); within(c, () => { const g = c.createRadialGradient(p[0] - r * 0.34, p[1] - r * 0.4, 0.6, p[0], p[1], r * 1.06); g.addColorStop(0, "#fff"); g.addColorStop(0.3, "#DCE6F6"); g.addColorStop(0.62, "#7D8BB4"); g.addColorStop(0.88, "#2B3560"); g.addColorStop(1, "#4A5A8C"); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.strokeStyle = "#F4FAFF"; c.lineWidth = 0.8; c.stroke(); }); }
/** The table's own flipper, drawn again where the idea needs another one. */
function flipper(c: C, a: P, b: P, flash = 0) { line(c, [a, b], "#FFFBEA", 16, { glow: 14 + 12 * flash }); within(c, () => { const g = c.createLinearGradient(0, Math.min(a[1], b[1]) - 7, 0, Math.max(a[1], b[1]) + 7); g.addColorStop(0, "#FFE36A"); g.addColorStop(0.55, "#F4B021"); g.addColorStop(1, "#C9750C"); c.strokeStyle = g; c.lineWidth = 13; c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }); if (flash) line(c, [a, b], "#fff", 12, { a: 0.6 * flash }); disc(c, a[0], a[1], 5, "#0B1230"); disc(c, a[0], a[1], 2.6, "#7787C9"); }
/** The real table with its own ball out of sight; the flippers go up while held. */
function table(e: Env, up: [boolean, boolean], more: Record<string, unknown> = {}) { const s = e.s; s.tick = 2400 + Math.round(e.t * 60); s.x = -9000 * 256; s.y = 300 * 256; s.vx = s.vy = 0; s.extras = []; s.held = (up[0] ? 1 : 0) + (up[1] ? 2 : 0); s.flips = [up[0] ? -5461 : 5461, up[1] ? -5461 : 5461]; s.lockLit = 0; Object.assign(s, more); e.base(s); return e.w; }
const neon = (c: C, pts: P[], colour: string, w = 4) => { line(c, pts, colour, w, { glow: 14 }); line(c, pts, "#EFFFFF", w * 0.4, { a: 0.8 }); };
const press = (e: Env, side: 0 | 1, t: number, a: number, b: number) => { if (t >= a && t < b + 0.12) thumb(e.o, side ? 318 : 72, 700, 1, { a: 1 - clamp((t - b) / 0.12) }); };
const hit = (c: C, p: P, q: number, r = 60, rgb = "255,120,230", colour = "#FF9BEF") => { if (q < 0 || q > 0.7) return; light(c, p[0], p[1], r * 1.7, rgb, 0.9 * (1 - q / 0.7)); ring(c, p[0], p[1], q, { r, colour, life: 0.5, w: 5 }); sparks(c, p[0], p[1], q, { n: 18, speed: 210, life: 0.6, size: 2.6, colours: ["#fff", colour], seed: 3 }); };

// ------------------------------------------------------------------------- A: the cellar
const DROP = 0.75, SHOT = 2.15, TUBE = 2.55, OUT = 3.1, WIN = 3.5, SHIFT = 560;
const CELL_P: P = [96, 668], CELL_T: P = [214, 712];
const pipe = curve([[306, 380], [306, 330], [286, 288], [236, 268], [222, 246], [218, 206]], 10);
const LA: Leg[] = [{ t0: 0, t1: 0.42, pts: curve([[262, 520], [236, 600], [196, 700]]), ease: drop }, { t0: 0.42, t1: 1.05, pts: [[196, 700], [160, 776], [146, 860]], ease: (k) => k }, { t0: 1.05, t1: 1.5, pts: curve([[146, 860], [128, 960], [84, 1100]]), ease: drop }, { t0: 1.5, t1: 1.72, pts: curve([[84, 1100], [118, 1132], [150, 1236]]), ease: drop }, { t0: 1.72, t1: SHOT, pts: [[150, 1236], [196, 1251]], ease: (k) => k }, { t0: SHOT, t1: TUBE, pts: curve([[196, 1251], [262, 1080], [306, 940]]), ease: rise }, { t0: TUBE, t1: OUT, pts: pipe.map(([x, y]) => [x, y + SHIFT] as P), ease: (k) => k * k * 0.4 + k * 0.6 }, { t0: OUT, t1: WIN, pts: [[214, 766], [204, 560], [190, 372]], ease: rise }, { t0: WIN, t1: 4.6, pts: curve([[190, 372], [150, 440], [98, 560], [122, 690]]), ease: drop }];
const A = {
  from: 25, secs: 4.6, at: [0.3, 0.85, 1.6, 2.3, 2.85, 3.56], score: (t: number) => (t >= WIN ? 128 : t >= TUBE ? 108 : 103),
  draw: (e: Env) => {
    const t = e.t, sh = SHIFT * (smooth(seg(t, DROP - 0.1, DROP + 0.45)) - smooth(seg(t, OUT - 0.25, OUT + 0.1))), up = t > SHOT && t < SHOT + 0.25;
    const g = table(e, [t > 0.3 && t < 0.5 || up, t > 0.3 && t < 0.5], { jackpotAt: t >= WIN ? 2400 + Math.round(WIN * 60) : -999 });
    if (sh > 0.5) {
      const m = document.createElement("canvas"); void m;
      const src = e.mem.cp ??= document.createElement("canvas"); src.width = e.g.canvas.width; src.height = e.g.canvas.height; src.getContext("2d")!.drawImage(e.g.canvas, 0, 0);
      const q = 776 - sh; within(g, () => { const gr = g.createLinearGradient(0, q, 0, 776); gr.addColorStop(0, "#0b0a2c"); gr.addColorStop(0.5, "#08233a"); gr.addColorStop(1, "#04121e"); g.fillStyle = gr; g.fillRect(0, 0, 390, 776); g.drawImage(src, 0, -sh, 390, 776); });
      within(g, () => { g.translate(0, SHIFT - sh); g.beginPath(); g.rect(0, 216, 390, 560); g.clip();
        for (let i = 0; i < 9; i++) line(g, [[180 + (i - 4) * 14, 240], [180 + (i - 4) * 120, 800]], "#1C6A8C", 1, { a: 0.35 }); for (let i = 0; i < 6; i++) line(g, [[20, 330 + i * i * 14], [370, 330 + i * i * 14]], "#1C6A8C", 1, { a: 0.3 });
        neon(g, curve([[112, 216], [112, 262], [60, 306], [34, 370]], 10).concat([[34, 640], [CELL_P[0], CELL_P[1]]]), "#3DFFE0"); neon(g, [[248, 216], [248, 232]], "#3DFFE0"); neon(g, curve([[330, 300], [352, 340], [356, 400]], 8).concat([[356, 640], [300, 700], [300, 776]]), "#3DFFE0"); neon(g, [[CELL_P[0], CELL_P[1]], [96, 776]], "#3DFFE0");
        // Three lamps to put out on the way, and the pipe home.
        const got = t >= TUBE; for (const [x, y] of [[84, 398], [138, 372], [192, 398]] as P[]) { light(g, x, y, 26, "255,90,160", 0.3); disc(g, x, y, 13, "#2a0d2c"); disc(g, x, y, 13, "", { ring: "#FF60A8", w: 3, glow: 10 }); disc(g, x, y, 4.5, "#FF9BC8"); }
        line(g, pipe, "#FFC02E", 34, { glow: 12, cap: "butt" }); line(g, pipe, "#2b1c04", 28, { cap: "butt" }); line(g, pipe, "#C98A12", 21, { a: 0.4, cap: "butt" }); line(g, pipe.map(([x, y]) => [x + 6, y - 5] as P), "#FFF3BE", 2, { a: 0.8, cap: "butt" }); block(g, 288, 374, 36, 12, 2, "#2b1c04", GOLD, 2); light(g, 306, 384, got ? 70 : 34 + 8 * Math.sin(t * 9), "255,206,70", got ? 0.9 * (1 - clamp((t - TUBE) / 0.4)) + 0.2 : 0.55);
        if (t >= TUBE && t < OUT) { const p = along(pipe, clamp((t - TUBE) / (OUT - TUBE)) ** 1.3); light(g, p.x, p.y, 44, "255,236,160", 0.9); }
        flipper(g, CELL_P, up ? [212, 622] : CELL_T, up ? 1 - (t - SHOT) / 0.25 : 0);
      });
    }
    within(g, () => { g.translate(0, -sh); if (t < TUBE || t > OUT) ball(g, (q) => fly(LA, q), t); hit(g, JACK, t - WIN, 90); });
    press(e, 0, t, 0.3, 0.5); press(e, 1, t, 0.3, 0.5); press(e, 0, t, SHOT, SHOT + 0.25);
  },
};

// ------------------------------------------------------------------------- B: the high flipper
const UPP: P = [347, 444], S1 = 0.55, IN = 1.0, EX = 1.65, HIT = 2.12, JP = 2.4, H2: P = [292, 476];
const pink = curve([[28, 262], [28, 186], [44, 156], [74, 158], [104, 168], [180, 172], [262, 156], [292, 158], [304, 186], [307, 236]], 8);
const LB: Leg[] = [{ t0: 0, t1: S1, pts: curve([[210, 560], [230, 640], [214, 726]]), ease: drop }, { t0: S1, t1: IN, pts: curve([[214, 726], [110, 520], [32, 380], [28, 262]]), ease: rise }, { t0: IN, t1: EX, pts: pink, ease: (k) => k }, { t0: EX, t1: HIT, pts: curve([[307, 236], [312, 320], [306, 452]]), ease: drop }, { t0: HIT, t1: JP, pts: [[306, 452], [250, 404], [204, 374]], ease: rise }, { t0: JP, t1: 3.1, pts: curve([[204, 374], [254, 420], [262, 560], [214, 716]]), ease: drop }, { t0: 3.1, t1: 4.2, pts: curve([[214, 716], [250, 480], [300, 330], [307, 238]]), ease: rise }];
const B = {
  from: 25, secs: 3.9, at: [0.62, 1.35, 1.98, 2.24, 2.46, 3.4], score: (t: number) => (t >= JP ? 111 : t >= IN + 0.1 ? 96 : 86),
  draw: (e: Env) => {
    const t = e.t, up = (t > S1 && t < S1 + 0.22) || (t > HIT && t < HIT + 0.25) || (t > 3.1 && t < 3.35), g = table(e, [false, up], { jackpotAt: t >= JP ? 2400 + Math.round(JP * 60) : -999 });
    const inside = t > IN && t < EX; if (inside) { const p = fly(LB, t); light(g, p[0], p[1], 40, "255,210,250", 0.9); disc(g, p[0], p[1], 6, "#fff", { a: 0.8, glow: 10 }); }
    neon(g, [[347, 410], [347, 444]], CY, 4); flipper(g, UPP, up ? [300, 408] : H2, up ? 0.5 : 0);
    if (t > EX - 0.3 && t < HIT) light(g, 312, 460, 60, "255,206,70", 0.35);
    if (!inside) ball(g, (q) => fly(LB, q), t); hit(g, [200, 370], t - JP, 90); if (t >= HIT) hit(g, [306, 450], (t - HIT) * 2, 34, "255,206,70", "#FFE36A");
    press(e, 1, t, S1, S1 + 0.22); press(e, 1, t, HIT, HIT + 0.25); press(e, 1, t, 3.1, 3.35);
  },
};

// ------------------------------------------------------------------------- C: nudge
const N1 = 0.95, SV = 1.6, OFFS = 62;
const LC: Leg[] = [{ t0: 0, t1: N1, pts: curve([[190, 326], [182, 420], [180, 560]]), ease: drop }, { t0: N1, t1: SV, pts: curve([[180, 560], [196, 620], [222, 716]]), ease: (k) => k ** 1.2 }, { t0: SV, t1: 2.2, pts: curve([[222, 716], [150, 460], [80, 300], [73, 232]]), ease: rise }, { t0: 2.2, t1: 2.75, pts: curve([[73, 232], [76, 150], [62, 80], [110, 50]]), ease: (k) => k }, { t0: 2.75, t1: 3.9, pts: curve([[110, 50], [190, 70], [186, 160], [186, 238]]), ease: drop }];
const C_ = {
  from: 25, secs: 3.6, at: [0.45, 0.9, 1.04, 1.42, 1.74, 2.3], score: (t: number) => (t >= 2.2 ? 87 : 77),
  draw: (e: Env) => {
    const t = e.t, up = t > SV && t < SV + 0.22, g = table(e, [false, up]), q = t - N1, jolt = q > 0 && q < 0.42 ? Math.sin(q * 34) * Math.exp(-q * 9) * 15 : 0;
    // The whole cabinet hops under the ball.
    if (Math.abs(jolt) > 0.2) { const src = (e.mem.cp ??= document.createElement("canvas")); src.width = e.g.canvas.width; src.height = e.g.canvas.height; src.getContext("2d")!.drawImage(e.g.canvas, 0, 0); within(g, () => { g.fillStyle = "#12082c"; g.fillRect(0, 0, 390, 776); g.translate(195 + jolt, 388); g.rotate(jolt * 0.0011); g.drawImage(src, -195, -388, 390, 776); }); }
    if (q > 0 && q < 0.3) for (const [x, y] of [[190, 310]] as P[]) ring(g, x + jolt, y, q, { r: 40, colour: "#FF9BEF", life: 0.3 });
    // Tilt lamps on the lockdown bar: one lit by this shove, going out slowly.
    [0, 1, 2].forEach((i) => { const on = i === 0 && q > 0, a = on ? 1 - 0.55 * clamp(q / 2.4) : 0; disc(g, 164 + i * 16, 768, 4.2, on ? `rgba(255,90,70,${a})` : "rgba(255,90,70,0.12)", { glow: on ? 10 * a : 0 }); disc(g, 164 + i * 16, 768, 4.2, "", { ring: "#8a3b46", w: 1.2 }); });
    if (t < 2.2 || t > 2.75) ball(g, (p) => fly(LC, p), t); else { const p = fly(LC, t); light(g, p[0], p[1], 40, "150,255,230", 0.8); }
    if (t > 2.2) hit(g, [73, 240], t - 2.2, 50, "75,255,122", "#8CFFC0");
    if (t > N1 - 0.12 && t < N1 + 0.3) { const k = outCubic(seg(t, N1 - 0.08, N1 + 0.08)); thumb(e.o, lerp(150, 150 + OFFS, k), 560, 1, { trail: [[150, 560]], a: 1 - seg(t, N1 + 0.18, N1 + 0.3) }); }
    press(e, 1, t, SV, SV + 0.22);
  },
};
export default { a: A, b: B, c: C_ } satisfies Scene;
