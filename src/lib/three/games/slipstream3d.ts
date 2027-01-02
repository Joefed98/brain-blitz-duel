/**
 * Slipstream's 3D view (Sports, Dec 2026; display only, never read by the sim). Joe's signed-off gallery (#725, round
 * 3): the chase camera behind Captain Joulz's bike in the pack on the banked boards of the lit velodrome, the world
 * built from slipstreamView.ts's oval (slipstream3dWorld.ts), the HUD drawn over it (slipstreamHud.renderer.ts, the
 * same as the 2D view's).
 *
 * Everything follows the sim's state: your distance, lane, height on the banking, sprint and energy; the rivals'
 * scripted race (rivalAt); the slipstream you ride in; the open cover window; the moments (pops). The camera's lens
 * kicks and the finishes' animations keep a little display memory of their own (eased with the frame clock), which
 * never reaches the sim. The finishes (round 3):
 *  - first over the line: he coasts on, arms up; the camera stands ahead on the outside looking back at the line and
 *    the pack; the roof's lights turn gold, confetti over the line; the hanging board 1ST / YOU in gold;
 *  - a lower place: he sits up, head down; the camera rises behind him on the pack ahead; the lights dim blue, the
 *    exposure falls; the board shows his place in blue. The buzzer (time) dims the hall's lights as well.
 */
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import { Points, ShaderMaterial, type Object3D } from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { rivalAt, SLIPSTREAM_REV, SLIPSTREAM_REV_2, SLIPSTREAM_REV_3, slipstreamPlace, SS_DIST, SS_LAP, SS_LAPS, SS_M, SS_RIVALS, SS_RUN_TICKS, type SlipstreamState } from "@/lib/arcade/slipstream";
import { repaintBeyondFrom, SLIPSTREAM_WORLD_H, SLIPSTREAM_WORLD_W, slipstreamBeyondRect } from "@/lib/arcade/slipstream.renderer";
import { drawSlipstreamHud, ordinal, slipstreamBellTick, slipstreamLeaderAt, slipstreamOpenAttack, SS_HUD_H, SS_HUD_W } from "@/lib/arcade/slipstreamHud.renderer";
import { slipstreamRideE, trackE } from "@/lib/arcade/slipstreamView";
import { createHost, type ThreeHost } from "../host";
import { CAPTAIN_3D_URL } from "../captain3d.data";
import { loadProps, type PropSet } from "../loader";
import { cameraMatrices, project, type CameraMatrices, type CameraPose } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { SLIPSTREAM_3D_URL } from "./slipstream3d.data";
import { SlipstreamDayView } from "./slipstreamDayView";
import { loadSuits } from "./slipstreamRiders";
import { SLIPSTREAM_RIDERS_URL } from "./slipstreamRiders3d.data";
import { easeK, ss3dCoast, ss3dCrank, ss3dDraftBound, ss3dLossPose, ss3dMps, ss3dP, ss3dPlayPose, ss3dRing, ss3dWinPose, SS3D_REVEAL_POSE, type SlipstreamCamEase } from "./slipstream3dLayout";
import {
  buildRevealLine,
  buildRider,
  buildVelodrome,
  chevrons,
  confettiFx,
  coverRing,
  crowdRows,
  draftFx,
  finishLine,
  hallEnv,
  infieldDress,
  TEAMS,
  TP,
  type DraftFx,
  type FinishLine,
  type Rider,
  type RideMode,
  type ScoreLine,
  type Velodrome,
} from "./slipstream3dWorld";

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const GOLD = "#ffd36a";
const DIM = "#b5c6dd";
const EXPOSURE = 1.1;

/** The reveal's race line (puzzles/slipstreamRunPicture.tsx): where you rode and what you did, and each pass. */
export interface SlipstreamRevealLine {
  /** s: metres raced from the start (past 250 m: wrapped with the lap); e: metres up the banking; kind 0 plain, 1
   * drafting (cyan), 2 swooping or sprinting (gold). */
  line: readonly { s: number; e: number; kind: 0 | 1 | 2 }[];
  passes: readonly { s: number; e: number }[];
}

