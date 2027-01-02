/**
 * Gold Grab on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `gold`): a blue vault lit by its gold. Your
 * bars are over your head for everybody to see, and the gap between the doors is the clock. Display only.
 */
import { AdditiveBlending, BoxGeometry, CylinderGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight } from "three";
import { GOLD, GOLD_EVENT, gapNow, goldGrab, vaultOf, type GoldState } from "@/lib/live/games/party/goldGrab";
import { winnersOf } from "@/lib/live/games/party/kit";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, metres, podium, type PartyScene } from "../stage";

const BIG = 1.45;
const BAR = [0.95, 0.27, 0.46] as const;

export const scene: PartyScene<GoldState> = {
  light: "lamp",
  air: { colour: PAINT.vaultDark, near: 40, far: 110 },
  make(kit) {
    const { scene: world, lite } = kit;
    const { w, d, px, py } = vaultOf(kit.n);
    const [W, D, PX, PY] = [w, d, px, py].map(metres) as [number, number, number, number];
    const wall = metres(GOLD.wall);
    const porch = metres(GOLD.porch);

    const tiles = painted(256, 256, (c) => {
      c.fillStyle = PAINT.vaultFloor;
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = PAINT.vaultDark;
      c.lineWidth = 6;
      c.strokeRect(0, 0, 256, 256);
      c.globalAlpha = 0.16;
      c.fillStyle = PAINT.steel;
      c.fillRect(8, 8, 240, 40);
    }, [W / 1.5, (D + 3) / 1.5]);
    const floor = new Mesh(new PlaneGeometry(W * 2, D * 2 + wall + porch + 9).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: tiles, color: PAINT.white, roughness: 0.3, metalness: 0.5 }));
    floor.position.z = (wall + porch + 9) / 2;
    floor.receiveShadow = true;
    world.add(floor);
    // The walls: deposit boxes, a brass handle on each.
    const boxes = (cols: number, rows: number) => painted(256, 128, (c) => {
      c.fillStyle = PAINT.vaultWall;
      c.fillRect(0, 0, 256, 128);
      c.strokeStyle = PAINT.vaultDark;
      c.lineWidth = 9;
      c.strokeRect(0, 0, 256, 128);
      c.fillStyle = PAINT.brass;
      c.fillRect(98, 56, 60, 14);
    }, [cols, rows]);
    const tall = 7.2;
    const rear = box(W * 2 + 1, tall, 0.8, matt(PAINT.white, { map: boxes(Math.round(W * 1.15), 6), rough: 0.5, metal: 0.25 }), [0, tall / 2 - 0.1, -D - 0.4]);
    const sides = [-1, 1].map((side) => box(0.8, tall, D * 2 + 0.8, matt(PAINT.white, { map: boxes(Math.round(D * 1.1), 6), rough: 0.5, metal: 0.25 }), [side * (W + 0.4), tall / 2 - 0.1, 0]));
    world.add(rear, ...sides);

    // The pile, and its light.
    const gold = new MeshStandardMaterial({ color: PAINT.gold, roughness: 0.26, metalness: 0.75, emissive: PAINT.orange, emissiveIntensity: 0.34 });
    const shape = new BoxGeometry(...BAR);
    const heaped = lite ? 260 : 620;
    const pile = new InstancedMesh(shape, gold, heaped);
    pile.castShadow = pile.receiveShadow = true;
    world.add(many(pile, Array.from({ length: heaped }, (_, i) => {
      const a = i * 2.39996;
      const r = Math.sqrt((i + 0.5) / heaped);
      const size = 1.35 + ((i * 7) % 5) * 0.06;
      return { at: [Math.cos(a) * r * PX * 0.8, Math.max(0.1, (1 - r * r) * 2.7 + ((i * 13) % 7) * 0.05), Math.max(-D + 0.4, PY + Math.sin(a) * r * D * 0.42)] as const, turn: i * 1.7, size: [size, size, size] as const };
    })));
    const shine = new PointLight(PAINT.orange, 130, 26, 1.5);
    shine.position.set(0, 4.6, PY + 2.4);
    world.add(shine);

    // The doors, closing. Brass along the top, bolts on the front, and a red glow in the gap.
    const doors = [-1, 1].map((side) => {
      const door = box(1, 1.7, wall, matt(PAINT.vaultWall, { rough: 0.4, metal: 0.6 }));
      const cap = box(1, 0.16, wall + 0.1, matt(PAINT.brass, { rough: 0.3, metal: 0.85, glow: PAINT.orange, glowK: 0.08 }));
      const lip = box(0.14, 1.75, wall + 0.14, new MeshBasicMaterial({ color: PAINT.redHot, toneMapped: false }));
      world.add(door, cap, lip);
      return { door, cap, lip, side };
    });
    const bolts = new InstancedMesh(new CylinderGeometry(0.3, 0.3, 0.16, 20).rotateX(Math.PI / 2), matt(PAINT.brass, { rough: 0.3, metal: 0.85 }), 24);
    world.add(bolts);
    const sill = new Mesh(new PlaneGeometry(2, wall + 0.5).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.danger, toneMapped: false, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
    sill.position.set(0, 0.03, D + wall / 2);
    world.add(sill);

    const stacks = new InstancedMesh(shape, gold, kit.players.length * GOLD.most + GOLD.looseMost);
    stacks.castShadow = true;
    stacks.frustumCulled = false;
    world.add(stacks);
    let clang = 0;

    return {
      on([kind, , seat, ex, ey, v]) {
        const [x, z] = [metres(ex), metres(ey)];
        if (kind === GOLD_EVENT.spill) {
          kit.star([x, 1.8, z], 1.9, kit.ink(seat));
          kit.burst([x, 2.6, z], { ink: PAINT.yellow, n: 10 + v * 3, speed: 6, up: 7, size: 0.18 });
          kit.shake(0.5);
        } else if (kind === GOLD_EVENT.bank) kit.burst([x, 1, z], { ink: PAINT.yellow, n: 16, speed: 3.5, up: 8, size: 0.15 });
        else if (kind === GOLD_EVENT.shut) {
          clang = 1;
          kit.shake(1);
          kit.burst([0, 0.8, D + wall / 2], { ink: PAINT.orange, n: 30, speed: 7, up: 5, size: 0.12 });
        }
      },
      draw({ s, n, k }) {
        const time = kit.time;
        clang *= Math.exp(-kit.dt / 300);
        const gap = metres(s.part === 1 ? lerp(gapNow(s), gapNow({ ...s, at: s.at + 1 }), k) : gapNow(s));
        for (const { door, cap, lip, side } of doors) {
          const long = Math.max(0.1, W - gap);
          const mid = side * (gap + long / 2);
          door.scale.x = cap.scale.x = long;
          door.position.set(mid, 0.75, D + wall / 2);
          cap.position.set(mid, 1.66, D + wall / 2);
          lip.position.set(side * gap, 0.78, D + wall / 2);
        }
        const each = Math.min(12, Math.floor((W - gap) / 1.5));
        many(bolts, [-1, 1].flatMap((side) => Array.from({ length: each }, (_, i) => ({ at: [side * (W - 0.7 - i * 1.5), 0.85, D + wall + 0.06] as const }))));
        sill.scale.x = gap;
        sill.visible = gap > 0.05;
        const left = s.part === 1 ? 1 - s.at / GOLD.raidTicks : 1;
        sill.material.opacity = left < 0.3 && Math.floor(time / 120) % 2 ? 0.35 : 0.85;
        shine.intensity = 130 + Math.sin(time / 300) * 8 + clang * 120;

        const winners = s.part === 3 ? winnersOf(goldGrab, n) : [];
        const bars: Parameters<typeof many>[1][number][] = s.loose.map((q, i) => ({ at: [metres(q.x), 0.15 + (i % 3) * 0.02, metres(q.y)] as const, turn: i * 2.1, size: 1.05 }));
        for (const { seat } of kit.players) {
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          if (!a || !p?.here) continue;
          const wins = podium(kit, winners, seat, s.at + k, [0, 0, D + wall + 2], BIG);
          if (wins) continue;
          const jump = Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2;
          const [x, z] = [metres(lerp(jump ? p.x : a.x, p.x, k)), metres(lerp(jump ? p.y : a.y, p.y, k))];
          const fast = Math.hypot(p.vx, p.vy) / 65_536;
          const shut = s.part >= 2;
          const pose = shut ? (p.lost ? "sad" : p.raid ? "cheer" : "stand") : p.stun > 12 ? "fall" : p.stun ? "hit" : p.dash ? "shove" : p.bars ? "carry" : fast > 0.02 ? "run" : "ready";
          kit.who(seat, { x, z, pose, size: BIG, faint: shut && p.lost > 0, ...(shut || s.part === 0 ? { face: Math.PI / 2 } : p.dash ? { face: Math.atan2(p.vy, p.vx) } : {}) });
          // The stack sways with the run.
          const lean = Math.sin(time / 130 + seat) * 0.05 * Math.min(1, fast * 12);
          for (let i = 0; i < p.bars; i++) bars.push({ at: [x + lean * i * 1.2, 2.5 * BIG * 0.98 + i * 0.35, z], turn: Math.sin(i * 1.9 + seat) * 0.16, size: 1.28 });
        }
        many(stacks, bars);
        if (winners.length) kit.camera({ at: [0, 1.7, D + wall + 2], back: 11.5, down: 0.3, ease: 560 });
        else kit.camera({ at: [0, 1.7, lerp(-D, D + wall + porch, 0.53)], back: W * 1.72 + 6.2, down: 0.54, ease: 900 });
      },
    };
  },
};
