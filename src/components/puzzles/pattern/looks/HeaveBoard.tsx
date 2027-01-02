/**
 * Heave's warehouse from pushRev 5 (the December 2026 looks build): one canvas of brick, floor, wired plates, shutters,
 * crates and the worker. It draws the state the shared push rules decided and writes nothing; the loop runs only while a
 * piece slides, a shutter rolls or the round's finish plays.
 */
import { gateOpen, type PushGate } from "@/lib/duel/push";
import type { SlideDir } from "@/lib/duel/types";
import { squareBoard } from "@/lib/gameFrame/placement";
import * as art from "./heaveArt";
import { between, clamp, easeInOut, easeOut, reducedMotion, swell, useLookCanvas, type LookPainter } from "./useLookCanvas";
import type { LookFinish } from "./useLookFinish";

export interface HeaveBoardProps {
  walls: readonly number[];
  targets: readonly number[];
  crates: readonly number[];
  pusher: number;
  cols: number;
  gates: readonly PushGate[];
  goldCrate: number;
  facing?: SlideDir | undefined;
  /** Cells keep their width as their height (Easy, and every picture outside play). */
  square?: boolean | undefined;
  /** What a refused push would have shut a shutter on. */
  held?: "worker" | number | null | undefined;
  /** Crates that can never reach a mark. */
  stuck?: readonly number[] | undefined;
  finish?: LookFinish | null | undefined;
  /** The reveal: crates not home and marks left empty. */
  missed?: { crates: readonly number[]; marks: readonly number[] } | undefined;
  /** Bare: only the room, no wall beyond it (the reveal, the intro). */
  bare?: boolean | undefined;
  /** pushRev 6: the squares of the last tapped walk, the start first, so the worker is seen walking it. */
  walked?: readonly number[] | undefined;
}

const SLIDE_MS = 120, ROLL_MS = 240, TALLEST = 1.4;
/** A tapped walk's pace, a square, and the longest a walk may take to show (the next push never waits for it). */
const WALK_STEP_MS = 45, WALK_MS = 320;
const TURN: Record<string, number> = { U: 0, R: Math.PI / 2, D: Math.PI, L: -Math.PI / 2 };

/** The part of the grid the room stands in: its floor and one square of wall round it. */
export function heaveRoom(p: Pick<HeaveBoardProps, "walls" | "cols"> & { rows: number }): { x: number; y: number; w: number; h: number } {
  const wall = new Set(p.walls);
  let x0 = p.cols, y0 = p.rows, x1 = -1, y1 = -1;
  for (let c = 0; c < p.cols * p.rows; c++) {
    if (wall.has(c)) continue;
    const x = c % p.cols, y = Math.floor(c / p.cols);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x: x0 - 1, y: y0 - 1, w: x1 - x0 + 3, h: y1 - y0 + 3 };
}

/** Where the room's squares stand on a canvas of this size (any unit): the painter's layout, and a tap's. */
export function heaveLayout(p: Pick<HeaveBoardProps, "walls" | "cols" | "square">, w: number, h: number) {
  const room = heaveRoom({ walls: p.walls, cols: p.cols, rows: p.cols });
  // The largest square cell the space holds; other levels then stand taller.
  const cw = squareBoard(room.w, room.h, { width: w, height: h }, Infinity).cell;
  const ch = p.square ? cw : Math.floor(Math.min(h / room.h, cw * TALLEST));
  return { room, cw, ch, ox: Math.round((w - cw * room.w) / 2) - room.x * cw, oy: Math.round((h - ch * room.h) / 2) - room.y * ch };
}

/** The square under a point on the drawn room (screen pixels), or null outside it. */
export function heaveCellAt(canvas: HTMLCanvasElement, p: Pick<HeaveBoardProps, "walls" | "cols" | "square">, clientX: number, clientY: number): number | null {
  const box = canvas.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const { cw, ch, ox, oy } = heaveLayout(p, canvas.width, canvas.height);
  const x = Math.floor((((clientX - box.left) / box.width) * canvas.width - ox) / cw), y = Math.floor((((clientY - box.top) / box.height) * canvas.height - oy) / ch);
  return x < 0 || y < 0 || x >= p.cols || y >= p.cols ? null : y * p.cols + x;
}

