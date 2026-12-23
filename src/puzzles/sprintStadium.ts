/**
 * Hundred Metres' stadium (Dec 2026, the second half; display only): the signed gallery's scene
 * (docs/mockups/hundredmetres-gallery/source/scene.js, the latest round) ported to the live stage. A floodlit night stadium
 * on the broadcast camera, side on: the sky, a crowd drawn seat by seat in three tiers, two floodlight towers with their
 * bloom, LED boards, eight lanes of tartan with hurdles in every lane and the runner's lane lit, Captain Joulz drawn by the
 * real renderer (hero.renderer.ts). It fills the stage's box from its top down to the bottom, full width; the pads sit
 * on the near apron.
 *
 * The scene only observes the race (the replay's distance, hurdles, air, stumbles and finish): nothing here feeds the
 * replay or the grade. Every random-looking detail (stars, seats, grain, flashes) comes from fixed seeds, so a frame is
 * the same on every device.
 */
import { drawHero, heroPose, heroRunPose, heroVictoryPose } from "@/lib/arcade/hero.renderer";

/** The stage's layout at a box size (the gallery's constants, with the frame's header outside the box: TOP 0). */
export interface SprintLayout {
  W: number;
  H: number;
  /** The pads' strip at the bottom of the box (they sit on the near apron). */
  PADS: number;
  /** The world's bottom edge above the pads. */
  WB: number;
  /** Pixels per metre on the broadcast camera. */
  PXM: number;
  RUNNER_X: number;
  /** The eight lanes, far to near: each lane's top and height. */
  lanes: { y: number; h: number }[];
  /** The Captain's height. */
  CAPT_H: number;
  /** The video board high in the stand. */
  board: { x: number; y: number; w: number; h: number };
}

/** The camera's three-quarter slant: a line across the track runs this far right per pixel up it. */
const SLANT = 0.62;
/** The runner's lane (lane 6). */
export const SPRINT_MY_LANE = 5;
const TOP = 0;

