/**
 * A live race's rivals in a 3D world (docs/live/races.md; display only): the game's own figure for each, washed in its owner's
 * colour and a little see-through, and the names of the two who matter on a layer of their own over the picture. A view says how
 * its figure is built and where a run stands it; who is drawn, how many and who is named come with the ghosts
 * (courseGhosts.renderer.ts). With no live race on there is nothing here: no figure is built and no layer is added.
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, type Material, type Object3D, type Sprite } from "three";
import { courseGhostsNow, courseGhostsMost, drawGhostEdge, drawGhostTag, type CourseGhostView } from "@/lib/arcade/courseGhosts.renderer";
import { project, type CameraMatrices } from "../projection";
import { smooth } from "./nightKit";

/** How see-through a rival is, how strongly their colour washes over the figure, and how much of it glows by itself. */
const CLEAR = 0.74, WASH = 0.72, GLOW = 0.2;
/** A tag keeps this far from the picture's edges (CSS px). */
const EDGE = 14;
/** What is left of a rival right in front of the eye. */
const THIN = 0.22;
type At = readonly [number, number, number];

type Paint = Material & { color?: Color; emissive?: Color; emissiveIntensity?: number };
export interface Ghostly {
  /** Washes the figure in a colour. */
  dye(colour: string): void;
  /** Thins it further: 1 as it is, 0 gone. */
  fade(k: number): void;
}
/** Gives a figure its own see-through copies of its paints. */
export function ghostly(root: Object3D): Ghostly {
  const own = new Map<Material, { m: Paint; was: Color | null; clear: number }>();
  const copy = (of: Material): Material => {
    let got = own.get(of);
    if (!got) {
      const m = of.clone() as Paint;
      m.onBeforeCompile = of.onBeforeCompile;
      m.customProgramCacheKey = of.customProgramCacheKey;
      m.transparent = true;
      m.opacity = of.opacity * CLEAR;
      // It still hides what is behind it in itself, so a figure reads as one solid thing.
      if (!of.transparent) m.depthWrite = true;
      own.set(of, (got = { m, was: m.color?.clone() ?? null, clear: m.opacity }));
    }
    return got.m;
  };
  root.traverse((o) => {
    const x = o as Mesh;
    if (!(x.isMesh || (o as Sprite).isSprite) || !x.material) return;
    x.castShadow = false;
    x.material = Array.isArray(x.material) ? x.material.map(copy) : copy(x.material);
  });
  const c = new Color();
  return {
    dye(colour) {
      c.set(colour);
      for (const { m, was } of own.values()) {
        if (m.color && was) m.color.copy(was).lerp(c, WASH);
        if (m.emissive) {
          m.emissive.copy(c);
          m.emissiveIntensity = GLOW;
        }
      }
    },
    fade(k) {
      for (const { m, clear } of own.values()) m.opacity = clear * k;
    },
  };
}

/** The way a rival has just come, as a ribbon in their colour that faces the eye: whole at their heels, nothing at its end. */
export class RivalTrail {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly at: BufferAttribute;
  private readonly hue: BufferAttribute;
  constructor(private readonly most: number, private readonly wide: number, private readonly strong = 0.5) {
    const g = new BufferGeometry(), ix: number[] = [];
    this.at = new BufferAttribute(new Float32Array(most * 6), 3);
    this.hue = new BufferAttribute(new Float32Array(most * 8), 4);
    this.at.setUsage(DynamicDrawUsage);
    this.hue.setUsage(DynamicDrawUsage);
    g.setAttribute("position", this.at);
    g.setAttribute("color", this.hue);
    for (let i = 0; i < most - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setIndex(ix);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, fog: false }));
    this.mesh.frustumCulled = false;
  }
  dye(colour: string): void {
    this.mesh.material.color.set(colour);
  }
  /** `points` in the scene, oldest first; across each step and the eye's line, or along `side` where the ribbon lies on something. */
  set(points: readonly (At)[], eye: At, side?: (i: number) => At): void {
    const n = Math.min(this.most, points.length), from = points.length - n;
    this.mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    for (let i = 0; i < n; i++) {
      const p = points[from + i]!, a = points[from + Math.max(0, i - 1)]!, b = points[from + Math.min(n - 1, i + 1)]!;
      let x: At;
      if (side) x = side(from + i);
      else {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, e = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]] as const;
        const c = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]] as const, l = Math.hypot(...c) || 1;
        x = [c[0] / l, c[1] / l, c[2] / l];
      }
      const k = (i + 1) / n, w = (this.wide * (0.35 + 0.65 * k)) / 2;
      this.at.setXYZ(i * 2, p[0] + x[0] * w, p[1] + x[1] * w, p[2] + x[2] * w);
      this.at.setXYZ(i * 2 + 1, p[0] - x[0] * w, p[1] - x[1] * w, p[2] - x[2] * w);
      for (const o of [0, 1]) this.hue.setXYZW(i * 2 + o, 1, 1, 1, this.strong * k * k);
    }
    this.at.needsUpdate = this.hue.needsUpdate = true;
  }
}

export interface RivalFigure<R> {
  root: Object3D;
  paint: Ghostly;
  /** Stands the figure where `run` is. Returns where its name goes, in the scene; null if it isn't in sight of this world. */
  stand(run: Readonly<R>, past: readonly R[]): At | null;
  dispose?(): void;
}

