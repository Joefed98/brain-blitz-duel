/**
 * Off Balance on the TV (signed: docs/design/mockups-dec-2026/party-games, round 3, `balance`): an open-air pool in the sun, a
 * round timber plate on a pole, steel balls, and the iron one-tonne blocks the fallen ride.
 */
import {
  BufferAttribute,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import {
  BALANCE,
  BALANCE_EVENT,
  ballsAtOnce,
  hubRadius,
  plateRadius,
  SLOPE,
  type BalanceState,
} from "@/lib/live/games/party/offBalance";
import { box, crowd, matt, PAINT, painted, water } from "../props";
import { lerp, many, metres, type PartyScene } from "../stage";

const TAU = Math.PI * 2;
const WATER = -3.3;
/** How long a fall is watched before the block brings them back, ticks. */
const SPLASH_TICKS = 44;
const BACK_TICKS = 84;
const HANG = 3.6;
const BIG = 1.72;

/** The plate's top: wedges of pale blue and cream timber, a red and white rim, a blue ring and the bolt. */
const top = (): ReturnType<typeof painted> =>
  painted(1024, 1024, (c) => {
    c.translate(512, 512);
    const wedges = 16;
    for (let i = 0; i < wedges; i++) {
      const [a, b] = [(i / wedges) * TAU, ((i + 1) / wedges) * TAU];
      c.save();
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 476, a, b);
      c.closePath();
      c.fillStyle = i % 2 ? PAINT.cream : PAINT.pale;
      c.fill();
      c.clip();
      c.rotate((a + b) / 2);
      c.strokeStyle = PAINT.navy;
      c.globalAlpha = 0.16;
      const shade = c.createLinearGradient(0, -96, 0, 96);
      shade.addColorStop(0, PAINT.navy);
      shade.addColorStop(1, PAINT.white);
      c.fillStyle = shade;
      c.fillRect(0, -100, 480, 200);
      c.lineWidth = 2;
      for (let r = 46; r < 476; r += 34) {
        c.beginPath();
        c.moveTo(r, -120);
        c.lineTo(r, 120);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = PAINT.navy;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * 476, Math.sin(a) * 476);
      c.stroke();
    }
    const rim = 32;
    for (let i = 0; i < rim; i++) {
      c.beginPath();
      c.arc(0, 0, 494, (i / rim) * TAU, ((i + 1) / rim) * TAU);
      c.lineWidth = 36;
      c.strokeStyle = i % 2 ? PAINT.white : PAINT.red;
      c.stroke();
    }
    c.strokeStyle = PAINT.blue;
    c.lineWidth = 7;
    c.beginPath();
    c.arc(0, 0, 330, 0, TAU);
    c.stroke();
  });
const bolt = (): ReturnType<typeof painted> =>
  painted(256, 256, (c) => {
    c.fillStyle = PAINT.blue;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = PAINT.white;
    c.beginPath();
    for (const [x, y] of [
      [146, 40],
      [84, 140],
      [124, 140],
      [110, 216],
      [174, 110],
      [134, 110],
    ] as const)
      c.lineTo(x, y);
    c.fill();
  });
const tonne = (): ReturnType<typeof painted> =>
  painted(256, 200, (c) => {
    c.fillStyle = PAINT.iron;
    c.fillRect(0, 0, 256, 200);
    c.fillStyle = PAINT.white;
    c.font = "900 124px system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("1t", 128, 108);
  });

