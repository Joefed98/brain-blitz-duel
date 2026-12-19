/**
 * Codebreaker's board in 3D (Logic, Dec 2026, Joe's signed round-3 mockup; display only). A puzzle has no sim: this view
 * draws only the picture the stage already decided (CbBoardSpec, the same one the 2D painter draws) on a canvas laid
 * under the DOM, whose row numbers, key words, tap targets and tray stay on top and take every touch. Built from
 * three.js primitives in code on the 3D engine's host and projection (src/lib/three/), as Safe Cracker's vault.
 *
 * Frames: the board's CSS px (x right, y down) are the brass's plane, CSS (x, y) → scene (x, 0, y); the scene's +y comes
 * out of the screen (projection.ts topDownPose), and the camera draws the brass 1:1 under the DOM.
 *
 * The light (Joe's review of PR 773): the brass's polish (its toned-down warm hot spot, falloff, brushing and bevelled
 * edges) and the glass's depth and shine are painted by the same painter as the 2D board (codebreakerScene.ts) and laid
 * on the 3D shapes unlit, so every tier (a phone's GPU, the software light tier, which has no specular) shows the same lit
 * metal and glass. The brass is a texture on the plate, carrying the pegs' shadows; each peg is a glass dome whose top is
 * the painted peg seen from above (its UVs projected straight down), so it stands off the brass in the camera's
 * perspective; a bead mark is a small gold dome the same way; the lid swings up on its hinge and the padlock is steel.
 */
import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { drawCbMark, drawCbPeg, drawCodebreakerFittings, drawCodebreakerPlate } from "@/puzzles/codebreakerScene";
import type { CbBoardSpec, CbMarkDraw, CodebreakerBoardModule, CodebreakerBoardView } from "../codebreakerBoardTypes";
import { SOFTWARE_RATIO, createHost, type ThreeHost } from "../host";
import { applyLighting } from "../lighting";
import { cameraMatrices, topDownPose } from "../projection";

/** The board's own colours (game art, DESIGN.md section 9; never page chrome). */
const ART = {
  walnut: "#3b2414", // design-lint-ignore: 3D game art (the walnut case)
  red: "#ff5a6e", // design-lint-ignore: 3D game art (the padlock's red light)
  steel: "#aeb4bd", // design-lint-ignore: 3D game art (the padlock)
  shackle: "#8c929b", // design-lint-ignore: 3D game art (the padlock's shackle)
  clear: "#0b0d12", // design-lint-ignore: 3D game art (behind everything)
  brassHi: "#c9a05a", // design-lint-ignore: 3D game art (the lid, lit)
  brass: "#a47a36", // design-lint-ignore: 3D game art (the lid)
  brassLo: "#6a4a16", // design-lint-ignore: 3D game art (the lid, shade)
} as const;

const FOV = 24;
/** A painted peg's or bead's texture size (px). */
const PEG_TEX = 128;

/** A unit hemisphere (+y up) whose UVs look straight down on it, so a top-down painting sits on it as drawn. */
function domeGeometry(): BufferGeometry {
  const g = new SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = g.attributes["position"]!;
  const uv = g.attributes["uv"]!;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 2, 0.5 + pos.getZ(i) / 2);
  uv.needsUpdate = true;
  return g;
}

/** A small square canvas texture painted by `paint` in a `PEG_TEX` box (x, y and size in its px). */
function paintedTexture(paint: (ctx: CanvasRenderingContext2D) => void): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = cv.height = PEG_TEX;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  paint(ctx);
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  // The top-projected UVs run v up the scene's +z, the board's y down: flip so the painting reads as on the 2D board.
  tex.flipY = false;
  return tex;
}

class CodebreakerBoard implements CodebreakerBoardView {
  private readonly fixed = new Group();
  private readonly live = new Group();
  private key = "";
  private undoLights: (() => void) | null = null;
  private readonly geos = new Map<string, BufferGeometry>();
  private readonly mats = new Map<string, Material>();
  /** The lit brass, painted once a size and light, and the board texture it is copied into with the fittings. */
  private plateCanvas: HTMLCanvasElement | null = null;
  private plateKey = "";
  private boardCanvas: HTMLCanvasElement | null = null;
  private boardTex: CanvasTexture | null = null;
  private boardKey = "";

  constructor(private readonly host: ThreeHost) {
    host.renderer.setClearColor(new Color(ART.clear), 0);
    host.scene.add(this.fixed, this.live);
  }

  private geo(key: string, make: () => BufferGeometry): BufferGeometry {
    let g = this.geos.get(key);
    if (!g) this.geos.set(key, (g = make()));
    return g;
  }

