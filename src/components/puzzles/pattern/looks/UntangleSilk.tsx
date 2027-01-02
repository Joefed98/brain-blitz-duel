/**
 * Untangle's board from untangleRev 2 (the December 2026 looks build): polished violet beads on pale silk over a deep
 * purple panel, steel for the pinned ones, crossed threads red with a ringed dot at each knot. One canvas, looped only
 * while a finish runs. It draws the board the shared rules decided and writes nothing.
 */
import { untangleCrossings, untangleCrossPoint, type UntanglePoint } from "@/lib/duel/untangle";
import { utToPx, type UtLayout, type UtScene } from "@/puzzles/untangleScene";
import { between, clamp, easeInOut, easeOut, reducedMotion, swell, useLookCanvas, type LookPainter } from "./useLookCanvas";
import type { LookFinish } from "./useLookFinish";

/** The signed finishes: light runs along every thread (3.9 s); a low light crosses the knots that held (3.6 s). */
export const UNTANGLE_FINISH_MS = { win: 3900, loss: 3600 };
const BEAD = 18.1;
const STEEL = 20;
const TAU = Math.PI * 2;

export interface SilkProps {
  X: UtLayout;
  scene: UtScene;
  finish?: LookFinish | null | undefined;
  /** The bead moved last: the win starts from it. */
  last?: number | undefined;
}
type Ctx = CanvasRenderingContext2D;
type P2 = [number, number];
type Look = "violet" | "mint" | "pale" | "steel" | "steelLit" | "steelPale";

const circle = (g: Ctx, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
};
function glow(g: Ctx, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0.004) return;
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, `rgba(${rgb},${a})`);
  f.addColorStop(0.4, `rgba(${rgb},${a * 0.45})`);
  f.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

const GLASS: Record<"violet" | "mint" | "pale", readonly [string, string, string, string]> = {
  violet: ["#cf95ff", "#b067ee", "#a75fe6", "#3a2050"],
  mint: ["#b4fbe6", "#5fdcbf", "#4cc6aa", "#1d4a48"],
  pale: ["#f4e4ff", "#d3a8fa", "#c394f2", "#5f4a78"],
};
function paintBead(g: Ctx, look: Look): void {
  if (look === "steel" || look === "steelLit" || look === "steelPale") {
    const lit = look !== "steel";
    circle(g, 0, 0, STEEL);
    g.fillStyle = "#0c1220";
    g.fill();
    const ring = g.createLinearGradient(-14, -14, 14, 14);
    for (const [t, c] of look === "steelPale"
      ? ([[0, "#f6f0fb"], [0.3, "#a79db4"], [0.55, "#e9e2f0"], [0.8, "#8c8399"], [1, "#ded6e8"]] as const)
      : lit
      ? ([[0, "#e9fbf6"], [0.3, "#8fb8b2"], [0.55, "#dff5ef"], [0.8, "#7ba39f"], [1, "#d6efe9"]] as const)
      : ([[0, "#eef4f7"], [0.28, "#7c93a1"], [0.52, "#c9d8df"], [0.78, "#4f6675"], [1, "#b9cad3"]] as const))
      ring.addColorStop(t, c);
    circle(g, 0, 0, STEEL - 1.4);
    g.fillStyle = ring;
    g.fill();
    g.lineWidth = 1.1;
    g.strokeStyle = "rgba(20,32,46,.8)";
    circle(g, 0, 0, 13.2);
    g.stroke();
    circle(g, 0, 0, 9.4);
    g.fillStyle = look === "steelPale" ? "#8d7aa3" : lit ? "#4d7f79" : "#15212f";
    g.fill();
    g.strokeStyle = "rgba(235,245,250,.5)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.arc(0, 0, 9.9, 0.4, 2.6);
    g.stroke();
    return;
  }
  const [light, body, deep, edge] = GLASS[look], r = BEAD - 2.1;
  circle(g, 0, 0, BEAD);
  g.fillStyle = "#0b1020";
  g.fill();
  const rim = g.createLinearGradient(-12, -12, 12, 12);
  rim.addColorStop(0, "#f3dcff");
  rim.addColorStop(0.42, "#967eaa");
  rim.addColorStop(0.8, "#c9bccb");
  rim.addColorStop(1, "#a89dae");
  circle(g, 0, 0, BEAD - 1.1);
  g.fillStyle = rim;
  g.fill();
  g.save();
  circle(g, 0, 0, r);
  g.clip();
  // The glass turns away into its own shade, and the metal cup takes over round its lower right.
  const ball = g.createRadialGradient(-9.5, -11, 0, -9.5, -11, 34);
  ball.addColorStop(0, light);
  ball.addColorStop(0.16, body);
  ball.addColorStop(0.47, deep);
  ball.addColorStop(0.69, edge);
  ball.addColorStop(0.76, "#473657");
  ball.addColorStop(0.91, "#907a9c");
  ball.addColorStop(1, "#8d8190");
  g.fillStyle = ball;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
  g.lineCap = "round";
  g.strokeStyle = "rgba(255,255,255,.66)";
  g.lineWidth = 2.3;
  g.beginPath();
  g.arc(0, 0, r - 2, -1.2, -0.25);
  g.stroke();
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(0, 0, r - 1.2, 1.25, 1.75);
  g.stroke();
  glow(g, -7, -7.6, 9.5, "255,255,255", 0.75);
  glow(g, -7, -7.6, 4.6, "255,255,255", 1);
}

