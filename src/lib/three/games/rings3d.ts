/**
 * Turntable's plate in 3D (ringsRev 5, comebacks build 2, 18 Dec 2026; display only). A puzzle has no sim: this view
 * draws only what the stage's pose says (ringsGearBoard.ts) on a canvas under the DOM tap layer, tags and finish words.
 * The signed gallery's scene (docs/mockups/retired-return-dec-2026/rings, source/games/rings.js) ported onto the
 * engine's host, lighting and projection: a lacquered walnut plate in a brass bezel with a brass stringing line, brass
 * gears (24 teeth, pinions 12) with cloisonné enamel faces and a jewel, brass marks with a coloured gem, the violet
 * pick halo, dashed lilac halos and white sparks on the rings a turn moves, a light veil over the still rings, a padlock,
 * turn arrows. Build fixes (design.md "Signed off"): marquetry fans fill the bare corners; the veil is lighter (0.22,
 * round 2's 0.4).
 *
 * Frames: plate unit (u, v) at height y → scene (cx + u·s, y·s, cz + v·s) in CSS px (ringsGearBoard.ts); the camera is
 * the layout's own (projection.ts), copied into three.js, so every ring sits exactly where the DOM maps taps.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  RepeatWrapping,
  RingGeometry,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";

import type { GearTrain } from "@/lib/duel/ringsGear";
import type { RingsGear3dModule, RingsGear3dView } from "../ringsGearGate";
import { GEAR_JEWEL, GEAR_MARK_D, gearAngle, gearCornerFans, type GearPlateLayout, type GearPlatePose, type GearRingPlace } from "../ringsGearBoard";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";

/** The plate's own colours (game art, DESIGN.md section 9; the 2D plate's, never page chrome). */
const ART = {
  walnut: "#5E321A", // design-lint-ignore: 3D game art (the walnut plate)
  grain: "#1C0B03", // design-lint-ignore: 3D game art (grain)
  brass: "#D9A94E", // design-lint-ignore: 3D game art (gears, marks, stringing)
  brassDark: "#A77A2C", // design-lint-ignore: 3D game art (bezel, screws)
  wire: "#E2B558", // design-lint-ignore: 3D game art (cloisonné wires)
  pick: "#C58CFF", // design-lint-ignore: 3D game art (the pick halo, the Pattern family's violet)
  dash: "#E9D4FF", // design-lint-ignore: 3D game art (the dashed halo on rings a turn moves)
  veil: "#05060C", // design-lint-ignore: 3D game art (the veil over still rings)
  lock: "#8F99B8", // design-lint-ignore: 3D game art (the padlock)
  white: "#FFFFFF", // design-lint-ignore: 3D game art (white under textures, sparks, the turned ring's arrow)
  lilac: "#D7B4FF", // design-lint-ignore: 3D game art (the touched rings' arrows)
  stray: "#FF3B5C", // design-lint-ignore: 3D game art (a stray mark at the buzzer)
  fan: "#8A5A30", // design-lint-ignore: 3D game art (the corner fans' lighter wood)
  clear: "#0C0A12", // design-lint-ignore: 3D game art (behind the plate)
} as const;

/** The veil's opacity over a still ring (round 2's 0.4 looked muddy: the signed build fix). */
const VEIL = 0.22;
/** The finish's exposures (the gallery's: 1.12 lit, 0.55 dimmed). */
const EXPOSURE = { win: 1.12, loss: 0.78, play: 1 } as const; // loss nearer the gallery (Joe, review of #767: dim a little less)