  private mat<M extends Material>(key: string, make: () => M | null): M | null {
    if (this.mats.has(key)) return this.mats.get(key) as M;
    let m = make();
    if (!m) return null;
    const x = m as unknown as MeshStandardMaterial;
    if (this.host.software && x.isMeshStandardMaterial) {
      // The light tier (lighting.ts liteMaterials' rule, made once a material here so nothing is converted a frame).
      const lam = new MeshLambertMaterial({ color: x.color.clone(), emissive: x.emissive, emissiveIntensity: x.emissiveIntensity });
      x.dispose();
      m = lam as unknown as M;
    }
    this.mats.set(key, m);
    return m;
  }

  /** A painted, unlit material (a peg's glass, a bead, a ring, a dash): its light is in the painting. */
  private painted(key: string, paint: (ctx: CanvasRenderingContext2D) => void): MeshBasicMaterial | null {
    return this.mat(key, () => {
      const map = paintedTexture(paint);
      return map ? new MeshBasicMaterial({ map, transparent: true, toneMapped: false }) : null;
    });
  }

  /** The parts that move only with the layout: the walnut case under the brass, the board plane, the lights, the camera. */
  private build(sp: CbBoardSpec, ratio: number): void {
    this.clearGroup(this.fixed);
    const walnut = this.mat("walnut", () => new MeshStandardMaterial({ color: new Color(ART.walnut), metalness: 0, roughness: 0.7 }))!;
    const caseBox = new Mesh(new RoundedBoxGeometry(sp.w, 16, sp.h, 3, 12), walnut);
    caseBox.position.set(sp.w / 2, -8.2, sp.h / 2);
    this.fixed.add(caseBox);
    // The board: one plane carrying the painted case, brass and fittings, 1:1 under the DOM.
    if (typeof document !== "undefined") {
      this.boardCanvas = document.createElement("canvas");
      this.boardCanvas.width = Math.max(1, Math.round(sp.w * ratio));
      this.boardCanvas.height = Math.max(1, Math.round(sp.h * ratio));
      this.boardTex?.dispose();
      this.boardTex = new CanvasTexture(this.boardCanvas);
      this.boardTex.colorSpace = SRGBColorSpace;
      this.boardTex.anisotropy = 4;
      const face = new MeshBasicMaterial({ map: this.boardTex, transparent: true, toneMapped: false });
      this.mats.get("board")?.dispose();
      this.mats.set("board", face);
      const plane = new Mesh(new PlaneGeometry(sp.w, sp.h), face);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(sp.w / 2, 0, sp.h / 2);
      this.fixed.add(plane);
    }
    this.plateKey = "";
    this.boardKey = "";
    // The light only touches the steel padlock and the case's sides: the brass and glass carry their own (painted), with
    // the pegs' shadows, so no shadow map is drawn.
    this.undoLights?.();
    this.undoLights = applyLighting(this.host.renderer, this.host.scene, "studio", 1000);
    this.host.setCamera(cameraMatrices(topDownPose(sp.w, sp.h, { fovY: FOV }), sp.w, sp.h));
  }

  /** Repaints the board plane when what lies flat on it changed (the lit row, a pit, a peg's shadow, the light). */
  private paintBoard(sp: CbBoardSpec, ratio: number): void {
    const board = this.boardCanvas;
    const ctx = board?.getContext("2d");
    if (!board || !ctx || !this.boardTex) return;
    const plateKey = `${sp.w}|${sp.h}|${ratio}|${sp.light}|${sp.lid.y0}`;
    if (plateKey !== this.plateKey) {
      this.plateKey = plateKey;
      this.plateCanvas ??= document.createElement("canvas");
      this.plateCanvas.width = board.width;
      this.plateCanvas.height = board.height;
      const pc = this.plateCanvas.getContext("2d");
      if (pc) {
        pc.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawCodebreakerPlate(pc, sp);
      }
      this.boardKey = "";
    }
    const key = JSON.stringify([sp.hi, sp.pits.length, sp.pegs.map((p) => [p.x, p.y, Math.round(p.k * 8), p.smoky])]);
    if (key === this.boardKey) return;
    this.boardKey = key;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, board.width, board.height);
    if (this.plateCanvas) ctx.drawImage(this.plateCanvas, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawCodebreakerFittings(ctx, sp, true);
    this.boardTex.needsUpdate = true;
  }