const INKS = {
  clear: ["#cbb2f0", "#f0e7ff"],
  crossed: ["#ff4b5e", "#ff929a"],
  lit: ["#58efc2", "#c4ffec"],
  bright: ["#cdb4fb", "#f4ecff"],
} as const;

class SilkPainter implements LookPainter<SilkProps> {
  props!: SilkProps;
  private ratio = 1;
  private beads = new Map<Look, HTMLCanvasElement>();
  private bed = document.createElement("canvas");
  private bedKey = "";
  private seen: { scene: UtScene | null; crossed: Set<number>; knots: P2[]; px: P2[] } = { scene: null, crossed: new Set(), knots: [], px: [] };
  constructor(private canvas: HTMLCanvasElement) {}

  size(w: number, h: number, ratio: number): boolean {
    const cw = Math.round(w * ratio), ch = Math.round(h * ratio);
    if (this.canvas.width === cw && this.canvas.height === ch && this.ratio === ratio) return false;
    this.canvas.width = cw;
    this.canvas.height = ch;
    this.ratio = ratio;
    this.beads.clear();
    this.contacts.clear();
    this.bedKey = "";
    return true;
  }
  busy(now: number): boolean {
    const f = this.props.finish;
    return Boolean(f && f.progress(now) < 1);
  }

  private contacts = new Map<boolean, HTMLCanvasElement>();
  private contact(held: boolean): HTMLCanvasElement {
    const old = this.contacts.get(held);
    if (old) return old;
    const tile = document.createElement("canvas");
    tile.width = tile.height = Math.ceil(56 * this.ratio);
    const g = tile.getContext("2d");
    if (g) {
      g.scale(tile.width / 56, tile.width / 56);
      if (held) glow(g, 28, 28, 28, "4,1,12", 0.68);
      else glow(g, 28, 28, BEAD * 1.35, "4,2,12", 0.8);
      this.contacts.set(held, tile);
    }
    return tile;
  }

  private bead(look: Look): HTMLCanvasElement {
    let c = this.beads.get(look);
    if (c) return c;
    c = document.createElement("canvas");
    c.width = c.height = Math.ceil(44 * this.ratio);
    const g = c.getContext("2d");
    if (g) {
      g.setTransform(this.ratio, 0, 0, this.ratio, c.width / 2, c.height / 2);
      paintBead(g, look);
    }
    this.beads.set(look, c);
    return c;
  }

