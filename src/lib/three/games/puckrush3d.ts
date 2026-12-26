/**
 * Puck Rush's 3D view (Dec 2026; display only, never read by the sim). The signed round-3 look (#752): the arena
 * air-hockey table seen low from behind your end, through the very camera the 2D renderer and the touch mapping use
 * (puckrushView.ts prCamera), so a piece is drawn at the same screen point either way and every touch maps the same.
 *
 * Scene frame (three.js, y up): table (x, y) at height h is (x, h, −y), in table units. The pieces come from the Blender
 * file (scripts/three-art/puckrush.py), each sized from the sim's own radii (the bounds rule: what is drawn is what
 * collides); the table, its rails and the goal are built here from the same numbers. The arena behind is the 2D
 * renderer's own painting (drawArena) on the background; the reach ring, the aim, the pills, the words and the finish
 * are the 2D overlay (drawPuckRushOverlay) drawn over this view.
 */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  type Material,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { arcadeFx } from "@/lib/arcade/arcadeFx.renderer";
import { drawingLive } from "@/lib/arcade/finishPlaque.renderer";
import {
  PR_KY, PR_LIVE, prMouth, PR_PILLAR_R, PR_PR, PR_READY, PR_SERVE, PR_U, prBarX, prDeal, prDealOf, prLevelAt, PUCKRUSH_REV_STICK, type PrState,
} from "@/lib/arcade/puckrush";
import {
  PR_TABLE, PUCKRUSH_FX, drawArena, drawPuckRushOverlay, prLiveView, prBarClock, prMalletAt, prPuckLift, prRailColour,
} from "@/lib/arcade/puckrush.renderer";
import { plSignedLook } from "@/lib/arcade/puckrushLook.renderer";
import { prCamera } from "@/lib/arcade/puckrushView";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type PropSet } from "../loader";
import type { ThreeView, ThreeViewModule } from "../view";
import { loadLook } from "./lookKit3d";
import { PUCKHALL_3D } from "./puckhall3d.data";
import { puckHallOn } from "./puckhall3d";
import { PUCKRUSH_3D_URL } from "./puckrush3d.data";

const tu = (v: number) => v / PR_U;
const camFor = (s: Readonly<PrState>) => (s.rev >= PUCKRUSH_REV_STICK ? "stick" : "play");

const SURFACE_DEEP = "#0A2A5C"; // design-lint-ignore: 3D game art
const SURFACE_MID = "#1A57A0"; // design-lint-ignore: 3D game art
const BODY = "#0B0F1A"; // design-lint-ignore: 3D game art
const RAIL = "#1B2233"; // design-lint-ignore: 3D game art
const NET = "#070A12"; // design-lint-ignore: 3D game art
const CYAN = "#40D8FF"; // design-lint-ignore: 3D game art
const RED = "#FF5A6E"; // design-lint-ignore: 3D game art
const LAMP_OFF = "#C9D2E3"; // design-lint-ignore: 3D game art
const LAMP_GOLD = "#FFD98A"; // design-lint-ignore: 3D game art

