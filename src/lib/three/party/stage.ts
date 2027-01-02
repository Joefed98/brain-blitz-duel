/**
 * The TV's picture of a party game (docs/live/party-games.md): one stage for every game. It keeps what no scene should write
 * again: the lights, the players and the glowing plate under each, the names' places, bursts, the camera and its shake, and how
 * much a weak TV can draw. A scene (scenes/<game>.ts) says only what its field looks like and where everybody is.
 *
 * Display only. It draws between two settled ticks of the match and never writes to one. Lengths are figures' own: a player
 * stands 2 tall. The field's +x is to the right and its +y toward the sofa, so the sim's y is the scene's z.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Fog,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  Quaternion,
  RingGeometry,
  Vector3,
  type Scene,
} from "three";
import type { PartyEvent, PartyState } from "@/lib/live/games/party/kit";
import type { PartyPoseName } from "@/lib/party/cast";
import type { PartyMark } from "@/lib/party/look";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials, type LightingPreset } from "../lighting";
import { cameraMatrices, project, type CameraMatrices, type Vec3 } from "../projection";
import { PARTY_CAST_3D, type PartyFigure } from "./cast";

export interface PartyPlayer {
  seat: number;
  name: string;
  ink: string;
  mark: PartyMark;
}
/** The match as it is drawn now: `s` then `n`, one tick on, and how far between them. */
export interface Seen<S extends PartyState = PartyState> {
  s: S;
  n: S;
  /** 0 to 1. */
  k: number;
  /** The time in ticks, with its part. */
  tick: number;
}
export interface At {
  x: number;
  z: number;
  /** How high their feet are. */
  y?: number;
  /** How high the ground is under them, when they are off it. */
  ground?: number;
  /** Which way they face: radians from +x toward +z. Left out, the way they were going, or last went. */
  face?: number;
  pose: PartyPoseName;
  /** How far they have gone, in lengths: a running figure's stride follows it. Left out, it is worked out. */
  gone?: number;
  /** Tipped with the ground: its normal. */
  up?: Vec3;
  size?: number;
  /** No glowing plate under them (in the air, on a block). */
  lifted?: boolean;
  /** Their name alone: they are inside something the scene draws itself. */
  bare?: boolean;
  /** Out of the picture: no figure and no name. */
  away?: boolean;
  /** Lives, as lamps on the floor before their feet: how many are lit, of how many. */
  lamps?: readonly [lit: number, of: number];
  /** Dimmed name: out, or looking after itself. */
  faint?: boolean;
}
export interface SceneKit {
  readonly scene: Scene;
  /** A weak TV, or software GL: fewer and plainer things. */
  readonly lite: boolean;
  /** How many the field was laid out for. */
  readonly n: number;
  readonly players: readonly PartyPlayer[];
  ink(seat: number): string;
  /** A player this frame. Whoever isn't placed in a frame isn't drawn. */
  who(seat: number, at: At): void;
  /** A burst of bits at a place. */
  burst(
    at: Vec3,
    o?: { ink?: string; n?: number; speed?: number; up?: number; size?: number; ms?: number },
  ): void;
  /** A white star and a ring, where somebody was hit. */
  star(at: Vec3, size?: number, ink?: string): void;
  /** The ground jolts, 0 to 1. */
  shake(how: number): void;
  /** Where the camera looks, how far back it stands and how steeply down. Eased. */
  camera(o: {
    at: Vec3;
    back: number;
    down: number;
    turn?: number;
    fov?: number;
    ease?: number;
  }): void;
  readonly time: number;
  readonly dt: number;
}
export interface PartyScene<S extends PartyState = PartyState> {
  light: LightingPreset;
  /** Keep airborne riders in the shot as well as players on the ground. */
  frameCast?: boolean;
  /** Only scenes without live material changes can swap all their surfaces. */
  staticSurfaces?: boolean;
  compactCast?: boolean;
  /** The exposure, for a field of pale things (1 as it is). A sunlit field also has no dark plate under the players, only their ring. */
  bright?: number;
  /** The air: what is behind everything, and where it closes in. */
  air: { colour: string; near?: number; far?: number };
  make(
    kit: SceneKit,
    first: S,
  ): {
    draw(seen: Seen<S>): void;
    /** Something that happened, as its tick is drawn. */
    on?(event: PartyEvent, seen: Seen<S>): void;
  };
}
/** Where a name goes, in shares of the picture, and how big the figure is there (1 is a figure as tall as a tenth of it). */
export interface NameAt {
  seat: number;
  x: number;
  y: number;
  size: number;
  faint: boolean;
}

