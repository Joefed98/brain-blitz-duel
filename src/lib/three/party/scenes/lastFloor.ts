/**
 * Last Floor on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `floor`): honey-coloured stones in a
 * turquoise sea. High stones are honey, low ones dark and wet; a red top is a stone about to drop. Display only.
 */
import { Float32BufferAttribute, Color, CylinderGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, TorusGeometry } from "three";
import { FLOOR, FLOOR_EVENT, floorSize, lastFloor, stoneAt, stoneSpot, type FloorState } from "@/lib/live/games/party/lastFloor";
import { winnersOf } from "@/lib/live/games/party/kit";
import { matt, PAINT, water } from "../props";
import { lerp, many, metres, type PartyScene } from "../stage";

const BIG = 1.42;
/** How high a stone's top is, by its height in the game. */
const TOPS = [-1.5, 0.35, 1.25, 2.15] as const;
const TONES = [PAINT.stoneWet, PAINT.stoneWet, PAINT.stoneMid, PAINT.stoneHoney] as const;

export const scene: PartyScene<FloorState> = {
  frameCast: true,
  light: "studio",
  bright: 0.86,
  air: { colour: PAINT.lagoonFar, near: 40, far: 120 },
  make(kit, first) {
    const { scene: world, lite } = kit;
    const [cols, rows] = floorSize(kit.n);
    const count = cols * rows;
    const wide = metres(FLOOR.across) * cols;
    const deep = metres(FLOOR.down) * rows;
    const sea = water(160, 9, lite, { flatLight: true, ink: PAINT.lagoon, light: PAINT.poolLight, how: 0.74, wild: true });
    world.add(sea.mesh);

    const r = metres(FLOOR.across) / Math.sqrt(3);
    const shape = new CylinderGeometry(r * 0.965, r * 0.985, 1, 6);
    // Wet basalt darkens at the waterline. The top keeps its exact state colour.
    const pos = shape.getAttribute("position");
    const bands = [];
    for (let i = 0; i < pos.count; i++) {
      const high = pos.getY(i) > 0;
      bands.push(high ? 1 : 0.32, high ? 1 : 0.48, high ? 1 : 0.64);
    }
    shape.setAttribute("color", new Float32BufferAttribute(bands, 3));
    const stones = new InstancedMesh(shape, new MeshStandardMaterial({ color: PAINT.white, vertexColors: true, roughness: 0.64 }), count);
    stones.castShadow = stones.receiveShadow = true;
    stones.frustumCulled = false;
    const tops = new InstancedMesh(new CylinderGeometry(r * 0.72, r * 0.72, 0.06, 6), new MeshBasicMaterial({ color: PAINT.danger, toneMapped: false }), count);
    const edges = new InstancedMesh(new RingGeometry(r * 0.76, r * 0.95, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.dangerEdge, toneMapped: false }), count);
    tops.frustumCulled = edges.frustumCulled = false;
    world.add(stones, tops, edges);
    // Two old piers far out, so the sea has a size.
    for (const [x, z, h] of [[-wide * 0.9, -deep * 1.5, 7], [wide * 0.42, -deep * 1.9, 10], [wide * 1.15, -deep * 1.25, 6]] as const) for (let i = 0; i < 4; i++) {
      const post = new Mesh(new CylinderGeometry(1.5, 1.7, h + (i % 2) * 2, 6), matt(PAINT.stoneMid));
      post.position.set(x + (i % 2) * 2.5, h / 2 - 2.5, z + Math.floor(i / 2) * 2.3);
      world.add(post);
    }
    const spots = Array.from({ length: count }, (_, i) => stoneSpot(kit.n, i).map(metres) as [number, number]);
    const height: number[] = first.stones.map((h) => TOPS[h]!);
    const tone = first.stones.map((h) => new Color(TONES[h]));
    const wanted = new Color();

    const floats = new Map(kit.players.map((p) => {
      const tube = new Mesh(new TorusGeometry(0.79, 0.3, kit.lite ? 7 : 12, 28).rotateX(Math.PI / 2), matt(p.ink, { rough: 0.35 }));
      const mark = new Mesh(new RingGeometry(0.72, 0.95, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: p.ink, toneMapped: false }));
      tube.visible = mark.visible = false;
      world.add(tube, mark);
      return [p.seat, { tube, mark }] as const;
    }));
    // The winner's own stone, in front.
    const stage = new Mesh(new CylinderGeometry(1.7, 1.8, 5, 6), matt(PAINT.stoneHoney));
    stage.position.set(0, TOPS[2] - 2.5, deep / 2 + 1);
    stage.castShadow = stage.receiveShadow = true;
    stage.visible = false;
    world.add(stage);
    const splash = new Map<number, number>();
    let places: { at: readonly [number, number, number]; size: readonly [number, number, number]; ink: string }[] = [];

    return {
      on([kind, tick, seat, ex, ey, v]) {
        const [x, z] = [metres(ex), metres(ey)];
        if (kind === FLOOR_EVENT.fell) {
          splash.set(seat, tick);
          kit.burst([x, 0, z], { ink: PAINT.white, n: 26, speed: 4.5, up: 10, size: 0.17 });
          kit.burst([x, 0, z], { ink: PAINT.poolLight, n: 12, speed: 6, up: 6, size: 0.2 });
          kit.shake(0.65);
        } else if (kind === FLOOR_EVENT.sink && v === 0) kit.burst([x, 0, z], { ink: PAINT.white, n: 9, speed: 3, up: 4, size: 0.12 });
        else if (kind === FLOOR_EVENT.pull) kit.burst([x, 1.6, z], { ink: kit.ink(seat), n: 12, speed: 4, up: 5 });
        else if (kind === FLOOR_EVENT.tide) kit.shake(0.55);
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        sea.move(time);
        const going = [] as typeof places;
        const rims = [] as { at: readonly [number, number, number] }[];
        const ease = 1 - Math.exp(-kit.dt / 90);
        const soon = s.part === 1 && s.at >= FLOOR.tideAt - 60 && (FLOOR.tideEvery - ((s.at - FLOOR.tideAt + FLOOR.tideEvery * 8) % FLOOR.tideEvery)) < 50;
        const stood = new Map(n.seats.flatMap((p) => (p?.here && !p.out && !p.air && p.on >= 0 ? [[p.on, p.stood] as const] : [])));
        const body = spots.map(([x, z], i) => {
          const h = n.stones[i] ?? 0;
          height[i] = lerp(height[i] ?? 0, TOPS[h]!, ease);
          (tone[i] ??= new Color(TONES[h])).lerp(wanted.set(TONES[h]!), ease);
          const warn = h > 0 && ((n.due[i] ?? 0) > 0 || (stood.get(i) ?? 0) > FLOOR.stoodTicks * 0.5);
          // About to drop: it trembles, and its top is red.
          const shiver = warn ? Math.sin(time / 21 + i) * 0.062 : soon && h ? Math.sin(time / 27 + i) * 0.05 : 0;
          if (warn) {
            going.push({ at: [x + shiver, height[i]! + 0.02, z], size: [1, 1, 1], ink: PAINT.danger });
            rims.push({ at: [x + shiver, height[i]! + 0.045, z] });
          }
          stones.setColorAt(i, tone[i]!);
          return { at: [x + shiver, height[i]! - 2.5, z] as const, size: [1, 5, 1] as const };
        });
        places = going;
        many(stones, body);
        if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
        many(tops, places);
        many(edges, rims);

        const winners = s.part === 2 && s.go + 1 >= FLOOR.goes ? winnersOf(lastFloor, n) : [];
        const last = winners.length > 0;
        for (const { seat } of kit.players) {
          const f = floats.get(seat)!;
          f.tube.visible = f.mark.visible = false;
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          if (!a || !p?.here) continue;
          const won = last && winners.includes(seat);
          const jump = a.out !== p.out || Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2;
          const [x, z] = [metres(lerp(jump ? p.x : a.x, p.x, k)), metres(lerp(jump ? p.y : a.y, p.y, k))];
          if (won) {
            // Up on a stone of their own, out of the sea.
            const i = winners.indexOf(seat);
            const t = Math.min(1, (s.at + k) / 30);
            kit.who(seat, { x: (i - (winners.length - 1) / 2) * 2.6, z: deep / 2 + 1, y: TOPS[2] + (1 - t) ** 2 * 7, pose: t < 1 ? "jump" : "proud", size: BIG, lifted: t < 0.95, face: Math.PI / 2 });
            continue;
          }
          if (p.out) {
            const since = tick - (splash.get(seat) ?? -999);
            // Round the stones in a rubber ring, a place each.
            const i = kit.players.findIndex((q) => q.seat === seat);
            const side = i % 2 ? 1 : -1;
            const along = (Math.floor(i / 2) + 0.5) / Math.ceil(kit.players.length / 2);
            const at = [side * (wide / 2 + 2.1 + Math.sin(time / 800 + i) * 0.2), lerp(-deep / 2, deep / 2, along)] as const;
            if (since < 30) {
              kit.who(seat, { x, z, y: -1.2 - since * 0.05, pose: "fall", size: BIG, lifted: true, faint: true });
              continue;
            }
            const bob = Math.sin(time / 420 + i * 2) * 0.12;
            f.tube.visible = true;
            f.tube.position.set(at[0], 0.12 + bob, at[1]);
            kit.who(seat, { x: at[0], z: at[1], y: -1.05 + bob, pose: p.wait > FLOOR.pullTicks - 30 ? "cheer" : "aim", size: BIG, lifted: true, faint: true, face: side > 0 ? Math.PI : 0 });
            if (s.part !== 1) continue;
            const on = stoneAt(kit.n, p.x, p.y);
            f.mark.visible = true;
            f.mark.position.set(x, (on >= 0 ? height[on]! : 0) + 0.14, z);
            f.mark.scale.setScalar(p.wait ? 0.55 + 0.45 * (1 - p.wait / FLOOR.pullTicks) : 1 + Math.sin(time / 110) * 0.08);
            continue;
          }
          const ground = p.on >= 0 ? height[p.on]! : TOPS[1];
          const t = p.air ? 1 - (p.air - (a.air ? k : 0)) / FLOOR.airTicks : 0;
          const up = p.air ? Math.max(ground, lerp(TOPS[p.from as 1] ?? 0, ground, Math.min(1, t))) + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 1.9 : ground;
          const fast = Math.hypot(p.vx, p.vy) / 65_536;
          kit.who(seat, { x, z, y: up, pose: s.part === 2 ? "cheer" : p.air ? "jump" : fast > 0.02 ? "run" : "ready", size: BIG, lifted: p.air > 4 && p.air < FLOOR.airTicks - 3, ...(s.part !== 1 ? { face: Math.PI / 2 } : {}) });
        }
        stage.visible = last;
        if (last) {
          stage.scale.x = winners.length;
          kit.camera({ at: [0, TOPS[2] + 1.6, deep / 2 + 1], back: 11.5, down: 0.3, ease: 520 });
        } else kit.camera({ at: [0, 1.2, 0.6], back: Math.max(wide * 1.17, deep * 1.45) + 3.7, down: 0.66, ease: 900 });
      },
    };
  },
};