const std = (colour: string, rough: number, metal: number, extra: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) =>
  new MeshStandardMaterial({ color: new Color(colour), roughness: rough, metalness: metal, ...extra });

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return null;
  paint(g, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function shade(hex: string, k: number): string {
  const c = new Color(hex).multiplyScalar(k);
  return `#${c.getHexString()}`;
}

/** The walnut: long grain lines over the base (the gallery's woodTex). */
function walnutTexture(): CanvasTexture | null {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = ART.walnut;
    g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 240; i++) {
      const y = r() * h;
      g.strokeStyle = ART.grain;
      g.globalAlpha = 0.05 + r() * 0.18;
      g.lineWidth = 0.4 + r() * 1.4;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const yy = y + Math.sin(x * 0.012 + i) * 3 + Math.sin(x * 0.08 + i * 2) * 0.7;
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

/** A ring's cloisonné face (the gallery's faceTex): the key segment bright with a white rim and chevron toward +x. */
function faceTexture(colour: string, steps: number, seed: number): CanvasTexture | null {
  return canvasTex(512, 512, (c, w) => {
    const cx = w / 2;
    const seg = (Math.PI * 2) / steps;
    const r = rng(seed + 11);
    for (let k = 0; k < steps; k++) {
      const a0 = -seg / 2 + k * seg;
      c.beginPath();
      c.moveTo(cx, cx);
      c.arc(cx, cx, cx, -a0, -(a0 + seg), true);
      c.closePath();
      const gr = c.createRadialGradient(cx, cx, 20, cx, cx, cx);
      if (k === 0) {
        gr.addColorStop(0, shade(colour, 1.25));
        gr.addColorStop(0.6, colour);
        gr.addColorStop(1, shade(colour, 0.8));
      } else {
        const base = k % 2 ? 0.3 : 0.42;
        gr.addColorStop(0, shade(colour, base + 0.12));
        gr.addColorStop(1, shade(colour, base - 0.08));
      }
      c.fillStyle = gr;
      c.fill();
    }
    c.save();
    c.beginPath();
    c.moveTo(cx, cx);
    c.arc(cx, cx, cx, seg / 2, Math.PI * 2 - seg / 2);
    c.closePath();
    c.clip();
    for (let k = 0; k < 26; k++) {
      c.strokeStyle = `rgb(255 255 255 / ${0.05 + r() * 0.05})`; // design-lint-ignore: 3D game art (guilloché)
      c.lineWidth = 1.2;
      c.beginPath();
      for (let m = 0; m <= 180; m++) {
        const a = (m / 180) * Math.PI * 2;
        const rr = 40 + k * 8.6 + Math.sin(a * 24 + k * 0.6) * 3;
        const x = cx + Math.cos(a) * rr;
        const y = cx + Math.sin(a) * rr;
        if (m === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
    c.restore();
    const k0 = -seg / 2;
    c.strokeStyle = "rgb(255 255 255 / 0.95)"; // design-lint-ignore: 3D game art (the key segment's rim)
    c.lineWidth = 10;
    c.beginPath();
    c.arc(cx, cx, cx - 14, -k0 - 0.02, -(k0 + seg) + 0.02, true);
    c.stroke();
    c.fillStyle = "rgb(255 255 255 / 0.92)"; // design-lint-ignore: 3D game art (the chevron to the mark)
    c.beginPath();
    c.moveTo(cx + cx * 0.58, cx - cx * 0.11);
    c.lineTo(cx + cx * 0.8, cx);
    c.lineTo(cx + cx * 0.58, cx + cx * 0.11);
    c.lineTo(cx + cx * 0.64, cx);
    c.closePath();
    c.fill();
    c.strokeStyle = ART.wire;
    c.lineWidth = 8;
    for (let k = 0; k < steps; k++) {
      const a = -seg / 2 + k * seg;
      c.beginPath();
      c.moveTo(cx, cx);
      c.lineTo(cx + Math.cos(a) * cx, cx - Math.sin(a) * cx);
      c.stroke();
    }
    c.lineWidth = 6;
    c.beginPath();
    c.arc(cx, cx, cx * 0.3, 0, Math.PI * 2);
    c.stroke();
  });
}

/** A soft round glow for sprites (marks lit, sparks). */
function glowTexture(): CanvasTexture | null {
  return canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgb(255 255 255 / 1)"); // design-lint-ignore: 3D game art (glow)
    gr.addColorStop(0.35, "rgb(255 255 255 / 0.45)"); // design-lint-ignore: 3D game art (glow)
    gr.addColorStop(1, "rgb(255 255 255 / 0)"); // design-lint-ignore: 3D game art (glow)
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
}

/** The gear's outline (the gallery's gearShape): `n` teeth round R, a hole for the enamel face; plate units × `k`. */
function gearShape(R: number, n: number, hole: number, k: number): Shape {
  const s = new Shape();
  const ro = (R + 0.07) * k;
  const rr = (R - 0.07) * k;
  const p = (Math.PI * 2) / n;
  for (let k = 0; k < n; k++) {
    const a = k * p;
    const pts: [number, number][] = [
      [rr, a - p * 0.5],
      [rr, a - p * 0.3],
      [ro, a - p * 0.16],
      [ro, a + p * 0.16],
      [rr, a + p * 0.3],
    ];
    pts.forEach(([r, aa], m) => {
      const x = Math.cos(aa) * r;
      const y = Math.sin(aa) * r;
      if (k === 0 && m === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  const h = new Path();
  h.absarc(0, 0, hole * k, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

function roundRect(w: number, h: number, r: number): Shape {
  const s = new Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

interface RingParts {
  place: GearRingPlace;
  holder: Group;
  spin: Group;
  markGem: Mesh;
  markGemM: MeshStandardMaterial;
  markGlow: Sprite;
  halo: Mesh;
  moves: Group;
  veil: Mesh;
  lock: Group;
  arrow: Group;
  arrowKey: string;
}

class RingsGear3d implements RingsGear3dView {
  private readonly content = new Group();
  private rings: RingParts[] = [];
  private sparks = new Map<string, Sprite>();
  private key = "";
  private undoLights: (() => void) | null = null;
  private glow: CanvasTexture | null = null;

  constructor(private readonly host: ThreeHost) {
    host.renderer.setClearColor(new Color(ART.clear), 0);
    host.scene.add(this.content);
  }

  private build(train: GearTrain, l: GearPlateLayout): void {
    this.clear();
    const s = l.s;
    const shadows = !this.host.software;
    const cast = <T extends Object3D>(o: T): T => {
      o.castShadow = shadows;
      o.receiveShadow = shadows;
      return o;
    };
    const at = (o: Object3D, u: number, y: number, v: number) => o.position.set(l.cx + u * s, y * s, l.cz + v * s);
    const flat = (o: Object3D) => {
      o.rotation.x = -Math.PI / 2;
      return o;
    };
    const brass = std(ART.brass, 0.26, 1);
    const brassDark = std(ART.brassDark, 0.35, 1);
    this.glow = glowTexture();

    // The plate: a brass bezel, the walnut slab inside it, and a brass stringing line round its edge.
    const pw = l.pw * s;
    const ph = l.ph * s;
    const bezel = new Mesh(new ExtrudeGeometry(roundRect(pw, ph, 0.45 * s), { depth: 0.32 * s, bevelEnabled: true, bevelSize: 0.06 * s, bevelThickness: 0.06 * s, bevelSegments: 3 }), brassDark);
    flat(bezel);
    at(bezel, 0, -0.42, 0);
    this.content.add(cast(bezel));
    const wtex = walnutTexture();
    if (wtex) {
      wtex.wrapS = wtex.wrapT = RepeatWrapping;
      wtex.repeat.set(pw / (3.2 * s), ph / (3.2 * s));
    }
    const slab = new Mesh(
      new ExtrudeGeometry(roundRect(pw - 0.24 * s, ph - 0.24 * s, 0.36 * s), { depth: 0.08 * s, bevelEnabled: false }),
      new MeshPhysicalMaterial({ color: new Color(ART.white), map: wtex, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.35 }),
    );
    flat(slab);
    at(slab, 0, -0.04, 0);
    slab.receiveShadow = shadows;
    this.content.add(slab);
    const string = roundRect(pw - 0.42 * s, ph - 0.42 * s, 0.3 * s);
    string.holes.push(new Path(roundRect(pw - 0.5 * s, ph - 0.5 * s, 0.26 * s).getPoints(12).reverse()));
    const stringing = new Mesh(new ExtrudeGeometry(string, { depth: 0.012 * s, bevelEnabled: false }), brass);
    flat(stringing);
    at(stringing, 0, 0.045, 0);
    this.content.add(stringing);

    // The corner fans (the bare-corner build fix): lighter wood rays inside a brass arc, in each corner with room.
    const fanM = new MeshPhysicalMaterial({ color: new Color(ART.fan), roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    for (const f of gearCornerFans(l)) {
      // Plate (u, v) → shape (x, −y) once laid flat: the fan opens from its corner toward the plate's middle.
      const a0 = Math.atan2(f.sv, -f.su) - Math.PI / 4;
      const rays = 7;
      for (let k = 0; k < rays; k += 2) {
        const sh = new Shape();
        sh.moveTo(0, 0);
        sh.absarc(0, 0, f.r * s, a0 + (k / rays) * (Math.PI / 2), a0 + ((k + 1) / rays) * (Math.PI / 2), false);
        sh.lineTo(0, 0);
        const ray = new Mesh(new ExtrudeGeometry(sh, { depth: 0.01 * s, bevelEnabled: false }), fanM);
        flat(ray);
        at(ray, f.u, 0.042, f.v);
        this.content.add(ray);
      }
      const arc = new Mesh(new RingGeometry((f.r - 0.05) * s, f.r * s, 24, 1, a0, Math.PI / 2), brass);
      flat(arc);
      at(arc, f.u, 0.05, f.v);
      this.content.add(arc);
    }

    // The rings.
    for (const r of l.rings) {
      const colour = GEAR_JEWEL[r.i % GEAR_JEWEL.length]!;
      const R = r.R;
      const hole = r.kind === "B" ? 0.72 : 0.3;
      const holder = new Group();
      at(holder, r.u, 0, r.v);
      this.content.add(holder);
      const spin = new Group();
      holder.add(spin);
      const gear = new Mesh(new ExtrudeGeometry(gearShape(R, r.teeth, hole, s), { depth: 0.16 * s, bevelEnabled: true, bevelSize: 0.018 * s, bevelThickness: 0.018 * s, bevelSegments: 2, curveSegments: 6 }), brass);
      flat(gear);
      const gearRot = new Group();
      gearRot.rotation.y = r.phase - r.target;
      gearRot.add(cast(gear));
      spin.add(gearRot);
      const face = new Mesh(new CircleGeometry(hole * s, 64), new MeshPhysicalMaterial({ color: new Color(ART.white), map: faceTexture(colour, r.steps, r.i), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.55 }));
      flat(face);
      face.position.y = 0.06 * s;
      face.receiveShadow = shadows;
      spin.add(face);
      const hub = new Mesh(new CylinderGeometry(R * 0.16 * s, R * 0.19 * s, 0.16 * s, 32), brass);
      hub.position.y = 0.14 * s;
      spin.add(cast(hub));
      const screw = new Mesh(new BoxGeometry(R * 0.22 * s, 0.02 * s, 0.03 * s), brassDark);
      screw.position.y = 0.225 * s;
      spin.add(screw);
      const jewel = new Mesh(
        new SphereGeometry(R * 0.11 * s, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.04, clearcoat: 1, emissive: new Color(colour), emissiveIntensity: 0.35, metalness: 0.1 }),
      );
      jewel.position.set(hole * 0.78 * s, 0.07 * s, 0);
      spin.add(cast(jewel));

      // The mark on the plate: a brass arrowhead pointing at the ring, a coloured gem, a glow when lined up.
      const mark = new Group();
      const md = R + GEAR_MARK_D;
      at(mark, r.u + Math.cos(r.target) * md, 0.04, r.v - Math.sin(r.target) * md);
      mark.rotation.y = r.target;
      const tri = new Shape();
      tri.moveTo(-0.2 * s, 0);
      tri.lineTo(0.16 * s, 0.19 * s);
      tri.lineTo(0.16 * s, -0.19 * s);
      tri.closePath();
      const markBase = new Mesh(new ExtrudeGeometry(tri, { depth: 0.05 * s, bevelEnabled: true, bevelSize: 0.03 * s, bevelThickness: 0.02 * s }), brass);
      flat(markBase);
      mark.add(cast(markBase));
      const markGemM = std(colour, 0.3, 0, { emissive: new Color(colour), emissiveIntensity: 0.2 });
      const markGem = new Mesh(new CylinderGeometry(0.085 * s, 0.095 * s, 0.06 * s, 24), markGemM);
      markGem.position.set(0.04 * s, 0.08 * s, 0);
      mark.add(markGem);
      const markGlow = new Sprite(new SpriteMaterial({ map: this.glow, color: new Color(colour), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.9 }));
      markGlow.scale.set(0.9 * s, 0.9 * s, 1);
      markGlow.position.set(0, 0.2 * s, 0);
      markGlow.visible = false;
      mark.add(markGlow);
      this.content.add(mark);

      const halo = new Mesh(new RingGeometry((R + 0.1) * s, (R + 0.3) * s, 96), new MeshBasicMaterial({ color: new Color(ART.pick), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
      flat(halo);
      halo.position.y = 0.06 * s;
      halo.visible = false;
      holder.add(halo);
      const moves = new Group();
      const dashM = new MeshBasicMaterial({ color: new Color(ART.dash), transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false, side: DoubleSide });
      const nd = r.kind === "B" ? 18 : 10;
      for (let k = 0; k < nd; k++) {
        const d = new Mesh(new RingGeometry((R + 0.12) * s, (R + 0.22) * s, 8, 1, (k / nd) * Math.PI * 2, (Math.PI * 2) / nd / 1.8), dashM);
        flat(d);
        moves.add(d);
      }
      moves.position.y = 0.07 * s;
      moves.visible = false;
      holder.add(moves);
      const veil = new Mesh(new CircleGeometry((R + 0.1) * s, 48), new MeshBasicMaterial({ color: new Color(ART.veil), transparent: true, opacity: VEIL, depthWrite: false }));
      flat(veil);
      veil.position.y = 0.34 * s;
      veil.visible = false;
      holder.add(veil);
      const lock = new Group();
      const lockM = std(ART.lock, 0.3, 1);
      const body = new Mesh(new BoxGeometry(0.26 * s, 0.2 * s, 0.12 * s), lockM);
      body.position.y = 0.36 * s;
      const shackle = new Mesh(new TorusGeometry(0.08 * s, 0.025 * s, 8, 24, Math.PI), lockM);
      shackle.position.y = 0.46 * s;
      lock.add(cast(body), shackle);
      lock.visible = r.i === train.locked;
      holder.add(lock);
      const arrow = new Group();
      arrow.visible = false;
      holder.add(arrow);
      this.rings.push({ place: r, holder, spin, markGem, markGemM, markGlow, halo, moves, veil, lock, arrow, arrowKey: "" });
    }
    // A spark where each pair of rings meshes.
    for (const r of l.rings) {
      if (r.parent < 0) continue;
      const p = l.rings[r.parent]!;
      const t = p.R / (p.R + r.R);
      const sp = new Sprite(new SpriteMaterial({ map: this.glow, color: new Color(ART.white), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.95 }));
      sp.scale.set(1 * s, 1 * s, 1);
      at(sp, p.u + (r.u - p.u) * t, 0.3, p.v + (r.v - p.v) * t);
      sp.visible = false;
      this.content.add(sp);
      this.sparks.set(`${Math.min(r.i, p.i)}-${Math.max(r.i, p.i)}`, sp);
    }

    if (this.host.software) liteMaterials(this.content);
    this.undoLights?.();
    const half = Math.max(l.width, l.height) * 0.8;
    this.undoLights = applyLighting(this.host.renderer, this.host.scene, "lamp", 1000, shadows ? { centre: [l.cx, 0, l.cz], half, mapSize: 1024, radius: 3 } : undefined);
    this.host.setCamera(l.cam);
  }

  /** The turn arrow over a ring: an arc with a head, white on the turned ring, lilac on the rings it drives. */
  private setArrow(parts: RingParts, dir: number, colour: string, s: number): void {
    const key = `${dir}|${colour}`;
    if (parts.arrowKey === key) {
      parts.arrow.visible = true;
      return;
    }
    this.disposeTree(parts.arrow);
    parts.arrow.clear();
    parts.arrowKey = key;
    const R = parts.place.R * 0.6 * s;
    const pts: Vector3[] = [];
    const a0 = Math.PI * 0.75;
    for (let k = 0; k <= 24; k++) {
      const a = a0 - dir * 0.38 * Math.PI * (k / 24);
      pts.push(new Vector3(Math.cos(a) * R, 0.32 * s, -Math.sin(a) * R));
    }
    const m = new MeshBasicMaterial({ color: new Color(colour), toneMapped: false });
    parts.arrow.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.04 * s, 8, false), m));
    const end = pts[pts.length - 1]!;
    const dirv = end.clone().sub(pts[pts.length - 2]!).normalize();
    const cone = new Mesh(new ConeGeometry(0.11 * s, 0.24 * s, 16), m);
    cone.position.copy(end);
    cone.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dirv);
    parts.arrow.add(cone);
    parts.arrow.visible = true;
  }

  private disposeTree(root: Object3D): void {
    const geos = new Set<BufferGeometry>();
    const mats = new Set<Material>();
    root.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh && !(o as Sprite).isSprite) return;
      if (m.geometry && m.isMesh) geos.add(m.geometry);
      for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x) mats.add(x);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) {
      const map = (m as MeshStandardMaterial).map;
      if (map && map !== this.glow) map.dispose();
      m.dispose();
    }
  }

  private clear(): void {
    this.disposeTree(this.content);
    this.content.clear();
    this.rings = [];
    this.sparks.clear();
    this.glow?.dispose();
    this.glow = null;
  }

  draw(train: GearTrain, l: GearPlateLayout, pose: GearPlatePose, ratio: number): void {
    const key = `${train.rings.length}|${train.locked}|${l.width}|${l.height}|${l.s.toFixed(3)}|${l.pw.toFixed(3)}|${l.ph.toFixed(3)}`;
    if (key !== this.key) {
      this.key = key;
      this.build(train, l);
    }
    const s = l.s;
    this.rings.forEach((p, j) => {
      p.spin.rotation.y = gearAngle(p.place, pose.pos[j] ?? 0);
      const lined = pose.lined[j] === true;
      p.markGlow.visible = lined && pose.finish !== "loss";
      p.markGemM.emissiveIntensity = lined ? 1.6 : 0.15;
      p.markGemM.color.set(pose.finish === "loss" && !lined ? ART.stray : GEAR_JEWEL[j % GEAR_JEWEL.length]!);
      p.markGemM.emissive.set(pose.finish === "loss" && !lined ? ART.stray : GEAR_JEWEL[j % GEAR_JEWEL.length]!);
      p.halo.visible = pose.picked === j;
      p.moves.visible = pose.moves[j] === true;
      p.veil.visible = pose.still[j] === true;
      const way = pose.turning?.[j] ?? 0;
      if (way) this.setArrow(p, way, j === pose.turned ? ART.white : ART.lilac, s);
      else p.arrow.visible = false;
    });
    const lit = new Set(pose.sparks.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
    for (const [k, sp] of this.sparks) sp.visible = lit.has(k);
    this.host.renderer.toneMappingExposure = pose.finish === "win" ? EXPOSURE.win : pose.finish === "loss" ? EXPOSURE.loss : EXPOSURE.play;
    this.host.render(l.width, l.height, ratio);
  }

  dispose(): void {
    this.clear();
    this.undoLights?.();
    this.host.dispose();
  }
}

export const ringsGear3d: RingsGear3dModule = {
  create(canvas, onLost) {
    const host = createHost(canvas, onLost, { alpha: true });
    if (!host) return null;
    return new RingsGear3d(host);
  },
};