  private paintBed(g: Ctx, bw: number, bh: number): void {
    const key = `${bw},${bh},${this.ratio}`;
    if (this.bedKey !== key) {
      this.bedKey = key;
      this.bed.width = Math.round(bw * this.ratio);
      this.bed.height = Math.round(bh * this.ratio);
      const b = this.bed.getContext("2d");
      if (!b) return;
      b.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
      b.beginPath();
      b.roundRect(1, 1, bw - 2, bh - 2, 19);
      const base = b.createLinearGradient(0, 0, bw * 0.5, bh);
      base.addColorStop(0, "#2f1c46");
      base.addColorStop(0.55, "#1d1032");
      base.addColorStop(1, "#130925");
      b.fillStyle = base;
      b.fill();
      b.save();
      b.clip();
      b.translate(bw * 0.27, bh * 0.2);
      b.scale(bw * 0.72, bh * 0.52);
      const light = b.createRadialGradient(0, 0, 0, 0, 0, 1);
      light.addColorStop(0, "rgba(96,64,126,.78)");
      light.addColorStop(0.5, "rgba(72,46,102,.42)");
      light.addColorStop(1, "rgba(40,22,64,0)");
      b.fillStyle = light;
      b.fillRect(-4, -4, 8, 8);
      b.restore();
      const rim = b.createLinearGradient(0, 0, bw, bh * 0.2);
      rim.addColorStop(0, "rgba(196,184,206,.95)");
      rim.addColorStop(0.45, "rgba(120,106,134,.7)");
      rim.addColorStop(1, "rgba(58,44,74,.75)");
      b.lineWidth = 1.4;
      b.strokeStyle = rim;
      b.stroke();
      // The panel's own thickness under it: lit from the left corner, falling into the dark.
      const foot = b.createLinearGradient(0, 0, bw * 0.62, 0);
      foot.addColorStop(0, "rgba(176,172,176,.95)");
      foot.addColorStop(0.35, "rgba(122,118,128,.9)");
      foot.addColorStop(1, "rgba(6,3,14,.95)");
      b.beginPath();
      b.roundRect(0.4, 0.4, bw - 0.8, bh - 0.8, 19);
      b.roundRect(0.4, -4, bw - 0.8, bh + 0.8, 20);
      b.save();
      b.clip("evenodd");
      b.fillStyle = foot;
      b.fillRect(0, bh * 0.5, bw, bh * 0.5);
      b.restore();
    }
    g.drawImage(this.bed, 0, 0, bw, bh);
  }

  private read(): typeof this.seen {
    const { scene, X } = this.props;
    if (this.seen.scene === scene) return this.seen;
    const px = scene.dots.map((q) => utToPx(X, q)), pairs = untangleCrossings(scene.dots, scene.edges);
    const knots = pairs.map(([i, j]) => {
      const [a, b] = scene.edges[i]!, [c, d] = scene.edges[j]!;
      const q = (k: number | undefined) => scene.dots[k!] as unknown as UntanglePoint;
      return utToPx(X, untangleCrossPoint(q(a), q(b), q(c), q(d)));
    });
    return (this.seen = { scene, px, knots, crossed: new Set(pairs.flat()) });
  }

