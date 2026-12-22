/**
 * Rally's 3D table (the Retro redesign, rallyRev 16; Joe's gallery #711, signed 14 Dec 2026; display only, never read
 * by the sim). The neon court seen from behind the paddle through rallyCourt.ts's camera, the same numbers the 2D
 * court (rallyCourt.renderer.ts) and the bounds check use, so a ball, a pad or the paddle is drawn exactly where the
 * sim has it: the lit court floor with its striped corner pads, the standing far wall with the pink pads, the side
 * rails and their gold bulbs, the gold targets lying on the court, the bumper posts, the capsule paddle and the balls
 * (spheres of the sim's radius resting on the court) with their shadows. No models: every piece is three.js's own
 * shapes and painted textures. The words, plates, HUD and finishes are the 2D court's overlay, drawn over this view.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import {
  RALLY_BUMPER_R,
  RALLY_GOLD_COUNT,
  RALLY_PADDLE_H,
  RALLY_TARGET_W,
  RALLY_V10_BONUS_R,
  RALLY_V16_BALL_R,
  RALLY_V16_KIND_CORNER,
  RALLY_WALL,
  rallyBonusLive,
  rallyBumperFromTick,
  rallyPaddleWOf,
  rallyPaddleY,
  rallyTargetLeft,
  rallyV16Corner,
  rallyWorldH,
  rallyWorldW,
  type RallyState,
} from "@/lib/arcade/rally";
import { RALLY_FAR_WALL_H, RALLY_RAIL_H, rallyCourtCam, rallyCourtMatrices } from "@/lib/arcade/rallyCourt";
import { RC_BUMPER, RC_EDGE, RC_FLOOR_FAR, RC_FLOOR_NEAR, RC_GOLD, RC_PAD, RC_PADDLE, drawRallyCourtOverlay, rallyCourtEnd, rallyFinishPanels, rallyMainBall } from "@/lib/arcade/rallyCourt.renderer";
import { rallyAttackLit } from "@/lib/arcade/rallyAttack";
import { retroBall } from "@/lib/arcade/retro.renderer";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import type { ThreeView, ThreeViewModule } from "../view";

const NAVY = "#0B1630"; // design-lint-ignore: 3D game art
const BG = "#050C1C"; // design-lint-ignore: 3D game art
/** The paddle capsule's radius: half its sim depth, so the capsule fills the sim's box (RALLY_PADDLE_H deep). */
export const RALLY3D_PADDLE_R = RALLY_PADDLE_H / 2;

/** The court floor painted top-down, far wall at the top: the gallery's blue, scan lines, the two service lines. */
function floorTexture(W: number, yF: number, yN: number, corners: boolean): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const k = 2;
  const c = document.createElement("canvas");
  c.width = W * k;
  c.height = (yN - yF) * k;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, RC_FLOOR_FAR);
  g.addColorStop(1, RC_FLOOR_NEAR);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 0; y < c.height; y += 12 * k) ctx.fillRect(0, y, c.width, 3 * k);
  const L = yN - yF;
  const third = Math.round(L * 0.36) * k;
  const twoThirds = Math.round(L * 0.66) * k;
  ctx.fillStyle = "rgba(220,235,255,0.55)";
  ctx.fillRect(RALLY_WALL * k, third, (W - 2 * RALLY_WALL) * k, 2);
  ctx.fillRect(RALLY_WALL * k, twoThirds, (W - 2 * RALLY_WALL) * k, 2);
  ctx.fillRect((W / 2) * k - 1, third, 2, twoThirds - third);
  // The corner pads: the sim's boxes, striped, cyan-edged.
  const corner = rallyV16Corner(W);
  const ch = (corner.y - yF) * k;
  for (const x0 of corners ? [0, (W - corner.w) * k] : []) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, 0, corner.w * k, ch);
    ctx.clip();
    ctx.fillStyle = "rgba(54,226,245,0.16)";
    ctx.fillRect(x0, 0, corner.w * k, ch);
    ctx.strokeStyle = "rgba(54,226,245,0.22)";
    ctx.lineWidth = 3 * k;
    for (let d = -200; d < 260; d += 22) {
      ctx.beginPath();
      ctx.moveTo(x0 + d * k, 0);
      ctx.lineTo(x0 + (d + 120) * k, ch);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = RC_EDGE;
    ctx.lineWidth = 2 * k;
    ctx.strokeRect(x0 + k, k, corner.w * k - 2 * k, ch - 2 * k);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * A ball's face, painted as the 2D court paints it (retroBall: the pixel-stepped rim and its light core), for a sprite:
 * a sprite stands parallel to the screen, so through the off-axis camera it stays round, its outline exactly the sim's
 * sphere's (centre at the ball's height, radius RALLY_V16_BALL_R).
 */
