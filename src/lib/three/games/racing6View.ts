/**
 * Apex's signed look (racingRev 6; looks build, December 2026; display only, never read by the sim): the low chase camera
 * with the horizon in the top quarter, the three circuits (racing6World.ts), the modelled car (racing6Car.ts), what its
 * weight, tyres and push-to-pass do, and the two finishes. racingRev 5 keeps the view it was played in (racing3d.ts).
 */
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Fog, Group, LineBasicMaterial, LineSegments, Points, PointsMaterial, type ShaderMaterial, type Mesh, type Sprite, type SpriteMaterial,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { racingEnd, type RacingEnd } from "@/lib/arcade/racing6End";
import { racingSetback } from "@/lib/roundEnd/setbacks";
import { drawRacing6Hud, type Racing6Hud } from "@/lib/arcade/racing6Hud.renderer";
import type { HudBox } from "@/lib/arcade/racing3dHud.renderer";
import type { GameLook } from "@/lib/arcade/skins/look";
import { RACING_LAP, RACING_LAPS, RACING_LAP_SEGS, RACING_SEG, RACING_V6_TRIAL, RACING_WORLD_W, racingAltMouth, racingAltOf, racingAltZone, racingIsOver, racingKmh, racingLightsOn, racingTrackOf, type RacingState } from "@/lib/arcade/racing";
import { nearestRacingGhosts, racingGhostsNow, type RacingGhostView } from "@/lib/arcade/racing.renderer";
import { setRacingSteerLive } from "@/lib/arcade/racingSteer";
import type { ThreeHost } from "../host";
import type { PropSet } from "../loader";
import { project } from "../projection";
import { RivalGhost3d } from "../rivalGhost3d";
import { ease, rigMemory } from "../rig";
import type { ThreeView } from "../view";
import type { V3 } from "./athleteRig";
import { aimSun, beam, freeTextures, glow, lerp, Puffs, smooth } from "./nightKit";
import { FAR_PIECE, farPiecesHidden, headingAt, LAT_M, pointAt, racingCamera, racingChunksShown, racingLanes, racingPath, S_M, speedMs, type RacingLanes, type RacingPath } from "./racing3dLayout";
import { Car6 } from "./racing6Car";
import { CAR6_SCALE, CAR6_STEER_MAX, car6Attitude, car6Fit, chase6Pose, end6Car, end6Pose, RIVAL6_SIZE, RACING6_FINISH_MS } from "./racing6Layout";
import { Racing6World } from "./racing6World";
import { ghostly, Rivals3D } from "./rivals3d";
import { isMoltenGold, isNeonPaint, isRacingStripes } from "./skins3d";

const REAR = 1.72 * CAR6_SCALE, TRACK = 0.82 * CAR6_SCALE;
/** The camera turns this far left on Ridge Loop, so the braking board on the left verge stands whole (m at the target). */
const RIDGE_TURN = -0.4;

const SPARKS = 130, BANK = 18;
/** Two fans of sparks off the rear wheels as the car crosses the line. */
class Sparks {
  readonly lines: LineSegments<BufferGeometry, LineBasicMaterial>;
  private readonly p = new Float32Array(SPARKS * 6);
  private readonly c = new Float32Array(SPARKS * 6);
  constructor() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(this.p, 3));
    g.setAttribute("color", new BufferAttribute(this.c, 3));
    this.lines = new LineSegments(g, new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 9;
    this.lines.visible = false;
  }
  /** Sparks `t` seconds after the line, off the wheels at `at`, thrown back along (bx, bz). */
  set(t: number, at: readonly [V3, V3], bx: number, bz: number): void {
    const on = t > 0 && t < 1.8;
    this.lines.visible = on;
    if (!on) return;
    for (let i = 0; i < SPARKS; i++) {
      const f = (n: number) => {
        const v = Math.sin((i + 1) * n) * 43758.5453;
        return v - Math.floor(v);
      };
      const w = at[i & 1]!, s = i & 1 ? 1 : -1, from = f(3.1) * 0.6, L = 0.35 + f(5.7) * 0.5, u = t - from, k = u < 0 || u > L ? 0 : 1 - u / L;
      const out = s * (0.3 + f(9.3) * 1.7), up = 1.6 + f(2.3) * 2.4, back = 1 + f(7.9) * 3.4;
      const q = (v: number): V3 => {
        const y = Math.max(0.03, up * v - 5.2 * v * v);
        return [w[0] + bx * back * v - bz * out * v, w[1] + y, w[2] + bz * back * v + bx * out * v];
      };
      this.p.set([...q(Math.max(0, u)), ...q(Math.max(0, u - 0.075))], i * 6);
      this.c.set([k * 3, k * 2.1, k * 0.8, k * 1.6, k * 0.8, k * 0.2], i * 6);
    }
    this.lines.geometry.attributes["position"]!.needsUpdate = true;
    this.lines.geometry.attributes["color"]!.needsUpdate = true;
  }
}

