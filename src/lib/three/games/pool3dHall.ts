/**
 * Cue Ball's signed table in 3D (poolRev 9, December 2026; display only): the bright cloth, burl rails with a white
 * inlay, cream leather round the pockets, and the finish's lights (pool3d.ts builds the bed and the cushions on the sim's
 * own lines and calls these). The burl and the light over the cloth are the 2D view's own paintings.
 */
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  type HemisphereLight,
  type Light,
  type Material,
  type Scene,
  type SpotLight,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { POOL_BAULK_Y, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_H, POOL_MID_Y, POOL_POCKETS, POOL_W } from "@/lib/arcade/pool";
import type { PoolEndView } from "@/lib/arcade/poolEnd";
import { paintPoolLight, poolLightNow, poolRailRuns } from "@/lib/arcade/poolEnd.renderer";
import { POOL_CUSHION_SHAPES, poolBurl } from "@/lib/arcade/poolHall.renderer";
import { POOL3D_CUSHION_H, POOL3D_M, POOL3D_RAIL_TOP, pool3dPoint } from "./pool3dLayout";

const M = POOL3D_M;
type Owned = { dispose(): void }[];

function tex(canvas: HTMLCanvasElement, owned: Owned, repeat = false): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  owned.push(t);
  return t;
}
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  return c;
}

export interface HallMats {
  cloth: MeshStandardMaterial;
  cushion: MeshStandardMaterial;
  rail: MeshPhysicalMaterial;
  frame: MeshStandardMaterial;
}

export function hallMats(cloth: CanvasTexture, bump: CanvasTexture, cushion: CanvasTexture, owned: Owned): HallMats {
  const burl = poolBurl();
  const map = burl ? tex(burl, owned, true) : null;
  return {
    cloth: new MeshStandardMaterial({ map: cloth, bumpMap: bump, bumpScale: 0.35, roughness: 0.95 }),
    cushion: new MeshStandardMaterial({ map: cushion, roughness: 0.95, color: 0x7c8f7c }),
    rail: new MeshPhysicalMaterial({ map, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.1 }),
    frame: new MeshStandardMaterial({ map, roughness: 0.6, color: 0x5c4236 }),
  };
}

/** The grain laid flat over a rail in the room's own measure, so every piece shows it at one size. */
function flatGrain(geo: BufferGeometry, x0: number, z0: number): BufferGeometry {
  const p = geo.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) + x0 + p.getY(i)) / 0.42;
    uv[i * 2 + 1] = (p.getZ(i) + z0) / 0.42;
  }
  geo.setAttribute("uv", new BufferAttribute(uv, 2));
  return geo;
}