export function sprintLayout(w: number, h: number): SprintLayout {
  const W = Math.max(1, w);
  const H = Math.max(1, h);
  // The gallery's pads are 150 px on the tall phone and 118 on the short one (its world 792 and 615 px tall).
  const PADS = H >= 680 ? 150 : 118;
  const WB = H - PADS;
  const top = TOP + Math.round((WB - TOP) * 0.52);
  const total = WB - 18 - top;
  const weights = Array.from({ length: 8 }, (_, i) => 1 + i * 0.16);
  const sum = weights.reduce((a, b) => a + b, 0);
  let y = top;
  const lanes = weights.map((k) => {
    const lh = (total * k) / sum;
    const l = { y, h: lh };
    y += lh;
    return l;
  });
  const bw = Math.round(W * 0.56);
  return {
    W,
    H,
    PADS,
    WB,
    PXM: W / 15,
    RUNNER_X: Math.round(W * 0.34),
    lanes,
    CAPT_H: Math.round(W * 0.135),
    board: { x: Math.round(W * 0.42), y: TOP + Math.round((WB - TOP) * 0.1), w: bw, h: Math.round(bw * 0.5) },
  };
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** The colours of the reveal's key, the trail and the 10 m bars: one each. */
export const SPRINT_RUN_COLOURS = { rhythm: "#3DDC84", off: "#8F9BBF", stumble: "#FF3B5C", dip: "#F2C75C" } as const;

export interface StadiumScene {
  /** The runner's distance, metres (past 100 after the line as he runs on). */
  pos: number;
  blur?: boolean;
  flash?: boolean;
  cheer?: boolean;
  /** Metres past which the track is dimmed (the buzzer). */
  dimFrom?: number | null;
  /** [fromMm, toMm, 1 in rhythm / 0 off the beat] on the runner's lane (the buzzer). */
  trail?: readonly (readonly [number, number, number])[] | null;
  /** The hurdles' places (metres) and their states (true cleared, false knocked, null ahead). */
  hurdles: readonly number[];
  states: readonly (boolean | null)[];
  /** The next take-off window [from, to] in metres. */
  strip?: readonly [number, number] | null;
  /** The finish line and tape: "whole" before the line, "broken" after. */
  tape?: "whole" | "broken" | null;
  /** The video board's frame (its picture is drawn by drawPhotoFinish, its text by the DOM). */
  board?: boolean;
}

/** The whole stadium for a camera centred so the runner (at `o.pos` metres) sits at RUNNER_X. */
export function drawStadium(ctx: CanvasRenderingContext2D, L: SprintLayout, o: StadiumScene): void {
  const { W, H, WB, PXM, RUNNER_X, lanes } = L;
  const camX = o.pos - RUNNER_X / PXM;
  const R = rng(1234);
  const sky = ctx.createLinearGradient(0, TOP, 0, lanes[0]!.y);
  sky.addColorStop(0, "#03040E");
  sky.addColorStop(0.45, "#0B1030");
  sky.addColorStop(1, "#2A1A48");
  ctx.fillStyle = sky;
  ctx.fillRect(0, TOP, W, lanes[0]!.y - TOP);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.15 + R() * 0.5})`;
    ctx.fillRect(R() * W, TOP + R() * (WB - TOP) * 0.18, 1, 1);
  }
  // The stands: three tiers rising to a roof, parallax at a third of the track's speed.
  const standTop = TOP + (WB - TOP) * 0.16;
  const standBot = lanes[0]!.y - (WB - TOP) * 0.07;
  const par = (camX * PXM) / 3;
  ctx.fillStyle = "#0A0C1C";
  ctx.beginPath();
  ctx.moveTo(0, standTop + 10);
  ctx.lineTo(W, standTop - 6);
  ctx.lineTo(W, standBot);
  ctx.lineTo(0, standBot);
  ctx.fill();
  ctx.fillStyle = "#151935";
  ctx.beginPath();
  ctx.moveTo(0, standTop + 4);
  ctx.lineTo(W, standTop - 12);
  ctx.lineTo(W, standTop - 4);
  ctx.lineTo(0, standTop + 12);
  ctx.fill();
  const tiers = 3;
  const tierH = (standBot - standTop - 14) / tiers;
  const CR = rng(77);
  const shirts = ["#E8453C", "#F2C75C", "#3D8BFF", "#FFFFFF", "#2ECC71", "#FF7FA8", "#1F2A4D", "#FF8A3D", "#8E80FF", "#C9D2E8"];
  for (let t = 0; t < tiers; t++) {
    const y0 = standTop + 14 + t * tierH;
    const rows = Math.max(3, Math.floor(tierH / 7));
    for (let r = 0; r < rows - 1; r++) {
      const y = y0 + r * (tierH / rows) + 2;
      const sz = 3 + t * 0.9;
      const light = 0.22 + 0.4 * ((t + r / rows) / tiers);
      for (let x = -((par * (1 + t * 0.15)) % (sz + 2)) - 4; x < W + 4; x += sz + 1.5) {
        const k = CR();
        if (k < 0.06) continue;
        ctx.globalAlpha = light * (0.7 + CR() * 0.3);
        ctx.fillStyle = shirts[Math.floor(CR() * shirts.length)]!;
        const bob = o.cheer && CR() < 0.4 ? -2 : 0;
        ctx.fillRect(x, y + bob + sz * 0.5, sz, sz * 0.9);
        ctx.fillStyle = CR() < 0.5 ? "#E7B48F" : CR() < 0.5 ? "#8A5A3C" : "#C68E6A";
        ctx.fillRect(x + sz * 0.15, y + bob, sz * 0.7, sz * 0.6);
        if (o.cheer && CR() < 0.12) ctx.fillRect(x + sz * 0.2, y - sz * 0.9, 1.2, sz * 0.9);
        if (CR() < 0.012) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#DDF4FF";
          ctx.fillRect(x, y - 1, 2, 3);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(4,5,14,0.85)";
    ctx.fillRect(0, y0 + tierH - 4, W, 3);
  }
  ctx.globalAlpha = 1;
  const wash = ctx.createLinearGradient(0, standTop, 0, standBot);
  wash.addColorStop(0, "rgba(10,12,30,0.55)");
  wash.addColorStop(1, "rgba(255,200,140,0.10)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, standTop, W, standBot - standTop);
  if (o.blur) {
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = shirts[i % shirts.length]!;
      ctx.fillRect(R() * W, standTop + 10 + R() * (standBot - standTop - 20), 30 + R() * 60, 1.5);
    }
    ctx.globalAlpha = 1;
  }
  if (o.flash) {
    for (let i = 0; i < 18; i++) {
      const x = R() * W;
      const y = standTop + 20 + R() * (standBot - standTop - 30);
      const r = 6 + R() * 10;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(0.3, "rgba(220,240,255,0.5)");
      g.addColorStop(1, "rgba(220,240,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // Floodlight towers: two banks of lamps with their bloom, the light falling across the stands and track.
  for (const fx of [W * 0.12, W * 0.86]) {
    const fy = TOP + (WB - TOP) * 0.06;
    ctx.fillStyle = "#1B2040";
    ctx.fillRect(fx - 1.5, fy, 3, standTop - fy + 30);
    const bloom = ctx.createRadialGradient(fx, fy, 0, fx, fy, W * 0.42);
    bloom.addColorStop(0, "rgba(255,250,225,0.85)");
    bloom.addColorStop(0.12, "rgba(255,240,200,0.30)");
    bloom.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(fx - W * 0.42, fy - W * 0.42, W * 0.84, W * 0.84);
    const beam = ctx.createLinearGradient(fx, fy, fx, lanes[0]!.y);
    beam.addColorStop(0, "rgba(255,244,210,0.16)");
    beam.addColorStop(1, "rgba(255,244,210,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(fx - 18, fy);
    ctx.lineTo(fx + 18, fy);
    ctx.lineTo(W / 2 + (fx - W / 2) * 0.2 + 120, lanes[0]!.y);
    ctx.lineTo(W / 2 + (fx - W / 2) * 0.2 - 120, lanes[0]!.y);
    ctx.fill();
    ctx.fillStyle = "#2a2f52";
    ctx.fillRect(fx - 20, fy - 7, 40, 14);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = "#FFFBEA";
        ctx.fillRect(fx - 17 + i * 9, fy - 5 + j * 6, 7, 4);
      }
  }
  if (o.board) {
    const b = L.board;
    ctx.fillStyle = "#05060C";
    ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
    ctx.fillStyle = "#2a2f52";
    ctx.fillRect(b.x - 4, b.y + b.h + 4, 4, standBot - b.y - b.h);
    ctx.fillRect(b.x + b.w, b.y + b.h + 4, 4, standBot - b.y - b.h);
  }
  // LED advertising boards along the track's edge (parallax with the track).
  const adY = standBot;
  const adH = lanes[0]!.y - standBot - 4;
  ctx.fillStyle = "#05060C";
  ctx.fillRect(0, adY, W, adH + 4);
  const boardW = 7 * PXM;
  for (let bx = -((((camX * PXM) % boardW) + boardW) % boardW) - boardW; bx < W + boardW; bx += boardW) {
    const k = Math.round((bx + camX * PXM) / boardW);
    const g = ctx.createLinearGradient(0, adY, 0, adY + adH);
    const hue = ["#FF8A3D", "#F2C75C", "#22E4FF"][((k % 3) + 3) % 3]!;
    g.addColorStop(0, hue);
    g.addColorStop(1, "#7A2E10");
    const odd = ((k % 2) + 2) % 2 === 1;
    ctx.fillStyle = odd ? "#111735" : g;
    ctx.fillRect(bx + 1, adY + 1, boardW - 2, adH - 2);
    ctx.fillStyle = odd ? "#F2C75C" : "#05060C";
    ctx.font = `900 ${Math.max(10, Math.round(adH * 0.62))}px Archivo, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(odd ? "100 M" : "JOULZ", bx + boardW / 2, adY + adH / 2 + 1);
    ctx.textAlign = "left";
  }
  // The track: tartan with a grain, lanes divided by white lines, the runner's lane lit.
  const tY = lanes[0]!.y;
  const tg = ctx.createLinearGradient(0, tY, 0, H);
  tg.addColorStop(0, "#8E3A22");
  tg.addColorStop(0.5, "#B24A2A");
  tg.addColorStop(1, "#7E3019");
  ctx.fillStyle = tg;
  ctx.fillRect(0, tY, W, H - tY);
  const GR = rng(99);
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = GR() < 0.5 ? "#000" : "#FFD9B0";
    ctx.fillRect(GR() * W, tY + GR() * (H - tY), 1, 1);
  }
  ctx.globalAlpha = 1;
  const my = lanes[SPRINT_MY_LANE]!;
  const pool = ctx.createRadialGradient(RUNNER_X + 30, my.y, 0, RUNNER_X + 30, my.y, W * 0.7);
  pool.addColorStop(0, "rgba(255,236,200,0.20)");
  pool.addColorStop(1, "rgba(255,236,200,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(0, tY, W, H - tY);
  ctx.fillStyle = "rgba(255,220,150,0.10)";
  ctx.fillRect(0, my.y, W, my.h);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  const last = lanes[7]!;
  for (let i = 0; i <= 8; i++) {
    ctx.lineWidth = 1 + i * 0.12;
    const y = Math.round(i < 8 ? lanes[i]!.y : last.y + last.h) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  // Distance lines every 10 m across all lanes; the camera puts the runner's feet (on his lane) at RUNNER_X.
  const footOff = (my.y + my.h * 0.85 - tY) * SLANT;
  const sx = (m: number) => (m - camX) * PXM + footOff;
  const lx = (m: number, y: number) => sx(m) - (y - tY) * SLANT;
  const band = (a: number, b: number, y0: number, y1: number) => {
    ctx.beginPath();
    ctx.moveTo(lx(a, y0), y0);
    ctx.lineTo(lx(b, y0), y0);
    ctx.lineTo(lx(b, y1), y1);
    ctx.lineTo(lx(a, y1), y1);
    ctx.closePath();
  };
  for (let m = 0; m <= 100; m += 10) {
    const x = sx(m);
    if (x < -20 || x > W + 60) continue;
    ctx.strokeStyle = m === 100 ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.35)";
    ctx.lineWidth = m === 100 ? 4 : 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const l = lanes[i]!;
      const lean = (l.y + l.h - tY) * SLANT;
      ctx.moveTo(x - lean + l.h * SLANT, l.y);
      ctx.lineTo(x - lean, l.y + l.h);
    }
    ctx.stroke();
  }
  // The rhythm trail on the runner's lane (the buzzer; green in rhythm, grey off the beat, as the reveal's key).
  if (o.trail)
    for (const [a, b, good] of o.trail) {
      ctx.fillStyle = good ? "rgba(61,220,132,0.75)" : "rgba(143,155,191,0.5)";
      band(a / 1000, b / 1000, my.y + my.h * 0.62, my.y + my.h * 0.84);
      ctx.fill();
    }
  // The take-off window before the next hurdle: a gold strip on the runner's lane.
  if (o.strip) {
    const y0 = my.y + my.h * 0.12;
    const y1 = my.y + my.h * 0.9;
    const ym = (y0 + y1) / 2;
    const g = ctx.createLinearGradient(lx(o.strip[0], ym), 0, lx(o.strip[1], ym), 0);
    g.addColorStop(0, "rgba(242,199,92,0.12)");
    g.addColorStop(0.5, "rgba(255,214,120,0.5)");
    g.addColorStop(1, "rgba(242,199,92,0.12)");
    ctx.fillStyle = g;
    band(o.strip[0], o.strip[1], y0, y1);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,236,170,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx(o.strip[0], y0), y0);
    ctx.lineTo(lx(o.strip[0], y1), y1);
    ctx.moveTo(lx(o.strip[1], y0), y0);
    ctx.lineTo(lx(o.strip[1], y1), y1);
    ctx.stroke();
  }
  if (o.dimFrom != null) {
    ctx.fillStyle = "rgba(4,4,12,0.45)";
    band(o.dimFrom, o.dimFrom + 100, tY, last.y + last.h);
    ctx.fill();
  }
  // Hurdles in every lane (far lanes smaller and dimmer); the runner's knocked ones lie over, red; cleared ones gold.
  for (let hI = 0; hI < o.hurdles.length; hI++) {
    for (let i = 0; i < 8; i++) {
      const mine = i === SPRINT_MY_LANE;
      drawHurdle(ctx, L, sx(o.hurdles[hI]!), lanes[i]!, {
        mine,
        knocked: mine && o.states[hI] === false,
        cleared: mine && o.states[hI] === true,
        alpha: mine ? 1 : 0.62 + i * 0.045,
      });
    }
  }
  // The finish: a tape across the runner's lane between two posts (whole, or broken with its ends flying).
  if (o.tape) {
    const x = sx(100) - (my.y + my.h - tY) * SLANT;
    const ty = my.y - my.h * 1.2;
    ctx.fillStyle = "#E8ECF5";
    ctx.fillRect(x - 1, ty - 4, 3, my.y + my.h - ty + 4);
    ctx.strokeStyle = "#FF3B5C";
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (o.tape === "whole") {
      const nx = x - my.h * SLANT;
      const ny = ty + my.h;
      ctx.fillRect(nx - 1, ny - 4, 3, my.y + my.h + my.h * 0.9 - ny + 4);
      ctx.moveTo(x, ty);
      ctx.lineTo(nx, ny);
    } else {
      ctx.moveTo(x, ty);
      ctx.quadraticCurveTo(x + 26, ty + 18, x + 40, ty + 4);
      ctx.moveTo(x, ty + 2);
      ctx.quadraticCurveTo(x - 30, ty - 16, x - 46, ty - 2);
    }
    ctx.stroke();
    for (let k = 0; k < 6; k++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (k + j) % 2 ? "#fff" : "#111";
        ctx.fillRect(lx(100, WB - 16) - 6 + j * 6 - 4, WB - 16, 6, 6);
      }
  }
  // The near apron (in front of lane 8) the pads sit on: a darker tartan with a white kerb.
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(0, last.y + last.h + 1, W, H);
  ctx.fillStyle = "#E8ECF5";
  ctx.fillRect(0, last.y + last.h + 1, W, 2);
  const v = ctx.createRadialGradient(W / 2, (TOP + WB) / 2, Math.min(W, H) * 0.3, W / 2, (TOP + WB) / 2, H * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = v;
  ctx.fillRect(0, TOP, W, H - TOP);
}

