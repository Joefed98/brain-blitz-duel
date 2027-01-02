import { diveRails } from "@/lib/arcade/slipstreamDive.renderer";
/**
 * Slipstream's signed look (slipstreamRev 2; looks build, December 2026; display only, never read by the sim): the lower
 * camera behind him on the boards of the daylight velodrome (slipstreamDayWorld.ts), five numbered riders ahead, the
 * slipstream as threads of light air, one energy bar, and the finishes on the same camera. The first stamp keeps the view
 * it was played in (slipstream3d.ts).
 */
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, LineSegments, LineBasicMaterial, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3, type Texture } from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { rivalAt, SS_DIST, SS_E_MAX, SS_LAP, SS_LAPS, SS_M, SS_RIVALS, SS_RUN_TICKS, slipstreamSprintNeed, type SlipstreamState } from "@/lib/arcade/slipstream";
import { slipstreamEnd, slipstreamEndRun, slipstreamEnergyBar, slipstreamOutcome, slipstreamShade, SLIPSTREAM2_FINISH_MS, type SlipstreamLossCause } from "@/lib/arcade/slipstream2End";
import { slipstreamBellTick, slipstreamOpenAttack } from "@/lib/arcade/slipstreamHud.renderer";
import { slipstreamRideE, trackE } from "@/lib/arcade/slipstreamView";
import type { ThreeHost } from "../host";
import type { PropSet } from "../loader";
import { cameraMatrices, project, type CameraMatrices } from "../projection";
import { RivalGhost3d } from "../rivalGhost3d";
import type { ThreeView } from "../view";
import type { V3 } from "./athleteRig";
import { aimSun, freeTextures, lerp, smooth } from "./nightKit";
import { ss3dCrank, ss3dDraftBound, ss3dFrame, ss3dMps, ss3dRing, SS3D } from "./slipstream3dLayout";
import { dayFlat, dayOn, dayPose, type DayEase } from "./slipstreamDayLayout";
import { Chevrons, DayVelodrome, Threads } from "./slipstreamDayWorld";
import { ghostly, Rivals3D } from "./rivals3d";
import { CaptainRider, TrackRider } from "./slipstreamRiders";

const GOLD = "#ffc93f"; // design-lint-ignore: 3D game art (the cover ring)

/** The rush of air when he pulls out of a slipstream: thin streaks past his shoulders. */
class Wind {
  readonly lines: LineSegments<BufferGeometry, LineBasicMaterial>;
  private static N = 26;
  constructor() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array(Wind.N * 6), 3));
    this.lines = new LineSegments(g, new LineBasicMaterial({ color: "#eafcff", transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false })); // design-lint-ignore: 3D game art (wind)
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 7;
  }
  set(k: number, s: number, e: number, t: number): void {
    this.lines.visible = k > 0.02;
    if (!this.lines.visible) return;
    this.lines.material.opacity = 0.75 * k;
    const P = this.lines.geometry.getAttribute("position") as Float32BufferAttribute;
    for (let i = 0; i < Wind.N; i++) {
      const a = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin((i + 1) * 78.233) * 12345.678) % 1, f = (t * (2.2 + b) + a) % 1;
      const x = s + 6 - f * 9, u = e + (i % 2 ? 1 : -1) * (0.45 + a * 1.3), h = 0.3 + b * 1.5, l = 0.5 + 1.1 * k * a;
      P.setXYZ(i * 2, ...dayOn(x, Math.max(0.05, u), h));
      P.setXYZ(i * 2 + 1, ...dayOn(x + l, Math.max(0.05, u), h));
    }
    P.needsUpdate = true;
  }
}

/** A rival at a display tick (between the sim's ticks: their places eased between the two). */
function rivalNow(s: Readonly<SlipstreamState>, i: number, t: number): { pos: number; lat: number; v: number } {
  const a = Math.min(SS_RUN_TICKS, Math.floor(t)), k = t - a, o = rivalAt(s.rivals, i, a);
  if (k <= 0 || a >= SS_RUN_TICKS) return o;
  const p = rivalAt(s.rivals, i, a + 1);
  return { pos: lerp(o.pos, p.pos, k), lat: lerp(o.lat, p.lat, k), v: lerp(o.v, p.v, k) };
}

/** Stands a rider's group on the boards at `s`, `e`, square to the banking and rocked `rock` radians. */
export function stand(g: Group, s: number, e: number, rock: number): void {
  const f = ss3dFrame(s, e), F = new Vector3(...f.fwd), n = new Vector3(...f.normal).applyAxisAngle(F, rock), l = new Vector3().crossVectors(n, F).normalize();
  g.matrix.makeBasis(l, new Vector3().crossVectors(F, l), F).setPosition(...dayOn(s, e, 0.004));
  g.matrixWorldNeedsUpdate = true;
}

