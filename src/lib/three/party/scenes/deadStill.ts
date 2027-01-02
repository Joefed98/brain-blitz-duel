/**
 * Dead Still on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `still`): a snowy goods yard under the
 * northern lights. One player stands at the searchlight; the rest creep across to the diamond. Display only.
 */
import { AdditiveBlending, BufferGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, RingGeometry, BoxGeometry } from "three";
import { deadStill, lightOf, STILL, STILL_EVENT, worthNow, yardOf, type StillState } from "@/lib/live/games/party/deadStill";
import { winnersOf } from "@/lib/live/games/party/kit";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, metres, podium, type PartyScene } from "../stage";

const BIG = 1.45;

export const scene: PartyScene<StillState> = {
  light: "night",
  bright: 1.25,
  air: { colour: PAINT.polar, near: 46, far: 130 },
  make(kit) {
    const { scene: world, lite } = kit;
    const L = metres(STILL.long);
    const H = metres(yardOf(kit.n));
    const Hy = H + 1.1;
    const snow = matt(PAINT.snowNight, { rough: 1 });
    const ground = new Mesh(new PlaneGeometry(190, 60).rotateX(-Math.PI / 2), snow);
    ground.position.set(0, -0.03, 30 - Hy - 24);
    ground.receiveShadow = true;
    world.add(ground);
    const yard = new Mesh(new PlaneGeometry(L + 7, Hy * 2).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: PAINT.yard, roughness: 0.85 }));
    yard.receiveShadow = true;
    world.add(yard);
    const paint = new MeshBasicMaterial({ color: PAINT.steel });
    for (const x of [-L / 2 - 0.9, L / 2 - 1.7]) {
      const line = new Mesh(new PlaneGeometry(0.24, Hy * 2).rotateX(-Math.PI / 2), paint);
      line.position.set(x, 0.012, 0);
      world.add(line);
    }
    // Two tracks, and painted wagons on the far one.
    const sleepers = Array.from({ length: 74 }, (_, i) => [((i % 37) - 18) * 1.25, i < 37 ? -Hy - 2.2 : Hy + 2] as const);
    world.add(many(new InstancedMesh(new BoxGeometry(0.42, 0.14, 2.3), matt(PAINT.shade), 74), sleepers.map(([x, z]) => ({ at: [x, 0.05, z] as const }))));
    for (const z of [-Hy - 2.95, -Hy - 1.45, Hy + 1.25, Hy + 2.75]) world.add(box(60, 0.16, 0.12, matt(PAINT.steel, { metal: 0.8, rough: 0.3 }), [0, 0.18, z]));
    const train = new Group();
    const wagons = [PAINT.wagonRust, PAINT.wagonBlue, PAINT.wagonTeal, PAINT.wagonRust, PAINT.wagonBlue, PAINT.wagonTeal];
    wagons.forEach((ink, i) => {
      const x = (i - 2.5) * 9.1;
      train.add(box(8.3, 2.7, 2.1, matt(ink, { rough: 0.8 }), [x, 1.95, 0]), box(8.5, 0.26, 2.3, snow, [x, 3.42, 0]), box(7.6, 0.4, 1.4, matt(PAINT.shade), [x, 0.5, 0]));
      if (!lite) for (let r = 0; r < 13; r++) train.add(box(0.1, 2.5, 0.08, matt(ink, { rough: 0.9 }), [x - 3.9 + r * 0.65, 1.95, 1.08]));
    });
    train.position.z = -Hy - 2.2;
    world.add(train);
    // The northern lights.
    const lights = painted(512, 256, (c) => {
      c.fillStyle = PAINT.polar;
      c.fillRect(0, 0, 512, 256);
      for (let x = 0; x < 512; x += 2) {
        const top = 40 + Math.sin(x / 41) * 26 + Math.sin(x / 13) * 9;
        const g = c.createLinearGradient(0, top, 0, 236);
        g.addColorStop(0, "transparent");
        g.addColorStop(0.35, PAINT.auroraViolet);
        g.addColorStop(0.75, PAINT.aurora);
        g.addColorStop(1, "transparent");
        c.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(x / 7.3) * Math.sin(x / 29));
        c.fillStyle = g;
        c.fillRect(x, top, 2, 236 - top);
      }
      c.globalAlpha = 1;
    });
    const sky = new Mesh(new PlaneGeometry(130, 24), new MeshBasicMaterial({ map: lights, fog: false, toneMapped: false }));
    sky.position.set(0, 11.6, -Hy - 23.5);
    world.add(sky);

    // The diamond on its crate.
    const gem = new Mesh(new CylinderGeometry(1.05, 0.02, 1.15, 9), new MeshPhysicalMaterial({ color: PAINT.white, roughness: 0.02, metalness: 0.15, envMapIntensity: 3, flatShading: true, emissive: PAINT.rim, emissiveIntensity: 0.35 }));
    const crown = new Mesh(new CylinderGeometry(0.66, 1.05, 0.4, 9), gem.material);
    crown.position.y = 0.77;
    gem.add(crown);
    gem.position.set(L / 2 + 0.9, 1.95, 0);
    world.add(box(1.9, 0.95, 1.9, matt(PAINT.crate, { rough: 0.9 }), [L / 2 + 0.9, 0.48, 0]), gem);
    // A second one for the last run, when it is worth two.
    const twin = gem.clone();
    twin.visible = false;
    world.add(twin);
    const pool = new Mesh(new CircleGeometry(2, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.brass, transparent: true, opacity: 0.55 }));
    pool.position.set(L / 2 + 0.9, 0.016, 0);
    const twinkle = new PointLight(PAINT.rim, 26, 9);
    twinkle.position.set(L / 2 + 0.9, 3.4, 1.4);
    world.add(pool, twinkle);

    // The tower, its lamp, and the beam down to the light on the ground.
    const tower = new Group();
    const wood = matt(PAINT.shade, { rough: 0.7 });
    tower.add(box(4.6, 0.3, 2.1, wood, [0, 5.2, 0]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.24, 5.2, 0.24, wood, [x * 1.9, 2.6, z * 0.8]))));
    tower.position.set(0, 0, -Hy - 5.6);
    const lamp = new Group();
    const drum = new Mesh(new CylinderGeometry(0.98, 0.8, 1.7, 26, 1, true).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: PAINT.dark, roughness: 0.5, metalness: 0.5, side: DoubleSide }));
    const glass = new Mesh(new CircleGeometry(0.9, 30), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false }));
    glass.position.z = 0.8;
    lamp.add(drum, glass);
    lamp.position.set(1.15, 6.6, -Hy - 5.3);
    world.add(tower, lamp);
    const reach = metres(lightOf(kit.n));
    const spot = new Mesh(new CircleGeometry(reach, 52).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false }));
    const rim = new Mesh(new RingGeometry(reach - 0.13, reach, 60).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false }));
    world.add(spot, rim);
    const SPOKES = 30;
    const beamShape = new BufferGeometry();
    beamShape.setAttribute("position", new Float32BufferAttribute(new Float32Array((SPOKES + 1) * 6), 3));
    beamShape.setIndex(Array.from({ length: SPOKES }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    const beam = new Mesh(beamShape, new MeshBasicMaterial({ color: PAINT.white, transparent: true, opacity: 0.1, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, toneMapped: false }));
    beam.frustumCulled = false;
    world.add(beam);
    const flakes = lite ? 70 : 220;
    const flurry = new InstancedMesh(new IcosahedronGeometry(0.05, 0), new MeshBasicMaterial({ color: PAINT.white }), flakes);
    flurry.frustumCulled = false;
    world.add(flurry);
    let red = 0;

    return {
      on([kind, , seat, ex, ey], { n }) {
        const [x, z] = [metres(ex) - L / 2, metres(ey)];
        if (kind === STILL_EVENT.caught) {
          kit.star([x, 1.5, z], 1.7, kit.ink(seat));
          kit.burst([x, 0.3, z], { ink: PAINT.white, n: 18, speed: 5, up: 6, size: 0.14 });
          kit.shake(0.35);
        } else if (kind === STILL_EVENT.close) {
          kit.burst([x, 2.9, z], { ink: PAINT.white, n: 10, speed: 2.6, up: 4, size: 0.11 });
        } else if (kind === STILL_EVENT.last) {
          kit.burst([L / 2 + 0.9, 2.4, 0], { ink: PAINT.gold, n: 40, speed: 7, up: 11, size: 0.2, ms: 1_000 });
        } else if (kind === STILL_EVENT.diamond) {
          kit.burst([L / 2 + 0.9, 2.4, 0], { ink: PAINT.rim, n: 44, speed: 8, up: 10, size: 0.2, ms: 1_000 });
          kit.burst([L / 2 + 0.9, 2.4, 0], { ink: kit.ink(seat), n: 24, speed: 6, up: 12, size: 0.17, ms: 1_000 });
          kit.shake(0.6);
        }
        void n;
      },
      draw({ s, n, k }) {
        const time = kit.time;
        gem.rotation.y = time / 1_400;
        const two = s.part === 1 && worthNow(s) > 1;
        twin.visible = two;
        twin.rotation.y = -time / 1_400;
        gem.scale.setScalar(two ? 0.86 : 1);
        twin.scale.setScalar(0.86);
        gem.position.z = two ? -0.95 : 0;
        twin.position.z = 0.95;
        twinkle.intensity = 26 + Math.sin(time / 230) * 9;
        train.position.x = s.part === 2 ? (s.at + k) ** 2 / 190 : 0;
        many(flurry, Array.from({ length: flakes }, (_, i) => ({ at: [(((i * 73) % flakes) / flakes - 0.5) * 46 + Math.sin(time / 900 + i) * 0.5, 13 * (1 - ((time / (5_200 + (i % 9) * 500) + i * 0.137) % 1)), (((i * 41) % flakes) / flakes - 0.5) * 24 - 5] as const, size: 0.7 + (i % 4) * 0.25 })));

        const on = s.part === 1 && !s.swap;
        const [x, z] = [metres(lerp(s.x, n.keeper === s.keeper ? n.x : s.x, k)) - L / 2, metres(lerp(s.y, n.keeper === s.keeper ? n.y : s.y, k))];
        red = s.red > 0 ? 1 : red * Math.exp(-kit.dt / 200);
        const ink = red > 0.3 ? PAINT.danger : PAINT.white;
        for (const m of [spot, rim, beam, glass]) m.material.color.set(ink);
        spot.visible = rim.visible = beam.visible = on;
        glass.material.opacity = on ? 1 : 0.4;
        spot.material.opacity = 0.3 + red * 0.35;
        beam.material.opacity = 0.1 + red * 0.12;
        spot.position.set(x, 0.03, z);
        rim.position.set(x, 0.035, z);
        lamp.lookAt(x, 0, z);
        const at = beamShape.getAttribute("position") as Float32BufferAttribute;
        for (let i = 0; i <= SPOKES; i++) {
          const a = (i / SPOKES) * Math.PI * 2;
          at.setXYZ(i * 2, lamp.position.x + Math.cos(a) * 0.8, lamp.position.y + Math.sin(a) * 0.8, lamp.position.z);
          at.setXYZ(i * 2 + 1, x + Math.cos(a) * reach, 0.03, z - Math.sin(a) * reach);
        }
        at.needsUpdate = true;

        const winners = s.part === 2 ? winnersOf(deadStill, n) : [];
        for (const { seat } of kit.players) {
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          if (!a || !p?.here) continue;
          if (podium(kit, winners, seat, s.at + k, [0, 0, H * 0.5], BIG)) continue;
          if (seat === n.keeper && s.part < 2) {
            kit.who(seat, { x: -0.95, z: -Hy - 5.5, y: 5.35, pose: "aim", size: BIG, lifted: true, face: Math.PI / 2 + Math.max(-0.7, Math.min(0.7, -x / 14)) });
            continue;
          }
          const px = metres(lerp(Math.abs(p.x - a.x) > 65_536 * 4 ? p.x : a.x, p.x, k)) - L / 2;
          const sent = p.back > 14;
          const t = sent ? (STILL.backTicks - p.back + k) / (STILL.backTicks - 14) : 0;
          const moving = p.vx > 1_500;
          const lit = on && Math.hypot(px - x, metres(p.y) - z) < reach;
          const pose = s.part === 2 ? "sad" : sent ? "fall" : p.back ? "land" : s.part === 0 ? "ready" : moving ? "run" : lit ? "still" : "brace";
          kit.who(seat, { x: px, z: metres(p.y), y: sent ? Math.sin(Math.min(1, t) * Math.PI) * 3.4 : 0, pose, size: BIG, lifted: sent, face: s.part === 2 ? Math.PI / 2 : sent ? Math.PI : 0.12 });
        }
        if (winners.length) kit.camera({ at: [0, 1.6, H * 0.5], back: 11.5, down: 0.28, ease: 560 });
        else kit.camera({ at: [0.4, 2.7, -0.8], back: Math.max(L * 1.02, H * 2.3) + 5, down: 0.33, ease: 900 });
      },
    };
  },
};