/** The playing surface's painting: the clear-coat blue, the air holes, the markings (table units → texture px). */
function paintSurface(goalHalf: number, keeperReach: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const { hw, hl } = PR_TABLE;
  const k = 256; // px a table unit
  const c = document.createElement("canvas");
  c.width = Math.round(2 * hw * k);
  c.height = Math.round(2 * hl * k);
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  // Table (tx, ty) → texture px: x from the left rail, y from the goal end (the plane's top edge is the far end).
  const X = (tx: number) => (tx + hw) * k;
  const Y = (ty: number) => (hl - ty) * k;
  const g = ctx.createLinearGradient(0, 0, c.width, 0);
  g.addColorStop(0, SURFACE_DEEP);
  g.addColorStop(0.5, SURFACE_MID);
  g.addColorStop(1, SURFACE_DEEP);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "rgba(4,14,34,0.6)";
  for (let ty = -hl + 0.06; ty < hl; ty += 0.0625) {
    for (let tx = -hw + 0.03; tx < hw; tx += 0.0625) {
      ctx.beginPath();
      ctx.arc(X(tx), Y(ty), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(139,240,168,0.85)";
  ctx.beginPath();
  ctx.moveTo(X(-hw), Y(0));
  ctx.lineTo(X(hw), Y(0));
  ctx.stroke();
  ctx.strokeStyle = "rgba(140,215,255,0.6)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(X(0), Y(0), 0.34 * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(X(0), Y(hl), (goalHalf + 0.12) * k, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(X(0), Y(-hl), 0.46 * k, Math.PI, Math.PI * 2);
  ctx.stroke();
  // The keeper's track, faint.
  ctx.strokeStyle = "rgba(140,215,255,0.25)";
  ctx.beginPath();
  ctx.moveTo(X(-keeperReach - 0.3), Y(tu(PR_KY)));
  ctx.lineTo(X(keeperReach + 0.3), Y(tu(PR_KY)));
  ctx.stroke();
  return c;
}

function propMesh(props: PropSet, name: string, swap: (m: Material) => Material): Mesh {
  const p = props.get(name);
  if (!p) return new Mesh(new BoxGeometry(2, 1, 2), new MeshStandardMaterial({ color: new Color(RAIL) }));
  const mats = (Array.isArray(p.material) ? p.material : [p.material]).map(swap);
  return new Mesh(p.geometry, mats.length === 1 ? mats[0]! : mats);
}

class PuckRushView implements ThreeView<PrState> {
  private readonly disposeLights: () => void;
  private readonly owned: { dispose(): void }[] = [];
  private readonly neon: MeshBasicMaterial;
  private readonly lamp: MeshBasicMaterial;
  private readonly eye: MeshBasicMaterial;
  private readonly keeper: Mesh;
  private readonly puck: Mesh;
  private readonly mallet: Mesh;
  private readonly bar: Mesh | null = null;
  private readonly pillars: Mesh[] = [];
  private readonly flood: PointLight;
  private backdrop: CanvasTexture | null = null;
  private backdropCanvas: HTMLCanvasElement | null = null;
  private backdropKey = "";

  constructor(
    private readonly host: NonNullable<ReturnType<typeof createHost>>,
    props: PropSet,
    state: Readonly<PrState>,
  ) {
    const scene = host.scene;
    // Every obstacle of the level is built once; each frame shows its serve's own (puckRev 2; puckRev 1: all of them).
    const deal = prDeal(state.seed, prLevelAt(state), state.rev);
    const rules = deal.rules;
    const { hw, hl, rail, railH } = PR_TABLE;
    this.disposeLights = host.renderer ? applyLighting(host.renderer, scene, "night", 10) : () => undefined;
    scene.background = new Color(BODY);
    this.flood = new PointLight(new Color("#F2F6FF"), 6, 12, 1.4); // design-lint-ignore: 3D game art (the arena's floods)
    this.flood.position.set(0, 3.2, -0.4);
    scene.add(this.flood);

    this.neon = new MeshBasicMaterial({ color: new Color(prRailColour(state as PrState)), toneMapped: false });
    this.lamp = new MeshBasicMaterial({ color: new Color(LAMP_OFF), toneMapped: false });
    this.eye = new MeshBasicMaterial({ color: new Color(CYAN), toneMapped: false });
    const rimLit = new MeshBasicMaterial({ color: new Color(CYAN), toneMapped: false });
    this.owned.push(this.neon, this.lamp, this.eye, rimLit);
    const swap = (m: Material): Material => {
      if (m.name === "keeper-rim" || m.name === "band") return rimLit;
      if (m.name === "keeper-eye") return this.eye;
      if (m.name === "lamp") return this.lamp;
      return m;
    };

    // The table: the body, the surface (its painting), the rails with their neon strips, the goal mouth.
    const add = (geo: BoxGeometry | PlaneGeometry, mat: Material, x: number, y: number, z: number): Mesh => {
      const mesh = new Mesh(geo, mat);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      this.owned.push(geo);
      return mesh;
    };
    const body = new MeshStandardMaterial({ color: new Color(BODY), metalness: 0.6, roughness: 0.35 });
    const railMat = new MeshStandardMaterial({ color: new Color(RAIL), metalness: 0.85, roughness: 0.22 });
    const netMat = new MeshBasicMaterial({ color: new Color(NET) });
    this.owned.push(body, railMat, netMat);
    add(new BoxGeometry(2 * (hw + rail) + 0.06, 0.34, 2 * (hl + rail) + 0.06), body, 0, -0.175, 0);
    const surfArt = paintSurface(tu(rules.goalHalf), tu(rules.reach));
    const surfTex = surfArt ? new CanvasTexture(surfArt) : null;
    if (surfTex) {
      surfTex.colorSpace = SRGBColorSpace;
      surfTex.anisotropy = 4;
      this.owned.push(surfTex);
    }
    const surfMat = new MeshStandardMaterial({ map: surfTex, color: surfTex ? new Color("#FFFFFF") : new Color(SURFACE_MID), roughness: 0.12, metalness: 0.1 }); // design-lint-ignore: 3D game art
    this.owned.push(surfMat);
    const surf = add(new PlaneGeometry(2 * hw, 2 * hl), surfMat, 0, 0, 0);
    surf.rotation.x = -Math.PI / 2;
    const gh = tu(prMouth(rules)); // the mouth's gap: the sim's scoring line
    // Side rails and your end's rail: full length; the far rail in two pieces either side of the mouth.
    add(new BoxGeometry(rail, railH, 2 * (hl + rail)), railMat, -hw - rail / 2, railH / 2, 0);
    add(new BoxGeometry(rail, railH, 2 * (hl + rail)), railMat, hw + rail / 2, railH / 2, 0);
    add(new BoxGeometry(2 * (hw + rail), railH, rail), railMat, 0, railH / 2, hl + rail / 2);
    const side = hw + rail - gh;
    add(new BoxGeometry(side, railH, rail), railMat, -(gh + side / 2), railH / 2, -hl - rail / 2);
    add(new BoxGeometry(side, railH, rail), railMat, gh + side / 2, railH / 2, -hl - rail / 2);
    // The neon strip along each rail's inner top edge.
    const strip = 0.014;
    add(new BoxGeometry(strip, strip, 2 * hl), this.neon, -hw + strip / 2, railH * 0.62, 0);
    add(new BoxGeometry(strip, strip, 2 * hl), this.neon, hw - strip / 2, railH * 0.62, 0);
    add(new BoxGeometry(2 * hw, strip, strip), this.neon, 0, railH * 0.62, hl - strip / 2);
    add(new BoxGeometry(hw - gh, strip, strip), this.neon, -(gh + (hw - gh) / 2), railH * 0.62, -hl + strip / 2);
    add(new BoxGeometry(hw - gh, strip, strip), this.neon, gh + (hw - gh) / 2, railH * 0.62, -hl + strip / 2);
    // The goal: a dark pocket behind the mouth.
    add(new BoxGeometry(2 * gh, 0.12, 0.18), netMat, 0, 0.0, -hl - 0.09);
    const beacon = propMesh(props, "beacon", swap);
    beacon.scale.setScalar(0.32);
    beacon.position.set(0, 0, -hl - 0.3);
    scene.add(beacon);

    // The pieces, sized from the sim's own radii.
    this.keeper = propMesh(props, "keeper", swap);
    const kr = tu(rules.keeperR);
    this.keeper.scale.set(kr, PR_TABLE.keeperH / 0.5, kr);
    scene.add(this.keeper);
    this.puck = propMesh(props, "puck", swap);
    const pr = tu(PR_PR);
    this.puck.scale.set(pr, PR_TABLE.puckH / 0.38, pr);
    scene.add(this.puck);
    this.mallet = propMesh(props, "mallet", swap);
    this.mallet.scale.setScalar(PR_TABLE.malletR);
    scene.add(this.mallet);
    for (const [px, py] of rules.pillars) {
      const p = propMesh(props, "pillar", swap);
      p.scale.set(tu(PR_PILLAR_R), 0.07, tu(PR_PILLAR_R));
      p.position.set(tu(px), 0, -tu(py));
      scene.add(p);
      this.pillars.push(p);
    }
    if (rules.bar) {
      const b = propMesh(props, "bar", swap);
      b.scale.set(tu(rules.bar.half), 0.06, 0.03);
      scene.add(b);
      this.bar = b;
    }
    if (host.software) liteMaterials(scene);
  }

  /** The arena behind (the 2D renderer's painting), repainted when the size or its mood changes. */
  private paintBackdrop(state: Readonly<PrState>, size: CanvasSize): void {
    const mood = `${size.width}x${size.height}:${state.ended}`;
    if (mood === this.backdropKey || typeof document === "undefined") return;
    this.backdropKey = mood;
    const c = this.backdropCanvas ?? document.createElement("canvas");
    this.backdropCanvas = c;
    c.width = Math.round(size.width * 2);
    c.height = Math.round(size.height * 2);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    drawArena(ctx, prCamera(size.width, size.height, camFor(state)), state as PrState, size.width, size.height);
    if (!this.backdrop) {
      this.backdrop = new CanvasTexture(c);
      this.backdrop.colorSpace = SRGBColorSpace;
      this.owned.push(this.backdrop);
      this.host.scene.background = this.backdrop;
    } else this.backdrop.needsUpdate = true;
  }

  draw(state: Readonly<PrState>, size: CanvasSize, ratio: number): void {
    const s = state as PrState;
    const deal = prDealOf(s);
    this.paintBackdrop(s, size);
    this.neon.color.set(prRailColour(s));
    const goalLit = s.ended === 1 || (s.out === 1 && s.tick - s.outTick < 50);
    this.lamp.color.set(goalLit ? LAMP_GOLD : s.ended === 2 ? RED : LAMP_OFF);
    this.eye.color.set(goalLit ? RED : CYAN);
    this.flood.color.set(s.ended === 1 ? LAMP_GOLD : s.ended === 2 ? "#C8A0B0" : "#F2F6FF"); // design-lint-ignore: 3D game art
    this.keeper.position.set(tu(s.kx), 0, -tu(PR_KY));
    this.puck.visible = !(s.phase === PR_SERVE && s.tick - s.phaseTick < 2);
    this.puck.position.set(tu(s.x), prPuckLift(s), -tu(s.y));
    this.puck.rotation.y = s.phase === PR_LIVE ? (s.tick * 0.05 * s.spin) % (Math.PI * 2) : 0;
    const m = prMalletAt(s, prLiveView());
    this.mallet.position.set(m.tx, 0, -m.ty);
    for (const p of this.pillars) p.visible = deal.rules.pillars.length > 0;
    if (this.bar) this.bar.visible = !!deal.rules.bar;
    if (this.bar && deal.rules.bar) {
      this.bar.position.set(tu(prBarX(deal, prBarClock(s))), 0, -tu(deal.rules.bar.y));
    }
    this.host.setCamera(prCamera(size.width, size.height, camFor(s)));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<PrState>, size: CanvasSize): void {
    const view = prLiveView();
    if (view) view.size = { width: size.width, height: size.height };
    // The live stage's frame (the 3D view is never a reveal's): the finish plaque draws.
    drawingLive(() => arcadeFx(ctx, PUCKRUSH_FX, state as PrState, () => drawPuckRushOverlay(ctx, state as PrState, size, view), size));
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.host.scene.remove(this.flood);
    this.flood.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

/** The view on a host and props (three-puckrush-check draws it on a host with no renderer). */
export function puckRushViewOn(host: NonNullable<ReturnType<typeof createHost>>, props: PropSet, state: Readonly<PrState>): ThreeView<PrState> {
  return new PuckRushView(host, props, state);
}

export const threeView: ThreeViewModule<PrState> = {
  // Today's stamp plays in the signed hall (puckhall3d.ts); the stamps before it keep the arena above.
  supports: () => true,
  preload: () =>
    loadLook(PUCKHALL_3D).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    if (plSignedLook(state)) {
      const parts = await loadLook(PUCKHALL_3D);
      const host = createHost(canvas, onLost);
      if (!host) return null;
      return puckHallOn(host, parts, state);
    }
    const props = await loadProps(PUCKRUSH_3D_URL);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new PuckRushView(host, props, state);
  },
};