export class Racing6View implements ThreeView<RacingState> {
  readonly world: Racing6World;
  private readonly path: RacingPath;
  private readonly lanes: RacingLanes;
  private readonly chunks = new Map<number, Group>();
  private readonly far: Group[] = [];
  private car: Car6;
  private readonly rivals: Car6[] = [];
  /** The opponent in a ranked race: a car of its own, in their colour. */
  private readonly ghost: RivalGhost3d<Car6>;
  private readonly smoke: Puffs;
  private readonly dust: Puffs;
  private readonly sparks = new Sparks();
  private readonly flare: Sprite;
  private readonly shine = new Group();
  private readonly beams: Mesh[] = [];
  private readonly bank: Points;
  private readonly hud2d: HTMLCanvasElement | null;
  private readonly mem = rigMemory();
  private readonly lane: { side: 1 | -1; zone: (i: number) => 0 | 1 | 2; mid: number } | null;
  private hud: Racing6Hud | null = null;
  private box: HudBox = { width: 390, height: 792, ox: 0, oy: 0, k: 1 };
  private lastNow: number | null = null;
  private lastTick = -1;
  private endAt: number | null = null;
  /** The other players of a live race. */
  private readonly players: Rivals3D<RacingState>;

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement | null, state: Readonly<RacingState>, private readonly props: PropSet | null) {
    this.path = racingPath(racingTrackOf(state));
    this.lanes = racingLanes(state.lv);
    this.world = new Racing6World(host, this.path, state);
    const plan = racingAltOf(state), mouth = racingAltMouth(state);
    this.lane = plan ? {
      side: plan.side as 1 | -1,
      zone: (i) => racingAltZone(plan, mouth, ((i % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS),
      mid: plan.side * ((this.lanes.kerb + RACING_V6_TRIAL.divider + this.lanes.wall) / 2),
    } : null;
    const s = host.scene;
    this.car = new Car6(props, "red", host.software);
    s.add(this.car.root, ...this.car.wakes.map((w) => w.mesh));
    for (let i = 0; i < 3; i++) {
      const r = new Car6(props, "blue", host.software);
      r.root.visible = false;
      this.rivals.push(r);
      s.add(r.root);
    }
    this.players = new Rivals3D(s, canvas, () => {
      const car = new Car6(props, "blue", true);
      return {
        root: car.root,
        paint: ghostly(car.root),
        stand: (q) => {
          const gap = (q.s - this.at) * S_M;
          if (gap < -14 || gap > 420) return null;
          car.place(pointAt(this.path, q.s, q.x), headingAt(this.path, q.s), car6Fit(0).k, { steer: 0, dist: q.s * S_M, brake: 0 });
          const p = car.root.position;
          return [p.x, p.y + 1.75, p.z];
        },
        dispose: () => car.dispose(),
      };
    }, 2.1);
    this.ghost = new RivalGhost3d(host, () => {
      const model = new Car6(props, "blue", true);
      return { root: model.root, model };
    });
    const px = () => (canvas ? canvas.height || canvas.clientHeight || 800 : 800);
    this.smoke = new Puffs("#fff4ea", px); // design-lint-ignore: 3D game art (tyre smoke)
    this.dust = new Puffs(["#c9a071", "#c4bfae", "#8d8aa0"][this.world.place]!, px); // design-lint-ignore: 3D game art (dust)
    this.flare = glow("#fff0b4", 1, 0); // design-lint-ignore: 3D game art (the line's flash)
    (this.flare.material as SpriteMaterial).depthTest = false;
    for (const [x, y, to, z, wide] of [[0.5, 5.7, -2.1, -1, 0.8], [1.5, 5.8, -0.2, -2.4, 1.1], [-0.9, 5.6, -2.5, -2.2, 0.7]] as const) {
      const b = beam([x, y, -6.5], [to, 0, z], 0.12, wide, "#ffd76a", 0); // design-lint-ignore: 3D game art (the line's lights)
      b.material.fragmentShader = b.material.fragmentShader.replace("pow(1.-u.y,1.5)", "(1.-u.y)*(.2+.8*u.y)*1.6"); // even down its length, as signed
      b.material.depthTest = false; // light in the air: the road never cuts it to an edge
      this.beams.push(b);
      this.shine.add(b);
    }
    this.shine.visible = false;
    // The finish's lamps: one row along the trees, seen as points of light in the flash.
    const row = new BufferGeometry();
    row.setAttribute("position", new BufferAttribute(new Float32Array(BANK * 3), 3));
    this.bank = new Points(row, new PointsMaterial({ map: (this.flare.material as SpriteMaterial).map, color: "#fff3c8", size: 3.4, transparent: true, blending: AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); // design-lint-ignore: 3D game art (the line's lamps)
    this.bank.frustumCulled = false;
    this.bank.visible = false;
    this.bank.renderOrder = 8;
    s.add(this.bank);
    s.add(this.smoke.points, this.dust.points, this.sparks.lines, this.flare, this.shine);
    this.hud2d = canvas && typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (this.hud2d && canvas?.parentElement) {
      this.hud2d.setAttribute("data-three-hud", "racing");
      this.hud2d.setAttribute("aria-hidden", "true");
      this.hud2d.style.cssText = canvas.style.cssText;
      this.hud2d.className = canvas.className;
      this.hud2d.style.pointerEvents = "none";
      canvas.parentElement.insertBefore(this.hud2d, canvas.nextSibling);
    }
  }

  /** The player's own paint (skins3d.ts): the same car in the same place, so the same bounds; rivals keep theirs. */
  setLook(look: GameLook): void {
    const livery = isRacingStripes(look.skin) ? "stripes" : isMoltenGold(look.skin) ? "gold" : isNeonPaint(look.skin) ? "neon" : "red";
    if (livery === this.car.livery) return;
    const s = this.host.scene;
    s.remove(this.car.root, ...this.car.wakes.map((w) => w.mesh));
    this.car.dispose();
    this.car = new Car6(this.props, livery, this.host.software);
    s.add(this.car.root, ...this.car.wakes.map((w) => w.mesh));
  }

  /** The world box's place in the 3D canvas (the stage writes it as data-box = "ox,oy" when the canvas fills the play area). */
  private canvasBox(size: CanvasSize): HudBox {
    const c = this.canvas, [a, b] = (c?.dataset["box"] ?? "0,0").split(",").map(Number);
    return { width: c?.clientWidth || size.width, height: c?.clientHeight || size.height, ox: Number.isFinite(a) ? a! : 0, oy: Number.isFinite(b) ? b! : 0, k: size.width / RACING_WORLD_W };
  }

  private ensure(s: number): void {
    const now = Math.floor(s / RACING_SEG / 24), want = new Set<number>(racingChunksShown(s)), scene = this.host.scene;
    for (const [c, g] of this.chunks) if (!want.has(c)) {
      scene.remove(g);
      this.world.drop(g);
      this.chunks.delete(c);
    }
    if (this.path.closed) {
      if (!this.far.length) for (let p = 0; p * FAR_PIECE < RACING_LAP_SEGS; p++) {
        const g = this.world.far(p);
        scene.add(g);
        this.far.push(g);
      }
      const hidden = farPiecesHidden(s);
      this.far.forEach((g, p) => (g.visible = !hidden.has(p)));
    }
    let built = 0;
    for (const c of [...want].sort((a, b) => Math.abs(a - now) - Math.abs(b - now))) {
      if (this.chunks.has(c)) continue;
      if (built >= 1 && Math.abs(c - now) > 1) break;
      const g = this.world.chunk(c);
      scene.add(g);
      this.chunks.set(c, g);
      built++;
    }
  }

  /** The heading eased toward the road's, wound the short way. */
  private heading(s: number, dt: number): number {
    let h = (headingAt(this.path, s) + headingAt(this.path, s + 6 * RACING_SEG)) / 2;
    const was = this.mem.v["h"];
    if (was !== undefined) {
      while (h - was > Math.PI) h -= Math.PI * 2;
      while (h - was < -Math.PI) h += Math.PI * 2;
    }
    // Bound the chase lag through hairpins so the near wing stays in
    // frame even after a slow frame. Keep the unwrapped heading in memory.
    const lag = ease(this.mem, "h", h, dt, 95) - h;
    return (this.mem.v["h"] = h + 0.18 * Math.tanh(lag / 0.18));
  }

  draw(state: Readonly<RacingState>, size: CanvasSize, ratio: number, nowMs: number): void {
    leave3dIfSlow(this.host);
    const box = (this.box = this.canvasBox(size));
    setRacingSteerLive({ view3d: true });
    // A new run (or a long jump) starts every eased thing afresh.
    if (state.tick < this.lastTick || state.tick > this.lastTick + 90) {
      this.mem.v = {};
      this.endAt = null;
      this.smoke.clear();
      this.dust.clear();
    }
    this.lastTick = state.tick;
    const dt = this.lastNow === null ? 16 : Math.max(0, Math.min(100, nowMs - this.lastNow)), now = nowMs / 1000;
    this.lastNow = nowMs;
    const over = racingIsOver(state), end = racingEnd(nowMs);
    if (!over) this.endAt = null;
    else this.endAt ??= nowMs;
    const win = over && state.finishTick > 0, cause = end?.cause ?? racingSetback(state);
    // The finish runs on the shared sequence's own clock; before it starts (or with none) it runs from the last tick.
    const ms = win ? RACING6_FINISH_MS.win : RACING6_FINISH_MS[cause];
    const t = !over ? 0 : end ? (end.p * ms) / 1000 : Math.min(ms, nowMs - this.endAt!) / 1000;

    const a = car6Attitude(state);
    let { s, x } = state, speed = speedMs(state.v), yaw = a.yaw, roll = a.roll, pitch = a.pitch, slide = a.slide, brake = state.pedal < 0 ? 1 : 0, steer = (state.wheel / 100) * CAR6_STEER_MAX;
    if (over) {
      const e = end6Pose(state, win, t), k = Math.max(0, 1 - t * 3);
      s = e.s;
      x = e.x;
      speed = e.speed;
      yaw *= k;
      roll *= k;
      steer *= k;
      slide = 0;
      brake = win ? 0 : 1;
      pitch = win ? 0 : 0.022 * Math.min(1, speed / 4);
    }
    roll = ease(this.mem, "roll", roll, dt, 90);
    pitch = ease(this.mem, "pitch", pitch, dt, 80);
    const kick = ease(this.mem, "kick", !over && state.push ? 1 : 0, dt, !over && state.push ? 110 : 380);
    this.ensure(s);

    // The car, on the sim's own edges while anything can be hit.
    const fit = car6Fit(yaw, steer), at = pointAt(this.path, s, x + (over ? 0 : fit.shift / LAT_M)), h = headingAt(this.path, s);
    this.car.place(at, h + yaw, over ? CAR6_SCALE : fit.k, { steer, roll, pitch, dist: s * S_M, brake });

    // The camera: the road's heading eased, trailing the car a little across the road, under the tunnel's arch.
    const i = Math.floor(s / RACING_SEG), z = this.lane?.zone(i) ?? 0;
    const inTunnel = this.world.place === 2 && !!this.lane && Math.sign(x) === this.lane.side && Math.abs(x) > this.lanes.kerb && (z === 2 || this.lane.zone(i + 7) === 2);
    const dip = ease(this.mem, "dip", inTunnel ? 1 : 0, dt, 170);
    const trail = over ? 0 : ease(this.mem, "x", x, dt, 65) - x;
    const camX = x + 0.42 * Math.tanh(trail * LAT_M / 0.42) / LAT_M;
    const pose = chase6Pose(this.path, s, x, box.width, box.height, { heading: this.heading(s, dt), dip, dipX: this.lane?.mid ?? x, kick, x: camX, turn: this.world.place === 2 ? RIDGE_TURN * (1 - dip) : 0 });
    const cam = racingCamera(pose, box.width, box.height);
    this.host.setCamera(cam);
    this.world.update(pose.eye as V3, at, s, dip, this.chunks.values());
    aimSun(this.world.sun, at);

    // The gantry over the nearest line; the start's lights hang ahead of the grid.
    const line = Math.max(0, Math.min(RACING_LAPS, Math.round(s / RACING_LAP))), ls = line * RACING_LAP + (line === 0 ? Math.round(22 / S_M) : 0);
    const G = this.world.gantry;
    G.group.position.set(...pointAt(this.path, ls, 0));
    G.group.rotation.y = -headingAt(this.path, ls);
    // A win holds just past the line: from there the beam would only cover the sky.
    G.group.visible = !(over && win);
    const lit = racingLightsOn(state.rev, state.tick);
    G.lamps.forEach((pair, k) => {
      for (const l of pair) l.material = k < lit ? G.on : G.off;
      G.glows[k]!.visible = k < lit;
    });

    this.marks(state, { over, win, t, s, x, h, yaw, speed, slide, brake, at }, pose.eye as V3, now, dt / 1000);
    this.at = state.s;
    this.players.pose(pose.eye, at);
    const tags = this.others(state, over, end, t, s, cam);
    const shade = over && !win ? 0.5 * smooth(0.35, 1.7, t) : 0;
    // The dial holds the speed play ended on, as the clock and the score do.
    this.hud = { kmh: racingKmh(state.v), tags, racing: !over, shade };
    if (import.meta.env?.DEV && typeof window !== "undefined" && (window as unknown as { __DUELZ_3D_SKIP__?: boolean }).__DUELZ_3D_SKIP__) return;
    this.host.render(box.width, box.height, ratio);
    this.players.names(cam, ratio);
    this.paintHud(state, ratio);
    this.grab();
  }

  /** Smoke where the tyres give, dust off the road, the air off the wing tips, and the line's flash and sparks. */
  private marks(state: Readonly<RacingState>, c: { over: boolean; win: boolean; t: number; s: number; x: number; h: number; yaw: number; speed: number; slide: number; brake: number; at: V3 }, eye: V3, now: number, dt: number): void {
    const fx = Math.sin(c.h + c.yaw), fz = -Math.cos(c.h + c.yaw);
    const wheel = (q: number): V3 => [c.at[0] - fx * REAR - fz * q * TRACK, c.at[1] + 0.06, c.at[2] - fz * REAR + fx * q * TRACK];
    const W = [wheel(-1), wheel(1)] as const, back: V3 = [-fx * c.speed * 0.05, 0, -fz * c.speed * 0.05];
    const bite = c.slide > 0.04 && c.speed > 4 ? Math.min(1, c.slide * 1.5) : 0;
    // Fade the contact haze in as the rear tyres start to slide.
    const puff = bite * smooth(0.04, 0.16, c.slide);
    if (puff > 0) for (const w of W) this.smoke.emit(w, back, 42 * puff, dt, now, { big: 0.82 + puff * 0.78 });
    if (!c.over && state.off && c.speed > 4) for (const w of W) this.dust.emit(w, back, 30, dt, now, { big: 1.3, life: 0.9 });
    this.smoke.update(now, dt);
    this.dust.update(now, dt);
    // The ribbons are the way the wing tips have just come: straight on a straight, curling out of a corner.
    const quick = smooth(34, 62, c.speed);
    // The wake is invisible at low speed. Skip both sets of track projections.
    if (!quick) {
      for (const wake of this.car.wakes) wake.mesh.visible = false;
    } else {
      const tips = this.car.tips();
      tips.forEach((p, k) => {
        const pts: V3[] = [p];
        for (let j = 1; j <= 5; j++) {
          const back6 = c.s - (j * 1.1 * CAR6_SCALE) / S_M, o = pointAt(this.path, back6, c.x), r = headingAt(this.path, back6), q = (k ? -1 : 1) * -(0.5 + j * 0.045) * CAR6_SCALE;
          const base = 2.35 * CAR6_SCALE;
          pts.push([o[0] - Math.sin(r) * base + Math.cos(r) * -q * -1, o[1] + (0.95 + j * 0.05) * CAR6_SCALE, o[2] + Math.cos(r) * base + Math.sin(r) * -q * -1]);
        }
        this.car.wakes[k]!.set(pts, eye, quick);
      });
    }
    // Over the line: a wide flash of the finish's lights ahead, their beams on the road, sparks at the wheels.
    const on = c.over && c.win ? smooth(0.08, 0.3, c.t) * (1 - smooth(0.7, 2.6, c.t)) : 0;
    this.shine.visible = this.flare.visible = this.bank.visible = on > 0.004;
    if (on > 0.004) {
      const p = pointAt(this.path, c.s + 40 / S_M, 0, 4.6);
      this.flare.position.set(...p);
      this.flare.scale.set(66, 9, 1);
      const L = this.bank.geometry.getAttribute("position") as BufferAttribute;
      for (let k = 0; k < BANK; k++) {
        const q = pointAt(this.path, c.s + 46 / S_M, ((k + 0.5) / BANK - 0.5) * (52 / LAT_M), 3.7 + 0.5 * Math.sin(k * 2.4));
        L.setXYZ(k, q[0], q[1], q[2]);
      }
      L.needsUpdate = true;
      (this.bank.material as PointsMaterial).opacity = Math.min(1, on * 1.5);
      (this.flare.material as SpriteMaterial).opacity = Math.min(1, on * 1.15);
      this.shine.position.set(...pointAt(this.path, c.s, c.x));
      this.shine.rotation.y = -c.h;
      for (const b of this.beams) (b.material as ShaderMaterial).uniforms["a"]!.value = 0.42 * on;
    }
    this.sparks.set(c.over && c.win ? c.t - 0.04 : -1, W, -fx, -fz);
  }

  /** How far round the player's car is, in the sim's units. */
  private at = 0;
  /** The other players' cars; in a finish, the signed blue car alone. */
  private others(state: Readonly<RacingState>, over: boolean, end: RacingEnd | null, t: number, s: number, cam: ReturnType<typeof racingCamera>): Racing6Hud["tags"] {
    const near: readonly RacingGhostView[] = nearestRacingGhosts(racingGhostsNow().filter((g) => !g.rival), state.s, state.x);
    const how = end?.win ?? state.finishTick > 0 ? "win" : (end?.cause ?? racingSetback(state));
    const tags: { name: string; x: number; y: number; colour: string }[] = [];
    this.rivals.forEach((r, k) => {
      let g: { s: number; x: number; name: string; colour: string } | null = over ? null : (near[k] ?? null);
      // The signed finish's own blue car, whoever else is in the room (none in a live race).
      if (over && k === 0) {
        const e = end6Car(state, how, t, this.lanes.road);
        g = e && { name: "", colour: "", s: s + e.gap / S_M, x: e.x };
      }
      r.root.visible = !!g;
      if (!g) return;
      const f = car6Fit(0);
      r.place(pointAt(this.path, g.s, g.x), headingAt(this.path, g.s), f.k, { size: over ? RIVAL6_SIZE[how] : 1, steer: 0, dist: g.s * S_M, brake: 0 });
      // Cars of other players never collide: one that shares the player's place is drawn through.
      const dz = Math.abs((g.s - state.s) * S_M), dx = Math.abs(g.x - state.x) * LAT_M;
      r.fade(over ? 1 : 0.45 + 0.55 * Math.max(smooth(3.4, 6.4, dz), smooth(1.9, 2.5, dx)));
      const p = r.root.position, q = project(cam, [p.x, p.y + 1.75, p.z]);
      if (!over && q.depth < 1 && q.depth > -1) tags.push({ name: g.name, x: q.x, y: q.y, colour: g.colour });
    });
    this.ghost.see((car, g) => {
      car.place(pointAt(this.path, g.gx, g.gy), headingAt(this.path, g.gx), car6Fit(0).k, { steer: 0, dist: g.gx * S_M, brake: 0 });
      return over ? 0 : Math.max(smooth(1, 4.5, Math.abs(g.gx - state.s) * S_M), smooth(0.6, 2, Math.abs(g.gy - state.x) * LAT_M));
    });
    return tags;
  }

  private paintHud(state: Readonly<RacingState>, ratio: number): void {
    const c = this.hud2d;
    if (!c || !this.hud) return;
    const pw = Math.round(this.box.width * ratio), ph = Math.round(this.box.height * ratio);
    if (c.width !== pw || c.height !== ph) {
      c.width = pw;
      c.height = ph;
    }
    if (this.canvas && c.style.cssText !== this.canvas.style.cssText) {
      c.style.cssText = this.canvas.style.cssText;
      c.style.pointerEvents = "none";
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, pw, ph);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawRacing6Hud(g, this.box, state, this.hud);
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
    if (this.hud2d) g?.drawImage(this.hud2d, 0, 0, gl.width, gl.height);
    w.__DUELZ_3D_GRAB__ = c.toDataURL();
  }

  /** The stage's own 2D canvas stays clear: the dials are on the view's own canvas, over the whole play area. */
  overlay(): void {
    /* drawn in draw() */
  }
  /** Checks: the marks as built for the last frame. */
  lastHud(): Racing6Hud | null {
    return this.hud;
  }

  dispose(): void {
    for (const [, g] of this.chunks) this.world.drop(g);
    this.chunks.clear();
    for (const g of this.far) this.world.drop(g);
    this.far.length = 0;
    this.host.scene.fog = null as Fog | null;
    freeTextures(this.host.scene);
    this.world.dispose();
    this.hud2d?.remove();
    this.players.dispose();
    setRacingSteerLive({ view3d: false });
    this.host.dispose();
  }
}