/** Everything on the table but the bed and the cushions. */
export function hallTrim(table: Group, mats: HallMats, owned: Owned, half: { w: number; l: number; rail: number }, software: boolean): void {
  const at = (x: number, y: number, h: number) => pool3dPoint(x, y, h);
  // The frame, dark at the corners, and a polished burl rail standing on it between each pair of pockets.
  const low = POOL3D_RAIL_TOP - 0.013;
  const W = half.rail;
  const block = (cx: number, cz: number, w: number, l: number, h: number, top: number, r: number, mat: Material) => {
    const m = new Mesh(flatGrain(new RoundedBoxGeometry(w, h, l, 3, r), cx, cz), mat);
    m.position.set(cx, top - h / 2, cz);
    m.castShadow = !software;
    m.receiveShadow = true;
    table.add(m);
  };
  const white = new MeshBasicMaterial({ color: 0xffeee2 });
  const pale = new MeshBasicMaterial({ color: 0xc99a86 });
  const strip = (x: number, z: number, w: number, l: number, h: number, mat: Material) => {
    const m = new Mesh(new PlaneGeometry(w, l), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, h, z);
    table.add(m);
  };
  const spark = new CircleGeometry(0.012, 4);
  const spot = (x: number, z: number) => {
    const m = new Mesh(spark, white);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, POOL3D_RAIL_TOP + 0.0016, z);
    table.add(m);
  };
  const top = POOL3D_RAIL_TOP;
  for (const s of [-1, 1]) {
    block(s * (half.w + W / 2), 0, W, half.l * 2 + W * 2, 0.07, low, 0.018, mats.frame);
    block(0, s * (half.l + W / 2), half.w * 2, W, 0.07, low, 0.018, mats.frame);
    // The end rail, and the two along each side.
    const ex = at(POOL_CR - 24, 0, 0)[0];
    block(0, s * (half.l + W / 2), ex * 2, W - 0.004, 0.06, top, 0.016, mats.rail);
    strip(0, s * (half.l + W * 0.5), ex * 2 - 0.02, 0.0062, top + 0.001, white);
    strip(0, s * (half.l + 0.012), ex * 2 - 0.02, 0.0034, top + 0.0008, pale);
    for (const k of [-0.5, 0, 0.5]) spot(ex * k, s * (half.l + W * 0.5));
    for (const e of [-1, 1]) {
      const z0 = at(0, POOL_MID_Y + 25, 0)[2];
      const z1 = at(0, POOL_CB - 26, 0)[2];
      const mid = (e * (z0 + z1)) / 2;
      const len = z1 - z0;
      block(s * (half.w + W / 2), mid, W - 0.004, len, 0.06, top, 0.016, mats.rail);
      strip(s * (half.w + W * 0.5), mid, 0.0062, len - 0.02, top + 0.001, white);
      strip(s * (half.w + 0.012), mid, 0.0034, len - 0.02, top + 0.0008, pale);
      for (const k of [-0.25, 0, 0.25]) spot(s * (half.w + W * 0.5), mid + len * k);
    }
  }
  // The lit line along each cushion's nose, a little back from its edge.
  const nose = new MeshBasicMaterial({ color: 0x7fbf84 });
  for (const [a, b, , d] of POOL_CUSHION_SHAPES as [{ x: number; y: number }, { x: number; y: number }, unknown, { x: number; y: number }][]) {
    const flat = a.y === b.y;
    const p = at((a.x + b.x) / 2 + (flat ? 0 : Math.sign(d.x - a.x) * 1.2), (a.y + b.y) / 2 + (flat ? Math.sign(d.y - a.y) * 1.2 : 0), 0);
    const len = (Math.hypot(b.x - a.x, b.y - a.y) - 2) * M;
    strip(p[0], p[2], flat ? len : 0.0042, flat ? 0.0042 : len, POOL3D_CUSHION_H + 0.0048, nose);
  }
  // The pockets, on the sim's circles: a leather well going down into the dark, cream leather round the outer side.
  const well = tex(
    paint(128, 64, (g) => {
      const v = g.createLinearGradient(0, 0, 0, 64);
      v.addColorStop(0, "#5a2409");
      v.addColorStop(0.55, "#331204");
      v.addColorStop(1, "#080100");
      g.fillStyle = v;
      g.fillRect(0, 0, 128, 64);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(${i % 2 ? "110,48,16" : "12,3,0"},0.16)`;
        g.fillRect((i * 53) % 128, (i * 29) % 40, 4 + ((i * 7) % 9), 2 + ((i * 5) % 6));
      }
    }),
    owned,
  );
  const leather = new MeshStandardMaterial({ color: 0xf0c08c, roughness: 0.42, emissive: 0x5a3c20 });
  const rim = new MeshStandardMaterial({ color: 0xffdcae, roughness: 0.4, emissive: 0x7a5836 });
  for (const p of POOL_POCKETS) {
    const r = (p.r / 256) * M;
    const q = at(p.x / 256, p.y / 256, 0);
    // The cloth and the cushion's own height are cut by the hole's dark disc, seen from any side.
    const disc = new Mesh(new CircleGeometry(r, 32), new MeshBasicMaterial({ color: 0x120500 }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(q[0], 0.0012, q[2]);
    disc.renderOrder = 1;
    const wall = new Mesh(new CylinderGeometry(r, r, top + 0.006, 40, 1, true), new MeshBasicMaterial({ map: well, side: BackSide }));
    wall.position.set(q[0], (top + 0.006) / 2, q[2]);
    const ox = Math.sign(q[0]);
    const oz = p.corner ? Math.sign(q[2]) : 0;
    const dir = Math.atan2(-oz, ox);
    const reach = p.corner ? 1.98 : 1.5;
    const ring = new Shape();
    const outer = r * 1.44;
    ring.absarc(0, 0, outer, dir - reach, dir + reach, false);
    ring.absarc(0, 0, r + 0.0035, dir + reach, dir - reach, true);
    ring.closePath();
    const collar = new Mesh(new ExtrudeGeometry(ring, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 3, curveSegments: 36 }), leather);
    collar.rotation.x = -Math.PI / 2;
    collar.position.set(q[0], top - 0.006, q[2]);
    collar.castShadow = !software;
    const lip = new Mesh(new TorusGeometry(r + 0.004, 0.0028, 8, 40, reach * 2), rim);
    lip.rotation.set(-Math.PI / 2, 0, dir - reach);
    lip.position.set(q[0], top + 0.009, q[2]);
    table.add(disc, wall, collar, lip);
  }
  // The line across the cloth, and the spot.
  const line = new Mesh(new PlaneGeometry((POOL_CR - POOL_CL) * M, 0.006), new MeshBasicMaterial({ color: 0xe2f0cc, transparent: true, opacity: 0.82, depthWrite: false }));
  line.rotation.x = -Math.PI / 2;
  const lp = at((POOL_CL + POOL_CR) / 2, POOL_BAULK_Y, 0.0015);
  line.position.set(lp[0], lp[1], lp[2]);
  const foot = new Mesh(new CircleGeometry(0.0075, 16), new MeshBasicMaterial({ color: 0xe2f4d4, transparent: true, opacity: 0.85, depthWrite: false }));
  foot.rotation.x = -Math.PI / 2;
  const fp = at((POOL_CL + POOL_CR) / 2, POOL_CT + (POOL_CB - POOL_CT) * 0.22, 0.0015);
  foot.position.set(fp[0], fp[1], fp[2]);
  table.add(line, foot);
}

/* ============================== The finish ============================== */

const TRAIL = 24;

/** The light at a pocket, its run along the rails, the beam, the ring, the streaks and the room's dimming. */
export class PoolLights {
  private readonly group = new Group();
  private readonly glow: Sprite;
  private readonly star: Sprite;
  private readonly far: Sprite[] = [];
  private readonly rails: Mesh[] = [];
  private readonly sheet: Mesh;
  private readonly canvas: HTMLCanvasElement;
  private readonly sheetTex: CanvasTexture;
  private readonly trails: { mesh: Mesh; pos: Float32Array; col: Float32Array }[] = [];
  private readonly lamps: { light: Light; full: number }[] = [];
  private readonly plain: { mat: MeshBasicMaterial; r: number; g: number; b: number }[] = [];
  private dimmed = 0;

  constructor(private readonly scene: Scene, owned: Owned) {
    const round = tex(
      paint(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, "rgba(255,248,222,1)");
        r.addColorStop(0.16, "rgba(255,222,140,.72)");
        r.addColorStop(0.45, "rgba(240,190,96,.24)");
        r.addColorStop(1, "rgba(220,160,70,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
      }),
      owned,
    );
    const rays = tex(
      paint(256, 256, (g) => {
        g.translate(128, 128);
        for (const [len, w, turn] of [
          [126, 2.2, 0.08],
          [126, 1.6, 0.08 + Math.PI / 2],
        ] as const) {
          g.save();
          g.rotate(turn);
          const r = g.createRadialGradient(0, 0, 0, 0, 0, len);
          r.addColorStop(0, "rgba(255,252,236,1)");
          r.addColorStop(1, "rgba(255,236,180,0)");
          g.fillStyle = r;
          g.beginPath();
          g.ellipse(0, 0, len, w, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }),
      owned,
    );
    const sprite = (map: CanvasTexture) => {
      const s = new Sprite(new SpriteMaterial({ map, blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      s.renderOrder = 6;
      this.group.add(s);
      return s;
    };
    this.glow = sprite(round);
    this.star = sprite(rays);
    this.far.push(sprite(round), sprite(round), sprite(rays), sprite(rays));
    // Along a rail: bright at the pocket, falling away (u along it, v across it).
    const run = tex(
      paint(256, 32, (g) => {
        const img = g.createImageData(256, 32);
        for (let y = 0; y < 32; y++)
          for (let x = 0; x < 256; x++) {
            const across = Math.abs(y - 15.5) / 15.5;
            const a = Math.max(Math.exp(-across * across * 7) * 0.5, across < 0.12 ? 1 : 0) * (1 - 0.55 * (x / 255)) * Math.min(1, (255 - x) / 30);
            const o = (y * 256 + x) * 4;
            img.data[o] = 255;
            img.data[o + 1] = 226;
            img.data[o + 2] = 150;
            img.data[o + 3] = 255 * a;
          }
        g.putImageData(img, 0, 0);
      }),
      owned,
    );
    const quad = new PlaneGeometry(1, 1);
    quad.translate(0.5, 0, 0);
    for (let i = 0; i < 2; i++) {
      const m = new Mesh(quad, new MeshBasicMaterial({ map: run, blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: DoubleSide, fog: false }));
      m.renderOrder = 5;
      this.rails.push(m);
      this.group.add(m);
    }
    // The light on the cloth: the 2D view's own painting, small, laid over the bed.
    this.canvas = paint(POOL_W / 2, POOL_H / 2, () => {});
    this.sheetTex = tex(this.canvas, owned);
    this.sheet = new Mesh(new PlaneGeometry(POOL_W * M, POOL_H * M), new MeshBasicMaterial({ map: this.sheetTex, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    this.sheet.rotation.x = -Math.PI / 2;
    const c = pool3dPoint(POOL_W / 2, POOL_H / 2, 0.0022);
    this.sheet.position.set(c[0], c[1], c[2]);
    this.sheet.renderOrder = 2;
    this.group.add(this.sheet);
    for (let k = 0; k < 2; k++) {
      const geo = new BufferGeometry();
      const pos = new Float32Array(TRAIL * 2 * 3);
      const col = new Float32Array(TRAIL * 2 * 3);
      geo.setAttribute("position", new BufferAttribute(pos, 3));
      geo.setAttribute("color", new BufferAttribute(col, 3));
      const idx: number[] = [];
      for (let i = 0; i < TRAIL - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      geo.setIndex(idx);
      const mesh = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide, fog: false }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      this.trails.push({ mesh, pos, col });
      this.group.add(mesh);
    }
    this.group.visible = false;
    scene.add(this.group);
  }

  /** What the dimming turns down: every lamp, and the paint that no lamp lights (read once the scene is built). */
  watch(): void {
    this.scene.traverse((o) => {
      const l = o as SpotLight | HemisphereLight;
      if ((l as { isLight?: boolean }).isLight) this.lamps.push({ light: l, full: l.intensity });
      const mat = (o as Mesh).material as MeshBasicMaterial | undefined;
      if (mat?.isMeshBasicMaterial && !this.group.getObjectById(o.id) && !this.plain.some((q) => q.mat === mat)) this.plain.push({ mat, r: mat.color.r, g: mat.color.g, b: mat.color.b });
    });
  }

  private dim(k: number): void {
    if (k === this.dimmed) return;
    this.dimmed = k;
    for (const l of this.lamps) {
      l.light.intensity = l.full * (1 - 0.72 * k);
      // The lamps go cold as they go down.
      l.light.color.setRGB(...((l.light as { cold?: [number, number, number] }).cold ??= [l.light.color.r, l.light.color.g, l.light.color.b])).lerp({ r: 0.5, g: 0.82, b: 1 } as never, 0.5 * k);
    }
    for (const p of this.plain) p.mat.color.setRGB(p.r * (1 - 0.62 * k), p.g * (1 - 0.58 * k), p.b * (1 - 0.5 * k));
    this.scene.environmentIntensity = 1 - 0.72 * k;
  }

  draw(v: PoolEndView, trails: readonly (readonly { x: number; y: number }[])[], ballY: number, r: number): void {
    this.dim(v.dusk);
    this.trails.forEach((t, i) => this.streak(t, trails[i] ?? [], ballY * 0.35, r));
    const l = v.light;
    const k = l ? poolLightNow(l, v.still) : null;
    const lit = !!l && !!k && (k.flare > 0.01 || k.beam > 0.01);
    this.group.visible = lit || this.trails.some((t) => t.mesh.visible);
    this.sheet.visible = lit;
    for (const s of [this.glow, this.star, ...this.far, ...this.rails]) s.visible = lit;
    if (!lit) return;
    const p = pool3dPoint(l.pocket.x, l.pocket.y, POOL3D_RAIL_TOP);
    const size = l.win ? 0.95 : 0.55;
    this.glow.position.set(p[0], p[1], p[2]);
    this.glow.scale.setScalar(size * (0.8 + 0.2 * k.flare));
    this.glow.material.opacity = Math.min(1, k.flare);
    this.star.position.copy(this.glow.position);
    const star = l.win ? Math.max(0, (k.flare - 0.4) / 0.6) : 0;
    this.star.visible = star > 0.01;
    this.star.scale.setScalar(0.62 * (0.5 + 0.5 * star));
    this.star.material.opacity = star;
    poolRailRuns(l.pocket).forEach((run, i) => {
      const a = pool3dPoint(run.x0, run.y0, POOL3D_RAIL_TOP + 0.004);
      const b = pool3dPoint(run.x1, run.y1, POOL3D_RAIL_TOP + 0.004);
      const m = this.rails[i]!;
      const reach = 0.25 + 0.75 * Math.min(1, k.rails * 1.4);
      m.position.set(a[0], a[1], a[2]);
      m.rotation.set(-Math.PI / 2, 0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]));
      m.scale.set(Math.hypot(b[0] - a[0], b[2] - a[2]) * reach, l.win ? 0.12 : 0.08, 1);
      (m.material as MeshBasicMaterial).opacity = Math.min(1, k.rails);
      const f = this.far[i]!;
      const g = this.far[i + 2]!;
      const at = l.win ? k.rails * Math.max(0, reach * 2 - 1) : 0;
      f.visible = g.visible = at > 0.01;
      f.position.set(b[0], b[1], b[2]);
      f.scale.setScalar(0.5);
      f.material.opacity = 0.85 * at;
      g.position.copy(f.position);
      g.scale.setScalar(0.32);
      g.material.opacity = Math.max(0, (at - 0.4) / 0.6);
    });
    const c = this.canvas.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#000";
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    c.scale(0.5, 0.5);
    c.globalCompositeOperation = "lighter";
    paintPoolLight(c, l, k);
    this.sheetTex.needsUpdate = true;
  }

  private streak(t: { mesh: Mesh; pos: Float32Array; col: Float32Array }, pts: readonly { x: number; y: number }[], h: number, r: number): void {
    const n = Math.min(TRAIL, pts.length);
    t.mesh.visible = n > 2;
    if (n < 3) return;
    const from = pts.length - n;
    for (let i = 0; i < TRAIL; i++) {
      const j = Math.min(n - 1, i);
      const a = pts[from + Math.max(0, j - 1)]!;
      const b = pts[from + Math.min(n - 1, j + 1)]!;
      const p = pts[from + j]!;
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const k = j / (n - 1);
      const w = r * M * (0.12 + 0.3 * k);
      const q = pool3dPoint(p.x, p.y, h);
      const nx = (-(b.y - a.y) / d) * w;
      const nz = ((b.x - a.x) / d) * w;
      t.pos.set([q[0] + nx, q[1], q[2] + nz, q[0] - nx, q[1], q[2] - nz], i * 6);
      const c = 0.42 * k * k;
      t.col.set([c * 0.92, c, c * 0.92, c * 0.92, c, c * 0.92], i * 6);
    }
    t.mesh.geometry.getAttribute("position").needsUpdate = true;
    t.mesh.geometry.getAttribute("color").needsUpdate = true;
  }
}
