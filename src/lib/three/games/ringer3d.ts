/**
 * Ringer's 3D cabinet (alleyRollRev 3, the comeback; display only): the signed gallery's funfair machine
 * (docs/mockups/retired-return-dec-2026/alleyroll/ on draft PR 754) built from three.js's own shapes and painted
 * textures, so nothing is fetched but three.js. The maple lane with its brass-railed sides and the two chevron speed
 * lanes, the hump at the lip, the board leaning back with its 10 ring, the stepped tower and the two pockets, the
 * turning dais of cups with the called cup in gold, the back cushion's three panels, the marquee and its bulbs, and
 * the blue ball.
 *
 * Every piece stands where ringer3Layout.ts puts the sim's own shapes (scene units are the sim's px), and the camera is
 * the same matrices the 2D fallback and the pointer use (r3WorldCamera), so what is drawn is what collides and the
 * touch maps the same either way. It reads the state and never writes to it; the overlay (pills, tags, finishes, the
 * controls bar) is the 2D renderer's own `drawRinger3Overlay`.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from "three";

import {
  AR2_CUPS, AR2_POCKETS, AR2_POCKET_R, AR_BALL_R, AR_BOARD_D, AR_BOARD_HALF, AR_FLY, AR_LANE_HALF, AR_RAMP_Y, AR_ROLL, AR_WAIT,
  type ArState,
} from "@/lib/arcade/alleyroll";
import type { CanvasSize } from "@/lib/arcade/engine";
import {
  ALLEYROLL_REV_COMEBACK, arBoardPoints, AR3_LANES, AR3_LANE_Y0, AR3_LANE_Y1, AR3_PANEL_EDGE, AR3_PIN_R, AR3_PIN_Y, AR3_RING_CUPS, AR3_RING_CX,
  AR3_RING_CY, AR3_RING_H, ar3Cups, ar3LaneLit, type Ar3State,
} from "@/lib/arcade/ringer3";
import { drawNight, drawRinger3Overlay, r3BallPoint, r3BarHeight, r3Live, r3NewView, r3WorldCamera } from "@/lib/arcade/ringer3.renderer";
import { R3_BOARD_O, R3_HK, R3_LAMPS, R3_LEAN, r3Board, r3Lane, r3LampOn, type R3Lamp } from "@/lib/arcade/ringer3Layout";
import { createHost, type ThreeHost } from "../host";
import { loadLook } from "./lookKit3d";
import { RINGHALL_3D } from "./ringhall3d.data";
import { ringHallOn } from "./ringhall3d";
import { rlSignedLook } from "@/lib/arcade/ringerLook.renderer";
import { applyLighting, liteMaterials } from "../lighting";
import { mul, type CameraMatrices } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";

const NEAR = -400;
const MAPLE = "#ead2a2";
const LACQUER = "#6a1424";
const CREAM = "#f4e6c8";
const BRASS = "#d9a12a";
const CYAN = "#3fe8ff";

function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  draw(ctx);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const brass = () => new MeshStandardMaterial({ color: BRASS, metalness: 0.85, roughness: 0.3 });

/** The board's face: cream, the 10 ring's three brass circles and the labels (board x −130…130, y 0…300; 2 px a unit). */
function faceTexture(): CanvasTexture | null {
  const k = 2;
  const W = AR_BOARD_HALF * 2 * k;
  const H = AR_BOARD_D * k;
  return paint(W, H, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#f6ead0");
    g.addColorStop(1, "#e8d4ac");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const at = (x: number, y: number) => ({ x: (x + AR_BOARD_HALF) * k, y: H - y * k });
    const ten = AR2_CUPS[AR2_CUPS.length - 1]!;
    for (const r of [ten.r, ten.r - 22, ten.r - 34]) {
      const c = at(ten.cx, ten.cy);
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * k, 0, Math.PI * 2);
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = (r === ten.r ? 3 : 1.6) * k;
      ctx.stroke();
    }
    ctx.fillStyle = "#7a1a2a";
    ctx.font = `900 ${11 * k}px 'Archivo', system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const l = at(0, ten.cy - ten.r + 11);
    ctx.fillText("10", l.x, l.y);
    for (const pk of AR2_POCKETS) {
      const p = at(pk.x, pk.y - 30);
      ctx.fillText("100", p.x, p.y);
    }
  });
}

/** A terrace top's label (its points), painted on a small disc texture. */
function labelTexture(text: string, light: boolean): CanvasTexture | null {
  return paint(64, 32, (ctx) => {
    ctx.fillStyle = light ? "#f1e3c4" : "#7a1a2a";
    ctx.font = "900 22px 'Archivo', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 32, 17);
  });
}

/** The lane's maple boards (long grain lines). */
function mapleTexture(): CanvasTexture | null {
  const t = paint(256, 512, (ctx) => {
    ctx.fillStyle = MAPLE;
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = "rgba(150,110,60,0.2)";
    for (let x = 0; x < 256; x += 25.6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  });
  return t;
}

/** A speed lane's chevrons (cyan on dark teal). */
function chevronTexture(): CanvasTexture | null {
  return paint(64, 512, (ctx) => {
    ctx.fillStyle = "#0b2c36";
    ctx.fillRect(0, 0, 64, 512);
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 4;
    for (let y = 20; y < 512; y += 34) {
      ctx.beginPath();
      ctx.moveTo(8, y + 14);
      ctx.lineTo(32, y);
      ctx.lineTo(56, y + 14);
      ctx.stroke();
    }
  });
}

function marqueeTexture(): CanvasTexture | null {
  // The gallery's sign: a dark sign with a gold edge inside the lacquer box, the name in warm gold.
  return paint(512, 160, (ctx) => {
    ctx.fillStyle = LACQUER;
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = "#2b0810";
    ctx.beginPath();
    ctx.roundRect(26, 24, 460, 112, 22);
    ctx.fill();
    ctx.strokeStyle = "#e2b765";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#ffe3a1";
    ctx.font = "italic 900 80px 'Archivo', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("RINGER", 256, 84);
  });
}

/** A lamp's soft glow: a white radial fade, tinted by each sprite's colour and added over the scene. */
function glowTexture(): CanvasTexture | null {
  return paint(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.25, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}

/** A cup's profile: a short brass-lipped cup, open at the top (radius r, height h). */
function cupGeometry(r: number, h: number): LatheGeometry {
  const pts = [new Vector2(0, 0), new Vector2(r * 0.8, 0), new Vector2(r * 0.92, h * 0.5), new Vector2(r, h), new Vector2(r * 0.86, h), new Vector2(r * 0.7, h * 0.2), new Vector2(0, h * 0.2)];
  return new LatheGeometry(pts, 32);
}

/** The camera for the full canvas: the world camera (canvas less the controls bar) drawn in the canvas's top part. */
function fullCanvasCamera(size: CanvasSize): CameraMatrices {
  const cam = r3WorldCamera(size);
  const bar = r3BarHeight(size.height);
  const S = new Float64Array(16);
  S[0] = 1;
  S[5] = (size.height - bar) / size.height;
  S[13] = bar / size.height;
  S[10] = 1;
  S[15] = 1;
  const proj = mul(S, cam.proj);
  return { ...cam, proj, viewProj: mul(proj, cam.view), height: size.height };
}

class Ringer3dView implements ThreeView<ArState> {
  private board = new Group();
  private cups: Mesh[] = [];
  private cupMat = new MeshStandardMaterial({ color: CREAM, roughness: 0.45, metalness: 0.1 });
  private calledMat = new MeshStandardMaterial({ color: "#ffd75a", emissive: new Color("#b07a10"), emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.5 });
  private laneMats: MeshBasicMaterial[] = [];
  private panels: Mesh[] = [];
  private panelMat = new MeshStandardMaterial({ color: "#f08a92", roughness: 0.6 });
  private deadMat = new MeshStandardMaterial({ color: "#2a1418", roughness: 0.8 });
  private ball: Mesh;
  private shadow: Mesh;
  private pin: Mesh;
  private lamps: { lamp: R3Lamp; bulb: Mesh; halo: Sprite }[] = [];
  private dais: Mesh;
  private night: CanvasTexture | null = null;
  private nightKey = "";
  private disposeLights: () => void;
  private builtFor = -1;

  constructor(private host: ThreeHost, private rev: number = ALLEYROLL_REV_COMEBACK) {
    const scene = host.scene;
    scene.background = new Color("#0b0716");
    this.disposeLights = applyLighting(host.renderer, scene, "studio", 1400, { centre: [0, 0, -500], half: 520, mapSize: 1024, radius: 4 });

    // The lane, its sides and brass rails.
    const laneLen = AR_RAMP_Y - NEAR;
    const maple = mapleTexture();
    const lane = new Mesh(new BoxGeometry(AR_LANE_HALF * 2, 8, laneLen), new MeshStandardMaterial({ color: "#ffffff", map: maple, roughness: 0.55 }));
    lane.position.set(0, -4, -(NEAR + AR_RAMP_Y) / 2);
    lane.receiveShadow = true;
    scene.add(lane);
    for (const sx of [-1, 1]) {
      const side = new Mesh(new BoxGeometry(40, 26, laneLen), new MeshStandardMaterial({ color: "#c79a5e", roughness: 0.6 }));
      side.position.set(sx * (AR_LANE_HALF + 24), 13, -(NEAR + AR_RAMP_Y) / 2);
      side.receiveShadow = true;
      scene.add(side);
      const rail = new Mesh(new BoxGeometry(6, 3, laneLen), brass());
      rail.position.set(sx * (AR_LANE_HALF + 5), 27, -(NEAR + AR_RAMP_Y) / 2);
      scene.add(rail);
    }
    // The speed lanes.
    const chev = chevronTexture();
    for (const l of AR3_LANES) {
      const m = new MeshBasicMaterial({ color: "#ffffff", map: chev, transparent: true, opacity: 0.55 });
      const strip = new Mesh(new PlaneGeometry(l.x1 - l.x0, AR3_LANE_Y1 - AR3_LANE_Y0), m);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set((l.x0 + l.x1) / 2, 0.4, -(AR3_LANE_Y0 + AR3_LANE_Y1) / 2);
      scene.add(strip);
      this.laneMats.push(m);
    }
    // Expert's pin.
    this.pin = new Mesh(new CylinderGeometry(AR3_PIN_R, AR3_PIN_R + 1, 22, 20), brass());
    this.pin.castShadow = true;
    this.pin.visible = false;
    scene.add(this.pin);
    // The hump at the lip.
    const hump = new Mesh(new CylinderGeometry(16, 16, AR_LANE_HALF * 2 * 0.77, 24, 1, false, 0, Math.PI), new MeshStandardMaterial({ color: "#4a0a16", roughness: 0.5 }));
    hump.rotation.z = Math.PI / 2;
    hump.rotation.y = Math.PI / 2;
    hump.position.set(0, 0, -AR_RAMP_Y);
    scene.add(hump);

    // The board, leaning back: local x across, y up the board, z off its face (heights × R3_HK).
    const b = this.board;
    b.position.set(R3_BOARD_O[0], R3_BOARD_O[1], R3_BOARD_O[2]);
    b.rotation.x = -R3_LEAN;
    scene.add(b);
    const frame = new Mesh(new BoxGeometry((AR_BOARD_HALF + 16) * 2, AR_BOARD_D + 58, 10), new MeshStandardMaterial({ color: LACQUER, roughness: 0.35, metalness: 0.15 }));
    frame.position.set(0, (AR_BOARD_D + 42) / 2, -5.2);
    b.add(frame);
    const face = new Mesh(new PlaneGeometry(AR_BOARD_HALF * 2, AR_BOARD_D), new MeshStandardMaterial({ color: "#ffffff", map: faceTexture(), roughness: 0.7 }));
    face.position.set(0, AR_BOARD_D / 2, 0);
    face.receiveShadow = true;
    b.add(face);
    // The tower's terraces, each up to its rim, with a brass lip and its label.
    const terraces = [...AR2_CUPS].filter((c) => c.h > 0).sort((p, q) => p.h - q.h);
    terraces.forEach((cup, i) => {
      const top = i === terraces.length - 1;
      const h = cup.h * R3_HK;
      const t = new Mesh(new CylinderGeometry(cup.r, cup.r + 1, h, 64), new MeshStandardMaterial({ color: top ? "#5a1a24" : "#f7ead0", roughness: 0.5 }));
      t.rotation.x = Math.PI / 2;
      t.position.set(cup.cx, cup.cy, h / 2);
      t.castShadow = true;
      t.receiveShadow = true;
      b.add(t);
      const lip = new Mesh(new TorusGeometry(cup.r, 1.2, 8, 64), brass());
      lip.position.set(cup.cx, cup.cy, h);
      b.add(lip);
      const lt = labelTexture(String(arBoardPoints(this.rev, cup.points)), top);
      if (lt) {
        const label = new Mesh(new PlaneGeometry(20, 10), new MeshBasicMaterial({ map: lt, transparent: true }));
        label.position.set(0, top ? cup.cy : cup.cy - cup.r + 7, h + 0.3);
        b.add(label);
      }
    });
    // The pockets: a black hole the size the ball drops in (its catch radius plus the ball's) with a brass rim.
    for (const pk of AR2_POCKETS) {
      const hole = new Mesh(new CircleGeometry(AR2_POCKET_R + AR_BALL_R, 40), new MeshBasicMaterial({ color: "#050307" }));
      hole.position.set(pk.x, pk.y, 0.3);
      b.add(hole);
      const rim = new Mesh(new TorusGeometry(AR2_POCKET_R + AR_BALL_R, 1.6, 8, 40), brass());
      rim.position.set(pk.x, pk.y, 0.4);
      b.add(rim);
    }
    // The back cushion's three panels.
    for (let p = 0; p < 3; p++) {
      const x0 = p === 0 ? -AR_BOARD_HALF : p === 1 ? -AR3_PANEL_EDGE : AR3_PANEL_EDGE;
      const x1 = p === 0 ? -AR3_PANEL_EDGE : p === 1 ? AR3_PANEL_EDGE : AR_BOARD_HALF;
      const panel = new Mesh(new BoxGeometry(x1 - x0 - 1, 6, 4 * R3_HK), this.panelMat);
      panel.position.set((x0 + x1) / 2, AR_BOARD_D + 3, 2 * R3_HK);
      b.add(panel);
      this.panels.push(panel);
    }
    // The dais the ring turns on (sized for the round's rings when the first state arrives) and its cups.
    this.dais = new Mesh(new CylinderGeometry(1, 1, (AR3_RING_H - 3) * R3_HK, 64), new MeshStandardMaterial({ color: "#5a1020", roughness: 0.4, metalness: 0.1 }));
    this.dais.rotation.x = Math.PI / 2;
    this.dais.position.set(AR3_RING_CX, AR3_RING_CY, ((AR3_RING_H - 3) * R3_HK) / 2);
    this.dais.castShadow = true;
    b.add(this.dais);
    // The marquee above the board, with its bulbs.
    const mq = new Mesh(new BoxGeometry((AR_BOARD_HALF + 16) * 2, 90, 16), [
      new MeshStandardMaterial({ color: LACQUER }), new MeshStandardMaterial({ color: LACQUER }), new MeshStandardMaterial({ color: LACQUER }),
      new MeshStandardMaterial({ color: LACQUER }), new MeshStandardMaterial({ color: "#ffffff", map: marqueeTexture(), roughness: 0.6 }),
      new MeshStandardMaterial({ color: LACQUER }),
    ]);
    mq.position.set(0, AR_BOARD_D + 105, 6);
    b.add(mq);
    // The cabinet's lamps (ringer3Layout's R3_LAMPS, the 2D fallback's same list): a bright bulb and a soft additive glow each.
    const glow = glowTexture();
    for (const lamp of R3_LAMPS) {
      const bulb = new Mesh(new SphereGeometry(lamp.r, 12, 8), new MeshBasicMaterial({ color: lamp.colour }));
      bulb.position.set(lamp.p[0], lamp.p[1], lamp.p[2]);
      scene.add(bulb);
      const halo = new Sprite(new SpriteMaterial({ map: glow, color: "#ffdc96", transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }));
      halo.position.copy(bulb.position);
      halo.scale.set(lamp.r * 9, lamp.r * 9, 1);
      scene.add(halo);
      this.lamps.push({ lamp, bulb, halo });
    }

    // The ball and its shadow.
    this.ball = new Mesh(new SphereGeometry(AR_BALL_R, 32, 20), new MeshPhysicalMaterial({ color: "#2f6bff", roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 }));
    this.ball.castShadow = true;
    scene.add(this.ball);
    this.shadow = new Mesh(new CircleGeometry(AR_BALL_R, 24), new MeshBasicMaterial({ color: "#140808", transparent: true, opacity: 0.35, side: DoubleSide }));
    scene.add(this.shadow);

    if (host.software) liteMaterials(scene);
  }

  /** The ring's cups for this round (built once; Expert's second ring adds six more). */
  private buildRing(s: Ar3State): void {
    const n = s.r3.rings.length * AR3_RING_CUPS;
    if (this.builtFor === n) return;
    for (const c of this.cups) this.board.remove(c);
    this.cups = [];
    const rimR = s.r3.catchR + AR_BALL_R;
    const outer = s.r3.rings[s.r3.rings.length - 1]!.r + rimR + 4;
    this.dais.scale.set(outer, 1, outer);
    const geo = cupGeometry(rimR, 3 * R3_HK);
    for (let i = 0; i < n; i++) {
      const cup = new Mesh(geo, this.cupMat);
      cup.rotation.x = Math.PI / 2;
      cup.castShadow = true;
      this.board.add(cup);
      this.cups.push(cup);
    }
    this.builtFor = n;
  }

  draw(state: Readonly<ArState>, size: CanvasSize, ratio: number): void {
    const s = state as Ar3State;
    if (!s.r3) return;
    this.buildRing(s);
    const view = r3Live.view ?? r3NewView();
    view.size = { width: size.width, height: size.height };
    // The night fair behind, painted once per size (the 2D fallback's own sky).
    const key = `${size.width}x${size.height}`;
    if (key !== this.nightKey) {
      this.night?.dispose();
      const bar = r3BarHeight(size.height);
      this.night = paint(Math.round(size.width), Math.round(size.height), (ctx) => {
        drawNight(ctx, size.width, size.height - bar);
        ctx.fillStyle = "#0b0716";
        ctx.fillRect(0, size.height - bar, size.width, bar);
      });
      if (this.night) this.host.scene.background = this.night;
      this.nightKey = key;
    }
    // The ring's cups where the sim has them now; the called one gold.
    const cups = ar3Cups(s.r3, s.tick);
    cups.forEach((c, i) => {
      const m = this.cups[i];
      if (!m) return;
      m.position.set(c.x / 256, c.y / 256, (AR3_RING_H - 3) * R3_HK);
      m.material = i === s.called && s.ended === 0 ? this.calledMat : this.cupMat;
    });
    AR3_LANES.forEach((_, i) => {
      const lit = ar3LaneLit(s.r3, i, s.tick);
      this.laneMats[i]!.opacity = lit ? 1 : 0.35;
    });
    this.panels.forEach((p, i) => {
      p.material = s.r3.dead === i ? this.deadMat : this.panelMat;
    });
    if (s.r3.pinX !== null) {
      this.pin.visible = true;
      this.pin.position.set(s.r3.pinX, 11, -AR3_PIN_Y);
    }
    const lit = s.ended === 1 ? 1 : s.ended === 2 ? -1 : 0;
    for (const { lamp, bulb, halo } of this.lamps) {
      const on = r3LampOn(lamp, s.tick, lit);
      const c = (bulb.material as MeshBasicMaterial).color;
      c.set(lamp.colour);
      c.multiplyScalar(0.25 + 0.75 * on);
      (halo.material as SpriteMaterial).opacity = 0.55 * on;
    }
    const p = r3BallPoint(s, view.release);
    this.ball.visible = !!p;
    this.shadow.visible = false;
    if (p) {
      this.ball.position.set(p[0], p[1], p[2]);
      const sh = s.phase === AR_FLY ? r3Board(s.x / 256, s.y / 256, 0.1) : s.phase === AR_ROLL || s.phase === AR_WAIT ? r3Lane(s.phase === AR_ROLL ? s.x / 256 : view.release, s.phase === AR_ROLL ? s.y / 256 : 0, 0.3) : null;
      if (sh) {
        this.shadow.visible = true;
        this.shadow.position.set(sh[0], sh[1], sh[2]);
        // Flat on the lane, or flat on the leaning board's face.
        this.shadow.rotation.set(s.phase === AR_FLY ? -R3_LEAN : -Math.PI / 2, 0, 0);
      }
    }
    this.host.setCamera(fullCanvasCamera(size));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<ArState>, size: CanvasSize): void {
    const s = state as Ar3State;
    if (s.ended === 2) {
      ctx.fillStyle = "rgba(10,2,6,0.45)";
      ctx.fillRect(0, 0, size.width, size.height - r3BarHeight(size.height));
    }
    drawRinger3Overlay(ctx, state, size, r3Live.view ?? r3NewView());
  }

  dispose(): void {
    this.disposeLights();
    this.night?.dispose();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<ArState> = {
  // Today's stamp plays in the signed cabinet (ringhall3d.ts); alleyRollRev 3 keeps the cabinet above.
  supports: (state) => (state.rev ?? 1) >= ALLEYROLL_REV_COMEBACK,
  preload: () =>
    loadLook(RINGHALL_3D).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    if ((state.rev ?? 1) < ALLEYROLL_REV_COMEBACK) return null;
    const signed = rlSignedLook(state);
    const parts = signed ? await loadLook(RINGHALL_3D) : null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return parts ? ringHallOn(host, parts, state as Ar3State) : new Ringer3dView(host, state.rev);
  },
};
