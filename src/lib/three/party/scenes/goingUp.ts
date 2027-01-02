/**
 * Going Up on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `up`): a brass tower of warm stone with peacock
 * enamel in its four lift shafts. Every player has a column of eight windows, lit as far up as they have climbed. Nothing here
 * shows who has picked what until the doors have shut. Display only.
 */
import { BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, CircleGeometry } from "three";
import { goingUp, UP, UP_EVENT, type UpState } from "@/lib/live/games/party/goingUp";
import { winnersOf } from "@/lib/live/games/party/kit";
import type { PartyMark } from "@/lib/party/look";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, podium, type PartyScene } from "../stage";

const GAP = 6.3;
const CAGE = 4.3;
const TALL = 15.4;
/** Where a lift waits, and how far up one floor's climb takes it in the picture. */
const BASE = 1.1;
const STEP = 2.15;
const SIDES: Record<PartyMark, number> = { ring: 26, diamond: 4, triangle: 3 };
const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

export const scene: PartyScene<UpState> = {
  frameCast: true,
  light: "lamp",
  air: { colour: PAINT.clayDark, near: 60, far: 140 },
  make(kit) {
    const { scene: world, lite } = kit;
    const brass = matt(PAINT.brass, { rough: 0.24, metal: 0.85, glow: PAINT.orange, glowK: 0.19 });
    const stone = painted(512, 512, (c) => {
      const lobby = c.createLinearGradient(0, 0, 0, 512);
      lobby.addColorStop(0, PAINT.clayLine);
      lobby.addColorStop(0.28, PAINT.stoneWarm);
      lobby.addColorStop(0.46, PAINT.cream);
      lobby.addColorStop(0.8, PAINT.stoneWarm);
      lobby.addColorStop(1, PAINT.clayLine);
      c.fillStyle = lobby;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        c.globalAlpha = 0.07;
        c.fillStyle = i % 2 ? PAINT.clayLine : PAINT.cream;
        c.beginPath();
        c.ellipse((i * 97) % 512, (i * 61) % 512, 8 + (i % 40), 5 + (i % 18), i, 0, 7);
        c.fill();
      }
      // Brass fans set in the stone, above each landing.
      c.strokeStyle = PAINT.brass;
      c.lineWidth = 5;
      c.globalAlpha = 0.65;
      for (const x of [128, 384]) for (const y of [128, 384]) {
        c.beginPath();
        for (let spoke = -5; spoke <= 5; spoke++) {
          const a = spoke * 0.21;
          c.moveTo(x, y);
          c.lineTo(x + Math.sin(a) * 100, y - Math.cos(a) * 100);
        }
        c.stroke();
      }
      c.globalAlpha = 0.4;
      c.fillStyle = PAINT.clayLine;
      for (const y of [0, 128, 256, 384]) c.fillRect(0, y, 512, 4);
    }, [5, 2]);
    const wall = new Mesh(new PlaneGeometry(60, 34), new MeshStandardMaterial({ map: stone, roughness: 0.85 }));
    wall.position.set(0, 10, -2.9);
    wall.receiveShadow = true;
    world.add(wall);
    const floor = new Mesh(new PlaneGeometry(70, 26).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: PAINT.clay, roughness: 0.3, metalness: 0.15 }));
    floor.position.set(0, 0, 9);
    floor.receiveShadow = true;
    world.add(floor, box(4 * GAP + 4, 0.5, 2.4, matt(PAINT.stoneWarm, { rough: 0.8 }), [0, 0.2, 1.1]));

    const enamel = painted(128, 512, (c) => {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i % 2 ? PAINT.peacock : PAINT.peacockDeep;
        c.fillRect(i * 32, 0, 32, 512);
      }
      c.strokeStyle = PAINT.brass;
      c.lineWidth = 2;
      for (let y = 0; y < 512; y += 64) c.strokeRect(0, y, 128, 64);
    });
    const shaftX = (i: number): number => (i - (UP.lifts - 1) / 2) * GAP;
    const bar = new CylinderGeometry(0.035, 0.035, 1, 6);
    const shutter = painted(64, 256, (c) => {
      for (let y = 0; y < 256; y += 16) {
        c.fillStyle = PAINT.brass;
        c.fillRect(0, y, 64, 12);
        c.fillStyle = PAINT.clayLine;
        c.fillRect(0, y + 12, 64, 4);
      }
    });
    const lifts = Array.from({ length: UP.lifts }, (_, i) => {
      const x = shaftX(i);
      const back = new Mesh(new PlaneGeometry(CAGE + 0.5, TALL), new MeshStandardMaterial({ map: enamel, roughness: 0.2, metalness: 0.35 }));
      back.position.set(x, TALL / 2 + 0.4, -2.8);
      world.add(back);
      for (const side of [-1, 1]) world.add(box(0.22, TALL, 0.5, brass, [x + side * (CAGE / 2 + 0.34), TALL / 2 + 0.4, -2.6]));
      world.add(box(CAGE + 1, 0.3, 0.6, brass, [x, TALL + 0.5, -2.6]));
      const cage = new Group();
      cage.add(box(CAGE, 0.34, 3.1, brass, [0, -0.17, -0.9]), box(CAGE + 0.2, 0.26, 3.2, brass, [0, 3.5, -0.9]), box(CAGE - 0.8, 0.24, 2.3, brass, [0, 3.74, -0.9]), box(CAGE - 1.9, 0.24, 1.5, brass, [0, 3.96, -0.9]));
      const lamp = new Mesh(new PlaneGeometry(CAGE - 0.3, 0.26), new MeshBasicMaterial({ color: PAINT.fireHot, toneMapped: false }));
      lamp.position.set(0, 3.28, 0.66);
      cage.add(lamp);
      const rods: Parameters<typeof many>[1][number][] = [];
      for (let k = 0; k <= 9; k++) rods.push({ at: [(k / 9 - 0.5) * (CAGE - 0.1), 1.7, -2.35] });
      for (const side of [-1, 1]) for (let k = 0; k < 4; k++) rods.push({ at: [side * (CAGE / 2 - 0.05), 1.7, -2 + k * 0.85] });
      const rail = new InstancedMesh(new CylinderGeometry(0.035, 0.035, 3.4, 6), brass, rods.length);
      cage.add(many(rail, rods));
      for (const side of [-1, 1]) cage.add(box(0.14, 3.5, 0.14, brass, [side * (CAGE / 2 - 0.05), 1.7, 0.6]));
      const door = new Mesh(new PlaneGeometry(CAGE - 0.1, 3.3), new MeshStandardMaterial({ map: shutter, roughness: 0.3, metalness: 0.7, side: DoubleSide }));
      cage.add(door);
      const light = lite ? null : new PointLight(PAINT.lampWarm, 16, 8, 1.6);
      light?.position.set(0, 2.9, 1.2);
      if (light) cage.add(light);
      cage.position.set(x, BASE, 0);
      const ropes = [-1, 1].map((side) => {
        const rope = new Mesh(bar, brass);
        rope.position.set(x + side * 0.5, 0, -0.9);
        world.add(rope);
        return rope;
      });
      world.add(cage);
      return { cage, door, lamp, ropes, y: BASE };
    });

    // The windows: a column a player, shared out over the five strips of wall beside the shafts.
    const strips = UP.lifts + 1;
    const spread = kit.players.map((_, i) => (kit.players.length <= 4 ? [0, 4, 1, 3][i]! : i % strips));
    const columns = kit.players.map((p, i) => {
      const strip = spread[i]!;
      const mates = spread.flatMap((q, k) => (q === strip ? [k] : []));
      const wide = mates.length > 3 ? 0.4 : mates.length > 2 ? 0.46 : 0.56;
      const mid = (strip - (strips - 1) / 2) * GAP + (strip === 0 ? 0.1 : strip === strips - 1 ? -0.1 : 0);
      return { p, x: mid + (mates.indexOf(i) - (mates.length - 1) / 2) * wide, wide, lit: 0 };
    });
    const count = columns.length * UP.floors;
    const glassAt = (c: (typeof columns)[number], f: number): readonly [number, number, number] => [c.x, 2.1 + f * 1.62, -2.72];
    const sill = new InstancedMesh(new BoxGeometry(1, 1.5, 0.1), matt(PAINT.brass, { rough: 0.3, metal: 0.8 }), count);
    const glass = new InstancedMesh(new BoxGeometry(1, 1.34, 0.12), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false }), count);
    world.add(many(sill, columns.flatMap((c) => Array.from({ length: UP.floors }, (_, f) => ({ at: glassAt(c, f), size: [c.wide - 0.04, 1, 1] as const })))), glass);
    const tags = columns.map((c) => {
      const disc = new Mesh(new CircleGeometry(c.wide * 0.46, SIDES[c.p.mark]), new MeshBasicMaterial({ color: PAINT.dark }));
      disc.position.set(c.x, 1, -2.55);
      const dot = new Mesh(new CircleGeometry(c.wide * 0.36, SIDES[c.p.mark]), new MeshBasicMaterial({ color: c.p.ink, toneMapped: false }));
      dot.position.set(c.x, 1, -2.5);
      world.add(disc, dot);
      return dot;
    });
    const off = `#${new Color(PAINT.dark).getHexString()}`;

    return {
      on([kind, , , , , v], { n }) {
        if (kind === UP_EVENT.shut) kit.shake(0.55);
        if (kind !== UP_EVENT.arrive) return;
        n.climbs.forEach((climb, i) => {
          const [x, y] = [shaftX(i), BASE + climb * STEP];
          if (climb && climb === v) for (const side of [-1, 1]) kit.burst([x + side * 1.8, y + 3.4, 1], { ink: PAINT.yellow, n: 14, speed: 4, up: 6, size: 0.14 });
          else if (!climb && n.full[i]) kit.burst([x, y, 1.3], { ink: PAINT.stoneWarm, n: 20, speed: 5, up: 2.5, size: 0.2 });
        });
        if (n.climbs.some((c, i) => !c && n.full[i]! > 1)) kit.shake(0.55);
      },
      draw({ s, n, k }) {
        const time = kit.time;
        const at = s.at + k;
        // The shutters: up to choose, down with the doors, up again as the lift sets off.
        const shut = s.part === 2 ? Math.min(1, at / 26) : s.part === 3 ? Math.max(0, 1 - at / 24) : 0;
        const go = s.part === 3 ? ease(Math.min(1, Math.max(0, (at - 30) / (UP.arriveAt - 30)))) : s.part === 4 ? 1 : 0;
        const top = Math.max(0, ...s.climbs);
        lifts.forEach((lift, i) => {
          const climb = s.part >= 3 ? s.climbs[i]! : 0;
          // A full one strains, and drops back.
          const heave = s.part === 3 && !climb && s.full[i]! > 0 ? (at < UP.arriveAt ? Math.sin(time / 28) * 0.06 + Math.min(0.5, Math.max(0, (at - 30) / 90)) : Math.max(0, 0.5 - (at - UP.arriveAt) / 5) - 0.12) : 0;
          const to = BASE + climb * STEP * go + heave;
          // Back down to choose again.
          lift.y = s.part === 3 || s.part === 4 ? to : lerp(lift.y, BASE, 1 - Math.exp(-kit.dt / 190));
          lift.cage.position.y = lift.y;
          lift.door.visible = shut > 0.01;
          lift.door.scale.y = Math.max(0.01, shut);
          lift.door.position.set(0, 3.35 - 1.65 * shut, 0.7);
          lift.lamp.material.color.set(s.part >= 3 && go === 1 && climb && climb === top ? PAINT.white : s.part >= 3 && go === 1 && !climb && s.full[i] ? PAINT.danger : PAINT.fireHot);
          for (const rope of lift.ropes) {
            const long = Math.max(0.1, TALL + 0.4 - lift.y - 4);
            rope.scale.y = long;
            rope.position.y = lift.y + 4 + long / 2;
          }
        });
        const panes: Parameters<typeof many>[1][number][] = [];
        columns.forEach((c, i) => {
          const p = n.seats[c.p.seat];
          c.lit = lerp(c.lit, p?.floor ?? 0, 1 - Math.exp(-kit.dt / 260));
          for (let f = 0; f < UP.floors; f++) panes.push({ at: glassAt(c, f), size: [c.wide - 0.11, 1, 1], ink: f + 0.5 < c.lit ? c.p.ink : off });
          tags[i]!.scale.setScalar(p && p.floor >= UP.floors ? 1.2 + Math.sin(time / 120) * 0.15 : 1);
        });
        many(glass, panes);

        const winners = s.part === 4 ? winnersOf(goingUp, n) : [];
        const size = kit.n > 10 ? 1.14 : 1.35;
        const lobby = kit.players.filter(({ seat }) => n.seats[seat]?.here);
        const rows = Math.ceil(lobby.length / 8);
        lobby.forEach(({ seat }, i) => {
          const p = n.seats[seat]!;
          if (podium(kit, winners, seat, at, [0, 0, 6.6], 1.35)) return;
          if (s.part < 2 || (s.part === 2 && at < 20)) {
            // Out in front, until the doors. Nobody stands nearer the lift they have in mind: no screen knows it.
            const row = i % rows;
            const mates = Math.ceil((lobby.length - row) / rows);
            const x = (Math.floor(i / rows) - (mates - 1) / 2) * Math.min(3.2, 21 / mates);
            const run = s.part === 2 ? at / 20 : 0;
            kit.who(seat, { x, z: 4.1 - row * 1.5 - run * 1.6, pose: run ? "run" : "stand", size, face: run ? -Math.PI / 2 : Math.PI / 2 });
            return;
          }
          if (s.part === 2) return;
          const lift = p.lift;
          const mates = lobby.filter((q) => n.seats[q.seat]!.lift === lift);
          const me = mates.findIndex((q) => q.seat === seat);
          const many1 = mates.length;
          const across = many1 <= 3 ? many1 : Math.min(5, Math.ceil(many1 / Math.ceil(many1 / 4)));
          const row = Math.floor(me / across);
          const inRow = Math.min(across, many1 - row * across);
          const small = many1 <= 2 ? 1.12 : many1 <= 6 ? 0.94 : 0.82;
          const climb = s.climbs[lift] ?? 0;
          const there = s.part === 4 || at >= UP.arriveAt;
          const pose = !there ? (climb ? "stand" : "brace") : climb && climb === top ? "cheer" : climb ? "stand" : s.part === 4 ? "sad" : "flail";
          kit.who(seat, { x: shaftX(lift) + ((me % across) - (inRow - 1) / 2) * Math.min(1.3, 3.5 / inRow), y: lifts[lift]!.y + row * 0.42, z: 0.1 - row * 0.72, pose, size: small, lifted: true, face: Math.PI / 2 });
        });
        if (winners.length) kit.camera({ at: [0, 2.3, 6.6], back: 12.5, down: 0.1, ease: 560 });
        else kit.camera({ at: [0, 6.7, 0], back: 27, down: 0.08, ease: 900 });
      },
    };
  },
};