  paint(now: number): void {
    const g = this.canvas.getContext("2d");
    if (!g) return;
    const { X, scene, finish, last } = this.props, { bw, bh } = X, { px, knots, crossed } = this.read();
    const kind = finish?.kind ?? null, ms = finish ? finish.progress(now) * UNTANGLE_FINISH_MS[finish.kind] : 0, still = reducedMotion();
    const win = kind === "win", loss = kind === "loss";
    // How far the finish's light has come, and how much of it stays.
    const turn = win ? easeOut(ms / 420) : loss ? easeOut(ms / 700) : 0;
    const light = win ? swell(ms, 0, 900, 2900, 0.42) : loss ? swell(ms, 0, 900, 2900, 0.42) : 0;
    const cast = win ? easeInOut(between(ms, 250, 1500)) : loss ? easeInOut(between(ms, 150, 1700)) : 0;
    g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    g.clearRect(0, 0, bw, bh);
    this.paintBed(g, bw, bh);
    g.save();
    g.beginPath();
    g.roundRect(1.5, 1.5, bw - 3, bh - 3, 18);
    g.clip();
    if (light > 0) this.paintBeam(g, bw, bh, light, win);

    // A thread's middle leaves its line while the last bead pulls it taut.
    const home = last ?? -1;
    const bend = (i: number, a: number, b: number): P2 => {
      if (!win || still || ms > 1100 || (a !== home && b !== home)) return [0, 0];
      const p = px[a]!, q = px[b]!, len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = Math.sin(ms / 34 + i) * 9 * (1 - ms / 1100) ** 2;
      return [(-(q[1] - p[1]) / len) * d, ((q[0] - p[0]) / len) * d];
    };
    const run = (i: number, dx = 0, dy = 0) => {
      const [a, b] = scene.edges[i] as unknown as P2, p = px[a]!, q = px[b]!, [bx, by] = bend(i, a, b);
      g.beginPath();
      g.moveTo(p[0] + dx, p[1] + dy);
      if (bx || by) g.quadraticCurveTo((p[0] + q[0]) / 2 + bx * 2 + dx, (p[1] + q[1]) / 2 + by * 2 + dy, q[0] + dx, q[1] + dy);
      else g.lineTo(q[0] + dx, q[1] + dy);
    };
    g.lineCap = "round";
    // Shadows on the panel; the finish's low light draws them out.
    if (cast > 0) {
      const sx = 8 * cast, sy = 22 * cast;
      for (const [w, a] of [[9, 0.1], [5.5, 0.14]] as const) {
        g.strokeStyle = `rgba(6,2,16,${a * cast})`;
        g.lineWidth = w;
        scene.edges.forEach((_, i) => (run(i, sx, sy), g.stroke()));
      }
      for (const p of px) glow(g, p[0] + sx, p[1] + sy, BEAD * 1.45, "6,2,16", 0.7 * cast);
    }
    const lifted = scene.drag?.k ?? -1;
    scene.edges.forEach(([a, b], i) => {
      const up = a === lifted || b === lifted;
      run(i, 1.1, up ? 5 : 2);
      g.strokeStyle = `rgba(8,3,18,${up ? 0.4 : 0.68})`;
      g.lineWidth = 4.4;
      g.stroke();
    });
    // The reveal: the drags to par, from where each bead started.
    for (const m of scene.marks ?? []) this.paintMark(g, utToPx(X, m.from), utToPx(X, m.to), m.n);
    const thread = (i: number) => {
      const red = crossed.has(i), [body, core] = win && turn > 0.5 ? INKS.lit : red ? INKS.crossed : loss ? INKS.bright : INKS.clear;
      if (win && light > 0) {
        run(i);
        for (const [w, a] of [[15, 0.09], [10, 0.13], [6.5, 0.2]] as const) {
          g.strokeStyle = `rgba(74,240,190,${a * light})`;
          g.lineWidth = w;
          g.stroke();
        }
      }
      run(i);
      g.strokeStyle = body;
      g.lineWidth = red ? 3.1 : 3.3;
      g.stroke();
      g.strokeStyle = core;
      g.lineWidth = 1.2;
      g.stroke();
    };
    // Crossed threads lie over the clear ones.
    scene.edges.forEach((_, i) => !crossed.has(i) && thread(i));
    scene.edges.forEach((_, i) => crossed.has(i) && thread(i));
    if (win && !still) this.paintRunners(g, ms, home);
    const busy = knots.length > 14;
    for (const [x, y] of knots) {
      if (loss) {
        const out = easeOut(ms / 900), back = easeInOut(between(ms, 900, 2300)), r = 7 + 17 * out - 12 * back;
        g.strokeStyle = `rgba(236,196,255,${(busy ? 0.3 : 0.75) * turn})`;
        g.lineWidth = 1.6;
        circle(g, x, y, Math.max(7, busy ? r * 0.75 : r));
        g.stroke();
      }
      circle(g, x, y, 6.3);
      g.fillStyle = "#1c0c20";
      g.fill();
      g.strokeStyle = "#ff5566";
      g.lineWidth = 1.7;
      g.stroke();
      circle(g, x, y, 2);
      g.fillStyle = "#fff";
      g.fill();
    }
    if (win) this.paintTaut(g, ms, px[home], still);
    scene.dots.forEach((_, k) => k !== lifted && this.paintBeadAt(g, k, px[k]!, { win, loss, turn, light }));
    if (lifted >= 0) {
      const [x, y] = px[lifted]!, held = scene.delta !== null && scene.delta !== undefined;

      this.paintBeadAt(g, lifted, [x, y], { win, loss, turn, light, held });
      g.strokeStyle = "rgba(255,255,255,.72)";
      g.lineWidth = 1.5;
      circle(g, x, y, 24);
      g.stroke();
    }
    g.restore();
  }