function ballTexture(colour: string, core: string): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  retroBall(ctx, 32, 32, 32, colour, core);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function glowMat(colour: string, intensity = 1): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: new Color(colour), emissive: new Color(colour), emissiveIntensity: intensity, roughness: 0.35, metalness: 0.1 });
}

/** A soft round glow: white at the centre fading to nothing at the edge (tinted by its material). */
function haloTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

class RallyView implements ThreeView<RallyState> {
  private readonly disposeLights: () => void;
  private readonly owned: { dispose(): void }[] = [];
  private readonly pads: Mesh[] = [];
  private readonly finishes: Mesh[] = [];
  private readonly targets: Mesh[] = [];
  private readonly bumpers: Mesh[] = [];
  private readonly golds: Sprite[] = [];
  private readonly shadows: Mesh[] = [];
  private readonly ball: Sprite;
  private readonly cornerGlow: Mesh[] = [];
  private readonly cornerLights: PointLight[] = [];
  private readonly targetHalos: Mesh[] = [];
  private readonly haloMat: MeshBasicMaterial;
  private readonly paddleBody: Mesh;
  private readonly paddleCaps: Mesh[] = [];
  private readonly W: number;
  private readonly worldH: number;
  private camKey = "";

  constructor(private readonly host: ThreeHost, state: Readonly<RallyState>) {
    const scene = host.scene;
    const W = (this.W = rallyWorldW(state));
    const worldH = (this.worldH = rallyWorldH(state));
    const cam = rallyCourtCam(W, worldH, 390, 776);
    const { yF, yN } = cam;
    const L = yN - yF;
    scene.background = new Color(BG);
    this.disposeLights = applyLighting(host.renderer, scene, "night", 2000);
    const own = <T extends { dispose(): void }>(x: T): T => (this.owned.push(x), x);

    // The floor.
    const tex = floorTexture(W, yF, yN, !state.atk);
    if (tex) own(tex);
    const floor = new Mesh(own(new PlaneGeometry(W, L)), own(new MeshStandardMaterial({ map: tex, color: new Color("#FFFFFF"), roughness: 0.55, metalness: 0.05, emissive: new Color("#0A2244"), emissiveIntensity: 0.5 })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(W / 2, 0, yF + L / 2);
    scene.add(floor);
    // The corner pads' light: always faintly lit (the scoring zones read at a glance), brighter while a corner placement
    // shows (Joe's review of #761, 18 Dec 2026). Each plane is the sim's corner box exactly; a cyan lamp over each
    // corner washes the court round it (light only: it draws no shape of its own).
    const corner = rallyV16Corner(W);
    const cg = own(new PlaneGeometry(corner.w, corner.y - yF));
    for (const side of state.atk ? [] : [0, 1]) {
      const m = new Mesh(cg, own(new MeshBasicMaterial({ color: new Color("#BFF6FF"), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })));
      m.rotation.x = -Math.PI / 2;
      m.position.set(side ? W - corner.w / 2 : corner.w / 2, 0.3, (yF + corner.y) / 2);
      scene.add(m);
      this.cornerGlow.push(m);
      const lamp = new PointLight(new Color(RC_EDGE), 0, corner.w * 1.8, 0);
      lamp.position.set(side ? W - corner.w / 2 : corner.w / 2, 26, (yF + corner.y) / 2);
      scene.add(lamp);
      this.cornerLights.push(lamp);
    }

    // The side rails, their cyan edges and gold bulbs; the far wall; the near edge's bulbs.
    const navy = own(new MeshStandardMaterial({ color: new Color(NAVY), roughness: 0.7 }));
    const edge = own(glowMat(RC_EDGE, 1.4));
    const railGeo = own(new BoxGeometry(RALLY_WALL, RALLY_RAIL_H, L));
    const edgeGeo = own(new BoxGeometry(1.5, 1.5, L));
    for (const side of [0, 1]) {
      const rail = new Mesh(railGeo, navy);
      rail.position.set(side ? W - RALLY_WALL / 2 : RALLY_WALL / 2, RALLY_RAIL_H / 2, yF + L / 2);
      scene.add(rail);
      const e = new Mesh(edgeGeo, edge);
      e.position.set(side ? W - RALLY_WALL : RALLY_WALL, RALLY_RAIL_H, yF + L / 2);
      scene.add(e);
    }
    const wall = new Mesh(own(new BoxGeometry(W, RALLY_FAR_WALL_H, 8)), navy);
    wall.position.set(W / 2, RALLY_FAR_WALL_H / 2, yF - 4);
    scene.add(wall);
    const wallTop = new Mesh(own(new BoxGeometry(W, 2, 2)), edge);
    wallTop.position.set(W / 2, RALLY_FAR_WALL_H, yF);
    scene.add(wallTop);
    const wallFoot = new Mesh(own(new BoxGeometry(W, 1.5, 1.5)), edge);
    wallFoot.position.set(W / 2, 0.5, yF);
    scene.add(wallFoot);
    const bulbGeo = own(new SphereGeometry(2.6, 8, 6));
    const bulbMat = own(glowMat(RC_GOLD, 2));
    const spots: [number, number, number][] = [];
    for (let y = yF + 24; y < yN; y += 44) spots.push([-14, RALLY_RAIL_H, y], [W + 14, RALLY_RAIL_H, y]);
    for (let x = 6; x < W; x += 22) spots.push([x, 1, yN + 10]);
    const bulbs = new InstancedMesh(bulbGeo, bulbMat, spots.length);
    const m4 = new Matrix4();
    spots.forEach((p, i) => bulbs.setMatrixAt(i, m4.makeTranslation(p[0], p[1], p[2])));
    scene.add(bulbs);

    // The pink pads on the far wall's face (the sim's 44 px, moved each frame to the live spots).
    const padGeo = own(new BoxGeometry(RALLY_TARGET_W, RALLY_FAR_WALL_H - 18, 3));
    const padMat = own(glowMat(RC_PAD, 1.1));
    for (let i = 0; i < 2; i++) {
      const p = new Mesh(padGeo, padMat);
      p.position.set(0, 8 + (RALLY_FAR_WALL_H - 18) / 2, yF + 1.5);
      scene.add(p);
      this.pads.push(p);
    }
    // rallyRev 17's finish panels on the far wall (the sim's widths, moved each frame to their places).
    for (const f of rallyFinishPanels(state)) {
      const m = new Mesh(own(new BoxGeometry(f.w, RALLY_FAR_WALL_H - 8, 3)), own(glowMat(f.colour, 1.1)));
      m.position.set(0, RALLY_FAR_WALL_H / 2, yF + 1.5);
      scene.add(m);
      this.finishes.push(m);
    }
    // The gold targets lying on the court (the sim's radius), three rings.
    const ringOuter = own(new CircleGeometry(RALLY_V10_BONUS_R, 40));
    const ringMid = own(new RingGeometry(RALLY_V10_BONUS_R * 0.4, RALLY_V10_BONUS_R * 0.66, 40));
    // The disc in flat, untoned gold (the mockup's saturated gold, not washed pale by the lights).
    const gold = own(new MeshBasicMaterial({ color: new Color(RC_GOLD), toneMapped: false }));
    // A soft gold halo on the court round each live target, breathing (Joe's review of #761, 18 Dec 2026): a glow, as
    // the 2D paddle's, additive and fading to nothing; the disc itself stays the sim's circle (bounds rule).
    const haloTex = haloTexture();
    if (haloTex) own(haloTex);
    this.haloMat = own(new MeshBasicMaterial({ map: haloTex, color: new Color(RC_GOLD), transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    const haloGeo = own(new PlaneGeometry(RALLY_V10_BONUS_R * 5, RALLY_V10_BONUS_R * 5));
    const dark = own(new MeshBasicMaterial({ color: new Color("#5A3A00") }));
    for (let i = 0; i < (state.bonus ?? []).length; i++) {
      const t = new Mesh(ringOuter, gold);
      t.rotation.x = -Math.PI / 2;
      const inner = new Mesh(ringMid, dark);
      inner.position.z = 0.2;
      t.add(inner);
      t.visible = false;
      scene.add(t);
      this.targets.push(t);
      const halo = new Mesh(haloGeo, this.haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.visible = false;
      scene.add(halo);
      this.targetHalos.push(halo);
    }
    // The bumpers: violet posts.
    const postGeo = own(new CylinderGeometry(RALLY_BUMPER_R, RALLY_BUMPER_R, 22, 28));
    const postMat = own(glowMat(RC_BUMPER, 0.8));
    for (let i = 0; i < 2; i++) {
      const b = new Mesh(postGeo, postMat);
      b.visible = false;
      scene.add(b);
      this.bumpers.push(b);
    }
    // The paddle: a capsule (a cylinder and two caps) filling the sim's box.
    const capMat = own(new MeshStandardMaterial({ color: new Color(RC_PADDLE), emissive: new Color(RC_PADDLE), emissiveIntensity: 0.9, roughness: 0.2 }));
    this.paddleBody = new Mesh(own(new CylinderGeometry(RALLY3D_PADDLE_R, RALLY3D_PADDLE_R, 1, 20)), capMat);
    this.paddleBody.rotation.z = Math.PI / 2;
    scene.add(this.paddleBody);
    const capGeo = own(new SphereGeometry(RALLY3D_PADDLE_R, 16, 12));
    for (let i = 0; i < 2; i++) {
      const c = new Mesh(capGeo, capMat);
      scene.add(c);
      this.paddleCaps.push(c);
    }
    // The balls, spheres of the sim's radius, and their shadows.
    const sprite = (colour: string, core: string): SpriteMaterial => {
      const map = ballTexture(colour, core);
      if (map) own(map);
      return own(new SpriteMaterial({ map, color: new Color("#FFFFFF"), toneMapped: false }));
    };
    const orange = sprite(rallyMainBall(state).colour, rallyMainBall(state).core);
    const goldBall = sprite(RC_GOLD, "#FFF6C8");
    this.ball = new Sprite(orange);
    this.ball.scale.set(2 * RALLY_V16_BALL_R, 2 * RALLY_V16_BALL_R, 1);
    scene.add(this.ball);
    for (let i = 0; i < RALLY_GOLD_COUNT; i++) {
      const g = new Sprite(goldBall);
      g.scale.set(2 * RALLY_V16_BALL_R, 2 * RALLY_V16_BALL_R, 1);
      g.visible = false;
      scene.add(g);
      this.golds.push(g);
    }
    const shadowGeo = own(new CircleGeometry(RALLY_V16_BALL_R * 0.9, 20));
    const shadowMat = own(new MeshBasicMaterial({ color: new Color("#000000"), transparent: true, opacity: 0.35, depthWrite: false }));
    for (let i = 0; i < RALLY_GOLD_COUNT + 1; i++) {
      const s = new Mesh(shadowGeo, shadowMat);
      s.rotation.x = -Math.PI / 2;
      s.visible = false;
      scene.add(s);
      this.shadows.push(s);
    }
    if (host.software) liteMaterials(scene);
  }

  draw(state: Readonly<RallyState>, size: CanvasSize, ratio: number): void {
    const key = `${size.width}x${size.height}`;
    if (key !== this.camKey) {
      this.camKey = key;
      this.host.setCamera(rallyCourtMatrices(rallyCourtCam(this.W, this.worldH, size.width, size.height)));
    }
    const s = state as RallyState;
    const live = s.live ?? [];
    // A slow breath for the lit pieces (display only; still under reduced motion).
    const pulse = reducedMotion() ? 0.5 : 0.5 + 0.5 * Math.sin((s.tick * Math.PI * 2) / 60);
    this.pads.forEach((p, i) => {
      const spot = live[i];
      p.visible = spot !== undefined;
      if (spot !== undefined) p.position.x = rallyTargetLeft(s.spots ?? [], spot) + RALLY_TARGET_W / 2;
    });
    const chance = !!s.atk && rallyAttackLit(s);
    rallyFinishPanels(s).forEach((f, i) => {
      const m = this.finishes[i]!;
      m.position.x = f.left + f.w / 2;
      (m.material as MeshStandardMaterial).emissiveIntensity = chance ? 1.1 : 0.12;
      (m.material as MeshStandardMaterial).color.set(chance ? f.colour : NAVY);
    });
    (s.bonus ?? []).forEach((t, n) => {
      const m = this.targets[n];
      if (!m) return;
      const on = rallyBonusLive(s, n, s.tick);
      m.visible = on;
      m.position.set(t.x, 0.4, t.y);
      const halo = this.targetHalos[n];
      if (halo) {
        halo.visible = on;
        halo.position.set(t.x, 0.25, t.y);
      }
    });
    this.haloMat.opacity = 0.55 + 0.35 * pulse;
    const posts: [{ x: number; y: number } | undefined, number][] = [[s.bumper, rallyBumperFromTick(s, 0)], [s.bumper2, rallyBumperFromTick(s, 1)]];
    posts.forEach(([b, from], i) => {
      const m = this.bumpers[i]!;
      m.visible = !!b && s.tick >= from;
      if (b) m.position.set(b.x, 11, b.y);
    });
    const place = s.placeAt && s.tick - s.placeAt < 54 && s.placeKind === RALLY_V16_KIND_CORNER ? s.placeX ?? 0 : null;
    this.cornerGlow.forEach((m, side) => {
      const lit = place !== null && (side ? place >= this.W / 2 : place < this.W / 2);
      (m.material as MeshBasicMaterial).opacity = lit ? 0.7 : 0.22 + 0.06 * pulse;
      const lamp = this.cornerLights[side];
      if (lamp) lamp.intensity = lit ? 1.8 : 0.7;
    });
    // The paddle over its box: from x − w/2 to x + w/2, its top edge on the paddle line.
    const w = rallyPaddleWOf(s);
    const py = rallyPaddleY(s) + RALLY3D_PADDLE_R;
    this.paddleBody.scale.y = Math.max(1, w - 2 * RALLY3D_PADDLE_R);
    this.paddleBody.position.set(s.paddleX, RALLY3D_PADDLE_R, py);
    this.paddleCaps[0]!.position.set(s.paddleX - w / 2 + RALLY3D_PADDLE_R, RALLY3D_PADDLE_R, py);
    this.paddleCaps[1]!.position.set(s.paddleX + w / 2 - RALLY3D_PADDLE_R, RALLY3D_PADDLE_R, py);
    // The balls: the main one (hidden through its serve blink and once a won run's finish shows), the gold ones.
    const R = RALLY_V16_BALL_R;
    const { ended, won } = rallyCourtEnd(s);
    const serveLeft = (s.relaunch ?? 0) > s.tick ? (s.relaunch ?? 0) - s.tick : 0;
    const showMain = !(ended && won) && (serveLeft === 0 || Math.floor(serveLeft / 8) % 2 === 0);
    this.ball.visible = showMain;
    this.ball.position.set(s.x / 256, R, s.y / 256);
    const sh0 = this.shadows[0]!;
    sh0.visible = showMain;
    sh0.position.set(s.x / 256, 0.5, s.y / 256);
    this.golds.forEach((m, i) => {
      const g = s.golds[i];
      m.visible = !!g;
      const sh = this.shadows[i + 1]!;
      sh.visible = !!g;
      if (g) {
        m.position.set(g.x / 256, R, g.y / 256);
        sh.position.set(g.x / 256, 0.5, g.y / 256);
      }
    });
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<RallyState>, size: CanvasSize): void {
    drawRallyCourtOverlay(ctx, state as RallyState, size);
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<RallyState> = {
  supports: (state) => !!state.place,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (!state.place) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new RallyView(host, state);
  },
};
