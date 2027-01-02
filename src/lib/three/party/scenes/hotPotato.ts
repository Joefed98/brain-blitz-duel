/**
 * Hot Potato on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `potato`): a moonlit garden of raked sand
 * beside a teal pond, with bamboo behind. The core is the only warm thing in it. Display only.
 */
import { AdditiveBlending, CircleGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, RingGeometry, SphereGeometry, TorusGeometry } from "three";
import { aimedAt, gardenOf, glows, hotPotato, POTATO, POTATO_EVENT, reachOf, type PotatoState } from "@/lib/live/games/party/hotPotato";
import { winnersOf } from "@/lib/live/games/party/kit";
import { box, matt, PAINT, painted } from "../props";
import { lampFlight, lerp, many, metres, type PartyScene } from "../stage";

const BIG = 1.5;

export const scene: PartyScene<PotatoState> = {
  light: "night",
  air: { colour: PAINT.pondNight, near: 34, far: 90 },
  make(kit) {
    const { scene: world, lite } = kit;
    const [W, D] = gardenOf(kit.n).map(metres) as [number, number];

    // Raked sand: rings round three stones, and the rest in waves.
    const sand = painted(1024, 560, (c) => {
      c.fillStyle = PAINT.sandBlue;
      c.fillRect(0, 0, 1024, 560);
      c.strokeStyle = PAINT.sandDeep;
      c.lineWidth = 6.5;
      for (const [x, y] of [[250, 250], [770, 330], [520, 60]] as const) {
        const cell = Math.round(x / 340);
        c.save();
        c.beginPath();
        c.rect(cell === 1 ? 0 : cell === 2 && y < 100 ? 384 : 512, 0, 512, 560);
        c.clip();
        for (let r = 12; r < 700; r += 15) {
          c.globalAlpha = 0.5 - Math.min(0.22, r / 2400);
          c.beginPath();
          c.arc(x, y, r, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
      }
      c.globalAlpha = 1;
    });
    const ground = new Mesh(new PlaneGeometry(W * 2, D * 2).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: sand, color: PAINT.sandPale, roughness: 0.95 }));
    ground.receiveShadow = true;
    world.add(ground);
    const wood = matt(PAINT.shadeBlue, { rough: 0.8 });
    world.add(box(W * 2 + 1.8, 0.6, 0.9, wood, [0, 0, -D - 0.45]), box(W * 2 + 1.8, 0.6, 0.9, wood, [0, 0, D + 0.45]), box(0.9, 0.6, D * 2, wood, [-W - 0.45, 0, 0]), box(0.9, 0.6, D * 2, wood, [W + 0.45, 0, 0]));
    const pond = new Mesh(new PlaneGeometry(160, 120).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: PAINT.pondNight, roughness: 0.42, metalness: 0.3, emissive: PAINT.pond, emissiveIntensity: 0.35 }));
    pond.position.y = -0.34;
    world.add(pond);
    const moss = new InstancedMesh(new SphereGeometry(1, lite ? 10 : 18, lite ? 7 : 12), matt(PAINT.moss, { rough: 1 }), 64);
    moss.receiveShadow = true;
    world.add(many(moss, Array.from({ length: 58 }, (_, i) => {
      const back = i < 34;
      const side = i % 2 ? 1 : -1;
      const size = 0.75 + ((i * 37) % 10) / 9;
      return back ? { at: [((i / 33) * 2 - 1) * (W + 2), -0.2, -D - 1.5 - ((i * 13) % 9) / 6] as const, size: [size * 1.35, size * 0.72, size] as const } : { at: [side * (W + 1.5 + ((i * 7) % 5) / 4), -0.25, lerp(-D, D * 0.75, ((i - 34) >> 1) / 11)] as const, size: [size, size * 0.7, size * 1.2] as const };
    })));
    const rock = new Mesh(new IcosahedronGeometry(1.7, 1), matt(PAINT.rock, { rough: 0.9 }));
    rock.scale.set(1.15, 0.95, 0.9);
    rock.position.set(-W - 0.4, 0.5, -D - 0.5);
    rock.castShadow = true;
    world.add(rock);
    const canes = lite ? 60 : 150;
    world.add(many(new InstancedMesh(new CylinderGeometry(0.13, 0.15, 1, 7), matt(PAINT.bamboo, { rough: 0.6 }), canes), Array.from({ length: canes }, (_, i) => {
      const tall = 15 + ((i * 29) % 9);
      return { at: [(((i * 73) % canes) / canes - 0.5) * (W * 2 + 34), tall / 2 - 1, -D - 8 - ((i * 47) % 70) / 10] as const, size: [1 + (i % 3) * 0.25, tall, 1] as const };
    })));
    const leaves = lite ? 60 : 200;
    world.add(many(new InstancedMesh(new PlaneGeometry(0.2, 1.3).rotateX(0.7), new MeshBasicMaterial({ color: PAINT.leaf, side: DoubleSide }), leaves), Array.from({ length: leaves }, (_, i) => ({ at: [(((i * 61) % leaves) / leaves - 0.5) * (W * 2 + 32), 3.5 + ((i * 31) % 80) / 8, -D - 8 - ((i * 17) % 60) / 10] as const, turn: i * 1.3 }))));
    const moon = new PointLight(PAINT.rim, 60, 80, 1.1);
    moon.position.set(-W, 15, -D);
    world.add(moon);

    // The cores: molten in an iron cage, and the ground each can be thrown across.
    const lava = painted(128, 64, (c) => {
      c.fillStyle = PAINT.red;
      c.fillRect(0, 0, 128, 64);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 ? PAINT.yellow : PAINT.orange;
        c.beginPath();
        c.ellipse((i * 37) % 128, (i * 23) % 64, 11, 8, i, 0, Math.PI * 2);
        c.fill();
      }
    });
    const cores = Array.from({ length: 6 }, () => {
      const ball = new Group();
      const hot = new Mesh(new IcosahedronGeometry(0.62, 2), new MeshBasicMaterial({ map: lava, toneMapped: false }));
      const cage = matt(PAINT.iron, { metal: 0.8, rough: 0.35 });
      ball.add(hot, ...[0, 1, 2].map((i) => {
        const hoop = new Mesh(new TorusGeometry(0.76, 0.05, 6, 26), cage);
        hoop.rotation.set(i === 2 ? Math.PI / 2 : 0, (i * Math.PI) / 2, 0);
        return hoop;
      }));
      // White-hot: it may go at any moment.
      const glare = new Mesh(new SphereGeometry(0.86, 20, 14), new MeshBasicMaterial({ color: PAINT.white, transparent: true, toneMapped: false }));
      ball.add(glare);
      const lit = new PointLight(PAINT.orange, 30, 9, 1.5);
      const disc = new Mesh(new CircleGeometry(1, 72).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.orange, transparent: true, opacity: 0.3, depthWrite: false }));
      const rim = new Mesh(new RingGeometry(0.955, 1, 72).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.orange, toneMapped: false }));
      disc.frustumCulled = rim.frustumCulled = false;
      const round = [disc, rim].map((m) => ({ shape: m.geometry.getAttribute("position"), from: Float32Array.from(m.geometry.getAttribute("position").array) }));
      for (const m of [ball, lit, disc, rim]) {
        m.visible = false;
        world.add(m);
      }
      /** The circle on the sand, and never over its edge. */
      const spread = (x: number, z: number, r: number): void => {
        for (const { shape, from } of round) {
          for (let v = 0; v < shape.count; v++) shape.setXYZ(v, Math.max(-W, Math.min(W, x + from[v * 3]! * r)), 0, Math.max(-D, Math.min(D, z + from[v * 3 + 2]! * r)));
          shape.needsUpdate = true;
        }
      };
      return { ball, glare, lit, disc, rim, spread };
    });
    const aims = Array.from({ length: 6 }, () => {
      const m = new Mesh(new RingGeometry(1.12, 1.42, 4, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.yellow, toneMapped: false, transparent: true, blending: AdditiveBlending, side: DoubleSide, depthWrite: false }));
      m.visible = false;
      world.add(m);
      return m;
    });
    const lamps = lampFlight(kit, BIG);
    let flash = 0;
    const scorch = Array.from({ length: 8 }, () => {
      const m = new Mesh(new CircleGeometry(metres(POTATO.blast) * 0.62, 24).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.shade, transparent: true, opacity: 0, depthWrite: false }));
      m.position.y = 0.012;
      world.add(m);
      return m;
    });
    let marks = 0;

    return {
      on([kind, , seat, ex, ey]) {
        const [x, z] = [metres(ex), metres(ey)];
        if (kind === POTATO_EVENT.boom) {
          kit.burst([x, 1, z], { ink: PAINT.orange, n: 46, speed: 11, up: 11, size: 0.32, ms: 1_000 });
          kit.burst([x, 1, z], { ink: PAINT.yellow, n: 30, speed: 7, up: 14, size: 0.2, ms: 900 });
          kit.star([x, 1.8, z], 3.2, PAINT.orange);
          kit.shake(1);
          flash = 1;
          const m = scorch[marks++ % scorch.length]!;
          m.position.set(x, 0.012 + marks * 0.0004, z);
          m.material.opacity = 0.5;
        } else if (kind === POTATO_EVENT.take) lamps.give([x, 1.6, z], seat);
        else if (kind === POTATO_EVENT.back) kit.burst([x, 0.4, z], { ink: kit.ink(seat), n: 18, speed: 4, up: 7 });
        else if (kind === POTATO_EVENT.catch) kit.burst([x, 2.4, z], { ink: PAINT.orange, n: 9, speed: 3, up: 4, size: 0.11 });
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        flash *= Math.exp(-kit.dt / 160);
        moon.intensity = 60 + flash * 260;
        moon.color.set(flash > 0.15 ? PAINT.orange : PAINT.rim);
        const winners = s.part === 2 ? winnersOf(hotPotato, n) : [];
        cores.forEach((c, i) => {
          const [a, q] = [s.cores[i], n.cores[i]];
          const on = !!a && !!q && !q.wait && (q.who >= 0 || q.fly > 0) && s.part === 1;
          for (const m of [c.ball, c.lit, c.disc, c.rim]) m.visible = on;
          aims[i]!.visible = false;
          if (!on) return;
          const p = q.who >= 0 ? n.seats[q.who] : null;
          const [x, z] = [metres(lerp(a.x, q.x, k)), metres(lerp(a.y, q.y, k))];
          const t = q.fly ? 1 - (q.fly - k) / POTATO.flyTicks : 0;
          const size = BIG * 0.82;
          const y = q.fly ? 2.4 + Math.sin(Math.min(1, t) * Math.PI) * 2.1 : 2.25 + Math.sin(time / 160 + i) * 0.07;
          // Held out at the shoulder, on the side they face.
          const face = p ? (p.face / 65_536) * Math.PI * 2 : 0;
          c.ball.position.set(x + (p ? Math.cos(face) * 1.05 : 0), y, z + (p ? Math.sin(face) * 0.8 : 0));
          c.ball.rotation.set(time / 500, time / 700, 0);
          // It beats faster as it gets older. Nobody is told when.
          const beat = Math.sin(((q.lit + k) * (q.lit + k)) / 9_000 + (q.lit + k) / 9);
          const white = glows(q);
          const blink = 0.5 + 0.5 * Math.sin(time / 34);
          c.glare.visible = white;
          c.glare.material.opacity = 0.35 + 0.6 * blink;
          c.ball.scale.setScalar(size * (white ? 1.02 + 0.2 * blink : 0.82 + 0.09 * beat));
          c.lit.position.copy(c.ball.position);
          c.lit.color.set(white ? PAINT.white : PAINT.orange);
          c.lit.intensity = white ? 70 + 50 * blink : 34 + 22 * beat;
          c.rim.material.color.set(white ? PAINT.white : PAINT.orange);
          const reach = metres(reachOf(q));
          c.disc.visible = c.rim.visible = q.who >= 0;
          c.disc.position.y = 0.022 + i * 0.002;
          c.rim.position.y = 0.03 + i * 0.002;
          c.spread(x, z, reach);
          c.disc.material.opacity = 0.26 + 0.1 * beat;
          const to = q.who >= 0 && q.held >= POTATO.hotTicks ? aimedAt(n, q.who) : -1;
          const aimed = to >= 0 ? n.seats[to] : null;
          if (!aimed) return;
          aims[i]!.visible = true;
          aims[i]!.position.set(metres(aimed.x), 0.14, metres(aimed.y));
          aims[i]!.rotation.y = time / 380;
          aims[i]!.scale.setScalar(size);
        });
        for (const m of scorch) m.material.opacity *= Math.exp(-kit.dt / 9_000);

        lamps.draw((seat) => {
          const p = s.part === 1 ? n.seats[seat] : null;
          return p?.here ? [metres(p.x), 1.4, metres(p.y)] : null;
        });
        for (const { seat } of kit.players) {
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          if (!a || !p?.here) continue;
          const won = winners.includes(seat);
          if (won) {
            const t = Math.min(1, (s.at + k) / 28);
            const i = winners.indexOf(seat);
            kit.who(seat, { x: (i - (winners.length - 1) / 2) * 2.8, z: D * 0.4, y: (1 - t) ** 2 * 8, pose: t < 1 ? "jump" : "proud", size: BIG, lifted: t < 0.9, face: Math.PI / 2, lamps: [p.lamps, POTATO.lamps] });
            continue;
          }
          if (p.out && s.part === 1) {
            // Out: on the back wall, behind the sand, until the garden calls them in again.
            const row = kit.players.filter((q) => (n.seats[q.seat]?.out ?? 0) > 0).findIndex((q) => q.seat === seat);
            const out = kit.players.filter((q) => (n.seats[q.seat]?.out ?? 0) > 0).length;
            kit.who(seat, { x: (row - (out - 1) / 2) * Math.min(2.2, (W * 1.9) / Math.max(1, out)), z: -D - 0.5, y: 0.3, pose: "sad", size: BIG * 0.82, face: Math.PI / 2, lifted: true, faint: true });
            continue;
          }
          if (p.out) continue;
          const jump = a.out > 0 || Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2;
          const [x, z] = [metres(lerp(jump ? p.x : a.x, p.x, k)), metres(lerp(jump ? p.y : a.y, p.y, k))];
          const fast = Math.hypot(p.vx, p.vy) / 65_536;
          const has = n.cores.some((c) => c.who === seat);
          const pose = s.part === 2 ? "sad" : p.stun > 20 ? "fall" : p.stun ? "hit" : has && fast < 0.02 ? "aim" : fast > 0.02 ? "run" : lamps.won(seat) ? "cheer" : "ready";
          const thrown = p.stun > 26 ? Math.sin(((p.stun - 26) / 40) * Math.PI) * 2.2 : 0;
          kit.who(seat, { x, z, y: thrown, ground: 0, pose, size: BIG, lifted: thrown > 0.2, lamps: [p.lamps, POTATO.lamps], ...(s.part === 2 ? { face: Math.PI / 2 } : has ? { face: (p.face / 65_536) * Math.PI * 2 } : {}) });
        }
        void tick;
        if (winners.length) kit.camera({ at: [0, 1.6, D * 0.4], back: 12, down: 0.32, ease: 560 });
        else kit.camera({ at: [0, 0.6, 0.1], back: W * 1.94 + 4.4, down: 0.62, ease: 900 });
      },
    };
  },
};