/** A rival at a display tick (between the sim's ticks: their places eased between the two). */
function rivalNow(s: Readonly<SlipstreamState>, i: number, t: number): { pos: number; lat: number; v: number } {
  const a = Math.floor(t);
  const k = t - a;
  const o = rivalAt(s.rivals, i, a);
  if (k <= 0 || a >= SS_RUN_TICKS) return o;
  const p = rivalAt(s.rivals, i, a + 1);
  return { pos: lerp(o.pos, p.pos, k), lat: lerp(o.lat, p.lat, k), v: lerp(o.v, p.v, k) };
}

/** The race's order by name (YOU for him): the finishers by their finish tick, then by distance. */
function raceOrder(s: Readonly<SlipstreamState>): string[] {
  const rows: { name: string; done: number; pos: number }[] = [];
  for (let i = 0; i < SS_RIVALS; i++) {
    const f = s.rivals.finish[i]!;
    const done = f > 0 && f <= s.tick ? f : Infinity;
    rows.push({ name: TEAMS[i]!.name, done, pos: rivalAt(s.rivals, i, s.tick).pos });
  }
  rows.push({ name: "YOU", done: s.ended === 1 ? s.endTick : Infinity, pos: s.pos });
  rows.sort((a, b) => a.done - b.done || b.pos - a.pos);
  // Ties at a finish tick: a rival who finished that tick is ahead unless you beat him (the sim's `beaten`).
  if (s.ended) {
    const place = slipstreamPlace(s as SlipstreamState);
    const me = rows.findIndex((r) => r.name === "YOU");
    const [you] = rows.splice(me, 1);
    rows.splice(place - 1, 0, you!);
  }
  return rows.map((r) => r.name);
}

class SlipstreamView implements ThreeView<SlipstreamState> {
  readonly lite: boolean;
  readonly hall: Velodrome;
  readonly fin: FinishLine;
  readonly you: Rider;
  readonly rivals: Rider[];
  readonly drafts: DraftFx[];
  readonly chev: ReturnType<typeof chevrons>;
  readonly ring: ReturnType<typeof coverRing>;
  private readonly crowd: ReturnType<typeof crowdRows>;
  private readonly infield: ReturnType<typeof infieldDress>;
  private readonly confetti: ReturnType<typeof confettiFx>;
  private readonly points: Points[] = [];
  /** Display memory (eased with the frame clock; never read by the sim). */
  private readonly ease: SlipstreamCamEase = { swoop: 0, sprint: 0 };
  private sprintK = 0;
  private lastNow = -1;
  private endedAt: number | null = null;
  private endFrom: { s: number; e: number; v: number } | null = null;
  private pointScale = 0;
  private pastKey = "";
  private readonly rivalAt: ({ s: number; e: number } | undefined)[] = [];
  private readonly fadeK: number[] = [];
  private past = { left: 0, top: 0, right: SLIPSTREAM_WORLD_W, bottom: SLIPSTREAM_WORLD_H };
  /** Set by a render, cleared once the ambient layer has copied it: WebGL keeps no frame after it is shown, so a copy
   * taken in any later task would read an empty buffer (the margins would flash the 2D scene). */
  private fresh = false;
  cam: CameraMatrices | null = null;
  /** Where he is drawn this frame (race metres, up the banking): the check reads it. */
  at = { s: 0, e: 0 };