/** One hurdle across a lane, seen side on with the lanes receding (the gallery's `hurdle`). */
function drawHurdle(ctx: CanvasRenderingContext2D, L: SprintLayout, x: number, l: { y: number; h: number }, o: { mine: boolean; knocked: boolean; cleared: boolean; alpha: number }) {
  const tY = L.lanes[0]!.y;
  const leanAt = (y: number) => (y - tY) * SLANT;
  const k = l.h / L.lanes[SPRINT_MY_LANE]!.h;
  const H = L.CAPT_H * 0.56 * k;
  const nearY = l.y + l.h * 0.9;
  const farY = l.y + l.h * 0.12;
  const nx = x - leanAt(nearY);
  const fx = x - leanAt(farY);
  if (Math.max(nx, fx) < -40 || Math.min(nx, fx) > L.W + 40) return;
  const foot = H * 0.42;
  const legW = Math.max(1.6, 3.2 * k);
  const bar = Math.max(3, H * 0.22);
  ctx.save();
  ctx.globalAlpha = o.alpha;
  if (o.knocked) {
    const d = H * 0.85;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.moveTo(fx + 2, farY + 2);
    ctx.lineTo(fx + d + 4, farY + 2);
    ctx.lineTo(nx + d + 4, nearY + 3);
    ctx.lineTo(nx + 2, nearY + 3);
    ctx.fill();
    ctx.strokeStyle = "#B9C2D6";
    ctx.lineWidth = legW;
    ctx.beginPath();
    ctx.moveTo(fx, farY);
    ctx.lineTo(fx + d, farY - bar * 0.4);
    ctx.moveTo(nx, nearY);
    ctx.lineTo(nx + d, nearY - bar * 0.4);
    ctx.stroke();
    ctx.fillStyle = "#FF3B5C";
    ctx.beginPath();
    ctx.moveTo(fx + d, farY - bar * 1.2);
    ctx.lineTo(nx + d, nearY - bar * 1.2);
    ctx.lineTo(nx + d + bar * 0.6, nearY);
    ctx.lineTo(fx + d + bar * 0.6, farY);
    ctx.fill();
    ctx.restore();
    return;
  }
  const sh = H * 0.55;
  const shg = ctx.createLinearGradient(nx, nearY, nx + sh, nearY);
  shg.addColorStop(0, "rgba(20,4,0,0.55)");
  shg.addColorStop(1, "rgba(20,4,0,0.12)");
  ctx.fillStyle = shg;
  ctx.beginPath();
  ctx.moveTo(fx, farY + 1);
  ctx.lineTo(fx + sh, farY + 2 + 2 * k);
  ctx.lineTo(nx + sh, nearY + 2 + 2 * k);
  ctx.lineTo(nx, nearY + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(20,4,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(nx - foot / 2, nearY + 1, foot / 2 + 2, Math.max(1.5, 2.5 * k), 0, 0, Math.PI * 2);
  ctx.ellipse(fx - foot / 2, farY + 1, foot / 2 + 2, Math.max(1, 2 * k), 0, 0, Math.PI * 2);
  ctx.fill();
  const metal = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    ctx.lineCap = "round";
    ctx.strokeStyle = "#3A4258";
    ctx.lineWidth = w + 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = "#C9D1E2";
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = Math.max(0.6, w * 0.35);
    ctx.beginPath();
    ctx.moveTo(x0 - w * 0.2, y0);
    ctx.lineTo(x1 - w * 0.2, y1);
    ctx.stroke();
  };
  metal(fx - foot, farY, nx - foot, nearY, legW * 0.8);
  metal(fx, farY, fx - foot, farY, legW);
  metal(fx, farY, fx, farY - H, legW);
  const fT = farY - H;
  const nT = nearY - H;
  const bandN = 5;
  ctx.save();
  if (o.mine) {
    ctx.shadowColor = o.cleared ? "rgba(255,214,120,0.9)" : "rgba(255,250,230,0.7)";
    ctx.shadowBlur = 8 * k;
  }
  ctx.fillStyle = o.cleared ? "#F2C75C" : "#F4F6FB";
  ctx.beginPath();
  ctx.moveTo(fx - 1, fT - bar);
  ctx.lineTo(nx - 1, nT - bar);
  ctx.lineTo(nx - 1, nT);
  ctx.lineTo(fx - 1, fT);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  for (let b = 1; b < bandN; b += 2) {
    const t0 = b / bandN;
    const t1 = (b + 1) / bandN;
    const ax = fx + (nx - fx) * t0;
    const ay = fT + (nT - fT) * t0;
    const bx = fx + (nx - fx) * t1;
    const by = fT + (nT - fT) * t1;
    ctx.fillStyle = o.cleared ? "#6B4E12" : "#161A26";
    ctx.beginPath();
    ctx.moveTo(ax - 1, ay - bar);
    ctx.lineTo(bx - 1, by - bar);
    ctx.lineTo(bx - 1, by);
    ctx.lineTo(ax - 1, ay);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = Math.max(0.8, 1.4 * k);
  ctx.beginPath();
  ctx.moveTo(fx - 1, fT - bar + 0.5);
  ctx.lineTo(nx - 1, nT - bar + 0.5);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = Math.max(0.8, 1.2 * k);
  ctx.beginPath();
  ctx.moveTo(fx - 1, fT);
  ctx.lineTo(nx - 1, nT);
  ctx.stroke();
  metal(nx, nearY, nx, nT, legW);
  metal(nx, nearY, nx - foot, nearY, legW);
  ctx.restore();
}

export type CaptainKind = "run" | "win" | "ready";

/** Captain Joulz at (x, footY), `h` tall (the gallery's HMCaptain.draw: the real renderer, leaning by `lean` radians). */
export function drawCaptain(ctx: CanvasRenderingContext2D, kind: CaptainKind, x: number, footY: number, h: number, phase = 0, lean = 0, t = 300): void {
  const p = heroPose();
  if (kind === "win") heroVictoryPose(p, x, footY, h, t, true);
  else heroRunPose(p, x, footY, h, kind === "ready" ? 0.5 : phase);
  ctx.save();
  if (lean) {
    ctx.translate(x, footY);
    ctx.rotate(lean);
    ctx.translate(-x, -footY);
  }
  drawHero(ctx, p);
  ctx.restore();
}

export interface RunnerLook {
  kind: CaptainKind;
  phase: number;
  lean: number;
  /** Lift off the lane, px. */
  air: number;
  speedLines: boolean;
  dust: boolean;
  /** The victory pose's clock (ms since it began). */
  t: number;
}

/** The runner on his lane, feet on its lower third (the gallery's `runner`). */
export function drawRunner(ctx: CanvasRenderingContext2D, L: SprintLayout, o: RunnerLook): void {
  const my = L.lanes[SPRINT_MY_LANE]!;
  const { RUNNER_X, CAPT_H } = L;
  const foot = my.y + my.h * 0.85 - o.air;
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.beginPath();
  ctx.ellipse(RUNNER_X + 4, my.y + my.h * 0.86, Math.max(2, CAPT_H * 0.26 * (1 - o.air / 140)), 3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.speedLines) {
    ctx.strokeStyle = "rgba(255,226,150,0.55)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const y = foot - CAPT_H * (0.25 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(RUNNER_X - CAPT_H * 0.45 - i * 5, y);
      ctx.lineTo(RUNNER_X - CAPT_H * 0.95 - i * 9, y);
      ctx.stroke();
    }
  }
  drawCaptain(ctx, o.kind, RUNNER_X, foot, CAPT_H, o.phase, o.lean, o.t);
  if (o.dust) {
    const R = rng(5);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(230,160,120,${0.3 + R() * 0.4})`;
      ctx.beginPath();
      ctx.arc(RUNNER_X + 10 + R() * 30, my.y + my.h * 0.8 - R() * 12, 1.5 + R() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The video board's picture: the photo finish (a slit-camera strip of the runner dipping through the line). */
export function drawPhotoFinish(ctx: CanvasRenderingContext2D, L: SprintLayout): void {
  const b = L.board;
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  ctx.translate(b.x, b.y);
  const g = ctx.createLinearGradient(0, 0, 0, b.h);
  g.addColorStop(0, "#c9c2b8");
  g.addColorStop(1, "#9d8f82");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, b.w, b.h);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let x = 0; x < b.w; x += 3) ctx.fillRect(x, 0, 1, b.h);
  ctx.fillStyle = "#C81E3A";
  ctx.fillRect(b.w * 0.58, 0, 2, b.h);
  ctx.filter = "grayscale(1) contrast(1.15)";
  drawCaptain(ctx, "run", b.w * 0.5, b.h * 0.86, b.h * 0.62, 0.25, 0.5);
  ctx.filter = "none";
  ctx.fillStyle = "#111";
  for (let x = 0; x < b.w; x += 10) ctx.fillRect(x, b.h - 4, 1, x % 50 ? 2 : 4);
  ctx.restore();
}

/** The video board's plain picture behind the scoreboard lines (the buzzer). */
export function drawBoardPlain(ctx: CanvasRenderingContext2D, L: SprintLayout): void {
  const b = L.board;
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  g.addColorStop(0, "#101634");
  g.addColorStop(1, "#06081A");
  ctx.fillStyle = g;
  ctx.fillRect(b.x, b.y, b.w, b.h);
}

/** The reveal's picture of the run (the gallery's YOUR RACE strip): the trail, hurdles, slips, the dip and the Captain. */
export function drawRaceStrip(
  ctx: CanvasRenderingContext2D,
  pw: number,
  ph: number,
  o: { trail: readonly (readonly [number, number, number])[]; hurdles: readonly number[]; states: readonly (boolean | null)[]; slipsMm: readonly number[]; endMm: number; dipAtMm: number | null },
): void {
  const RV = SPRINT_RUN_COLOURS;
  const bg = ctx.createLinearGradient(0, 0, 0, ph);
  bg.addColorStop(0, "#0B1030");
  bg.addColorStop(0.42, "#2A1A48");
  bg.addColorStop(0.42, "#9a3c22");
  bg.addColorStop(1, "#7e3019");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, pw, ph);
  const L0 = 12;
  const R0 = pw - 14;
  const mx = (m: number) => L0 + ((R0 - L0) * m) / 100;
  const ly = ph * 0.62;
  const lh = ph * 0.2;
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(0, ly - 1, pw, 1.5);
  ctx.fillRect(0, ly + lh, pw, 1.5);
  for (const [a, b, good] of o.trail) {
    ctx.fillStyle = good ? RV.rhythm : RV.off;
    ctx.fillRect(mx(a / 1000), ly + lh * 0.3, mx(b / 1000) - mx(a / 1000), lh * 0.4);
  }
  const end = o.endMm / 1000;
  if (end < 100) {
    ctx.fillStyle = "rgba(4,4,12,0.5)";
    ctx.fillRect(mx(end), ly - 2, R0 - mx(end) + 14, lh + 4);
  }
  if (o.dipAtMm !== null) {
    const at = 100 - o.dipAtMm / 1000;
    ctx.fillStyle = RV.dip;
    ctx.fillRect(mx(97), ly + lh * 0.3, mx(100) - mx(97), lh * 0.4);
    ctx.beginPath();
    ctx.moveTo(mx(at), ly + lh + 2);
    ctx.lineTo(mx(at) - 5, ly + lh + 10);
    ctx.lineTo(mx(at) + 5, ly + lh + 10);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(mx(100) - 1, ly - 6, 3, lh + 12);
  o.hurdles.forEach((mm, i) => {
    const st = o.states[i];
    ctx.fillStyle = st === true ? "#E8ECF5" : st === false ? RV.stumble : "rgba(255,255,255,0.35)";
    const m = mm / 1000;
    ctx.fillRect(mx(m) - 1.5, ly - 12, 3, 12);
    ctx.fillRect(mx(m) - 4, ly - 13, 8, 3);
  });
  for (const mm of o.slipsMm) {
    const m = mm / 1000;
    ctx.fillStyle = RV.stumble;
    ctx.beginPath();
    ctx.moveTo(mx(m), ly + lh + 4);
    ctx.lineTo(mx(m) - 4, ly + lh + 11);
    ctx.lineTo(mx(m) + 4, ly + lh + 11);
    ctx.fill();
  }
  const ch = ph * 0.36;
  drawCaptain(ctx, end >= 100 ? "win" : "ready", Math.min(mx(end) - (end >= 100 ? ch * 0.32 : 0), R0 - ch * 0.34), ly + lh * 0.5, ch, 0, 0);
}