interface Slide {
  dx: number;
  dy: number;
  at: number;
  /** A tapped walk: its squares and how long it takes to show. */
  walk?: { cells: readonly number[]; ms: number };
}

class Painter implements LookPainter<HeaveBoardProps> {
  props!: HeaveBoardProps;
  private w = 0;
  private h = 0;
  private cw = 0;
  private ch = 0;
  private ox = 0;
  private oy = 0;
  private room = { x: 0, y: 0, w: 1, h: 1 };
  private still = document.createElement("canvas");
  private sprites = new Map<string, HTMLCanvasElement>();
  private slides = new Map<number | "worker", Slide>();
  private rolls = new Map<number, { from: number; to: number; at: number }>();
  constructor(readonly canvas: HTMLCanvasElement) {}

  size(width: number, height: number, ratio: number): boolean {
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (w === this.w && h === this.h) return false;
    this.w = w;
    this.h = h;
    ({ room: this.room, cw: this.cw, ch: this.ch, ox: this.ox, oy: this.oy } = heaveLayout(this.props, w, h));
    // A pending finish can pick out the very same crates, without measuring the canvas again.
    this.canvas.dataset["crateGrid"] = [this.props.cols, this.ox, this.oy, this.cw, this.ch].join(",");
    for (const c of [this.canvas, this.still]) {
      c.width = w;
      c.height = h;
    }
    this.sprites.clear();
    this.paintStill();
    return true;
  }

  busy(now: number): boolean {
    for (const [k, s] of this.slides) if (now - s.at >= (s.walk?.ms ?? SLIDE_MS)) this.slides.delete(k);
    for (const [k, r] of this.rolls) if (now - r.at >= ROLL_MS) this.rolls.delete(k);
    const f = this.props.finish;
    return this.slides.size > 0 || this.rolls.size > 0 || Boolean(f && f.progress(now) < 1);
  }

  changed(before: HeaveBoardProps, now: number): void {
    if (reducedMotion()) return;
    const { cols, gates, goldCrate } = this.props;
    const slide = (key: number | "worker", from: number, to: number) => {
      const dx = (from % cols) - (to % cols), dy = Math.floor(from / cols) - Math.floor(to / cols);
      if (Math.abs(dx) + Math.abs(dy) === 1) this.slides.set(key, { dx, dy, at: now });
      else if (dx || dy) this.slides.delete(key);
    };
    slide("worker", before.pusher, this.props.pusher);
    const cells = this.props.walked;
    if (cells && cells.length > 2 && before.pusher !== this.props.pusher && cells[0] === before.pusher && cells.at(-1) === this.props.pusher)
      this.slides.set("worker", { dx: 0, dy: 0, at: now, walk: { cells, ms: Math.min(WALK_MS, (cells.length - 1) * WALK_STEP_MS) } });
    this.props.crates.forEach((cell, i) => slide(i, before.crates[i] ?? cell, cell));
    for (const g of gates) {
      const was = gateOpen(g, before.crates, goldCrate), is = gateOpen(g, this.props.crates, goldCrate);
      if (was !== is) this.rolls.set(g.cell, { from: this.rolled(g, now, was), to: is ? 1 : 0, at: now });
    }
  }
  private rolled(g: PushGate, now: number, open: boolean): number {
    const r = this.rolls.get(g.cell);
    return r ? r.from + (r.to - r.from) * easeInOut((now - r.at) / ROLL_MS) : open ? 1 : 0;
  }

  private at(cell: number): [number, number] {
    return [this.ox + (cell % this.props.cols) * this.cw, this.oy + Math.floor(cell / this.props.cols) * this.ch];
  }
  /** A piece drawn once per size, with room round it for its shadow. */
  private sprite(name: string, draw: (ctx: art.Ctx, x: number, y: number) => void): HTMLCanvasElement {
    let c = this.sprites.get(name);
    if (!c) {
      c = document.createElement("canvas");
      c.width = this.cw * 2;
      c.height = this.ch * 2;
      const ctx = c.getContext("2d");
      if (ctx) draw(ctx, this.cw / 2, this.ch / 2);
      this.sprites.set(name, c);
    }
    return c;
  }