/** A spot between two ticks. Sim lengths are 65,536ths. */
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const metres = (v: number): number => v / 65_536;

const WHITE = "#FFFFFF"; // design-lint-ignore: 3D game art
const DARK = "#14161F"; // design-lint-ignore: 3D game art
const BITS = 220;
/** The most lamps a game can give a player. */
const LAMPS = 5;
const SIDES: Record<PartyMark, [number, number]> = {
  ring: [40, 0],
  diamond: [4, 0],
  triangle: [3, Math.PI / 2],
};

interface Cast {
  figure: PartyFigure;
  plate: Group;
  x: number;
  z: number;
  face: number;
  gone: number;
  placed: boolean;
}

export class PartyStage<S extends PartyState> {
  private host: ThreeHost;
  private cast = new Map<number, Cast>();
  private world: ReturnType<PartyScene<S>["make"]> | null = null;
  private bits: {
    v: Vector3;
    at: Vector3;
    born: number;
    ms: number;
    size: number;
    ink: Color;
    spin: number;
  }[] = [];
  private bitMesh: InstancedMesh;
  private lampMesh: InstancedMesh;
  private stars: { mesh: Group; born: number; size: number }[] = [];
  private shook = 0;
  private cam: {
    at: [number, number, number];
    back: number;
    down: number;
    turn: number;
    fov: number;
  } | null = null;
  private want: Parameters<SceneKit["camera"]>[0] & { ease?: number } = {
    at: [0, 0, 0],
    back: 20,
    down: 0.8,
  };
  private heard = -1;
  private unlight: () => void;
  private at = new Map<number, { at: At; head: Vec3 }>();
  private last: { time: number } | null = null;
  private slow = 0;
  private frames = 0;
  /** The share of the canvas's pixels drawn: falls on a TV that can't keep up. */
  ratio = 1;
  readonly kit: SceneKit;

  private constructor(
    host: ThreeHost,
    readonly lite: boolean,
    private scene: PartyScene<S>,
    readonly players: readonly PartyPlayer[],
    n: number,
  ) {
    this.host = host;
    const inks = new Map(players.map((p) => [p.seat, p.ink]));
    const air = new Color(scene.air.colour);
    host.scene.background = air;
    if (scene.air.far) host.scene.fog = new Fog(air, scene.air.near ?? 10, scene.air.far);
    if (scene.bright) host.renderer.toneMappingExposure = scene.bright;
    const half = 16;
    this.unlight = applyLighting(
      host.renderer,
      host.scene,
      scene.light,
      60,
      lite ? undefined : { centre: [0, 0, 0], half, mapSize: 2048, radius: 3 },
    );
    this.bitMesh = new InstancedMesh(
      new IcosahedronGeometry(1, 0),
      new MeshBasicMaterial({ color: WHITE }),
      BITS,
    );
    this.bitMesh.frustumCulled = false;
    this.bitMesh.count = 0;
    host.scene.add(this.bitMesh);
    this.lampMesh = new InstancedMesh(
      new BoxGeometry(0.42, 0.1, 0.24),
      new MeshBasicMaterial({ color: WHITE, toneMapped: false }),
      Math.max(1, players.length * LAMPS),
    );
    this.lampMesh.frustumCulled = false;
    this.lampMesh.count = 0;
    host.scene.add(this.lampMesh);
    const clock = () => this.last?.time ?? 0;
    this.kit = {
      scene: host.scene,
      lite,
      n,
      players,
      ink: (seat) => inks.get(seat) ?? WHITE,
      who: (seat, at) => void this.at.set(seat, { at, head: [0, 0, 0] }),
      burst: (at, o) => this.burst(at, o),
      star: (at, size = 1, ink = WHITE) => this.star(at, size, ink),
      shake: (how) => void (this.shook = Math.max(this.shook, how)),
      camera: (o) => void (this.want = o),
      get time() {
        return clock();
      },
      dt: 16,
    };
  }

