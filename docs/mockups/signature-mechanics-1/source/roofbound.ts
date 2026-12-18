/**
 * Roofbound: surface abilities. Today's frames are the live corridor (drawCorridor, flipRev 15) on bot runs. The new
 * frames draw the same run and lay ability panels on the walls between gates, projected exactly as the corridor
 * projects its spikes (actionBrushes roof4: the same camera roll, depth and wall faces):
 *   stone        (today's wall)        – no ability: the plain surface every move starts from
 *   crystal      (teal crystal plates)  – the next move is a vault that clears the next gate in the air
 *   rough rock   (dark basalt ridges)   – the run slows while you are on it: time to read a dense stretch
 * Trimmed set (Joe, 18 Dec): surface abilities only. The charged wall and the double-flip bonuses are cut; the clean
 * streak (shown as CLEAN, today's FLOW pill) and crash recovery stay.
 */
import { brushes as art } from "../../../../src/lib/arcade/actionBrushes.renderer.js";
import { WALL_MOVE } from "../../../../src/lib/arcade/flip";
import { actionPill } from "../../../../src/lib/arcade/action.renderer";
import { artFor, botRun, type Run } from "./today";
import { type Canvas, type Ctx, type ExtraRow, finishArena, phone, glow, noGlow, label, pill, rivalCard, cardText } from "./kit";

const NAME = "Roofbound";
const R = (art as any).roof4;
const S_ = 1.6, SPEED = 9;
export type Kind = "spring" | "brake" | "charge";
/** Rough rock's colour is its ridge light: a cold blue-white on near-black basalt, as loud as the crystal's teal. */
const COL: Record<Kind, string> = { spring: "#3DFFE0", brake: "#DCE6FF", charge: "#B98CFF" };
const PASS = "#E2C07A";
const TAG: Record<Kind, string> = { spring: "CRYSTAL", brake: "ROUGH", charge: "CHARGE" };

const clock = (tick: number) => {
  const left = Math.max(0, Math.ceil((3600 - tick) / 60));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
};

/** The move list drawCorridor builds for the camera roll. */
function movesOf(s: any) {
  const c = s.corridor;
  const t = s.tick / 60;
  const moves: any[] = [{ at: -1, to: s.side, kind: "side" }];
  if (s.side === 2) moves[0].kind = "flip";
  if (!s.side) moves.pop();
  if (s.flipT) {
    const airborne = WALL_MOVE - 8;
    const progress = Math.max(0, Math.min(1, (WALL_MOVE - s.flipT - 4) / airborne));
    moves.push({ at: t - (progress * WALL_MOVE) / 60, to: c.target, kind: Math.abs(s.side - c.target) === 2 ? "flip" : "side" });
  }
  return moves;
}

const rot = (v: number[], a: number) => [v[0]! * Math.cos(a) - v[1]! * Math.sin(a), v[0]! * Math.sin(a) + v[1]! * Math.cos(a)];

/** The corridor's projection for a state (roof4.scene's P and zw, at the stage's size). */
function projector(s: any, w: number, h: number) {
  const t = s.tick / 60;
  const thC = R.camRoll(t, movesOf(s));
  const Fz = w * 0.92, H0 = h * 0.3;
  const HZ = (Fz * 1.6) / (0.6 * h);
  const cs = Math.cos(thC), sn = Math.sin(thC);
  const P = (X: number, Y: number, z: number) => {
    const xr = X * cs - Y * sn, yr = X * sn + Y * cs;
    return { x: w / 2 + (Fz * xr) / z, y: H0 - (Fz * yr) / z, s: Fz / z };
  };
  const zw = (tt: number) => (tt - t) * SPEED + HZ;
  const edge = (wall: number, u: number, z: number) => {
    const p = rot([u, -S_], (wall * Math.PI) / 2);
    return P(p[0]!, p[1]!, z);
  };
  return { P, zw, edge, t };
}

export interface Panel {
  wall: number;
  kind: Kind;
  a: number; // seconds: the panel's near end passes the Captain
  b: number;
  tag?: boolean;
  used?: boolean;
}