export class SlipstreamDayView implements ThreeView<SlipstreamState> {
  readonly world: DayVelodrome;
  readonly you: CaptainRider | null;
  /** The opponent in a ranked race. */
  private readonly ghost: RivalGhost3d<CaptainRider> | null;
  readonly rivals: TrackRider[];
  readonly drafts = Array.from({ length: SS_RIVALS }, () => new Threads());
  readonly chev: Chevrons;
  readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly wind = new Wind();
  private readonly ease: DayEase = { sprint: 0, swoop: 0, tow: 0 };
  private readonly risen = new Array<number>(SS_RIVALS).fill(0);
  private readonly clear = new Array<number>(SS_RIVALS).fill(1);
  private gust = 0;
  private capePhase = 0;
  private lastNow: number | null = null;
  private lastTick = -1;
  private endAt: number | null = null;
  cam: CameraMatrices | null = null;
  /** Where he is drawn this frame (race metres, up the banking): the check reads it. */
  at = { s: 0, e: 0 };
  private readonly over2d: HTMLCanvasElement | null;
  /** The other players of a live race; the five numbered riders are the course, and the same for everybody. */
  private readonly players: Rivals3D<SlipstreamState>;

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement | null, props: PropSet | null, captain: PropSet | null, suits: readonly Texture[], state: Readonly<SlipstreamState>) {
    const s = host.scene, full = !host.software;
    this.world = new DayVelodrome(host, props);
    this.chev = new Chevrons(s, state.lv);
    this.ring = new Mesh(new RingGeometry(SS3D.ringR0, SS3D.ringR1, 40), new MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.95, depthWrite: false, side: 2, fog: false }));
    this.ring.visible = false;
    this.ring.renderOrder = 4;
    this.you = props ? new CaptainRider(props, captain, host.software) : null;
    if (this.you) {
      this.you.g.matrixAutoUpdate = false;
      s.add(this.you.g);
    }
    this.ghost = props ? new RivalGhost3d(host, () => {
      const model = new CaptainRider(props, captain, true);
      model.g.matrixAutoUpdate = false;
      return { root: model.g, model, free: () => model.dispose() };
    }) : null;
    this.rivals = props ? Array.from({ length: SS_RIVALS }, (_, i) => new TrackRider(props, suits[i] ?? null, i, full)) : [];
    s.add(this.ring, this.wind.lines, ...this.drafts.map((d) => d.mesh), ...this.rivals.map((r) => r.g));
    for (const r of this.rivals) r.g.matrixAutoUpdate = false;
    if (host.renderer) host.renderer.toneMappingExposure = 1;
    // The energy bar and the loss's shade lie on the view's own canvas, over the whole play area.
    this.over2d = canvas && typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (this.over2d && canvas?.parentElement) {
      this.over2d.setAttribute("data-three-hud", "slipstream");
      this.over2d.setAttribute("aria-hidden", "true");
      this.over2d.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;pointer-events:none";
      canvas.parentElement.insertBefore(this.over2d, canvas.nextSibling);
    }
    this.players = new Rivals3D(s, canvas, () => {
      const him = props ? new CaptainRider(props, captain, true) : null, root = him?.g ?? new Group();
      root.matrixAutoUpdate = false;
      return {
        root,
        paint: ghostly(root),
        stand: (q) => {
          const rs = q.pos / SS_M, gap = rs - this.at.s;
          if (gap < -4.4 || gap > 130) return null;
          const re = slipstreamRideE(q.lat, q.height), up = q.sprint === 1 && q.energy > 0 ? 1 : 0, c = ss3dCrank(rs);
          him?.pose(c, rs / 0.335, up, q.ended ? 1 : 0, q.tick / 8);
          stand(root, rs, re, Math.sin(c) * 0.07 * up);
          return dayOn(rs, re, 1.95) as V3;
        },
        dispose: () => him?.dispose(),
      };
    }, 1.1);
  }

  draw(state: Readonly<SlipstreamState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const jump = this.lastTick < 0 || state.tick < this.lastTick || state.tick > this.lastTick + 90;
    const dt = this.lastNow === null ? 16 : Math.max(0, Math.min(100, nowMs - this.lastNow));
    this.lastNow = nowMs;
    this.lastTick = state.tick;
    const W = this.canvas?.clientWidth || size.width, H = this.canvas?.clientHeight || size.height;
    const over = state.ended !== 0, end = slipstreamEnd(nowMs), own = slipstreamOutcome(state), win = over && (end ? end.win : own?.result === "win");
    const cause: SlipstreamLossCause = end?.cause ?? (own?.result === "loss" ? (own.cause as SlipstreamLossCause) : "clock");
    if (!over) this.endAt = null;
    else this.endAt ??= nowMs;
    // The finish runs on the shared sequence's own clock; before it starts (or with none) it runs from the last tick.
    const ms = win ? SLIPSTREAM2_FINISH_MS.win : SLIPSTREAM2_FINISH_MS[cause];
    const t = !over ? 0 : (end ? end.p * ms : Math.min(ms, nowMs - this.endAt!)) / 1000, run = over ? slipstreamEndRun(win, cause, t) : { on: 0, ticks: 0 };
    const tick = state.tick + run.ticks, clock = state.tick / 60 + t;

    const s = state.pos / SS_M + run.on, e = slipstreamRideE(state.lat, state.height), v = over ? 0 : ss3dMps(state.v);
    this.at = { s, e };
    const sprint = !over && state.sprint === 1 && state.energy > 0 ? 1 : 0, tow = !over && state.draft >= 0 ? 1 : 0;
    const k = (tau: number) => (jump ? 1 : 1 - Math.exp(-dt / tau));
    if (!over) {
      this.ease.sprint += (sprint - this.ease.sprint) * k(180);
      // The tow draws him in slowly; the wind hits the moment he leaves it.
      if (this.ease.tow > 0.5 && !tow) this.gust = 1;
      this.ease.tow += (tow - this.ease.tow) * k(tow ? 420 : 160);
      this.ease.swoop += ((state.boost > 0 ? 1 : 0) - this.ease.swoop) * k(200);
    }
    this.gust = jump || over ? 0 : this.gust * Math.exp(-dt / 420);

    const crank = ss3dCrank(s);
    const rush = over ? 0.35 : Math.min(1, Math.max(0, (v - 6) / 10));
    // A change in wind changes frequency, never the phase already travelled.
    // Ease back onto the saddle after the line, still clipped to the pedals.
    const sit = over ? smooth(0.18, 1.35, t) * (win ? 1 : 0.64) : 0;
    const air = rush * (1 - 0.36 * this.ease.tow) + 0.32 * this.gust;
    this.capePhase = jump ? clock * 4 : this.capePhase + dt * (4 + 5 * air) / 1000;
    this.you?.pose(crank, s / 0.335, this.ease.sprint, sit, this.capePhase);
    if (this.you) stand(this.you.g, s, e, Math.sin(crank) * 0.07 * this.ease.sprint * (1 - sit));

    this.ghost?.see((rider, g) => {
      const at = g.gx / SS_M, on = slipstreamRideE(g.gy, g.gz ?? 0);
      rider.pose(ss3dCrank(at), at / 0.335, 0, 0, clock * 7);
      stand(rider.g, at, on, 0);
      return over ? 0 : smooth(0.5, 1.8, Math.hypot(at - s, on - e));
    });
    const pose = dayPose(s, e, W / H, over ? { ...this.ease, end: smooth(0, 1.1, t) } : this.ease), cam = cameraMatrices(pose, W, H);
    this.cam = cam;
    this.host.setCamera(cam);
    const me = project(cam, dayOn(s, e, 0.9) as V3);

    for (let i = 0; i < SS_RIVALS; i++) {
      const o = rivalNow(state, i, tick), rs = o.pos / SS_M, re = trackE(o.lat), gap = rs - s, seen = gap > -4.4 && gap < 130;
      const lit = state.draft === i && !over;
      this.drafts[i]!.set(!over && o.pos < SS_DIST && gap > 0 && gap < 40 ? ss3dDraftBound(o.pos / SS_M, o.lat, state.lv) : null, lit ? 0.95 : 0.22, clock);
      const r = this.rivals[i];
      if (!r) continue;
      r.g.visible = seen;
      if (!seen) continue;
      const fin = state.rivals.finish[i]!, up = o.v > state.lv.cruise && !(fin > 0 && tick > fin) ? 1 : 0;
      this.risen[i]! += (up - this.risen[i]!) * k(260);
      const c = ss3dCrank(rs, i * 1.7 + 0.6);
      stand(r.g, rs, re, Math.sin(c) * 0.07 * this.risen[i]!);
      r.pose(c, rs / 0.335, this.risen[i]!, fin > 0 && tick > fin ? smooth(10, 50, tick - fin) * 0.8 : 0);
      // Between the camera and you, he thins so you are never hidden.
      const q = project(cam, dayOn(rs, re, 0.9) as V3), hides = gap < -0.4 && Math.abs(q.x - me.x) < W * 0.2;
      this.clear[i]! += ((hides ? 0.25 : 1) - this.clear[i]!) * k(90);
      r.fade(this.clear[i]!);
    }
    this.players.pose(pose.eye, dayOn(s, e, 1) as V3);
    this.chev.set(Math.max(state.up, state.height / 256), !over);
    const open = over ? null : slipstreamOpenAttack(state);
    this.ring.visible = open !== null;
    if (open) {
      const o = rivalAt(state.rivals, open.r, state.tick), g = ss3dRing(o.pos / SS_M, o.lat, open.left);
      this.ring.position.set(...dayOn(g.s, g.e, 0.03));
      this.ring.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...ss3dFrame(g.s, g.e).normal));
      this.ring.scale.setScalar(g.scale);
    }
    this.wind.set(this.gust, s, e, clock);

    // The bell: struck as the leader starts the last lap, and again over a win.
    const bt = slipstreamBellTick(state), since = bt < 0 ? null : (state.tick - bt) / 60 + t, gold = win ? smooth(0.05, 0.35, t) * (1 - 0.82 * smooth(1, 2.6, t)) : 0;
    const laps = state.ended === 1 ? SS_LAPS : Math.min(SS_LAPS, Math.floor(state.pos / SS_LAP));
    this.world.bell.set(laps, since === null || (over && !win) ? null : win ? t : since, gold);
    this.world.judge?.pose(since === null ? 0 : smooth(0, 0.5, since), clock);
    const home = smooth(2.3, 3, state.pos / SS_LAP), up = over ? (win ? 1 : lerp(home, 0.15, smooth(0.2, 1.4, t))) : 0.25 + 0.6 * home;
    this.world.update(pose.eye as V3, pose.target as V3, clock, up, over && !win ? smooth(0.2, 1.6, t) : 0, gold);
    aimSun(this.world.sun, dayFlat(s + 8, 2, 0));

    if (import.meta.env?.DEV && typeof window !== "undefined" && (window as unknown as { __DUELZ_3D_SKIP__?: boolean }).__DUELZ_3D_SKIP__) return;
    this.host.render(W, H, ratio);
    this.players.names(cam, ratio);
    this.above(state, W, H, me, ratio, over && !win ? smooth(0.35, 1.7, t) : 0, over ? 1 - smooth(0, 0.35, t) : 1);
    this.grab();
  }

  /** The energy bar, and a loss's dusk round a pool of light on him. */
  private above(state: Readonly<SlipstreamState>, w: number, h: number, on: { x: number; y: number }, ratio: number, dim: number, bar: number): void {
    const c = this.over2d;
    if (!c) return;
    if (this.canvas && c.style.cssText !== this.canvas.style.cssText) {
      c.className = this.canvas.className;
      c.style.cssText = this.canvas.style.cssText;
      c.style.pointerEvents = "none";
    }
    if (c.width !== Math.round(w * ratio) || c.height !== Math.round(h * ratio)) {
      c.width = Math.round(w * ratio);
      c.height = Math.round(h * ratio);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    if (dim > 0) slipstreamShade(g, w, h, on.x, on.y, dim);
    diveRails(g, w, h, state);
    slipstreamEnergyBar(g, w, h, state.energy / SS_E_MAX, slipstreamSprintNeed(state) / SS_E_MAX, bar);
  }
  /** The review shots' frame grab (dev builds only), as racing3d.ts's. */
  private grab(): void {
    if (!import.meta.env?.DEV || typeof window === "undefined") return;
    const w = window as unknown as { __DUELZ_3D_GRAB__?: boolean | string }, gl = this.host.renderer?.domElement;
    if (w.__DUELZ_3D_GRAB__ !== true || !gl) return;
    const c = document.createElement("canvas");
    c.width = gl.width;
    c.height = gl.height;
    const g = c.getContext("2d");
    g?.drawImage(gl, 0, 0);
    if (this.over2d) g?.drawImage(this.over2d, 0, 0, gl.width, gl.height);
    w.__DUELZ_3D_GRAB__ = c.toDataURL();
  }

  /** The stage's own 2D canvas stays clear: the view draws its one bar itself. */
  overlay(): void {
    /* drawn in draw() */
  }

  dispose(): void {
    freeTextures(this.host.scene);
    Threads.free();
    this.world.dispose();
    this.you?.dispose();
    this.players.dispose();
    this.ghost?.drop();
    this.over2d?.remove();
    this.host.dispose();
  }
}