  /** The stage for a match, or null where WebGL won't start. */
  static async open<S extends PartyState>(
    canvas: HTMLCanvasElement,
    scene: PartyScene<S>,
    players: readonly PartyPlayer[],
    first: S,
    onLost: () => void,
  ): Promise<PartyStage<S> | null> {
    await PARTY_CAST_3D.load();
    const host = createHost(canvas, onLost, { mustPaint: true });
    if (!host) return null;
    const stage = new PartyStage<S>(host, host.software, scene, players, first.n);
    stage.world = scene.make(stage.kit, first);
    if (stage.lite && scene.staticSurfaces) liteMaterials(host.scene);
    for (const p of players) stage.figure(p);
    return stage;
  }

  private figure(p: PartyPlayer): Cast {
    const figure = PARTY_CAST_3D.figure(p.seat, p.ink, {
      lite: this.lite || this.players.length > 8,
      shadow: !this.lite,
      vivid: this.scene.frameCast,
      compact: this.lite && this.scene.compactCast,
    });
    const plate = new Group();
    const [sides, turn] = SIDES[p.mark];
    const sunny = !!this.scene.bright;
    const disc = new Mesh(
      new CylinderGeometry(0.92, 1, 0.1, sides),
      new MeshStandardMaterial({ color: "#0A0C12", roughness: 0.4, metalness: 0.3 }),
    ); // design-lint-ignore: 3D game art
    const ring = new Mesh(
      new RingGeometry(0.72, 0.98, sides, 1),
      new MeshBasicMaterial({
        color: new Color(p.ink).multiplyScalar(1.25),
        side: DoubleSide,
        toneMapped: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    const glow = new Mesh(
      new RingGeometry(sunny ? 0 : 0.55, sunny ? 0.8 : 1.3, sides, 1),
      new MeshBasicMaterial({
        color: p.ink,
        transparent: true,
        opacity: sunny ? 0.34 : 0.28,
        blending: sunny ? NormalBlending : AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.05;
    disc.rotation.y = -turn + (sides < 8 ? Math.PI / 2 : 0);
    ring.rotation.z = glow.rotation.z = turn;
    disc.receiveShadow = !this.lite;
    plate.add(...(sunny ? [] : [disc]), ring, glow);
    this.host.scene.add(figure.root, plate);
    if (this.scene.frameCast) plate.scale.setScalar(1.24);
    const cast: Cast = { figure, plate, x: 0, z: 0, face: Math.PI / 2, gone: 0, placed: false };
    this.cast.set(p.seat, cast);
    return cast;
  }

  private burst(
    [x, y, z]: Vec3,
    {
      ink = WHITE,
      n = 14,
      speed = 6,
      up = 5,
      size = 0.14,
      ms = 700,
    }: NonNullable<Parameters<SceneKit["burst"]>[1]> = {},
  ): void {
    const many = this.lite ? Math.ceil(n / 2) : n;
    for (let i = 0; i < many; i++) {
      const a = (i / many) * Math.PI * 2 + (i % 3);
      const r = 0.45 + 0.55 * (((i * 7) % 10) / 10);
      this.bits.push({
        at: new Vector3(x, y, z),
        v: new Vector3(
          Math.cos(a) * speed * r,
          up * (0.5 + 0.7 * (((i * 3) % 8) / 8)),
          Math.sin(a) * speed * r,
        ),
        born: this.kit.time,
        ms: ms * (0.7 + 0.3 * r),
        size: size * (0.6 + r * 0.7),
        ink: new Color(ink),
        spin: i,
      });
    }
    if (this.bits.length > BITS) this.bits.splice(0, this.bits.length - BITS);
  }

  private star([x, y, z]: Vec3, size: number, ink: string): void {
    const mesh = new Group();
    const white = new MeshBasicMaterial({
      color: WHITE,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    });
    const spikes = 9;
    for (let i = 0; i < spikes; i++) {
      const long = i % 2 ? 0.7 : 1.15;
      const spike = new Mesh(new ConeGeometry(0.13, long, 4), white);
      const a = (i / spikes) * Math.PI * 2;
      spike.position.set(Math.cos(a) * long * 0.5, Math.sin(a) * long * 0.5, 0);
      spike.rotation.z = a - Math.PI / 2;
      mesh.add(spike);
    }
    const ring = new Mesh(
      new RingGeometry(0.9, 1.02, 36),
      new MeshBasicMaterial({
        color: ink,
        transparent: true,
        toneMapped: false,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    ring.name = "ring";
    mesh.add(ring);
    mesh.position.set(x, y, z);
    mesh.renderOrder = 6;
    this.host.scene.add(mesh);
    this.stars.push({ mesh, born: this.kit.time, size });
  }

  /** Draws the moment; answers with where the names go. `time` in ms, running on. */
  draw(seen: Seen<S>, time: number, width: number, height: number): NameAt[] {
    const dt = this.last ? Math.min(100, Math.max(0, time - this.last.time)) : 16;
    this.last = { time };
    (this.kit as { dt: number }).dt = dt;
    this.at.clear();
    // What happened since the last picture; a screen that has just come, or was away, starts from now.
    const from = this.heard;
    const fresh =
      from < 0 || seen.tick - from > 60
        ? []
        : seen.n.events.filter(([, tick]) => tick > from && tick <= seen.tick);
    this.heard = seen.tick;
    this.world!.draw(seen);
    for (const event of fresh) this.world!.on?.(event, seen);
    const names = this.place(time, dt);
    this.lamps(names);
    this.flying(dt, time);
    const cam = this.look(dt, width, height, time);
    this.host.setCamera(cam);
    this.host.render(width, height, this.ratio);
    this.pace(dt);
    return names.map(({ seat, head, at }) => {
      const p = project(cam, head);
      const feet = project(cam, [head[0], head[1] - 2, head[2]]);
      return {
        seat,
        x: p.x / width,
        y: p.y / height,
        size: Math.abs(feet.y - p.y) / height / 0.1,
        faint: !!at.faint,
      };
    });
  }

  private place(time: number, dt: number): { seat: number; head: Vec3; at: At }[] {
    const out: { seat: number; head: Vec3; at: At }[] = [];
    // Whoever has won has their place to themselves: nobody else is drawn standing in it.
    const proud = [...this.at.values()].flatMap(({ at }) => (at.pose === "proud" ? [at] : []));
    for (const [seat, c] of this.cast) {
      const said = this.at.get(seat)?.at;
      const at =
        said &&
        said.pose !== "proud" &&
        proud.some(
          (w) =>
            Math.abs(w.x - said.x) < 1.5 * (w.size ?? 1) && said.z > w.z - 1.6 && said.z < w.z + 9,
        )
          ? undefined
          : said;
      if (at?.bare) {
        c.figure.root.visible = c.plate.visible = c.placed = false;
        out.push({ seat, head: [at.x, (at.y ?? 0) + 1, at.z], at });
        continue;
      }
      const on = !!at && !at.away;
      c.figure.root.visible = on;
      c.plate.visible = on && !at.lifted;
      if (!on) {
        c.placed = false;
        continue;
      }
      const [dx, dz] = c.placed ? [at.x - c.x, at.z - c.z] : [0, 0];
      const went = Math.hypot(dx, dz);
      const jumped = went > 2.5;
      if (at.face === undefined && went > 0.004 && !jumped)
        c.face = turnTo(c.face, Math.atan2(dz, dx), 1 - Math.exp(-dt / 70));
      else if (at.face !== undefined)
        c.face = jumped ? at.face : turnTo(c.face, at.face, 1 - Math.exp(-dt / 50));
      c.gone = at.gone ?? c.gone + (jumped ? 0 : went);
      Object.assign(c, { x: at.x, z: at.z, placed: true });
      const y = at.y ?? 0;
      const size = at.size ?? 1;
      const { root } = c.figure;
      root.position.set(at.x, y + (at.lifted ? 0 : 0.1), at.z);
      root.scale.setScalar(size);
      root.quaternion.setFromAxisAngle(UP, -c.face);
      // A hair apart, so two plates that lie over each other never flicker.
      c.plate.position.set(at.x, y + seat * 0.004, at.z);
      c.plate.quaternion.identity();
      if (at.up) {
        const lean = new Quaternion().setFromUnitVectors(UP, new Vector3(...at.up).normalize());
        root.quaternion.premultiply(lean);
        c.plate.quaternion.premultiply(lean);
      }
      // A stride of the run cycle covers about 2.6 lengths.
      c.figure.stand(at.pose, c.gone / 2.6, time, dt);
      out.push({
        seat,
        head: [at.x + (at.up?.[0] ?? 0) * 2, y + 2.25 * size, at.z + (at.up?.[2] ?? 0) * 2],
        at,
      });
    }
    return out;
  }

  private lamps(placed: readonly { seat: number; at: At }[]): void {
    let i = 0;
    for (const { seat, at } of placed) {
      if (!at.lamps) continue;
      const [lit, of] = at.lamps;
      const size = at.size ?? 1;
      for (let k = 0; k < of && k < LAMPS; k++) {
        THING.position.set(
          at.x + (k - (of - 1) / 2) * 0.52 * size,
          (at.ground ?? (at.lifted ? 0 : (at.y ?? 0))) + 0.07,
          at.z + 1.24 * size,
        );
        THING.rotation.set(0, 0, 0);
        THING.scale.setScalar(size);
        THING.updateMatrix();
        this.lampMesh.setMatrixAt(i, THING.matrix);
        this.lampMesh.setColorAt(i++, INK.set(k < lit ? this.kit.ink(seat) : DARK));
      }
    }
    this.lampMesh.count = i;
    this.lampMesh.instanceMatrix.needsUpdate = true;
    if (this.lampMesh.instanceColor) this.lampMesh.instanceColor.needsUpdate = true;
  }

  private flying(dt: number, time: number): void {
    const s = dt / 1000;
    this.bits = this.bits.filter((b) => time - b.born < b.ms && time >= b.born);
    this.bits.forEach((b, i) => {
      b.v.y -= 16 * s;
      b.at.addScaledVector(b.v, s);
      const left = 1 - (time - b.born) / b.ms;
      THING.position.copy(b.at);
      THING.rotation.set(b.spin + time / 130, b.spin, 0);
      THING.scale.setScalar(b.size * Math.min(1, left * 2.2));
      THING.updateMatrix();
      this.bitMesh.setMatrixAt(i, THING.matrix);
      this.bitMesh.setColorAt(i, b.ink);
    });
    this.bitMesh.count = this.bits.length;
    this.bitMesh.instanceMatrix.needsUpdate = true;
    if (this.bitMesh.instanceColor) this.bitMesh.instanceColor.needsUpdate = true;
    this.stars = this.stars.filter((star) => {
      const age = (time - star.born) / 420;
      if (age < 0 || age >= 1) {
        free(star.mesh);
        return false;
      }
      const grow = 1 - (1 - age) ** 3;
      star.mesh.scale.setScalar(star.size * (0.5 + grow));
      star.mesh.quaternion.copy(this.host.camera.quaternion);
      star.mesh.traverse((o) => {
        const m = (o as Mesh).material as MeshBasicMaterial | undefined;
        if (m) m.opacity = o.name === "ring" ? 1 - age : Math.max(0, 1 - age * 1.6);
      });
      return true;
    });
  }

  private look(dt: number, width: number, height: number, time: number): CameraMatrices {
    const { at, back, down, turn = 0, fov = 34, ease = 420 } = this.want;
    const k = this.cam ? 1 - Math.exp(-dt / ease) : 1;
    const c = (this.cam ??= { at: [...at], back, down, turn, fov });
    at.forEach((v, i) => (c.at[i as 0] = lerp(c.at[i as 0], v, k)));
    c.back = lerp(c.back, back, k);
    c.down = lerp(c.down, down, k);
    c.turn = lerp(c.turn, turn, k);
    c.fov = lerp(c.fov, fov, k);
    this.shook *= Math.exp(-dt / 130);
    const j = this.shook > 0.01 ? this.shook * 0.34 : 0;
    const [sx, sy] = [Math.sin(time / 17) * j, Math.cos(time / 13) * j];
    const target: Vec3 = [c.at[0] + sx, c.at[1] + sy, c.at[2]];
    if (this.scene.frameCast) {
      // Distance along the view axis plus the distance needed to fit the
      // projected extent. Pull back immediately, ease in with the scene.
      const sin = Math.sin(c.down),
        cos = Math.cos(c.down);
      const vertical = Math.tan((c.fov * Math.PI) / 360);
      const horizontal = (vertical * width) / height;
      for (const { at } of this.at.values()) {
        if (at.away) continue;
        const x = at.x - target[0],
          z = at.z - target[2];
        const size = at.size ?? 1;
        const across = Math.abs(x * Math.cos(c.turn) - z * Math.sin(c.turn)) + size;
        const forward = x * Math.sin(c.turn) + z * Math.cos(c.turn);
        for (const offset of [-0.38, 2.32]) {
          const y = (at.y ?? 0) + offset * size - target[1];
          const depth = forward * cos + y * sin;
          const rise = y * cos - forward * sin;
          c.back = Math.max(
            c.back,
            depth +
              Math.max(
                across / (horizontal * 0.95),
                rise / (vertical * 0.84),
                -rise / (vertical * 0.96),
              ),
          );
        }
      }
    }
    const flat = Math.cos(c.down) * c.back;
    return cameraMatrices(
      {
        eye: [
          target[0] + Math.sin(c.turn) * flat,
          target[1] + Math.sin(c.down) * c.back,
          target[2] + Math.cos(c.turn) * flat,
        ],
        target,
        up: [0, 1, 0],
        fovY: c.fov,
        near: 0.5,
        far: 400,
      },
      width,
      height,
    );
  }

  /** A TV that can't keep 24 pictures a second draws fewer pixels, then no shadows. It is never asked for more again. */
  private pace(dt: number): void {
    if (++this.frames < 30) return;
    this.slow = this.slow * 0.96 + (dt > 42 ? 0.04 : 0);
    if (this.slow < 0.5) return;
    this.slow = 0;
    this.frames = 0;
    if (this.ratio > 0.55) this.ratio = Math.max(0.5, this.ratio * 0.78);
    else this.host.renderer.shadowMap.enabled = false;
  }

  dispose(): void {
    for (const c of this.cast.values()) c.figure.dispose();
    for (const s of this.stars) free(s.mesh);
    this.unlight();
    this.host.dispose();
  }
}

const UP = new Vector3(0, 1, 0);
const THING = new Object3D();
const INK = new Color();
function free(o: Object3D): void {
  o.removeFromParent();
  o.traverse((m) => {
    (m as Mesh).geometry?.dispose();
    ((m as Mesh).material as MeshBasicMaterial | undefined)?.dispose();
  });
}
function turnTo(a: number, b: number, k: number): number {
  const d = ((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + d * k;
}
/** Many of one thing at the places given: the crowd, tiles, flags. */
export function many(
  mesh: InstancedMesh,
  places: readonly { at: Vec3; turn?: number; size?: number | Vec3; ink?: string }[],
): InstancedMesh {
  places.forEach(({ at, turn = 0, size = 1, ink }, i) => {
    THING.position.set(...at);
    THING.rotation.set(0, turn, 0);
    if (typeof size === "number") THING.scale.setScalar(size);
    else THING.scale.set(...size);
    THING.updateMatrix();
    mesh.setMatrixAt(i, THING.matrix);
    if (ink) mesh.setColorAt(i, new Color(ink));
  });
  mesh.count = places.length;
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}
/** The end of every game: whoever won drops in from above, to one place, and stands proud. Says whether this seat is one of them. */
export function podium(
  kit: SceneKit,
  winners: readonly number[],
  seat: number,
  ticks: number,
  [x, y, z]: Vec3,
  size: number,
  more: Partial<At> = {},
): boolean {
  const i = winners.indexOf(seat);
  if (i < 0) return false;
  const t = Math.min(1, Math.max(0, ticks / 28));
  kit.who(seat, {
    x: x + (i - (winners.length - 1) / 2) * 1.75 * size,
    z,
    y: y + (1 - t) ** 2 * 8,
    ground: y,
    pose: t < 1 ? "jump" : "proud",
    size,
    lifted: t < 0.92,
    face: Math.PI / 2,
    ...more,
  });
  return true;
}

/** A lamp somebody has won: it flies from whoever lost it to whoever has it now, so that everybody sees where it went. */
export function lampFlight(
  kit: SceneKit,
  size: number,
): {
  give(from: Vec3, seat: number): void;
  won(seat: number): boolean;
  draw(home: (seat: number) => Vec3 | null): void;
} {
  const MS = 800;
  const shape = new BoxGeometry(0.95 * size, 0.36 * size, 0.5 * size);
  const flights = Array.from({ length: 6 }, () => {
    const mesh = new Mesh(shape, new MeshBasicMaterial({ color: WHITE, toneMapped: false }));
    mesh.visible = false;
    kit.scene.add(mesh);
    return { mesh, from: [0, 0, 0] as Vec3, seat: -1, born: 0 };
  });
  const landed = new Map<number, number>();
  let next = 0;
  return {
    give(from, seat) {
      const f = flights[next++ % flights.length]!;
      Object.assign(f, { from, seat, born: kit.time });
      f.mesh.material.color.set(kit.ink(seat));
    },
    won: (seat) => kit.time - (landed.get(seat) ?? -1e9) < 1_100,
    draw(home) {
      for (const f of flights) {
        const to = f.seat >= 0 ? home(f.seat) : null;
        f.mesh.visible = !!to;
        if (!to) {
          f.seat = -1;
          continue;
        }
        const t = Math.min(1, (kit.time - f.born) / MS);
        const ease = t * t * (3 - 2 * t);
        f.mesh.position.set(
          lerp(f.from[0], to[0], ease),
          lerp(f.from[1], to[1], ease) + Math.sin(t * Math.PI) * 3.4,
          lerp(f.from[2], to[2], ease),
        );
        f.mesh.rotation.set(kit.time / 130, kit.time / 190, 0);
        if (t < 1) continue;
        kit.burst(to, { ink: kit.ink(f.seat), n: 20, speed: 5, up: 7, size: 0.16 });
        kit.star(to, 1.1, kit.ink(f.seat));
        landed.set(f.seat, kit.time);
        f.seat = -1;
      }
    },
  };
}