  /** The way through a shutter runs left to right when the wall runs up and down. */
  private across(g: PushGate): boolean {
    const { walls, cols } = this.props;
    return walls.includes(g.cell - cols) && walls.includes(g.cell + cols);
  }
  private wire(g: PushGate): art.Wire {
    const { cw, ch } = this, [px, py] = this.at(g.plate), [gx, gy] = this.at(g.cell);
    const cx = px + cw / 2, cy = py + ch / 2;
    // From the plate's own edge, straight to the wall's near side, then along it to the shutter.
    if (this.across(g)) {
      const right = px < gx, from = right ? px + cw : px, x = right ? gx : gx + cw;
      if (Math.abs(py - gy) < 1) return [[from, cy], [x, cy]];
      const y = py < gy ? gy : gy + ch;
      return from === x ? [[cx, py < gy ? py + ch : py], [cx, y], [x, y]] : [[from, cy], [x, cy], [x, y]];
    }
    const down = py < gy, from = down ? py + ch : py, y = down ? gy : gy + ch;
    if (Math.abs(px - gx) < 1) return [[cx, from], [cx, y]];
    const x = px < gx ? gx : gx + cw;
    return from === y ? [[px < gx ? px + cw : px, cy], [x, cy], [x, y]] : [[cx, from], [cx, y], [x, y]];
  }

  private paintStill(): void {
    const { still, cw, ch, w, h, ox, oy, room } = this, { walls, targets, gates, cols, bare } = this.props;
    const ctx = still.getContext("2d");
    if (!ctx || cw < 4) return;
    ctx.clearRect(0, 0, w, h);
    const wall = new Set(walls);
    const brick = (x: number, y: number) => x < 0 || y < 0 || x >= cols || y >= cols || wall.has(y * cols + x);
    // The wall runs on past the room to the edge of the play area.
    const x0 = bare ? room.x : Math.floor(-ox / cw), x1 = bare ? room.x + room.w : Math.ceil((w - ox) / cw);
    const y0 = bare ? room.y : Math.floor(-oy / ch), y1 = bare ? room.y + room.h : Math.ceil((h - oy) / ch);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (brick(x, y)) art.drawBrick(ctx, ox + x * cw, oy + y * ch, cw, ch, x * 31 + y * 17 + 900);
    for (let y = room.y; y < room.y + room.h; y++)
      for (let x = room.x; x < room.x + room.w; x++) if (!brick(x, y)) art.drawFloor(ctx, ox + x * cw, oy + y * ch, cw, ch, brick(x, y - 1), brick(x - 1, y), brick(x + 1, y));
    for (const cell of targets) art.drawMark(ctx, ...this.at(cell), cw, ch);
    for (const g of gates) art.drawPlate(ctx, ...this.at(g.plate), cw, ch, Boolean(g.gold));
    for (const g of gates) art.drawWire(ctx, this.wire(g), Math.min(cw, ch), Boolean(g.gold));
    if (!bare) {
      // The wall's own edge: a dark lip all round.
      ctx.strokeStyle = "rgb(30 10 6 / 0.75)";
      ctx.lineWidth = Math.max(2, cw * 0.05);
      ctx.strokeRect(0, 0, w, h);
    }
  }

  private shutter(ctx: art.Ctx, g: PushGate, now: number, win: number): void {
    const { cw, ch } = this, [x, y] = this.at(g.cell), open = gateOpen(g, this.props.crates, this.props.goldCrate), rolled = this.rolled(g, now, open);
    const draw = (lamps: "open" | "shut" | "win") => {
      if (!this.across(g)) return art.drawShutter(ctx, x, y, cw, ch, rolled, lamps);
      ctx.save();
      ctx.translate(x + cw / 2, y + ch / 2);
      ctx.rotate(Math.PI / 2);
      art.drawShutter(ctx, -ch / 2, -cw / 2, ch, cw, rolled, lamps);
      ctx.restore();
    };
    draw(open ? "open" : "shut");
    if (win > 0) {
      ctx.save();
      ctx.globalAlpha = win;
      draw("win");
      ctx.restore();
    }
  }