  constructor(
    private readonly host: ThreeHost,
    props: PropSet | null,
    state: Readonly<SlipstreamState>,
  ) {
    const scene = host.scene;
    this.lite = host.software;
    this.hall = buildVelodrome(scene, this.lite);
    if (host.renderer && !this.lite) hallEnv(host.renderer, scene);
    this.crowd = crowdRows(scene, this.lite);
    this.infield = infieldDress(scene, props, this.lite);
    this.fin = finishLine(scene);
    this.chev = chevrons(scene, state.lv);
    this.ring = coverRing(scene);
    this.drafts = Array.from({ length: SS_RIVALS }, () => draftFx(scene));
    this.you = buildRider({ ...TEAMS[5], me: true }, props, this.lite);
    scene.add(this.you);
    this.rivals = Array.from({ length: SS_RIVALS }, (_, i) => {
      const r = buildRider({ ...TEAMS[i]!, label: String(i + 1) }, props, this.lite);
      scene.add(r);
      return r;
    });
    this.confetti = confettiFx(scene);
    scene.traverse((o: Object3D) => {
      if (o instanceof Points && o.material instanceof ShaderMaterial && o.material.uniforms["scale"]) this.points.push(o);
    });
    if (host.renderer) {
      host.renderer.toneMappingExposure = EXPOSURE;
      if (this.lite) host.renderer.shadowMap.enabled = false;
    }
  }