export class Rivals3D<R> {
  private readonly pool: { f: RivalFigure<R>; key: string; colour: string; warm: boolean }[] = [];
  private readonly layer: HTMLCanvasElement | null = null;
  private tags: { g: CourseGhostView; at: At }[] = [];
  private drew = false;

  constructor(private readonly root: Object3D, private readonly canvas: HTMLCanvasElement | null, private readonly build: () => RivalFigure<R>, /** Two bodies apart, in the scene: nearer than side by side and they stand in each other. */ private readonly near: number, /** What the game itself keeps at the picture's top, CSS px: no name goes there. */ private readonly top = 0) {
    const most = courseGhostsMost();
    if (!most) return;
    // All of them before the race, so that nothing is built (or compiled) while it runs.
    while (this.pool.length < most) this.add();
    if (!canvas?.parentElement || typeof document === "undefined") return;
    this.layer = document.createElement("canvas");
    this.layer.setAttribute("data-three-hud", "rivals");
    this.layer.setAttribute("aria-hidden", "true");
    this.layer.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;pointer-events:none";
    canvas.parentElement.insertBefore(this.layer, canvas.nextSibling);
  }
  /** Whether this is a live race: the game's own company (rivals the deal only draws) stays away. */
  get on(): boolean {
    return this.pool.length > 0;
  }
  private add(): void {
    const f = this.build();
    f.root.visible = false;
    this.root.add(f.root);
    this.pool.push({ f, key: "", colour: "", warm: false });
  }

  /**
   * Stands everybody for this frame, before the picture is drawn from `eye`. `me` is where the player's own figure is: whoever
   * comes between the two thins out, so a rival on your heels never hides you or the way ahead. So does one who is where you are,
   * as everybody is at the start: two bodies in one place flicker through each other. Their name still says who it is.
   */
  pose(eye: At, me: At): void {
    const far = Math.hypot(me[0] - eye[0], me[1] - eye[1], me[2] - eye[2]);
    this.tags = [];
    if (!this.on) return;
    const list = courseGhostsNow().filter((g) => g.run);
    const free = this.pool.filter((p) => !list.some((g) => g.key === p.key));
    for (const p of free) p.f.root.visible = false;
    for (const g of list) {
      const p = this.pool.find((q) => q.key === g.key) ?? free.pop();
      if (!p) continue;
      p.key = g.key;
      if (p.colour !== g.colour) p.f.paint.dye((p.colour = g.colour));
      const at = p.f.stand(g.run as R, (g.past ?? []) as readonly R[]);
      // `at` is over their head, so height only counts once it is more than that.
      const clear = at ? smooth(0.2, 1, Math.hypot(at[0] - me[0], Math.max(0, Math.abs(at[1] - me[1]) - this.near * 2), at[2] - me[2]) / this.near) : 0;
      // Drawn once whatever it shows, so its paints are made on the grid and not at the first pass.
      p.f.root.visible = clear > 0.02 || (at !== null && !p.warm);
      p.warm ||= at !== null;
      if (at) p.f.paint.fade(clear * (THIN + (1 - THIN) * smooth(0.72, 0.98, Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]) / far)));
      if (at && g.name) this.tags.push({ g, at });
    }
  }

  /** The names, over the picture `cam` has just drawn. */
  names(cam: CameraMatrices, ratio: number): void {
    const { layer, canvas } = this;
    if (!layer || !canvas || (!this.tags.length && !this.drew)) return;
    this.drew = this.tags.length > 0;
    if (layer.style.cssText !== canvas.style.cssText) {
      layer.className = canvas.className;
      layer.style.cssText = canvas.style.cssText;
      layer.style.pointerEvents = "none";
    }
    const { width: W, height: H } = cam, top = this.top + EDGE, w = Math.round(W * ratio), h = Math.round(H * ratio);
    if (layer.width !== w || layer.height !== h) [layer.width, layer.height] = [w, h];
    const ctx = layer.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const { g, at } of this.tags) {
      const q = project(cam, at);
      // Behind the eye is behind: the header says who and how far.
      if (!(q.depth > -1 && q.depth < 1)) continue;
      if (q.x > EDGE && q.x < W - EDGE && q.y > top && q.y < H - EDGE) drawGhostTag(ctx, g, { x: q.x, y: Math.max(q.y, this.top + 20), w: 0, h: 0 }, W);
      else {
        // Which side they are past, and how far: inside the margin is past it too.
        const x = Math.max(EDGE, Math.min(W - EDGE, q.x)), y = Math.max(top, Math.min(H - EDGE, q.y));
        const over = Math.abs(q.x - x), high = Math.abs(q.y - y);
        // Under the picture is at your back too.
        if (q.y > H && high > over) continue;
        const out = Math.sign(q.x - W / 2);
        if (over >= high) drawGhostEdge(ctx, g, { x: out < 0 ? 0 : W, y }, out, 0, 1, W);
        else drawGhostEdge(ctx, g, { x, y: q.y < H / 2 ? this.top : H }, 0, Math.sign(q.y - H / 2), 1, W);
      }
    }
  }

  dispose(): void {
    this.layer?.remove();
    for (const { f } of this.pool) {
      this.root.remove(f.root);
      f.root.traverse((o) => {
        const m = (o as Mesh).material as Material | Material[] | undefined;
        for (const x of Array.isArray(m) ? m : m ? [m] : []) x.dispose();
      });
      f.dispose?.();
    }
  }
}