function quad(ctx: Ctx, p: { x: number; y: number }[]) {
  ctx.beginPath();
  ctx.moveTo(p[0]!.x, p[0]!.y);
  for (const q of p.slice(1)) ctx.lineTo(q.x, q.y);
  ctx.closePath();
}

function drawPanels(ctx: Ctx, s: any, w: number, h: number, panels: Panel[], time: number) {
  const pr = projector(s, w, h);
  for (const pn of panels.slice().sort((x, y) => y.a - x.a)) {
    const a = Math.max(pr.zw(pr.t + 0.12), pr.zw(pn.a)), b = pr.zw(pn.b);
    if (a >= b || a > 21) continue;
    const fog = Math.min(1, Math.pow(a / 21, 0.75));
    const vis = 1 - fog * 0.7;
    const col = COL[pn.kind];
    const strips = 6;
    ctx.save();
    ctx.globalAlpha = vis * (pn.used ? 0.45 : 1);
    // the panel's face across the wall (u from -1.05 to 1.05), in strips along its length
    for (let k = 0; k < strips; k++) {
      const z0 = a + ((b - a) * k) / strips, z1 = a + ((b - a) * (k + 1)) / strips;
      const pts = [pr.edge(pn.wall, -1.05, z0), pr.edge(pn.wall, 1.05, z0), pr.edge(pn.wall, 1.05, z1), pr.edge(pn.wall, -1.05, z1)];
      if (pn.kind === "spring") {
        ctx.fillStyle = k % 2 ? "rgba(20,120,130,.92)" : "rgba(30,170,170,.92)";
        quad(ctx, pts);
        ctx.fill();
        // facets: a bright diagonal on each plate
        const m0 = pr.edge(pn.wall, -0.6, z0), m1 = pr.edge(pn.wall, 0.6, z1);
        ctx.strokeStyle = "rgba(190,255,250,.85)";
        ctx.lineWidth = Math.max(1, m0.s / 60);
        ctx.beginPath();
        ctx.moveTo(m0.x, m0.y);
        ctx.lineTo(m1.x, m1.y);
        ctx.stroke();
      } else if (pn.kind === "brake") {
        // dark ridged basalt: near-black plates, each crossed by two lit ridges (a bright crest over a dark trough),
        // so the slab reads as corrugated rock against the warm stone around it
        ctx.fillStyle = k % 2 ? "rgba(14,15,22,.98)" : "rgba(24,26,36,.98)";
        quad(ctx, pts);
        ctx.fill();
        for (const f of [0.3, 0.75]) {
          const zr = z0 + (z1 - z0) * f;
          const r0 = pr.edge(pn.wall, -1.05, zr), r1 = pr.edge(pn.wall, 1.05, zr);
          const lw = Math.max(2, r0.s / 26);
          ctx.strokeStyle = "rgba(0,0,0,.9)";
          ctx.lineWidth = lw * 1.8;
          ctx.beginPath();
          ctx.moveTo(r0.x, r0.y + lw * 0.6);
          ctx.lineTo(r1.x, r1.y + lw * 0.6);
          ctx.stroke();
          ctx.strokeStyle = "rgba(220,230,255,.95)";
          ctx.lineWidth = lw;
          ctx.beginPath();
          // a jagged crest: the ridge zig-zags across the wall
          for (let j = 0; j <= 8; j++) {
            const q = pr.edge(pn.wall, -1.05 + (2.1 * j) / 8, zr + (j % 2 ? 0.08 : -0.08));
            if (j) ctx.lineTo(q.x, q.y);
            else ctx.moveTo(q.x, q.y);
          }
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = k % 2 ? "rgba(58,30,104,.94)" : "rgba(78,42,140,.94)";
        quad(ctx, pts);
        ctx.fill();
      }
    }
    // the rim and, for a charged wall, the arcs running its length
    const rim = [pr.edge(pn.wall, -1.05, a), pr.edge(pn.wall, 1.05, a), pr.edge(pn.wall, 1.05, b), pr.edge(pn.wall, -1.05, b)];
    glow(ctx, col, 10);
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1.2, rim[0]!.s / 55);
    quad(ctx, rim);
    ctx.stroke();
    if (pn.kind === "charge") {
      ctx.lineWidth = Math.max(1, rim[0]!.s / 70);
      for (const u of [-0.45, 0.45]) {
        ctx.beginPath();
        for (let k = 0; k <= 10; k++) {
          const z = a + ((b - a) * k) / 10;
          const q = pr.edge(pn.wall, u + (k % 2 ? 0.22 : -0.22) * Math.sin(time * 9 + k), z);
          if (k) ctx.lineTo(q.x, q.y);
          else ctx.moveTo(q.x, q.y);
        }
        ctx.stroke();
      }
    }
    if (pn.kind === "spring") {
      // three up-chevrons on the plate: it throws you off the wall
      for (const f of [0.3, 0.55, 0.8]) {
        const z = a + (b - a) * f;
        const c0 = pr.edge(pn.wall, -0.35, z + 0.15), c1 = pr.edge(pn.wall, 0, z - 0.15), c2 = pr.edge(pn.wall, 0.35, z + 0.15);
        ctx.strokeStyle = "rgba(230,255,252,.95)";
        ctx.lineWidth = Math.max(1.2, c1.s / 50);
        ctx.beginPath();
        ctx.moveTo(c0.x, c0.y);
        ctx.lineTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.stroke();
      }
    }
    noGlow(ctx);
    ctx.restore();
    if (pn.tag && a < 14) {
      const q = pr.edge(pn.wall, 0, a + (b - a) * 0.5);
      const towardsCentre = { x: q.x + (w / 2 - q.x) * 0.22, y: q.y + (h * 0.3 - q.y) * 0.22 };
      tagChip(ctx, TAG[pn.kind], towardsCentre.x, towardsCentre.y, pn.kind, Math.max(11, Math.min(15, q.s / 8)), 1 - fog * 0.4);
    }
  }
}