  draw(state: Readonly<SlipstreamState>, size: CanvasSize, ratio: number, nowMs: number): void {
    leave3dIfSlow(this.host);
    const dt = this.lastNow < 0 ? 16 : Math.min(100, Math.max(0, nowMs - this.lastNow));
    this.lastNow = nowMs;
    const aspect = size.width / size.height;
    const lv = state.lv;

    // ---- where he is: the sim's place, or coasting on past the line after it (display memory from when it ended)
    let s = state.pos / SS_M;
    let e = slipstreamRideE(state.lat, state.height);
    let v = ss3dMps(state.v);
    if (state.ended && this.endedAt === null) {
      this.endedAt = nowMs;
      this.endFrom = { s, e, v };
    }
    if (!state.ended) {
      this.endedAt = null;
      this.endFrom = null;
    }
    const tEnd = this.endedAt === null ? 0 : (nowMs - this.endedAt) / 1000;
    if (state.ended && this.endFrom) {
      const c = ss3dCoast(this.endFrom.s, this.endFrom.v, tEnd);
      s = c.s;
      v = c.v;
      e = lerp(this.endFrom.e, trackE(0) + 0.1, easeK(tEnd, 0.2, 2));
    }
    this.at = { s, e };
    const place = slipstreamPlace(state as SlipstreamState);
    const won = state.ended === 1 && place === 1;
    const lost = !!state.ended && !won;
    // The rivals ride on after the end (their scripted cool-down), on the display clock.
    const tickD = state.ended ? Math.min(SS_RUN_TICKS, state.endTick + tEnd * 60) : state.tick;
    const animT = tickD / 60;

    // ---- your pose
    const sprinting = !state.ended && state.sprint === 1 && state.energy > 0;
    const k = 1 - Math.exp(-dt / 140);
    this.sprintK += ((sprinting ? 1 : 0) - this.sprintK) * k;
    let mode: RideMode = this.sprintK > 0.02 ? "sprint" : "race";
    let modeK = this.sprintK > 0.02 ? this.sprintK : 1;
    let headDown = 0;
    if (won) {
      const wk = easeK(tEnd, 0.75, 1.3);
      mode = wk > 0 ? "win" : "sprint";
      modeK = wk > 0 ? wk : 1;
    } else if (lost) {
      const uk = easeK(tEnd, 0.9, 1.5);
      mode = uk > 0 ? "up" : "sprint";
      modeK = uk > 0 ? uk : 1;
      headDown = easeK(tEnd, 1.3, 2.1);
    }
    const crank = ss3dCrank(s);
    this.you.pose(crank, mode, modeK, animT, Math.min(1, Math.max(0, (v - 6) / 10)), headDown);
    const rock = mode === "sprint" ? Math.sin(crank) * 0.13 * modeK : 0;
    this.you.place(s, e, rock);

    // ---- the rivals: their scripted race; sprinting when faster than your cruise; sitting up once over the line
    const firstRival = state.rivals.finish.reduce((best, f, i) => (f > 0 && (best < 0 || f < state.rivals.finish[best]!) ? i : best), -1);
    for (let i = 0; i < SS_RIVALS; i++) {
      const o = rivalNow(state, i, tickD);
      const rs = o.pos / SS_M;
      const re = trackE(o.lat);
      const fin = state.rivals.finish[i]!;
      let rm: RideMode = o.v > lv.cruise ? "sprint" : "race";
      let rk = 1;
      if (fin > 0 && tickD > fin) {
        const after = (tickD - fin) / 60;
        if (i === firstRival && !won && after < 3.2) {
          rm = "win";
          rk = easeK(after, 0.2, 0.7);
        } else {
          rm = "up";
          rk = 0.6 * easeK(after, 0.3, 1.0);
        }
      }
      const rc = ss3dCrank(rs, i * 1.7 + 0.6);
      this.rivals[i]!.pose(rc, rm, rk, animT, 1);
      this.rivals[i]!.place(rs, re, rm === "sprint" ? Math.sin(rc) * 0.13 : 0);
      this.rivalAt[i] = { s: rs, e: re };
      // The slipstream behind him: exactly the sim's (his lane, draftGap back), lit when you ride in it.
      const near = rs - s > -30 && rs - s < 45;
      this.drafts[i]!.set(!state.ended && o.pos < SS_DIST && near ? ss3dDraftBound(o.pos / SS_M, o.lat, lv) : null, state.draft === i, animT);
    }

    // ---- the swoop's chevrons: faint in the lanes, lit while you climb and ride high
    this.chev.set(state.ended ? 0 : Math.max(state.up, state.height / 256));
    // ---- the cover window's ring behind the attacker's wheel
    const open = slipstreamOpenAttack(state);
    if (open) {
      const o = rivalAt(state.rivals, open.r, state.tick);
      this.ring.set(ss3dRing(o.pos / SS_M, o.lat, open.left));
    } else this.ring.set(null);

    // ---- the camera
    let swoopKick = 0;
    for (let i = state.pops.length - 1; i >= 0; i--) {
      const p = state.pops[i]!;
      if (p.k !== 7 && p.k !== 8) continue;
      const age = (state.tick - p.t) / 60;
      swoopKick = easeK(age, 0.05, 0.3) * (1 - easeK(age, 0.9, 1.9)) * (p.k === 7 ? 1 : 0.6);
      break;
    }
    this.ease.swoop = state.ended ? 0 : swoopKick;
    this.ease.sprint = state.ended ? 0 : this.sprintK;
    // His outline as drawn (posed, rocked on the pedals), for the camera that keeps him 8–10 % of the width.
    const cr = Math.cos(rock);
    const sr = Math.sin(rock);
    const outline = this.you.sample().map(([x, y, z]): [number, number, number] => [x, y * cr - z * sr, y * sr + z * cr]);
    let pose: CameraPose = ss3dPlayPose(s, e, this.ease, aspect, outline);
    if (won) pose = ss3dWinPose(s, e, tEnd, aspect);
    else if (lost) pose = ss3dLossPose(pose, s, e, tEnd);
    const cam = cameraMatrices(pose, size.width, size.height);
    this.cam = cam;
    this.host.setCamera(cam);
    // A rival between the camera and you fades (display only), so he never hides Captain Joulz.
    const me = project(cam, ss3dP(s, e, 0.9));
    const kf = 1 - Math.exp(-dt / 90);
    for (let i = 0; i < SS_RIVALS; i++) {
      const r = this.rivalAt[i];
      let want = 1;
      if (r && !won) {
        const q = project(cam, ss3dP(r.s, r.e, 0.9));
        const nx = Math.abs(q.x - me.x) / size.width;
        const ny = Math.abs(q.y - me.y) / size.height;
        if (q.depth < me.depth && nx < 0.16 && ny < 0.2) want = 0.3 + 0.7 * Math.max(easeK(nx, 0.08, 0.16), easeK(ny, 0.1, 0.2));
      }
      this.fadeK[i] = (this.fadeK[i] ?? 1) + (want - (this.fadeK[i] ?? 1)) * kf;
      this.rivals[i]!.fade(this.fadeK[i]!);
    }
    this.hall.follow(TP(s, e));

    // ---- the boards: the hanging scoreboard, the infield screen, the lap board and the bell
    const lap = Math.min(SS_LAPS, Math.floor(state.pos / SS_LAP) + 1);
    const order = raceOrder(state);
    const bt = slipstreamBellTick(state);
    const bell = bt >= 0 || state.pos >= (SS_LAPS - 1) * SS_LAP;
    let lines: ScoreLine[];
    let accent = "#f2c75c";
    let bg = "#060a18";
    if (won) {
      lines = [{ text: "1ST", size: 120, colour: GOLD }, { text: "YOU", size: 48 }];
      accent = GOLD;
    } else if (lost) {
      lines = [{ text: ordinal(place), size: 120, colour: "#8fb0ff" }, { text: order.slice(0, 3).map((n, i) => `${i + 1} ${n === "YOU" ? "YOU" : n}`).join(" · "), size: 30, colour: DIM }];
      accent = "#2f6bff";
      bg = "#050814";
    } else if (open) {
      lines = [{ text: `LAP ${lap} / ${SS_LAPS}`, size: 70 }, { text: `#${open.r + 1} ATTACKS`, size: 40, colour: GOLD }];
    } else if (bell) {
      lines = [{ text: "BELL LAP", size: 76, colour: GOLD }, { text: "1 TO GO", size: 40, colour: DIM }];
      accent = GOLD;
    } else {
      const me = order.indexOf("YOU");
      const ahead = order.slice(0, me).map((n) => String(TEAMS.findIndex((t) => t.name === n) + 1));
      lines = [{ text: `LAP ${lap} / ${SS_LAPS}`, size: 70 }, { text: [...ahead, "YOU"].join("  "), size: 34, colour: DIM }];
    }
    this.hall.setBoard(lines, accent, bg);
    this.infield.setScreen(state.ended ? { title: "FINAL", lap: "RESULT", order } : { title: "LIVE", lap: bell ? "BELL LAP" : `LAP ${lap} / ${SS_LAPS}`, order });
    const leader = Math.max(slipstreamLeaderAt(state, state.tick), state.pos);
    this.fin.setLap(Math.max(1, Math.min(SS_LAPS, SS_LAPS - Math.floor(leader / SS_LAP))), bt >= 0);
    if (bt >= 0) {
      const tb = (tickD - bt) / 60;
      const rung = tb > 0 ? Math.exp(-tb * 1.2) : 0;
      this.fin.setBell(Math.sin(tb * 13) * 0.55 * rung, tb > 0 ? Math.max(0, 1 - ((tb * 2.6) % 1) * 1.6) * rung : 0);
    } else this.fin.setBell(0, 0);

    // ---- the hall's lights: gold over the winner, dimmed blue on a loss, the buzzer's lights going down
    const roof = this.hall.roofLamps;
    if (won) {
      const wk = easeK(tEnd, 0.9, 1.6);
      roof.forEach((l, i) => l.material.color.setRGB(1, lerp(0.96, 0.78, wk * (0.6 + 0.4 * Math.sin(animT * 6 + i))), lerp(0.9, 0.35, wk)));
    } else if (lost) {
      const lk = easeK(tEnd, 0.9, 2.4);
      roof.forEach((l) => l.material.color.setRGB(lerp(1, 0.45, lk), lerp(0.96, 0.55, lk), lerp(0.9, 1, lk)));
    } else roof.forEach((l) => l.material.color.setRGB(1, 0.96, 0.9));
    const dim = state.ended === 2 ? easeK(tEnd, 0.3, 2.2) : 0;
    this.hall.lamps.forEach((l) => (l.material.opacity = 1 - 0.75 * dim));
    roof.forEach((l) => (l.material.opacity = 0.8 * (1 - 0.6 * dim)));
    this.hall.hemi.intensity = 1.6 * (1 - 0.45 * dim);
    this.hall.key.intensity = 1.5 * (1 - 0.5 * dim);
    if (this.host.renderer) this.host.renderer.toneMappingExposure = EXPOSURE * (lost ? 1 - 0.25 * easeK(tEnd, 0.9, 2.4) : 1);
    this.confetti.update(won ? tEnd : 0, TP(SS_LAP / SS_M + 2, 3.2));

    this.crowd.tick(animT);
    this.infield.tick(animT);
    this.fin.tick(animT);
    const scale = size.height * ratio * 1.8;
    if (scale !== this.pointScale) {
      this.pointScale = scale;
      for (const p of this.points) ((p.material as ShaderMaterial).uniforms["scale"]!.value = scale);
    }
    this.renderPast(cam, size, ratio);
  }