  private crate(ctx: art.Ctx, i: number, now: number): void {
    const { cw, ch } = this, { crates, goldCrate } = this.props, gold = i === goldCrate;
    const [x, y] = this.offset(i, crates[i]!, now);
    const s = this.sprite(gold ? "gold" : "wood", (c, sx, sy) => art.drawCrate(c, sx, sy, cw, ch, gold));
    ctx.drawImage(s, Math.round(x - cw / 2), Math.round(y - ch / 2));
  }
  private offset(key: number | "worker", cell: number, now: number): [number, number] {
    const [x, y] = this.at(cell), s = this.slides.get(key), left = s ? 1 - easeOut((now - s.at) / SLIDE_MS) : 0;
    // The crate beds onto its runners as it stops. The worker stays on the walking path.
    const settle = key === "worker" ? 0 : 4 * left * (1 - left);
    return [x + (s?.dx ?? 0) * left * this.cw, y + (s?.dy ?? 0) * left * this.ch + settle];
  }
  /** Where a walking worker is and which way it faces, or null when it isn't on a tapped walk. */
  private walking(now: number): { x: number; y: number; dir: string } | null {
    const s = this.slides.get("worker"), walk = s?.walk;
    if (!s || !walk || now - s.at >= walk.ms) return null;
    const along = ((now - s.at) / walk.ms) * (walk.cells.length - 1), i = Math.floor(along), part = along - i;
    const a = walk.cells[i]!, b = walk.cells[i + 1]!, [ax, ay] = this.at(a), [bx, by] = this.at(b);
    return { x: ax + (bx - ax) * part, y: ay + (by - ay) * part, dir: b === a + 1 ? "R" : b === a - 1 ? "L" : b > a ? "D" : "U" };
  }
  private ring(ctx: art.Ctx, x: number, y: number, colour: string, dashed = false): void {
    const m = Math.min(this.cw, this.ch), e = m * 0.04;
    ctx.save();
    if (dashed) ctx.setLineDash([m * 0.16, m * 0.09]);
    art.rounded(ctx, x + e, y + e, this.cw - 2 * e, this.ch - 2 * e, m * 0.12);
    ctx.strokeStyle = "rgb(30 12 0 / 0.55)";
    ctx.lineWidth = m * 0.11;
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.lineWidth = m * 0.065;
    ctx.stroke();
    ctx.restore();
  }