  private paintBeadAt(g: Ctx, k: number, [x0, y]: P2, f: { win: boolean; loss: boolean; turn: number; light: number; held?: boolean }): void {
    const { scene } = this.props, pin = scene.pins.includes(k), s = 44;
    const x = x0 + (scene.shake?.k === k ? Math.sin(scene.shake.t * Math.PI * 5) * 2 * (1 - scene.shake.t) ** 2 : 0);
    // The contact shadow leaves the silk as the bead lifts.
    g.drawImage(this.contact(!!f.held), x + (f.held ? 4 : 2) - 28, y + (f.held ? 13 : 5) - 28, 56, 56);
    const draw = (look: Look, a: number) => {
      if (a <= 0) return;
      g.globalAlpha = a;
      g.drawImage(this.bead(look), x - s / 2, y - s / 2, s, s);
      g.globalAlpha = 1;
    };
    if (f.light > 0) glow(g, x, y, 40, f.win ? "100,255,212" : "226,186,255", (f.win ? 0.42 : 0.5) * f.light);
    draw(pin ? "steel" : "violet", 1);
    if (f.win) draw(pin ? "steelLit" : "mint", f.turn);
    if (f.loss) draw(pin ? "steelPale" : "pale", f.turn * 0.85);
  }

  /** The low light across the panel: green sweeping over a win, violet from the left on a loss. */
  private paintBeam(g: Ctx, bw: number, bh: number, a: number, win: boolean): void {
    const f = g.createLinearGradient(0, bh * 0.42, bw, bh * 0.42 + bw * 0.286), rgb = win ? "76,182,146" : "170,122,226";
    if (win) {
      f.addColorStop(0, `rgba(${rgb},${0.4 * a})`);
      f.addColorStop(0.3, `rgba(${rgb},${0.6 * a})`);
      f.addColorStop(0.62, `rgba(${rgb},${0.42 * a})`);
      f.addColorStop(0.9, `rgba(${rgb},0)`);
    } else {
      f.addColorStop(0, `rgba(${rgb},${0.68 * a})`);
      f.addColorStop(0.32, `rgba(${rgb},${0.42 * a})`);
      f.addColorStop(0.75, `rgba(${rgb},0)`);
    }
    g.fillStyle = f;
    g.fillRect(0, 0, bw, bh);
  }

  /** One light along every thread, setting out from the last bead's side. */
  private paintRunners(g: Ctx, ms: number, home: number): void {
    const u = between(ms, 250, 2600), t = u * 0.33 + easeInOut(u) * 0.67;
    if (t <= 0 || t >= 1) return;
    const { px } = this.seen, a = Math.min(1, t * 8, (1 - t) * 8), from = px[home];
    const far = (p: P2) => (from ? Math.hypot(p[0] - from[0], p[1] - from[1]) : p[1]);
    g.save();
    g.globalCompositeOperation = "screen";
    for (const [i, j] of this.props.scene.edges) {
      let p = px[i!]!, q = px[j!]!;
      if (far(q) < far(p)) [p, q] = [q, p];
      glow(g, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 30, "98,240,190", 0.78 * a);
    }
    g.restore();
  }

  /** The last bead's rings and glint as its threads pull straight. */
  private paintTaut(g: Ctx, ms: number, at: P2 | undefined, still: boolean): void {
    if (!at || still) return;
    glow(g, at[0], at[1], 74, "110,255,208", 0.5 * swell(ms, 0, 350, 2400));
    for (const lag of [0, 260]) {
      const t = clamp((ms - lag) / 1700);
      if (t <= 0 || t >= 1) continue;
      g.strokeStyle = `rgba(130,255,214,${0.75 * (1 - t)})`;
      g.lineWidth = 1.7;
      circle(g, at[0], at[1], 22 + 54 * easeOut(t));
      g.stroke();
    }
  }

  private paintMark(g: Ctx, a: P2, b: P2, n: number): void {
    g.strokeStyle = "rgba(240,230,255,.6)";
    g.lineWidth = 1.8;
    g.setLineDash([2, 5]);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    g.setLineDash([]);
    circle(g, a[0], a[1], 12);
    g.fillStyle = "rgba(14,7,28,.85)";
    g.fill();
    g.strokeStyle = "rgba(230,215,255,.75)";
    g.lineWidth = 1.4;
    g.stroke();
    g.fillStyle = "#fff";
    g.font = `800 13px ${getComputedStyle(document.documentElement).getPropertyValue("--jz-font").trim() || "sans-serif"}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), a[0], a[1] + 0.5);
  }
}

export function SilkCanvas(props: SilkProps) {
  const { X, scene, finish, last } = props;
  const ref = useLookCanvas<SilkProps>((canvas) => new SilkPainter(canvas), props, [X, scene, finish, last]);
  return <canvas ref={ref} className="ut-canvas" style={{ width: X.bw, height: X.bh, borderRadius: 19 }} aria-hidden="true" />;
}