  /**
   * Renders the frame on past the box to the screen's edges (display only): the same camera, its frustum widened so the
   * box's own pixels are exactly the box's frame (the HUD, the checks and the touch mapping keep the box's matrices);
   * the canvas, larger than the box, is clipped to it by the stage, and the ambient layer shows the rest unmirrored.
   */
  private renderPast(cam: CameraMatrices, size: CanvasSize, ratio: number): void {
    const node = this.host.renderer?.domElement;
    const br = slipstreamBeyondRect();
    const kx = size.width / SLIPSTREAM_WORLD_W;
    const ky = size.height / SLIPSTREAM_WORLD_H;
    let L = 0, T = 0, R = 0, B = 0;
    if (br) {
      L = Math.round(-br.left * kx);
      T = Math.round(-br.top * ky);
      R = Math.round((br.right - SLIPSTREAM_WORLD_W) * kx);
      B = Math.round((br.bottom - SLIPSTREAM_WORLD_H) * ky);
      // A budget: never more than 1.8 × the box's pixels (a wide desktop window keeps the mirrored bands).
      if ((size.width + L + R) * (size.height + T + B) > 1.8 * size.width * size.height) L = T = R = B = 0;
    }
    const w = size.width + L + R;
    const h = size.height + T + B;
    const key = `${L},${T},${w},${h}`;
    if (node && key !== this.pastKey) {
      this.pastKey = key;
      const past = L + T + R + B > 0;
      node.style.left = past ? `${-L}px` : "";
      node.style.top = past ? `${-T}px` : "";
      node.style.width = past ? `${w}px` : "";
      node.style.height = past ? `${h}px` : "";
    }
    if (L + T + R + B > 0) {
      // NDC of the box → NDC of the wider frame: x' = a·x + b, y' = c·y + d (clip space: + b·w, + d·w).
      const a = size.width / w;
      const b = (size.width + 2 * L) / w - 1;
      const c = size.height / h;
      const d = 1 - (size.height + 2 * T) / h;
      const P = cam.proj;
      const proj = new Float64Array(P);
      for (let col = 0; col < 4; col++) {
        proj[col * 4] = a * P[col * 4]! + b * P[col * 4 + 3]!;
        proj[col * 4 + 1] = c * P[col * 4 + 1]! + d * P[col * 4 + 3]!;
      }
      this.host.setCamera({ ...cam, proj });
    }
    this.host.render(w, h, ratio);
    this.fresh = true;
    this.past = { left: -L / kx, top: -T / ky, right: SLIPSTREAM_WORLD_W + R / kx, bottom: SLIPSTREAM_WORLD_H + B / ky };
  }