export const scene: PartyScene<BalanceState> = {
  light: "studio",
  frameCast: true,
  staticSurfaces: true,
  bright: 0.72,
  air: { colour: "#A9DDF6", near: 60, far: 150 }, // design-lint-ignore: 3D game art
  make(kit) {
    const { scene: world, lite } = kit;
    const R = metres(plateRadius(kit.n));
    const H = metres(hubRadius(kit.n));
    // The plate may not lean further than the water lets it: the picture leans a share of what the match does.
    const LEAN = Math.min(0.5, 3.3 / (R * (BALANCE.steep[1] / SLOPE)));

    // The pool and everything round it.
    const pool = water(150, 8, lite, { wild: true, how: 0.78 });
    pool.mesh.position.y = WATER;
    world.add(pool.mesh);
    const floats: Parameters<typeof many>[1][number][] = [];
    for (const x of [-R - 15, -R - 8.5, -R - 3.2, R + 3.2, R + 8.5, R + 15])
      for (let i = 0; i < 74; i++)
        floats.push({
          at: [x, WATER + 0.06, -R - 8 + i * 0.72],
          ink: i % 6 < 3 ? PAINT.red : PAINT.white,
        });
    world.add(
      many(
        new InstancedMesh(
          new SphereGeometry(0.27, lite ? 6 : 8, lite ? 4 : 6),
          matt(PAINT.white, { rough: 0.5 }),
          floats.length,
        ),
        floats,
      ),
    );
    const back = -R - 5.5;
    world.add(
      box(170, 2.4, 7, matt(PAINT.sand, { rough: 0.9 }), [0, WATER + 0.9, back - 3.1]),
      box(170, 0.5, 0.7, matt(PAINT.blue), [0, WATER + 1.95, back + 0.5]),
    );
    const people = crowd(kit, {
      half: 34,
      z: back - 7.6,
      y: WATER + 3.1,
      rows: lite ? 5 : 8,
      colours: [PAINT.white, PAINT.pale, PAINT.blue, PAINT.yellow, PAINT.orange, PAINT.steel],
      seat: PAINT.steel,
    });
    world.add(people.group);
    world.add(box(170, 1.5, 0.5, matt(PAINT.blue), [0, WATER + 2.7, back - 6.5]));
    for (const [i, x] of [-22, -11, 12, 23].entries()) {
      const shade = new Group();
      const cone = new ConeGeometry(3, 1.3, 12, 1, true);
      const flat = cone.toNonIndexed();
      const colours = new Float32Array(flat.getAttribute("position").count * 3);
      const [cr, cg, cb] = i % 2 ? [1, 0.62, 0.06] : [0.06, 0.24, 0.75];
      for (let v = 0; v < colours.length / 3; v++)
        colours.set(Math.floor(v / 6) % 2 ? [1, 1, 1] : [cr!, cg!, cb!], v * 3);
      flat.setAttribute("color", new BufferAttribute(colours, 3));
      flat.computeVertexNormals();
      const canopy = new Mesh(flat, matt(PAINT.white, { rough: 0.8 }));
      (canopy.material as ReturnType<typeof matt>).vertexColors = true;
      (canopy.material as ReturnType<typeof matt>).side = DoubleSide;
      canopy.position.y = 4.4;
      shade.add(canopy, new Mesh(new CylinderGeometry(0.09, 0.09, 5), matt(PAINT.white)));
      shade.children[1]!.position.y = 2.4;
      const bed = new Group();
      bed.add(
        box(1.3, 0.16, 2.3, matt(PAINT.blue), [0, 0.6, 0.5]),
        box(1.4, 0.3, 2.4, matt(PAINT.white), [0, 0.42, 0.5]),
      );
      const rest = box(1.3, 0.16, 1.6, matt(PAINT.blue), [0, 1.1, -1.1]);
      rest.rotation.x = 0.8;
      bed.add(rest);
      bed.position.x = i % 2 ? -3 : 3;
      shade.add(bed);
      shade.position.set(x, WATER + 2.1, back - 4);
      world.add(shade);
    }
    for (const x of [-5.5, 5.5, -30, 30]) {
      const stand = new Group();
      const ring = new Mesh(
        new TorusGeometry(0.72, 0.24, 10, 24),
        matt(PAINT.white, { rough: 0.5 }),
      );
      stand.add(box(1.9, 2, 0.16, matt(PAINT.white), [0, 0, -0.3]), ring);
      for (let q = 0; q < 4; q++) {
        const band = new Mesh(
          new TorusGeometry(0.72, 0.255, 10, 6, TAU / 8),
          matt(PAINT.red, { rough: 0.5 }),
        );
        band.rotation.z = (q * TAU) / 4;
        stand.add(band);
      }
      stand.position.set(x, WATER + 3.2, back - 1.4);
      world.add(stand);
    }

    // The plate, its hub and its pole.
    const plate = new Group();
    const face = new Mesh(
      new CircleGeometry(R, 72).rotateX(-Math.PI / 2),
      matt(PAINT.white, { map: top(), rough: 0.62 }),
    );
    face.receiveShadow = true;
    const edge = new Mesh(
      new CylinderGeometry(R, R * 0.985, 0.62, 72, 1, true),
      matt(PAINT.steel, { rough: 0.6 }),
    );
    edge.position.y = -0.31;
    edge.castShadow = true;
    const under = new Mesh(
      new CircleGeometry(R * 0.985, 48).rotateX(Math.PI / 2),
      matt(PAINT.navy),
    );
    under.position.y = -0.62;
    const hub = new Mesh(
      new SphereGeometry(H, 48, 16, 0, TAU, 0, Math.PI / 2),
      matt(PAINT.blue, { rough: 0.25 }),
    );
    hub.scale.y = 0.42;
    hub.castShadow = hub.receiveShadow = true;
    const badge = new Mesh(
      new CircleGeometry(H * 0.44, 32).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ map: bolt() }),
    );
    badge.position.y = H * 0.425;
    plate.add(face, edge, under, hub, badge);
    world.add(plate);
    const pole = new Mesh(new CylinderGeometry(0.7, 0.9, 6, 20), matt(PAINT.blue, { rough: 0.4 }));
    pole.position.y = -3.7;
    world.add(pole);

    // The balls: chrome with a red band, rolling as they go.
    const r = metres(BALANCE.ballRadius);
    const chrome = lite
      ? matt(PAINT.steel, { rough: 0.2, metal: 0.3 })
      : new MeshPhysicalMaterial({
          color: PAINT.white,
          metalness: 1,
          roughness: 0.05,
          envMapIntensity: 1.7,
        });
    const balls = Array.from({ length: BALANCE.balls.length * ballsAtOnce(kit.n) }).map(() => {
      const g = new Group();
      const ball = new Mesh(new SphereGeometry(r, 32, 20), chrome);
      ball.castShadow = true;
      g.add(
        ball,
        new Mesh(new TorusGeometry(r * 1.002, 0.07, 8, 48), matt(PAINT.red, { rough: 0.35 })),
      );
      const across = new Mesh(
        new TorusGeometry(r * 1.002, 0.07, 8, 48),
        matt(PAINT.red, { rough: 0.35 }),
      );
      across.rotation.y = Math.PI / 2;
      g.add(across);
      g.visible = false;
      world.add(g);
      return { g, x: 0, z: 0, seen: -1 };
    });

    // The blocks, one for everybody, each with its cable and the place it would land.
    const iron = matt(PAINT.iron, { rough: 0.45, metal: 0.55 });
    const sign = matt(PAINT.white, { map: tonne(), rough: 0.5, metal: 0.3 });
    const blocks = new Map(
      kit.players.map((p) => {
        const g = new Group();
        const w = metres(BALANCE.blockReach) * 1.72;
        const weight = new Mesh(
          new CylinderGeometry(w * 0.56, w * 0.74, 1.45, 4, 1).rotateY(Math.PI / 4),
          iron,
        );
        weight.castShadow = true;
        weight.position.y = 0.72;
        const label = new Mesh(new PlaneGeometry(w * 0.72, 0.9), sign);
        label.position.set(0, 0.7, w * 0.475);
        label.rotation.x = -0.12;
        const cable = new Mesh(new CylinderGeometry(0.05, 0.05, 30, 6), matt(PAINT.dark));
        cable.position.set(0, 16.4, -0.62);
        g.add(weight, label, cable);
        const spot = new Mesh(
          new RingGeometry(w * 0.62, w * 0.74, 40).rotateX(-Math.PI / 2),
          new MeshBasicMaterial({
            color: p.ink,
            transparent: true,
            opacity: 0.85,
            side: DoubleSide,
            depthWrite: false,
          }),
        );
        g.visible = spot.visible = false;
        world.add(g, spot);
        return [p.seat, { g, cable, spot }] as const;
      }),
    );

    const falls = new Map<number, { tick: number; x: number; z: number; wet: boolean }>();
    const ripples: { m: Mesh; born: number }[] = [];
    const ripple = (x: number, z: number): void => {
      for (let i = 0; i < 2; i++) {
        const m = new Mesh(
          new RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2),
          new MeshBasicMaterial({
            color: PAINT.white,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          }),
        );
        m.position.set(x, WATER + 0.1, z);
        world.add(m);
        ripples.push({ m, born: kit.time + i * 180 });
      }
    };
    const normal = new Vector3();
    const upright = new Vector3(0, 1, 0);
    let joy = 0;

    return {
      on([kind, tick, seat, ex, ey], { n }) {
        const [x, z] = [metres(ex), metres(ey)];
        const y = -LEAN * ((n.sx / SLOPE) * x + (n.sy / SLOPE) * z);
        if (kind === BALANCE_EVENT.fell) {
          falls.set(seat, { tick, x, z, wet: false });
          joy = 1;
        } else if (kind === BALANCE_EVENT.stomp) {
          kit.burst([x, y + 0.1, z], { ink: kit.ink(seat), n: 10, speed: 5, up: 2.4, ms: 420 });
          kit.shake(0.4);
        } else if (kind === BALANCE_EVENT.block) {
          kit.burst([x, y + 0.2, z], { n: 20, speed: 8, up: 5, size: 0.2 });
          kit.shake(1);
        } else if (kind === BALANCE_EVENT.hit) {
          kit.star([x, y + 1.6, z], 2.1, kit.ink(seat));
          kit.shake(0.55);
        } else if (kind === BALANCE_EVENT.over) joy = 1;
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        joy *= Math.exp(-kit.dt / 900);
        pool.move(time);
        people.move(time, joy);
        const [sx, sy] = [
          (lerp(s.sx, n.sx, k) / SLOPE) * LEAN,
          (lerp(s.sy, n.sy, k) / SLOPE) * LEAN,
        ];
        normal.set(sx, 1, sy).normalize();
        plate.quaternion.copy(new Quaternion().setFromUnitVectors(upright, normal));
        const floor = (x: number, z: number): number => -(sx * x + sy * z);
        const up = [normal.x, normal.y, normal.z] as const;

        balls.forEach((ball, i) => {
          const [b, c] = [s.balls[i], n.balls[i]];
          ball.g.visible = !!(b ?? c);
          if (!c) return void (ball.seen = -1);
          const [x, z] = [metres(lerp((b ?? c).x, c.x, k)), metres(lerp((b ?? c).y, c.y, k))];
          if (ball.seen < 0) Object.assign(ball, { seen: tick, x, z });
          const [dx, dz] = [x - ball.x, z - ball.z];
          const went = Math.hypot(dx, dz);
          if (went > 1e-4)
            ball.g.quaternion.premultiply(
              new Quaternion().setFromAxisAngle(new Vector3(dz / went, 0, -dx / went), went / r),
            );
          Object.assign(ball, { x, z });
          // It drops in from above.
          const drop = Math.max(0, 1 - (tick - ball.seen) / 16);
          ball.g.position.set(x, floor(x, z) + r + drop * drop * 12, z);
        });

        for (const { seat } of kit.players) {
          const block = blocks.get(seat)!;
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          block.g.visible = block.spot.visible = false;
          if (!a || !p?.here) continue;
          const jump = Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2;
          const [x, z] = [
            metres(lerp(jump ? p.x : a.x, p.x, k)),
            metres(lerp(jump ? p.y : a.y, p.y, k)),
          ];
          const fall = falls.get(seat);
          const since = fall ? tick - fall.tick : Infinity;
          if (fall && since >= 0 && since < SPLASH_TICKS) {
            // Over the edge and into the pool.
            // Hang at the lip, then accelerate into the water. Only the pose clock changes.
            const progress = since / SPLASH_TICKS;
            const t = progress * (0.55 + 0.45 * progress);
            const out = Math.hypot(fall.x, fall.z) || 1;
            const far = 1 + (4.6 * t) / out;
            const from = floor(fall.x, fall.z);
            const y =
              from +
              2.4 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5) * (1 - t) -
              (from - WATER + 1.9) * t * t;
            if (y < WATER - 0.5 && !fall.wet) {
              fall.wet = true;
              kit.shake(0.34);
              kit.burst([fall.x * far, WATER, fall.z * far], {
                ink: PAINT.white,
                n: 34,
                speed: 4.4,
                up: 12,
                size: 0.26,
                ms: 950,
              });
              ripple(fall.x * far, fall.z * far);
            }
            kit.who(seat, {
              x: fall.x * far,
              z: fall.z * far,
              y,
              pose: "fall",
              lifted: true,
              size: BIG,
              face: Math.atan2(fall.z, fall.x) + t * 5,
            });
            continue;
          }
          if (!p.out) {
            if (since > 0 && p.off === 0) falls.delete(seat);
            const fast = Math.hypot(p.vx, p.vy) / 65_536;
            const hop =
              p.hop > 0
                ? Math.sin(((BALANCE.hopTicks - p.hop + k) / BALANCE.hopTicks) * Math.PI) * 1.5
                : 0;
            const edgy = Math.hypot(x, z) > R * 0.84;
            const landed = tick - p.beat < 16;
            const held = p.px || p.py ? Math.atan2(p.py, p.px) : undefined;
            const pose =
              s.part === 2
                ? "cheer"
                : p.stun
                  ? "hit"
                  : hop
                    ? "jump"
                    : landed
                      ? "land"
                      : held !== undefined || fast > 0.045
                        ? edgy && fast < 0.03
                          ? "flail"
                          : "run"
                        : edgy
                          ? "flail"
                          : Math.hypot(sx, sy) > 0.12
                            ? "brace"
                            : "ready";
            kit.who(seat, {
              x,
              z,
              y: floor(x, z) + hop,
              up,
              pose,
              size: BIG,
              lifted: hop > 0,
              ...(s.part === 2
                ? { face: Math.PI / 2 }
                : held !== undefined && !p.stun
                  ? { face: held }
                  : {}),
            });
            continue;
          }
          // On a block: it swings in from above, hangs, drops and stands.
          const back = Number.isFinite(since)
            ? Math.min(1, Math.max(0, (since - SPLASH_TICKS) / (BACK_TICKS - SPLASH_TICKS)))
            : 1;
          const ground = floor(x, z);
          const done = p.fall > 0 ? 1 - (p.fall - k) / BALANCE.fallTicks : p.rest > 0 ? 1 : 0;
          const lift = p.rest > 0 && p.rest < 22 ? 1 - p.rest / 22 : 0;
          const y = lerp(
            HANG + (1 - back) ** 2 * 2.2 + Math.sin(time / 500 + seat) * 0.12,
            ground,
            p.rest > 0 ? 1 - lift * lift : done ** 3,
          );
          const swing = p.rest > 0 ? 0 : 1;
          block.g.visible = true;
          block.g.position.set(x, y, z);
          block.g.rotation.set((p.vy / 65_536) * -2.2 * swing, 0, (p.vx / 65_536) * 2.2 * swing);
          if (p.rest > 0 && !lift) block.g.quaternion.copy(plate.quaternion);
          block.cable.visible = true;
          block.spot.visible = s.part === 1 && p.rest === 0;
          block.spot.position.set(x, ground + 0.07, z);
          block.spot.quaternion.copy(plate.quaternion);
          block.spot.scale.setScalar(p.fall > 0 ? 1.25 - done * 0.25 : p.wait ? 0.8 : 1);
          kit.who(seat, {
            x,
            z,
            y: y + 1.45,
            pose: s.part === 2 ? "sad" : p.fall > 0 ? "flail" : "ride",
            lifted: true,
            size: BIG * 0.92,
            face: Math.PI / 2,
            faint: true,
          });
        }

        for (const { m, born } of [...ripples]) {
          const age = (time - born) / 1_100;
          if (age < 0) continue;
          m.scale.setScalar(1 + age * 4.4);
          (m.material as MeshBasicMaterial).opacity = Math.max(0, 0.8 * (1 - age));
          if (age >= 1) {
            m.removeFromParent();
            ripples.splice(
              ripples.findIndex((q) => q.m === m),
              1,
            );
          }
        }

        // The camera comes in as they thin out, and follows the ones still on.
        const left = n.seats.filter((p) => p?.here && !p.out);
        const few = s.part === 1 && left.length <= 3 ? 1 : 0;
        const [mx, mz] = left.length
          ? [
              left.reduce((v, p) => v + metres(p!.x), 0) / left.length,
              left.reduce((v, p) => v + metres(p!.y), 0) / left.length,
            ]
          : [0, 0];
        const won = s.part === 2 && left.length === 1;
        if (won) kit.camera({ at: [mx, 1.4, mz], back: 11, down: 0.3, ease: 520 });
        else
          kit.camera({
            at: [
              mx * (few ? 0.3 : 0.12),
              n.seats.some((p) => p?.here && p.out) ? 3.2 : 1.1,
              mz * 0.15 + R * 0.06,
            ],
            back: R * (few ? 2.2 : 2.42) + 1.6,
            down: few ? 0.44 : 0.5,
            ease: 900,
          });
      },
    };
  },
};