  /** The parts that change as the round goes: the pegs, the marks, the lid and the padlock. */
  private dress(sp: CbBoardSpec): void {
    this.live.clear();
    const dome = this.geo("dome", domeGeometry);
    const disc = this.geo("disc", () => {
      const g = new CircleGeometry(1, 32);
      g.rotateX(-Math.PI / 2);
      // Top-down UVs, as the dome's.
      const pos = g.attributes["position"]!;
      const uv = g.attributes["uv"]!;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 2, 0.5 + pos.getZ(i) / 2);
      return g;
    });
    for (const p of sp.pegs) {
      const r = (p.d / 2) * (p.k <= 0 ? 0 : 0.55 + 0.45 * (1 - Math.pow(1 - Math.min(1, p.k), 3)));
      if (r <= 0.5) continue;
      const glass = this.painted(`peg${p.c}${p.smoky ? "s" : ""}`, (ctx) => drawCbPeg(ctx, { x: PEG_TEX / 2, y: PEG_TEX / 2, d: PEG_TEX - 2, c: p.c, k: 1, smoky: p.smoky }, false));
      if (!glass) continue;
      const m = new Mesh(dome, glass);
      m.scale.set(r, r * 0.46, r);
      m.position.set(p.x, 0.2, p.y);
      this.live.add(m);
    }
    for (const mk of [...sp.marks, ...sp.key]) this.addMark(mk, dome, disc);
    // The lid over the code row: swung up and back towards the case as it opens.
    const lid = sp.lid;
    if (lid.open < 1) {
      const brass = this.painted("lid", (ctx) => {
        const g = ctx.createLinearGradient(0, 0, PEG_TEX, PEG_TEX);
        g.addColorStop(0, ART.brassHi);
        g.addColorStop(0.55, ART.brass);
        g.addColorStop(1, ART.brassLo);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, PEG_TEX, PEG_TEX);
      });
      if (brass) {
        const d = lid.y1 - lid.y0;
        const hinge = new Group();
        hinge.position.set(0, 0.5, lid.y0);
        hinge.rotation.x = (-lid.open * Math.PI) / 2;
        const plate = new Mesh(new RoundedBoxGeometry(lid.x1 - lid.x0, 4, d, 2, 2), brass);
        plate.position.set((lid.x0 + lid.x1) / 2, 2, d / 2);
        hinge.add(plate);
        this.live.add(hinge);
      }
    }
    // The padlock.
    const lk = sp.lock;
    const body = this.mat(lk.red ? "lockRed" : "lock", () =>
      new MeshStandardMaterial({ color: new Color(lk.red ? ART.red : ART.steel), metalness: lk.red ? 0.3 : 0.9, roughness: 0.3, emissive: new Color(lk.red ? ART.red : "#000000"), emissiveIntensity: lk.red ? 0.6 : 0 }), // design-lint-ignore: 3D game art (no glow)
    )!;
    const steel = this.mat("shackle", () => new MeshStandardMaterial({ color: new Color(ART.shackle), metalness: 0.9, roughness: 0.35 }))!;
    const bw = lk.sz * 0.78, bh = lk.sz * 0.56;
    const box = new Mesh(new RoundedBoxGeometry(bw, 6, bh, 2, 2), body);
    box.position.set(lk.x, 4, lk.y + lk.sz * 0.12);
    const shackle = new Mesh(new TorusGeometry(bw * 0.3, Math.max(1.4, lk.sz * 0.09), 8, 20, Math.PI), steel);
    shackle.rotation.x = -Math.PI / 2;
    shackle.position.set(lk.x - lk.open * bw * 0.2, 7.5, lk.y + lk.sz * 0.12 - bh / 2 - lk.open * lk.sz * 0.22);
    shackle.rotation.z = lk.open * 0.7;
    this.live.add(box, shackle);
  }

  /** A mark: a bead is a small gold dome, a ring and a dash lie flat in the marks box; each painted as the 2D board's. */
  private addMark(mk: CbMarkDraw, dome: BufferGeometry, disc: BufferGeometry): void {
    const r = mk.r * (mk.kind === "dash" ? 1 : mk.k);
    if (r <= 0.3) return;
    const mat = this.painted(`mark-${mk.kind}`, (ctx) => drawCbMark(ctx, { x: PEG_TEX / 2, y: PEG_TEX / 2, r: PEG_TEX / 2 - 3, kind: mk.kind, k: 1 }));
    if (!mat) return;
    const m = new Mesh(mk.kind === "bead" ? dome : disc, mat);
    const s = r * (PEG_TEX / 2) / (PEG_TEX / 2 - 3);
    m.scale.set(s, mk.kind === "bead" ? s * 0.6 : 1, s);
    m.position.set(mk.x, 0.3, mk.y);
    this.live.add(m);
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
    const key = `${sp.w}|${sp.h}|${ratio}`;
    if (key !== this.key) {
      this.key = key;
      this.build(sp, ratio);
    }
    this.paintBoard(sp, ratio);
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
    this.boardTex?.dispose();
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