  /** A track point on the HUD (world units of the 390 × 720 box), or null behind the camera. */
  private toHud(size: CanvasSize, p: readonly [number, number, number]): { x: number; y: number } | null {
    const cam = this.cam;
    if (!cam) return null;
    const q = project(cam, p);
    if (q.depth > 1 || q.depth < -1) return null;
    return { x: (q.x * SS_HUD_W) / size.width, y: (q.y * SS_HUD_H) / size.height };
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<SlipstreamState>, size: CanvasSize): void {
    const finishT = this.endedAt === null ? 0 : Math.max(0, (this.lastNow - this.endedAt) / 1000);
    const b = this.fin.bellAt;
    ctx.save();
    ctx.scale(size.width / SS_HUD_W, size.height / SS_HUD_H);
    drawSlipstreamHud(ctx, state, {
      project: (s, e, up) => this.toHud(size, ss3dP(s, e, up)),
      finishT,
      bell: this.toHud(size, [b.x, b.y, b.z]),
    });
    ctx.restore();
    const gl = this.host.renderer?.domElement;
    // Only straight after a render (otherwise the layer keeps the last good copy).
    if (gl && this.fresh) {
      repaintBeyondFrom(gl, this.past);
      this.fresh = false;
    }
  }

  dispose(): void {
    this.host.dispose();
  }
}

