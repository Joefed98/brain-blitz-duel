/**
 * Codebreaker's board in 3D (Logic, Dec 2026, Joe's signed round-3 mockup; display only). A puzzle has no sim: this view
 * draws only the picture the stage already decided (CbBoardSpec, the same one the 2D painter draws) on a canvas laid
 * under the DOM, whose row numbers, key words, tap targets and tray stay on top and take every touch. Built from
 * three.js primitives in code on the 3D engine's host, lighting and projection (src/lib/three/), as Safe Cracker's vault.
 *
 * Frames: the board's CSS px (x right, y down) are the brass's plane, CSS (x, y) → scene (x, 0, y); the scene's +y comes
 * out of the screen (projection.ts topDownPose), and the camera draws the brass 1:1 under the DOM.
 *
 * Joe's sign-off: "tone the brass hot spot down so empty rows and the lit row number read". The brass is a satin metal
 * (roughness 0.55, so the key light spreads into a broad soft sheen rather than a hot spot), lit by the warm "lamp"
 * preset at a lower key, and every empty hole and mark pit is a dark well that reads against it.
 */
import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { CB_PEG_ART, cbGlyphPath, type CbBoardSpec, type CodebreakerBoardModule, type CodebreakerBoardView } from "../codebreakerBoardTypes";
import { SOFTWARE_RATIO, createHost, type ThreeHost } from "../host";
import { applyLighting } from "../lighting";
import { cameraMatrices, topDownPose } from "../projection";

/** The board's own colours (game art, DESIGN.md section 9; never page chrome). */
const ART = {
  walnut: "#3b2414", // design-lint-ignore: 3D game art (the walnut case)
  brass: "#b68a3e", // design-lint-ignore: 3D game art (the brass)
  well: "#0d0703", // design-lint-ignore: 3D game art (a hole's well)
  lip: "#e6c483", // design-lint-ignore: 3D game art (a hole's lip)
  ebony: "#0e0b08", // design-lint-ignore: 3D game art (the marks box)
  pit: "#4a3f33", // design-lint-ignore: 3D game art (an empty mark pit)
  gold: "#e2c07a", // design-lint-ignore: 3D game art (the marks' gold)
  teal: "#2ed3b7", // design-lint-ignore: 3D game art (the lit row)
  winGold: "#ffd27a", // design-lint-ignore: 3D game art (the winning row)
  red: "#ff5a6e", // design-lint-ignore: 3D game art (the padlock's red light)
  steel: "#aeb4bd", // design-lint-ignore: 3D game art (the padlock)
  shackle: "#8c929b", // design-lint-ignore: 3D game art (the padlock's shackle)
  smoke: "#2a2420", // design-lint-ignore: 3D game art (the reveal's smoky glass)
  clear: "#0b0d12", // design-lint-ignore: 3D game art (behind everything)
} as const;

const FOV = 24;
/** The software tier's metals, as a share of their colour (Lambert has no metal). */
const SOFTWARE_METAL_DIM = 0.82;

/** A colour's etched shape, painted once on a small transparent canvas (the peg top's decal). */
function glyphTexture(c: number): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  const art = CB_PEG_ART[c] ?? CB_PEG_ART[0]!;
  const path = cbGlyphPath(art.glyph);
  const s = 34;
  ctx.translate(64, 64);
  ctx.fillStyle = "rgb(255 255 255 / 0.92)"; // design-lint-ignore: 3D game art (a peg's etched shape)
  ctx.beginPath();
  if (path.ring) {
    ctx.arc(0, 0, path.ring[0] * s, 0, Math.PI * 2);
    ctx.arc(0, 0, path.ring[1] * s, 0, Math.PI * 2, true);
  }
  for (const poly of path.polys) {
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
    ctx.closePath();
  }
  ctx.fill("evenodd");
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * The brass's brushed finish with one broad, faint sheen at its upper left (at most 9% lighter: Joe's sign-off toned the
 * hot spot down so the empty rows and the lit row number read), painted once on a canvas and stretched over the plate.
 */
function brassTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, "#b08640"); // design-lint-ignore: 3D game art (the brass, lit side)
  g.addColorStop(0.6, "#97722f"); // design-lint-ignore: 3D game art (the brass)
  g.addColorStop(1, "#73521c"); // design-lint-ignore: 3D game art (the brass, shade)
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  const sheen = ctx.createRadialGradient(77, 150, 0, 77, 150, 360);
  sheen.addColorStop(0, "rgb(255 240 210 / 0.09)"); // design-lint-ignore: 3D game art (the faint sheen)
  sheen.addColorStop(1, "rgb(255 240 210 / 0)"); // design-lint-ignore: 3D game art (the faint sheen)
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 2) {
    const a = 0.025 + ((y * 7919) % 13) / 13 * 0.035;
    ctx.fillStyle = y % 4 ? `rgb(255 244 220 / ${a.toFixed(3)})` : `rgb(40 24 4 / ${a.toFixed(3)})`; // design-lint-ignore: 3D game art (brushing)
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

class CodebreakerBoard implements CodebreakerBoardView {
  private readonly fixed = new Group();
  private readonly live = new Group();
  private key = "";
  private undoLights: (() => void) | null = null;
  private readonly geos = new Map<string, BufferGeometry>();
  private readonly mats = new Map<string, Material>();
  private glow: PointLight | null = null;

  constructor(private readonly host: ThreeHost) {
    host.renderer.setClearColor(new Color(ART.clear), 0);
    host.scene.add(this.fixed, this.live);
  }

  private geo(key: string, make: () => BufferGeometry): BufferGeometry {
    let g = this.geos.get(key);
    if (!g) this.geos.set(key, (g = make()));
    return g;
  }

  private mat<M extends Material>(key: string, make: () => M): M {
    let m = this.mats.get(key) as M | undefined;
    if (!m) {
      m = make();
      const x = m as unknown as MeshStandardMaterial;
      if (this.host.software && x.isMeshStandardMaterial) {
        // The light tier (lighting.ts liteMaterials' rule, made once a material here so nothing is converted a frame):
        // Lambert with the same colour, its metals a little darker (Lambert has no metal), and its own glow kept.
        const lam = new MeshLambertMaterial({ color: x.color.clone().multiplyScalar(x.metalness >= 0.5 ? SOFTWARE_METAL_DIM : 1), transparent: x.transparent, opacity: x.opacity, emissive: x.emissive, emissiveIntensity: x.emissiveIntensity });
        x.dispose();
        m = lam as unknown as M;
      }
      this.mats.set(key, m);
    }
    return m;
  }

  private cast<T extends Object3D>(o: T): T {
    o.castShadow = !this.host.software;
    o.receiveShadow = !this.host.software;
    return o;
  }

  /** The parts that move only with the layout: the case, the brass, the wells, the marks boxes, the key strip. */
  private build(sp: CbBoardSpec): void {
    this.clearGroup(this.fixed);
    const brass = this.mat("brass", () => new MeshStandardMaterial({ color: new Color(ART.brass), metalness: 0.72, roughness: 0.55 }));
    const plateMat = this.mat("plate", () => new MeshStandardMaterial({ color: new Color("#ffffff"), map: brassTexture(), metalness: 0.4, roughness: 0.62 })); // design-lint-ignore: 3D game art (the texture carries the colour)
    const walnut = this.mat("walnut", () => new MeshStandardMaterial({ color: new Color(ART.walnut), metalness: 0, roughness: 0.7 }));
    const ebony = this.mat("ebony", () => new MeshStandardMaterial({ color: new Color(ART.ebony), metalness: 0, roughness: 0.6 }));
    const well = this.mat("well", () => new MeshBasicMaterial({ color: new Color(ART.well) }));
    const lip = this.mat("lip", () => new MeshStandardMaterial({ color: new Color(ART.lip), metalness: 0.8, roughness: 0.35 }));
    const caseBox = new Mesh(new RoundedBoxGeometry(sp.w, 16, sp.h, 3, 12), walnut);
    caseBox.position.set(sp.w / 2, -10, sp.h / 2);
    this.fixed.add(this.cast(caseBox));
    const pw = sp.w - 2 * sp.F, ph = sp.h - 2 * sp.F;
    const plate = new Mesh(new BoxGeometry(pw, 4, ph), plateMat);
    plate.position.set(sp.w / 2, -2, sp.F + ph / 2);
    this.fixed.add(this.cast(plate));
    // The engraved lines between rows.
    const ruleMat = this.mat("rule", () => new MeshBasicMaterial({ color: new Color("#3c260a"), transparent: true, opacity: 0.55 })); // design-lint-ignore: 3D game art (an engraved line)
    for (const y of sp.rules) {
      const r = new Mesh(new BoxGeometry(pw - 12, 0.5, 1), ruleMat);
      r.position.set(sp.w / 2, 0.2, y);
      this.fixed.add(r);
    }
    for (const [x0, y0, x1, y1] of sp.inlays) {
      const m = new Mesh(new BoxGeometry(x1 - x0, 1, y1 - y0), ebony);
      m.position.set((x0 + x1) / 2, 0.3, (y0 + y1) / 2);
      this.fixed.add(this.cast(m));
    }
    // The marks box's empty pits: small dim dots, no lit lip (so a pit never reads as a ring mark).
    const pit = this.mat("pit", () => new MeshBasicMaterial({ color: new Color(ART.pit) }));
    for (const [x, y, r] of sp.pits) {
      const dot = new Mesh(this.geo(`pit${r.toFixed(1)}`, () => new CircleGeometry(r, 16)), pit);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(x, 0.85, y);
      this.fixed.add(dot);
    }
    const holes = sp.slots.map(([x, y, d]) => [x, y, Math.max(4, d * 0.16)] as const);
    for (const [x, y, r] of holes) {
      const ring = new Mesh(this.geo(`lip${r.toFixed(1)}`, () => new TorusGeometry(r * 1.04, Math.max(0.7, r * 0.16), 8, 24)), lip);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 0.4, y);
      const w = new Mesh(this.geo(`well${r.toFixed(1)}`, () => new CircleGeometry(r, 24)), well);
      w.rotation.x = -Math.PI / 2;
      w.position.set(x, 0.45, y);
      this.fixed.add(ring, w);
    }
    const [kx0, ky0, kx1, ky1] = sp.keyStrip;
    const strip = new Mesh(new BoxGeometry(kx1 - kx0, 1, ky1 - ky0), ebony);
    strip.position.set((kx0 + kx1) / 2, 0.3, (ky0 + ky1) / 2);
    this.fixed.add(this.cast(strip));
    this.undoLights?.();
    const half = Math.max(sp.w, sp.h) * 0.75;
    this.undoLights = applyLighting(this.host.renderer, this.host.scene, "studio", 1000, !this.host.software ? { centre: [sp.w / 2, 0, sp.h / 2], half, mapSize: 1024, radius: 3 } : undefined);
    this.glow = new PointLight(new Color(ART.winGold), 0, sp.h * 1.6, 1.2);
    this.glow.position.set(sp.w / 2, 120, sp.h / 2);
    this.fixed.add(this.glow);
    this.host.setCamera(cameraMatrices(topDownPose(sp.w, sp.h, { fovY: FOV }), sp.w, sp.h));
  }

  /** The parts that change as the round goes: the pegs, the marks, the lit row, the lid and the padlock. */
  private dress(sp: CbBoardSpec): void {
    this.live.clear();
    const goldMat = this.mat("gold", () => new MeshStandardMaterial({ color: new Color(ART.gold), metalness: 1, roughness: 0.25 }));
    if (sp.hi) {
      const win = sp.hi.kind === "win";
      const col = win ? ART.winGold : ART.teal;
      const edge = this.mat(`hi${sp.hi.kind}`, () => new MeshBasicMaterial({ color: new Color(col) }));
      const wash = this.mat(`wash${sp.hi.kind}`, () => new MeshBasicMaterial({ color: new Color(col), transparent: true, opacity: win ? 0.22 : 0.14 }));
      const [px0, , px1] = sp.plate;
      const w = px1 - px0 - 6, h = sp.hi.y1 - sp.hi.y0, cx = (px0 + px1) / 2, cz = (sp.hi.y0 + sp.hi.y1) / 2;
      const fill = new Mesh(new BoxGeometry(w, 0.2, h), wash);
      fill.position.set(cx, 0.6, cz);
      this.live.add(fill);
      for (const [bx, bz, bw, bh] of [[cx, sp.hi.y0, w, 2], [cx, sp.hi.y1, w, 2], [px0 + 3, cz, 2, h], [px1 - 3, cz, 2, h]] as const) {
        const b = new Mesh(new BoxGeometry(bw, 0.4, bh), edge);
        b.position.set(bx, 0.7, bz);
        this.live.add(b);
      }
    }
    for (const p of sp.pegs) {
      const r = (p.d / 2) * (p.k <= 0 ? 0 : 0.55 + 0.45 * (1 - Math.pow(1 - Math.min(1, p.k), 3)));
      if (r <= 0.5) continue;
      const art = CB_PEG_ART[p.c] ?? CB_PEG_ART[0]!;
      const glass = this.mat(`glass${p.c}${p.smoky ? "s" : ""}`, () =>
        new MeshPhysicalMaterial({ color: new Color(p.smoky ? ART.smoke : art.base).lerp(new Color(art.lo), p.smoky ? 0 : 0.45), metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new Color(p.smoky ? ART.smoke : art.lo), emissiveIntensity: p.smoky ? 0.1 : 0.22 }),
      );
      const collar = new Mesh(this.geo("collar", () => new TorusGeometry(1, 0.1, 10, 32)), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.scale.setScalar(r * 0.94);
      collar.position.set(p.x, 1, p.y);
      const dome = new Mesh(this.geo("dome", () => new SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), glass);
      dome.scale.set(r * 0.9, r * 0.55, r * 0.9);
      dome.position.set(p.x, 1, p.y);
      this.live.add(this.cast(collar), this.cast(dome));
      const tex = this.glyphMat(p.c, p.smoky);
      if (tex) {
        const decal = new Mesh(this.geo("decal", () => new CircleGeometry(1, 32)), tex);
        decal.rotation.x = -Math.PI / 2;
        decal.scale.setScalar(r * 0.9);
        decal.position.set(p.x, 1 + r * 0.56, p.y);
        this.live.add(decal);
      }
    }
    for (const m of [...sp.marks, ...sp.key]) {
      const r = m.r * (m.kind === "dash" ? 1 : m.k);
      if (r <= 0.3) continue;
      let o: Mesh;
      if (m.kind === "bead") {
        o = new Mesh(this.geo("bead", () => new SphereGeometry(1, 20, 12)), goldMat);
        o.scale.set(r, r * 0.7, r);
      } else if (m.kind === "ring") {
        o = new Mesh(this.geo("ring", () => new TorusGeometry(0.74, 0.22, 10, 28)), goldMat);
        o.rotation.x = Math.PI / 2;
        o.scale.setScalar(r);
      } else {
        o = new Mesh(this.geo("dash", () => new BoxGeometry(1.3, 0.3, 0.32)), goldMat);
        o.scale.setScalar(r);
      }
      o.position.set(m.x, 1 + (m.kind === "dash" ? 0 : r * 0.3), m.y);
      this.live.add(this.cast(o));
    }
    // The lid over the code row: swung up and back towards the case as it opens.
    const lid = sp.lid;
    if (lid.open < 1) {
      const brass = this.mat("brass", () => new MeshStandardMaterial({ color: new Color(ART.brass), metalness: 0.72, roughness: 0.55 }));
      const d = lid.y1 - lid.y0;
      const hinge = new Group();
      hinge.position.set(0, 2, lid.y0);
      hinge.rotation.x = (-lid.open * Math.PI) / 2;
      const plate = new Mesh(new RoundedBoxGeometry(lid.x1 - lid.x0, 5, d, 2, 2), brass);
      plate.position.set((lid.x0 + lid.x1) / 2, 2.5, d / 2);
      hinge.add(this.cast(plate));
      this.live.add(hinge);
    }
    // The padlock.
    const lk = sp.lock;
    const body = this.mat(lk.red ? "lockRed" : "lock", () =>
      new MeshStandardMaterial({ color: new Color(lk.red ? ART.red : ART.steel), metalness: lk.red ? 0.3 : 0.9, roughness: 0.3, emissive: new Color(lk.red ? ART.red : "#000000"), emissiveIntensity: lk.red ? 0.6 : 0 }), // design-lint-ignore: 3D game art (no glow)
    );
    const steel = this.mat("shackle", () => new MeshStandardMaterial({ color: new Color(ART.shackle), metalness: 0.9, roughness: 0.35 }));
    const bw = lk.sz * 0.78, bh = lk.sz * 0.56;
    const box = new Mesh(new RoundedBoxGeometry(bw, 6, bh, 2, 2), body);
    box.position.set(lk.x, 6, lk.y + lk.sz * 0.12);
    const shackle = new Mesh(new TorusGeometry(bw * 0.3, Math.max(1.4, lk.sz * 0.09), 8, 20, Math.PI), steel);
    shackle.rotation.x = -Math.PI / 2;
    shackle.position.set(lk.x - lk.open * bw * 0.2, 9.5, lk.y + lk.sz * 0.12 - bh / 2 - lk.open * lk.sz * 0.22);
    shackle.rotation.z = lk.open * 0.7;
    this.live.add(this.cast(box), this.cast(shackle));
    if (this.glow) {
      this.glow.color.set(sp.light === "loss" ? ART.red : ART.winGold);
      this.glow.intensity = sp.light === "win" ? 1.4 : sp.light === "loss" ? 0.6 : 0;
      if (sp.light === "loss") this.glow.position.set(lk.x, 60, lk.y);
      else this.glow.position.set(sp.w / 2, 120, sp.hi ? (sp.hi.y0 + sp.hi.y1) / 2 : sp.h / 2);
    }
  }

  private glyphMat(c: number, smoky: boolean): Material | null {
    const key = `glyph${c}${smoky ? "s" : ""}`;
    if (this.mats.has(key)) return this.mats.get(key)!;
    const tex = glyphTexture(c);
    if (!tex) return null;
    const m = new MeshBasicMaterial({ map: tex, transparent: true, opacity: smoky ? 0.4 : 1, depthWrite: false, toneMapped: false });
    this.mats.set(key, m);
    return m;
  }

  private clearGroup(g: Group): void {
    const own = new Set<BufferGeometry>([...this.geos.values()]);
    g.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && !own.has(m.geometry)) m.geometry.dispose();
    });
    g.clear();
  }

  draw(sp: CbBoardSpec, ratio: number): void {
    const key = `${sp.w}|${sp.h}|${sp.slots.length}|${sp.pits.length}|${sp.inlays.length}`;
    if (key !== this.key) {
      this.key = key;
      this.build(sp);
    }
    this.clearGroup(this.live);
    this.dress(sp);
    // The board only redraws when something moves (a placed peg, a mark, the lid), so even the software tier draws it
    // at the full pixel ratio: the host's SOFTWARE_RATIO cut would blur the glyphs and the row's small marks.
    this.host.render(sp.w, sp.h, this.host.software ? ratio / SOFTWARE_RATIO : ratio);
  }

  dispose(): void {
    this.clearGroup(this.fixed);
    this.clearGroup(this.live);
    for (const g of this.geos.values()) g.dispose();
    for (const m of this.mats.values()) {
      (m as MeshBasicMaterial).map?.dispose();
      m.dispose();
    }
    this.undoLights?.();
    this.host.dispose();
  }
}

export const codebreakerBoard: CodebreakerBoardModule = {
  create(canvas, onLost) {
    const host = createHost(canvas, onLost, { alpha: true });
    if (!host) return null;
    return new CodebreakerBoard(host);
  },
};