  paint(now: number): void {
    const ctx = this.canvas.getContext("2d"), { props, cw, ch, w, h } = this;
    if (!ctx || cw < 4) return;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.still, 0, 0);
    const f = props.finish, t = f ? f.progress(now) : 0;
    const win = f?.kind === "win" ? t * 3800 : null, loss = f?.kind === "loss" ? t * 3200 : null;
    if (win !== null) return this.paintWin(ctx, win, now);
    const { crates, targets, gates, stuck, held, missed } = props, m = Math.min(cw, ch);
    const empty = targets.filter((cell) => !crates.includes(cell));
    const dim = loss === null ? 0 : easeInOut(between(loss, 0, empty.length === 1 ? 1280 : 620));
    if (dim > 0) this.dusk(ctx, dim);
    for (const g of gates) this.shutter(ctx, g, now, 0);
    crates.forEach((cell, i) => {
      const home = targets.includes(cell) && !this.slides.has(i), [x, y] = this.at(cell);
      if (home) art.drawHome(ctx, x, y, cw, ch);
      this.crate(ctx, i, now);
      if (home) art.drawHomeDiamond(ctx, x, y, cw, ch);
    });
    if (!crates.includes(props.pusher)) this.worker(ctx, now);
    if (dim > 0) {
      this.shade(ctx, 0.06 * dim);
      this.paintMissed(ctx, loss!, empty);
      return;
    }
    crates.forEach((cell, i) => {
      const [x, y] = this.offset(i, cell, now);
      if (stuck?.includes(i)) {
        this.ring(ctx, x, y, "#ffb53d", true);
        const r = m * 0.19, bx = x + cw - r * 1.05, by = y + r * 1.05;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, 7);
        ctx.fillStyle = "#ffb53d";
        ctx.fill();
        ctx.strokeStyle = "#3a1e00";
        ctx.lineWidth = m * 0.035;
        ctx.stroke();
        ctx.fillStyle = "#3a1e00";
        art.rounded(ctx, bx - r * 0.16, by - r * 0.62, r * 0.32, r * 0.74, r * 0.14);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx, by + r * 0.46, r * 0.18, 0, 7);
        ctx.fill();
      }
      if (held === i || missed?.crates.includes(i)) this.ring(ctx, x, y, "#ff5a63");
    });
    if (held === "worker") this.ring(ctx, ...this.at(props.pusher), "#ff5a63");
    for (const cell of missed?.marks ?? []) this.ring(ctx, ...this.at(cell), "#ff5a63", true);
  }

  private worker(ctx: art.Ctx, now: number): void {
    const { cw, ch, props } = this, walk = this.walking(now), dir = walk?.dir ?? props.facing ?? "U", side = dir === "L" || dir === "R";
    const [x, y] = walk ? [walk.x, walk.y] : this.offset("worker", props.pusher, now);
    const along = (side ? cw : ch) * 1.06, wide = Math.min(cw * 0.95, side ? ch * 0.95 : 99999);
    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2);
    ctx.rotate(TURN[dir] ?? 0);
    art.drawWorker(ctx, wide, Math.min(along, wide * 1.62), TURN[dir] ?? 0);
    ctx.restore();
  }

  /** The room's lights down, under the pieces. */
  private shade(ctx: art.Ctx, alpha: number): void {
    ctx.fillStyle = `rgb(26 12 24 / ${alpha})`;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  /** The loss's own light: the brick goes down, and a pool stays on the floor round the shutter (else the room's middle). */
  private dusk(ctx: art.Ctx, dim: number): void {
    const { cw, ch, w, h } = this, { walls, gates, cols } = this.props;
    const [gx, gy] = gates[0] ? this.at(gates[0].cell) : [w / 2 - cw / 2, h / 2 - ch / 2];
    const x = gx + cw / 2, y = gy + ch / 2, pool = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.62);
    pool.addColorStop(0, "rgb(26 12 24 / 0)");
    pool.addColorStop(0.35, `rgb(26 12 24 / ${0.1 * dim})`);
    pool.addColorStop(1, `rgb(26 12 24 / ${0.46 * dim})`);
    ctx.save();
    const floor = new Path2D(), brick = new Path2D();
    brick.rect(0, 0, w, h);
    for (let cell = 0; cell < cols * cols; cell++) {
      if (walls.includes(cell)) continue;
      const [fx, fy] = this.at(cell);
      floor.rect(fx, fy, cw, ch);
      brick.rect(fx, fy, cw, ch);
    }
    ctx.fillStyle = `rgb(26 12 24 / ${0.36 * dim})`;
    ctx.fill(brick, "evenodd");
    ctx.fillStyle = pool;
    ctx.fill(floor);
    ctx.restore();
  }

  /** 3.2 s: the room goes quiet; what still holds a shutter lights its cable, and the bare marks and crates left over glow. */
  private paintMissed(ctx: art.Ctx, ms: number, empty: readonly number[]): void {
    const { cw, ch } = this, { crates, targets, gates, goldCrate } = this.props, m = Math.min(cw, ch);
    const lit = easeInOut(between(ms, 250, 900));
    for (const cell of empty) {
      ctx.save();
      ctx.globalAlpha = lit;
      art.drawMark(ctx, ...this.at(cell), cw, ch, 1);
      ctx.restore();
    }
    for (const g of gates) {
      if (!gateOpen(g, crates, goldCrate)) continue;
      const wire = this.wire(g), run = between(ms, 450, 1350);
      if (run > 0) art.drawWireLight(ctx, wire, m, run, "#fff3c9");
      const flare = swell(ms, 1200, 1650, 2700);
      if (flare > 0) {
        const [x, y] = art.alongWire(wire, 1), r = m * 1.5;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, `rgb(225 255 240 / ${0.95 * flare})`);
        glow.addColorStop(0.18, `rgb(150 255 215 / ${0.6 * flare})`);
        glow.addColorStop(1, "rgb(70 230 170 / 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    // The crates still off a mark stand out of the shade, over their own light.
    crates.forEach((cell, i) => {
      if (targets.includes(cell)) return;
      const [x, y] = this.at(cell);
      ctx.save();
      ctx.globalAlpha = lit;
      ctx.shadowColor = i === goldCrate ? "#ffd348" : "#ffd9a0";
      ctx.shadowBlur = m * 0.3;
      art.rounded(ctx, x + m * 0.05, y + m * 0.05, cw - m * 0.1, ch - m * 0.1, m * 0.1);
      ctx.fillStyle = i === goldCrate ? "#ffc935" : "#e9b57c";
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = lit;
      this.crate(ctx, i, 0);
      ctx.restore();
    });
  }

  /** 3.8 s: every crate kicks up and slams into its lock; the lamps fire along the wall and the room floods with light. */
  private paintWin(ctx: art.Ctx, ms: number, now: number): void {
    const { cw, ch, w, h } = this, { crates, gates, cols } = this.props, m = Math.min(cw, ch);
    const order = crates.map((cell, i) => ({ cell, i })).sort((a, b) => Math.floor(b.cell / cols) - Math.floor(a.cell / cols) || (a.cell % cols) - (b.cell % cols));
    const gap = Math.min(190, 1000 / Math.max(1, order.length - 1)), up = 620;
    const flood = easeInOut(between(ms, 900, 2300));
    if (flood > 0) {
      ctx.fillStyle = `rgb(255 232 180 / ${0.2 * flood})`;
      ctx.fillRect(0, 0, w, h);
    }
    const lights = easeInOut(between(ms, 500, 1100));
    for (const g of gates) this.shutter(ctx, g, now, lights);
    const hops = order.map(({ cell, i }, k) => {
      const at = 180 + k * gap, p = between(ms, at, at + up);
      // Quick up, a hang, and a hard fall.
      return { cell, i, k, p, lift: p <= 0 || p >= 1 ? 0 : p < 0.45 ? easeOut(p / 0.45) : 1 - ((p - 0.45) / 0.55) ** 2.4, landed: easeOut(between(ms, at + up, at + up + 200)) };
    });
    for (const o of hops) {
      const [x, y] = this.at(o.cell);
      art.drawHome(ctx, x, y, cw, ch, Math.max(o.landed, o.p > 0 ? 0.6 : 0));
    }
    if (!crates.includes(this.props.pusher)) this.worker(ctx, now);
    for (const o of hops) {
      const [x, y] = this.at(o.cell), tilt = (o.k % 2 ? 1 : -1) * 0.13 * o.lift * (o.k % 3 ? 1 : 0.5), rise = o.lift * m * (o.k === hops.length - 1 ? 0.8 : 0.62);
      if (o.p > 0 && o.p < 1) {
        // The light under it, a cage of gold between the crate and its lock.
        ctx.save();
        ctx.globalAlpha = 0.75 * Math.min(1, o.lift * 1.6);
        ctx.fillStyle = "#d8a21c";
        ctx.fillRect(x + cw * 0.1, y + ch * 0.4 - rise * 0.4, cw * 0.8, ch * 0.5 + rise * 0.4);
        ctx.fillStyle = "#8f6a10";
        for (let k = 0; k < 4; k++) ctx.fillRect(x + cw * (0.18 + k * 0.2), y + ch * 0.4, cw * 0.04, ch * 0.48);
        ctx.restore();
        art.drawKick(ctx, x + cw / 2, y + ch * 0.92, cw, between(o.p, 0.05, 0.95), o.i + 1);
      }
      const squash = o.p >= 1 ? swell(ms - (180 + o.k * gap + up), 0, 50, 190) * 0.05 : 0;
      ctx.save();
      ctx.translate(x + cw / 2, y + ch / 2 - rise + ch * squash);
      ctx.rotate(tilt);
      ctx.scale(1 + squash, 1 - squash);
      if (o.lift > 0) {
        ctx.fillStyle = "#e08a16";
        ctx.fillRect(-cw * 0.4, ch * 0.3, cw * 0.8, ch * 0.2);
        ctx.fillStyle = "#ffcf4a";
        ctx.fillRect(-cw * 0.4, ch * 0.46, cw * 0.8, ch * 0.04);
      }
      const gold = o.i === this.props.goldCrate;
      const s = this.sprite(gold ? "gold" : "wood", (c, sx, sy) => art.drawCrate(c, sx, sy, cw, ch, gold));
      ctx.drawImage(s, -cw, -ch);
      if (o.landed > 0) art.drawCorners(ctx, -cw / 2, -ch / 2, cw, ch, o.landed);
      art.drawHomeDiamond(ctx, -cw / 2, -ch / 2, cw, ch, o.landed);
      ctx.restore();
      const flash = o.p >= 1 ? swell(ms - (180 + o.k * gap + up), 0, 40, 320) : 0;
      if (flash > 0) {
        const r = cw * 0.95, gx = x + cw / 2, gy = y + ch * 0.9, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
        g.addColorStop(0, `rgb(255 252 220 / ${0.8 * flash})`);
        g.addColorStop(1, "rgb(255 220 120 / 0)");
        ctx.fillStyle = g;
        ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
      }
    }
    // Three lamps along the top wall.
    const unit = Math.min(w, h) / 386;
    [0.19, 0.5, 0.81].forEach((at, k) => {
      const on = between(ms, 800 + k * 330, 900 + k * 330), beam = swell(ms, 800 + k * 330, 1150 + k * 330, 3500, 0.34);
      art.drawLamp(ctx, w * at, 11 * unit, 57 * unit, 8 * unit, h * (0.25 + 0.7 * Math.min(1, beam * 1.4)), on, beam);
    });
    const warm = clamp(flood);
    if (warm > 0) {
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.3);
      g.addColorStop(0, `rgb(255 226 150 / ${0.34 * warm})`);
      g.addColorStop(1, "rgb(255 226 150 / 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * 0.3);
    }
  }
}

export function HeaveBoard(props: HeaveBoardProps) {
  const { walls, cols, crates, targets, gates, square, bare, missed } = props;
  const canvas = useLookCanvas((c) => new Painter(c), props, [crates, props.pusher, props.facing, props.held, props.stuck, props.finish, missed], `${walls.join()}|${targets.join()}|${square}|${bare}`);
  const room = heaveRoom({ walls, cols, rows: cols });
  return (
    <div className="hv-board" data-push-look="room" data-bare={bare ? "" : undefined} style={bare ? { aspectRatio: `${room.w} / ${room.h}` } : undefined}>
      <canvas ref={canvas} role="img" aria-label="The warehouse" />
      {/* What stands where, for a script that reads the board. */}
      {crates.map((cell, i) => (
        <i key={i} hidden data-push-crate={cell} data-push-missed={missed?.crates.includes(i) ? "" : undefined} data-push-stuck={props.stuck?.includes(i) ? "" : undefined} data-push-held={props.held === i ? "" : undefined} />
      ))}
      {gates.map((g) => (
        <i key={`g${g.cell}`} hidden data-push-shutter={gateOpen(g, crates, props.goldCrate) ? "open" : "shut"} />
      ))}
      {missed?.marks.map((cell) => <i key={`m${cell}`} hidden data-push-empty-mark={cell} />)}
    </div>
  );
}