/** Slipstream was born with its 3D look; slipstreamRev 2 has its signed one, and the first stamp keeps the view it was played in. */
export const threeView: ThreeViewModule<SlipstreamState> = {
  supports: (state) => state.rev === SLIPSTREAM_REV || state.rev === SLIPSTREAM_REV_2 || state.rev === SLIPSTREAM_REV_3,
  preload: () =>
    // The Captain and the riders are slipstreamRev 2's, which every new race is.
    Promise.all([loadProps(CAPTAIN_3D_URL), loadProps(SLIPSTREAM_RIDERS_URL), loadSuits()]).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    const day = state.rev >= SLIPSTREAM_REV_2;
    const [props, riders, suits] = await Promise.all([loadProps(day ? CAPTAIN_3D_URL : SLIPSTREAM_3D_URL).catch(() => null), day ? loadProps(SLIPSTREAM_RIDERS_URL).catch(() => null) : null, day ? loadSuits().catch(() => []) : []]);
    // Without its riders the race can't be drawn in 3D: the flat view takes it.
    if (day && !riders) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    if (day) return new SlipstreamDayView(host, canvas, riders, props, suits, state);
    return new SlipstreamView(host, props, state);
  },
};

export type SlipstreamViewProbe = ThreeView<SlipstreamState> & Pick<SlipstreamView, "you" | "rivals" | "drafts" | "chev" | "ring" | "cam" | "at">;

/** For the checks: the view over a host they make (no WebGL needed to step it), with its pieces to measure. */
export function slipstreamViewFor(host: ThreeHost, props: PropSet | null, state: Readonly<SlipstreamState>): SlipstreamViewProbe {
  return new SlipstreamView(host, props, state);
}

/**
 * The reveal's picture (display only; puzzles/slipstreamRunPicture.tsx): the oval from straight above, your line over
 * it, cyan where you drafted and gold where you swooped or sprinted, a white dot at each pass. Drawn once on `canvas`
 * at `size`. Resolves to a dispose function, or null without WebGL (the flat picture then).
 */
export async function paintSlipstreamReveal(
  canvas: HTMLCanvasElement,
  state: Readonly<SlipstreamState>,
  reveal: SlipstreamRevealLine,
  size: CanvasSize,
  ratio: number,
): Promise<(() => void) | null> {
  const host = createHost(canvas, () => undefined);
  if (!host) return null;
  const hall = buildVelodrome(host.scene, host.software);
  if (host.renderer && !host.software) hallEnv(host.renderer, host.scene);
  hall.fog.near = 400;
  hall.fog.far = 900;
  const place = slipstreamPlace(state as SlipstreamState);
  const won = state.ended === 1 && place === 1;
  hall.setBoard(won ? [{ text: "1ST", size: 120, colour: GOLD }, { text: "YOU", size: 48 }] : [{ text: ordinal(place), size: 120, colour: "#8fb0ff" }], won ? GOLD : "#2f6bff");
  const fin = finishLine(host.scene);
  fin.setLap(1, false);
  buildRevealLine(host.scene, reveal.line, reveal.passes);
  if (host.renderer) host.renderer.toneMappingExposure = EXPOSURE;
  host.setCamera(cameraMatrices(SS3D_REVEAL_POSE, size.width, size.height));
  host.render(size.width, size.height, ratio);
  // Canvas textures settle a moment later (the fonts): drawn again as they land (a still picture).
  let gone = false;
  const again = [300, 900, 2000].map((ms) => setTimeout(() => !gone && host.render(size.width, size.height, ratio), ms));
  return () => {
    gone = true;
    again.forEach(clearTimeout);
    host.dispose();
  };
}