/** A surface's tag: a solid chip (dark with the surface's colour), never floating text, so it reads on any wall. */
function tagChip(ctx: Ctx, text: string, x: number, y: number, kind: Kind | "pass", size: number, alpha = 1) {
  const col = kind === "pass" ? PASS : COL[kind];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${size}px Archivo`;
  const tw = ctx.measureText(text).width;
  const bw = tw + size * 1.2, bh = size * 1.7;
  const W0 = ctx.canvas.width / ctx.getTransform().a;
  x = Math.max(bw / 2 + 6, Math.min(W0 - bw / 2 - 6, x));
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, bh / 2);
  ctx.fillStyle = kind === "brake" ? "#0C0D14" : "rgba(6,10,16,.9)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  glow(ctx, col, 8);
  ctx.stroke();
  noGlow(ctx);
  ctx.fillStyle = col;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

/** An optional passage: a second opening in a gate, framed in gold with posts at its mouth (reached only by a vault). */
export interface Passage {
  gate: number; // index in the corridor's gates
  wall: number; // the passage (the vault's wall)
  main: number; // the gate's plain opening (a side move)
}
function drawPassage(ctx: Ctx, s: any, w: number, h: number, ps: Passage) {
  const pr = projector(s, w, h);
  const g = s.corridor.gates[ps.gate];
  const a = Math.max(pr.zw(pr.t + 0.05), pr.zw(g.at / 60 - 0.06)), b = pr.zw(g.until / 60 + 0.06);
  if (a >= b || a > 22) return;
  const fog = Math.min(1, Math.pow(a / 22, 0.75));
  ctx.save();
  ctx.globalAlpha = 1 - fog * 0.55;
  // the mouth: a gold frame round the opening, inset from the wall's edges (narrower than a plain opening)
  const rim = [pr.edge(ps.wall, -0.7, a), pr.edge(ps.wall, 0.7, a), pr.edge(ps.wall, 0.7, b), pr.edge(ps.wall, -0.7, b)];
  ctx.fillStyle = "rgba(226,192,122,.18)";
  quad(ctx, rim);
  ctx.fill();
  glow(ctx, PASS, 14);
  ctx.strokeStyle = PASS;
  ctx.lineWidth = Math.max(2.5, rim[0]!.s / 30);
  quad(ctx, rim);
  ctx.stroke();
  // posts standing off the wall at the mouth's corners
  for (const u of [-0.7, 0.7]) {
    const base = pr.edge(ps.wall, u, a);
    const top = (() => {
      const v = rot([u * 0.8, -S_ * 0.55], (ps.wall * Math.PI) / 2);
      return pr.P(v[0]!, v[1]!, a);
    })();
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
  }
  noGlow(ctx);
  ctx.restore();
  if (a < 16) {
    const q = pr.edge(ps.wall, 0, (a + b) / 2);
    tagChip(ctx, "PASSAGE", q.x + (w / 2 - q.x) * 0.3, q.y + (h * 0.3 - q.y) * 0.3, "pass", Math.max(11, Math.min(15, q.s / 8)), 1 - fog * 0.4);
  }
}

/** The middle of a passage's mouth on screen. */
function passageMouth(s: any, w: number, h: number, ps: Passage) {
  const pr = projector(s, w, h);
  const g = s.corridor.gates[ps.gate];
  const a = Math.max(pr.zw(pr.t + 0.05), pr.zw(g.at / 60 - 0.06)), b = pr.zw(g.until / 60 + 0.06);
  return pr.edge(ps.wall, 0, (a + b) / 2);
}

/** The ability the Captain carries: a glow at his feet and a HUD pill. */
function drawCarry(ctx: Ctx, w: number, h: number, kind: Kind | null, pop?: { text: string; k: number; color?: string; y?: number } | null) {
  if (kind) {
    const g = ctx.createRadialGradient(w / 2, h * 0.86, 4, w / 2, h * 0.86, 90);
    g.addColorStop(0, kind === "charge" ? "rgba(185,140,255,.55)" : "rgba(61,255,224,.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(w / 2 - 90, h * 0.86 - 90, 180, 180);
    pill(ctx, w / 2, 56, "READY", TAG[kind], { color: COL[kind], ring: COL[kind] });
  }
  if (pop && pop.k > 0 && pop.k < 1) (art as any).pop(ctx, pop.text, w / 2, h * (pop.y ?? 0.62), pop.k, { size: 18, color: pop.color });
}

/**
 * drawCorridor's own sequence (scene, hazards, the Captain, the HUD) with the ability panels laid on the walls before the
 * Captain is drawn, so he runs over them. The scene is drawn at full resolution (the live stage samples the distant
 * rock layer down; nothing else differs).
 */
function drawCorridorNew(ctx: Ctx, s: any, w: number, h: number, panels: Panel[], trail?: Kind | null, passage?: Passage) {
  const c = s.corridor;
  const t = s.tick / 60;
  const haz: any[] = [];
  const lo = Math.max(0, s.cursor - 1);
  c.gates.slice(lo, s.cursor + 4).forEach((gate: any, k: number) => {
    const ps = passage && passage.gate === lo + k ? passage : null;
    for (let wall = 0; wall < 4; wall++) {
      const open = ps ? wall === ps.wall || wall === ps.main : wall === gate.open;
      if (!open) haz.push({ wall, kind: gate.lava && !wall ? "lava" : "spikes", a: gate.at / 60, b: gate.until / 60 });
    }
  });
  const p = { ctx, W: w, H: h };
  const scene = R.scene(p, t, { moves: movesOf(s), haz, play: true, bleed: 0, route: c.gates[s.cursor] });
  drawPanels(ctx, s, w, h, panels, t);
  if (passage) drawPassage(ctx, s, w, h, passage);
  if (trail && s.flipT) {
    // the vault's arc: a teal ribbon from the wall he left, over the gate's spikes
    const k = (WALL_MOVE - s.flipT) / WALL_MOVE;
    ctx.save();
    glow(ctx, COL[trail], 14);
    ctx.strokeStyle = COL[trail];
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    if (passage) {
      // the vault's arc from the crystal he left, curling into the passage's mouth (dashed past where he is now)
      const pc = passageMouth(s, w, h, passage);
      ctx.moveTo(w * 0.42, h * 0.97);
      ctx.quadraticCurveTo(w * 0.1, h * 0.45, pc.x, pc.y);
      ctx.setLineDash([10, 8]);
    } else {
      ctx.moveTo(w / 2 - 70, h * 0.95);
      ctx.quadraticCurveTo(w / 2 - 120, h * 0.55, w / 2 - 10, h * (0.9 - 0.45 * k));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    noGlow(ctx);
    ctx.restore();
  }
  R.hero(p, t, scene, { draw: (cc: Ctx, q: { x: number; y: number }, size: number, rotv: number) => (art as any).captainBackLit(cc, q.x, q.y, size, t * 14, { t, rot: -rotv }) });
  actionPill(ctx, 10, 10, "WALL", "");
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === c.target ? "#f6d77e" : "#626478";
    ctx.fillRect(57 + [0, 9, 0, -9][i]!, 26 + [9, 0, -9, 0][i]!, 6, 6);
  }
  actionPill(ctx, w - 10, 10, "CLEAN", "×" + s.streak, true, true);
}

/** Multiplayer: the rival's route at a glance: their last six crossings as surface chips (crystal, rough rock, stone),
 * a crash shown as a red gap, and the clean run under way. */
function rivalMini(ctx: Ctx, h: number) {
  const seq: (Kind | "stone" | "crash")[] = ["stone", "spring", "brake", "crash", "spring", "stone"];
  rivalCard(ctx, 10, h - 92, 172, 76, "RIVAL · LIVE · GATE 19", (c, x, y) => {
    seq.forEach((k, i) => {
      const cx = x + i * 26;
      c.fillStyle = k === "crash" ? "#FF5A5F" : k === "stone" ? "#5F6A86" : COL[k as Kind];
      c.beginPath();
      if (k === "spring") {
        c.moveTo(cx + 10, y + 1);
        c.lineTo(cx + 19, y + 9);
        c.lineTo(cx + 10, y + 17);
        c.lineTo(cx + 1, y + 9);
      } else c.rect(cx + 1, y + 3, 18, k === "crash" ? 4 : 12);
      c.fill();
    });
    cardText(c, "BOOSTED 6 · CLEAN ×2", x, y + 36, { size: 12, weight: 900 });
  });
}

/* ------------------------------------------------------------------ frames */

let cache: { run: Run; weak: Run; draw: any } | null = null;
async function runs() {
  if (cache) return cache;
  const run = await botRun("flip", { level: "elite" });
  const weak = await botRun("flip", { level: "weak", seedIndex: 1 });
  cache = { run, weak, draw: (await artFor("flip", run.rev)).draw };
  return cache;
}

/** Panels for a run: on the gates after `from`, one ability per gap between gates, on a wall that is not the next open one. */
export function panelsFor(run: Run, from: number, count: number, kinds: Kind[]): Panel[] {
  const gates = run.states[0].corridor.gates as { at: number; until: number; open: number }[];
  const out: Panel[] = [];
  for (let i = 0; i < count; i++) {
    const g = gates[from + i]!, n = gates[from + i + 1]!;
    const kind = kinds[i % kinds.length]!;
    // spring and charge lie on the wall the next gate is open on (on your route); a brake on the wall facing it
    const wall = kind === "brake" ? (n.open + 2) % 4 : n.open;
    out.push({ wall, kind, a: (g.until + 3) / 60, b: (n.at - 8) / 60, tag: i < 3 });
  }
  return out;
}

export async function today(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const paint = (s: any) => (ctx: Ctx, w: number, h: number) => draw(ctx, s, { width: w, height: h });
  const mid = run.states[1400];
  const sig = run.states.find((s: any, i: number) => i > 2000 && s.flipT === WALL_MOVE - 9 && Math.abs(s.side - s.corridor.target) === 2) ?? run.states[2100];
  const win = run.states.at(-1);
  const loss = weak.states.at(-1);
  return [
    phone(NAME, clock(mid.tick), mid.tick / 3600, paint(mid)),
    phone(NAME, clock(sig.tick), sig.tick / 3600, paint(sig)),
    phone(NAME, "0:00", 0, finishArena(paint(win), 1500)),
    phone(NAME, "0:00", 0, finishArena(paint(loss), 1500)),
  ];
}

/** The signature: the first cross-corridor vault after 2000 ticks, and the passage it goes through. */
function sigOf(run: Run) {
  const idx = run.states.findIndex((s: any, i: number) => i > 2000 && s.flipT === WALL_MOVE - 9 && Math.abs(s.side - s.corridor.target) === 2);
  const i = idx < 0 ? 2100 : idx;
  const sigS = run.states[i];
  const gi = sigS.corridor.gates.findIndex((g: any) => g.until >= sigS.tick);
  const g0 = sigS.corridor.gates[gi - 1];
  // the vault crosses the corridor into the gate's second opening (the passage); its plain opening is one wall round
  const passage: Passage = { gate: gi, wall: sigS.corridor.target, main: (sigS.side + 1) % 4 };
  const crystal = (used: boolean): Panel => ({ wall: sigS.side, kind: "spring", a: (g0.until - 40) / 60, b: (sigS.tick - WALL_MOVE + 10) / 60, used, tag: !used });
  return { i, sigS, gi, passage, crystal };
}

/** The loss: a crash, frozen (the weak bot's crash at gate 23; it crashed 29 times in the minute). */
const LOSS_TICK = 1442;

function crashOverlay(ctx: Ctx, w: number, h: number) {
  // a red flash at his feet and a red edge on the stage: the run has stopped here
  const g = ctx.createRadialGradient(w / 2, h * 0.78, 10, w / 2, h * 0.78, w * 0.7);
  g.addColorStop(0, "rgba(255,90,95,.55)");
  g.addColorStop(0.45, "rgba(255,90,95,.12)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(120,10,20,.55)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.strokeStyle = "#FF5A5F";
  ctx.lineWidth = 4;
  glow(ctx, "#FF5A5F", 12);
  for (let k = 0; k < 10; k++) {
    const ang = (k / 10) * Math.PI * 2 + 0.3;
    const r0 = 34 + (k % 3) * 6, r1 = r0 + 26 + (k % 2) * 14;
    ctx.beginPath();
    ctx.moveTo(w / 2 + Math.cos(ang) * r0, h * 0.8 + Math.sin(ang) * r0 * 0.6);
    ctx.lineTo(w / 2 + Math.cos(ang) * r1, h * 0.8 + Math.sin(ang) * r1 * 0.6);
    ctx.stroke();
  }
  noGlow(ctx);
  ctx.restore();
}

export async function newFrames(): Promise<Canvas[]> {
  const { run, weak, draw } = await runs();
  const mid = run.states[1400];
  const nextGate = mid.corridor.gates.findIndex((g: any) => g.at > mid.tick);
  // mid-play: rough rock under him (its ridges and chip as loud as the crystal's), crystal on the route ahead
  const midPanels: Panel[] = [
    { wall: mid.side, kind: "brake", a: mid.tick / 60 - 0.4, b: (mid.corridor.gates[nextGate].at - 10) / 60, tag: true },
    ...panelsFor(run, nextGate, 4, ["spring", "brake", "spring"]),
  ];
  const midF = phone(NAME, clock(mid.tick), mid.tick / 3600, (ctx, w, h) => {
    drawCorridorNew(ctx, mid, w, h, midPanels);
    drawCarry(ctx, w, h, null, null);
    rivalMini(ctx, h);
  });
  const { sigS, gi, passage, crystal } = sigOf(run);
  const sigF = phone(NAME, clock(sigS.tick), sigS.tick / 3600, (ctx, w, h) => {
    drawCorridorNew(ctx, sigS, w, h, [crystal(true), ...panelsFor(run, gi + 1, 3, ["brake", "spring", "brake"])], "spring", passage);
    drawCarry(ctx, w, h, null, { text: "CRYSTAL VAULT", k: 0.35, color: "#3DFFE0" });
  });
  const end = run.states.at(-1);
  const win = phone(NAME, "0:00", 0, (ctx, w, h) => {
    finishArena((c, ww, hh) => draw(c, end, { width: ww, height: hh }), 1500)(ctx, w, h);
    label(ctx, "COURSE CLEAR", w / 2, h * 0.3, { size: 26, color: "#E2C07A" });
    label(ctx, "BOOSTED CROSSINGS 9 · PASSAGES 2", w / 2, h * 0.62, { size: 17, color: "#E2C07A" });
    label(ctx, "61 gates, 55 clean · longest clean run 38", w / 2, h * 0.62 + 26, { size: 14, color: "#D4D6DF" });
  });
  const ls = weak.states[LOSS_TICK];
  const lossGate = ls.cursor + 1;
  const lossPanels: Panel[] = [{ wall: (ls.side + 1) % 4, kind: "brake", a: ls.tick / 60 - 0.9, b: ls.tick / 60 + 0.2, tag: true }];
  const loss = phone(NAME, clock(ls.tick), ls.tick / 3600, (ctx, w, h) => {
    drawCorridorNew(ctx, ls, w, h, lossPanels);
    crashOverlay(ctx, w, h);
    label(ctx, `CRASH · SPIKES AT GATE ${lossGate}`, w / 2, h * 0.5, { size: 19, color: "#FFFFFF" });
    label(ctx, "rolled past the rough rock, no time to read", w / 2, h * 0.5 + 26, { size: 14, color: "#FFD6D7" });
    label(ctx, "29 crashes · clean run broken each time", w / 2, h * 0.5 + 48, { size: 13, color: "#D4D6DF" });
  });
  return [midF, sigF, win, loss];
}

/** Round 2 (Joe, 18 Dec): an optional passage taken with a crystal vault, in three beats. */
export async function extraRows(): Promise<ExtraRow[]> {
  const { run } = await runs();
  const { i, sigS, gi, passage, crystal } = sigOf(run);
  const before = run.states[i - 40];
  const gate = sigS.corridor.gates[gi];
  const afterIdx = run.states.findIndex((s: any, k: number) => k > i && s.tick > gate.until + 6 && !s.flipT);
  const after = run.states[afterIdx < 0 ? i + 60 : afterIdx];
  const ahead = panelsFor(run, gi + 1, 3, ["brake", "spring", "brake"]);
  const f1 = phone(NAME, clock(before.tick), before.tick / 3600, (ctx, w, h) => {
    drawCorridorNew(ctx, before, w, h, [crystal(false), ...ahead], null, passage);
    drawCarry(ctx, w, h, "spring", null);
  });
  const f2 = phone(NAME, clock(sigS.tick), sigS.tick / 3600, (ctx, w, h) => {
    drawCorridorNew(ctx, sigS, w, h, [crystal(true), ...ahead], "spring", passage);
    drawCarry(ctx, w, h, null, { text: "CRYSTAL VAULT", k: 0.35, color: "#3DFFE0" });
  });
  const f3 = phone(NAME, clock(after.tick), after.tick / 3600, (ctx, w, h) => {
    drawCorridorNew(ctx, after, w, h, ahead, null, passage);
    drawCarry(ctx, w, h, null, { text: "PASSAGE +1", k: 0.4, color: PASS, y: 0.5 });
  });
  return [
    {
      name: "PASSAGE",
      note: "an optional second\nopening, framed in\ngold, reached only\nby a crystal vault",
      cols: ["Read ahead: crystal, passage", "The vault", "Through the passage"],
      frames: [f1, f2, f3],
    },
  ];
}

export async function clip(fps = 15): Promise<Canvas[]> {
  const { run, draw } = await runs();
  const frames: Canvas[] = [];
  const startTick = 1700;
  const g0 = run.states[startTick].corridor.gates.findIndex((g: any) => g.at > startTick);
  const panels = panelsFor(run, g0 - 1, 9, ["brake", "spring", "brake"]);
  const { passage } = sigOf(run);
  for (let f = 0; f < 8 * fps; f++) {
    const s = run.states[startTick + f * (60 / fps)];
    // the Captain carries an ability from the end of a spring / charge panel until his next move lands
    const on = panels.find((p) => p.kind !== "brake" && s.tick / 60 >= p.a && s.tick / 60 <= p.b + 0.5 && p.wall === s.side);
    const pop = s.flipT && on ? { text: on.kind === "spring" ? "CRYSTAL VAULT" : "ROUGH GRIP", k: (WALL_MOVE - s.flipT) / WALL_MOVE, color: COL[on.kind] } : null;
    frames.push(phone(NAME, clock(s.tick), s.tick / 3600, (ctx, w, h) => {
      drawCorridorNew(ctx, s, w, h, panels, pop && on?.kind === "spring" ? "spring" : null, passage);
      drawCarry(ctx, w, h, on && !s.flipT ? on.kind : null, pop);
    }, 1));
  }
  return frames;
}
