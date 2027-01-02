/**
 * Brink on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `brink`): turquoise ice above a blue cliff, blue
 * snow, mountains and an orange and violet sunrise. The edge is the red line; flags stay at the best slides. Display only.
 */
import { CircleGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from "three";
import { BRINK, BRINK_EVENT, brink, iceOf, pulled, type BrinkState } from "@/lib/live/games/party/brink";
import { winnersOf } from "@/lib/live/games/party/kit";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, metres, podium, type PartyScene } from "../stage";

const BIG = 1.66;
const SIDES = { ring: 28, diamond: 4, triangle: 3 } as const;

export const scene: PartyScene<BrinkState> = {
  frameCast: true,
  staticSurfaces: true,
  light: "studio",
  bright: 0.72,
  air: { colour: PAINT.dawnSnow, near: 60, far: 210 },
  make(kit) {
    const { scene: world, lite } = kit;
    const W = metres(iceOf(kit.n));
    const L = metres(BRINK.long);
    const edge = L / 2;
    const back = -edge - 2.6;

    // The sky and the mountains, painted far off.
    const sky = new Mesh(new PlaneGeometry(150, 25), new MeshBasicMaterial({ fog: false, map: painted(1024, 320, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 320);
      for (const [at, ink] of [[0, PAINT.dawnViolet], [0.34, PAINT.dawnOrange], [0.62, PAINT.dawnGold], [1, PAINT.dawnGold]] as const) g.addColorStop(at, ink);
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 320);
      for (let i = 0; i < 26; i++) {
        c.globalAlpha = 0.16;
        c.fillStyle = i % 2 ? PAINT.dawnViolet : PAINT.white;
        c.beginPath();
        c.ellipse((i * 211) % 1024, 20 + ((i * 47) % 130), 90 + ((i * 31) % 90), 5 + (i % 4) * 2, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
      for (const [row, ink] of [[0, PAINT.peakFar], [1, PAINT.peakNear]] as const) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(0, 320);
        for (let x = 0; x <= 1024; x += 32) c.lineTo(x, 205 + row * 42 - Math.abs(Math.sin(x / (71 + row * 30) + row) * 74) - ((x * 13) % 23));
        c.lineTo(1024, 320);
        c.fill();
      }
    }) }));
    sky.position.set(0, 6.2, back - 30);
    world.add(sky);
    const snow = matt(PAINT.dawnSnow, { rough: 1 });
    const field = new Mesh(new PlaneGeometry(190, 31).rotateX(-Math.PI / 2), snow);
    field.position.set(0, -0.28, back - 15);
    field.receiveShadow = true;
    world.add(field);

    // The ice: scratched, and a cliff under it.
    const ice = painted(1024, 1024, (c) => {
      const dawn = c.createLinearGradient(0, 0, 0, 1024);
      dawn.addColorStop(0, PAINT.dawnOrange);
      dawn.addColorStop(0.19, PAINT.dawnViolet);
      dawn.addColorStop(0.52, PAINT.ice);
      dawn.addColorStop(1, PAINT.iceTint);
      c.fillStyle = dawn;
      c.fillRect(0, 0, 1024, 1024);
      // Shallow grooves cut across the low sun's reflection.
      c.fillStyle = PAINT.dawnGold;
      for (let i = 0; i < 96; i++) {
        c.globalAlpha = (96 - i) / 162;
        const half = 6 + (i * 47) % 90;
        c.fillRect(600 - half + Math.sin(i * 2.6) * 25, 4 * i, 2 * half, 2);
      }
      for (let i = 0; i < 150; i++) {
        c.globalAlpha = 0.14 + (i % 5) * 0.05;
        c.strokeStyle = i % 4 ? PAINT.white : PAINT.iceDeep;
        c.lineWidth = 1 + (i % 3);
        const [x, y, a] = [(i * 389) % 1024, (i * 677) % 1024, i * 2.4];
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60, x + Math.cos(a + 0.35) * 150, y + Math.sin(a + 0.35) * 150);
        c.stroke();
      }
      c.globalAlpha = 1;
    });
    const sheet = new Mesh(new PlaneGeometry(W * 2, edge - back).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: ice, color: PAINT.iceTint, roughness: 0.12, metalness: 0.15, envMapIntensity: 1.5 }));
    sheet.position.set(0, 0, (edge + back) / 2);
    sheet.receiveShadow = true;
    world.add(sheet);
    const face = painted(1024, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, PAINT.ice);
      g.addColorStop(0.25, PAINT.iceCliff);
      g.addColorStop(1, PAINT.iceDeep);
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 256);
      // Shallow grooves cut across the low sun's reflection.
      c.fillStyle = PAINT.dawnGold;
      for (let i = 0; i < 96; i++) {
        c.globalAlpha = (96 - i) / 162;
        const half = 6 + (i * 47) % 90;
        c.fillRect(600 - half + Math.sin(i * 2.6) * 25, 4 * i, 2 * half, 2);
      }
      for (let i = 0; i < 150; i++) {
        c.globalAlpha = 0.1 + (i % 4) * 0.05;
        c.fillStyle = i % 2 ? PAINT.white : PAINT.iceDeep;
        c.fillRect((i * 149) % 1024, (i * 31) % 90, 3 + (i % 8), 70 + ((i * 53) % 150));
      }
      c.globalAlpha = 1;
    });
    const cliff = new Mesh(new PlaneGeometry(W * 2 + 60, 26), new MeshStandardMaterial({ map: face, roughness: 0.5 }));
    cliff.position.set(0, -13.01, edge + 0.3);
    world.add(cliff);
    for (const side of [-1, 1]) {
      const bank = box(30, 1.1, edge - back + 1.2, snow, [side * (W + 15), -0.42, (edge + back) / 2 - 0.3]);
      world.add(bank);
    }
    const heaps = lite ? 14 : 30;
    const heap = new InstancedMesh(new SphereGeometry(1, lite ? 10 : 18, lite ? 8 : 12), snow, heaps);
    heap.receiveShadow = true;
    world.add(many(heap, Array.from({ length: heaps }, (_, i) => {
      const size = 0.7 + ((i * 37) % 10) / 7;
      return { at: [(i % 2 ? 1 : -1) * (W + 1 + ((i * 53) % 40) / 11), 0, lerp(back, edge - 0.6, (i >> 1) / (heaps / 2))] as const, size: [size * 1.5, size * 0.75, size * 1.2] as const };
    })));
    world.add(box(W * 2, 0.06, 0.2, new MeshBasicMaterial({ color: PAINT.danger, toneMapped: false }), [0, 0.03, edge]));
    // A faint line a metre, so "how near" can be read.
    for (let i = 1; i <= 4; i++) {
      const line = new Mesh(new PlaneGeometry(W * 2, 0.05).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, transparent: true, opacity: 0.5 }));
      line.position.set(0, 0.012, edge - i * 1.5);
      world.add(line);
    }

    const flags = new Map(kit.players.map((p) => {
      const g = new Group();
      const pole = new Mesh(new CylinderGeometry(0.045, 0.045, 1.9, 8), matt(PAINT.iron));
      pole.position.y = 0.95;
      const cloth = new Mesh(new PlaneGeometry(0.95, 0.66), new MeshBasicMaterial({ color: PAINT.dark, side: DoubleSide }));
      cloth.position.set(0.5, 1.56, 0);
      const mark = new Mesh(new CircleGeometry(0.23, SIDES[p.mark]), new MeshBasicMaterial({ color: p.ink, toneMapped: false }));
      mark.position.set(0.5, 1.56, 0.012);
      if (p.mark === "triangle") mark.rotation.z = Math.PI / 2;
      g.add(pole, cloth, mark);
      g.visible = false;
      world.add(g);
      const flag = { g, up: 0, x: 0, z: 0 };
      return [p.seat, flag] as const;
    }));
    const dash = new InstancedMesh(new PlaneGeometry(0.16, 0.34).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false }), kit.players.length * 7);
    dash.frustumCulled = false;
    world.add(dash);
    const fell = new Map<number, { tick: number; x: number; vx: number }>();

    return {
      on([kind, tick, seat, ex, ey], { n }) {
        const [x, z] = [metres(ex), metres(ey) - edge];
        if (kind === BRINK_EVENT.over) {
          fell.set(seat, { tick, x, vx: metres(n.seats[seat]?.vx ?? 0) });
          kit.burst([x, 0.2, edge], { ink: PAINT.white, n: 22, speed: 5, up: 6, size: 0.15 });
          kit.shake(0.52);
        } else if (kind === BRINK_EVENT.knock) {
          kit.star([x, 1.3, z], 1.85, kit.ink(seat));
          kit.shake(0.52);
        } else if (kind === BRINK_EVENT.heels) kit.burst([x, 0.1, z + 0.5], { ink: PAINT.white, n: 16, speed: 4, up: 4, size: 0.12 });
        else if (kind === BRINK_EVENT.end) {
          kit.shake(1);
          kit.burst([0, 0.2, edge - 2], { ink: PAINT.ice, n: 60, speed: 12, up: 9, size: 0.28, ms: 1_200 });
        }
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        const winners = s.part === 3 ? winnersOf(brink, n) : [];
        if (s.part === 0) fell.clear();
        const dots: Parameters<typeof many>[1][number][] = [];
        for (const { seat, ink } of kit.players) {
          const f = flags.get(seat)!;
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          const flies = !!p && p.best >= 0;
          f.up = lerp(f.up, flies ? 1 : 0, 1 - Math.exp(-kit.dt / 200));
          if (p && flies) {
            const ease = f.g.visible ? 1 - Math.exp(-kit.dt / 260) : 1;
            [f.x, f.z] = [lerp(f.x, metres(p.flag) + 0.75, ease), lerp(f.z, metres(p.best) - edge, ease)];
          }
          f.g.visible = f.up > 0.05;
          f.g.position.set(f.x, 0, f.z);
          f.g.scale.setScalar(Math.max(0.01, f.up));
          f.g.rotation.y = Math.sin(time / 600 + seat) * 0.12;
          if (!a || !p?.here) continue;
          if (podium(kit, winners, seat, s.at + k, [0, 0, edge - 3], BIG)) continue;
          const off = fell.get(seat);
          if (p.over) {
            const since = off ? tick - off.tick : Infinity;
            if (!off || since > 54 || s.part > 1) continue;
            const t = since / 60;
            kit.who(seat, { x: off.x + off.vx * since, z: edge + 0.6 + t * 2.2, y: 1.4 * t - 13 * t * t, pose: "fall", size: BIG, lifted: true });
            continue;
          }
          const jump = Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2;
          const [x, z] = [metres(lerp(jump ? p.x : a.x, p.x, k)), metres(lerp(jump ? p.y : a.y, p.y, k)) - edge];
          const moving = s.part === 1 && !p.still;
          const teeter = !moving && s.part > 0 && z > edge - 0.55;
          const pose = s.part === 3 ? "sad" : moving ? (p.dug ? "brace" : "ride") : teeter ? "flail" : s.part === 0 ? (p.py > 0 ? "windup" : "ready") : p.was === 1 ? "cheer" : "stand";
          kit.who(seat, { x, z, pose, size: kit.n > 11 ? BIG * 0.88 : BIG, face: Math.PI / 2 });
          if (moving && p.dug && Math.floor(time / 60) % 2 === 0) kit.burst([x, 0.1, z + 0.4], { ink: PAINT.white, n: 2, speed: 3, up: 3, size: 0.1, ms: 300 });
          if (s.part !== 0 || !p.held || p.py <= 0) continue;
          // Where the pull would send them, as the phone shows it.
          const [vx, vy] = pulled(p).map(metres) as [number, number];
          const turn = Math.atan2(vx, vy);
          for (let i = 0; i < 6; i++) {
            const far = 1.5 + i * (1.5 + vy * 6);
            dots.push({ at: [x + Math.sin(turn) * far, 0.05, z + Math.cos(turn) * far], turn, size: 1.5 - i * 0.12, ink });
          }
        }
        many(dash, dots);
        if (dash.instanceColor) dash.instanceColor.needsUpdate = true;
        if (winners.length) kit.camera({ at: [0, 1.6, edge - 3], back: 12, down: 0.26, ease: 560 });
        else kit.camera({ at: [0, 1.9, lerp(0, edge, 0.42)], back: W * 1.62 + 7.2, down: 0.3, ease: 900 });
      },
    };
  },
};
