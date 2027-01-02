/**
 * Spitfire on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `sky`): over the sea at sunset, the planes seen
 * from above with their players' marks on both wings. The sun going under is the clock. The sim's y runs down the picture.
 * Display only.
 */
import { AdditiveBlending, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, ConeGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, SphereGeometry, type Material } from "three";
import { inBeam, leader, SKY, SKY_EVENT, skyOf, spitfire, type SkyState } from "@/lib/live/games/party/spitfire";
import { winnersOf } from "@/lib/live/games/party/kit";
import type { PartyMark } from "@/lib/party/look";
import { matt, PAINT, painted } from "../props";
import { lerp, metres, podium, type PartyScene } from "../stage";

const SIDES: Record<PartyMark, number> = { ring: 30, diamond: 4, triangle: 3 };
const TRAIL = 46;
const TAU = Math.PI * 2;

export const scene: PartyScene<SkyState> = {
  frameCast: true,
  light: "sunset",
  bright: 0.95,
  air: { colour: PAINT.skyTop },
  make(kit, first) {
    const { scene: world, lite } = kit;
    const planes = first.planes.length || (kit.n > 8 ? Math.ceil(kit.n / 2) : kit.n);
    const [W, H] = skyOf(planes).map(metres) as [number, number];
    const far = -34;
    const back = Math.max((W + 2.6) / 0.5435, (H + 2.4) / 0.3057);
    const wide = (back - far) * 1.36;
    const line = -H * 0.34;

    const sky = new Mesh(new PlaneGeometry(wide, wide * 0.42), new MeshBasicMaterial({ fog: false, map: painted(1024, 430, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 430);
      for (const [at, ink] of [[0, PAINT.skyTop], [0.42, PAINT.skyMid], [0.74, PAINT.sunset], [1, PAINT.sunGold]] as const) g.addColorStop(at, ink);
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 430);
      // Crepuscular rays above the sea. Keep the flight corridor clear.
      const light = c.createRadialGradient(330, 352, 18, 330, 352, 490);
      light.addColorStop(0, PAINT.sunGold);
      light.addColorStop(1, "transparent");
      c.fillStyle = light;
      for (let i = 0; i < 13; i++) {
        c.globalAlpha = i % 2 ? 0.18 : 0.32;
        c.beginPath();
        c.moveTo(330, 352);
        c.lineTo(-500 + i * 150, 0);
        c.lineTo(-455 + i * 150, 0);
        c.fill();
      }
      // Long lit clouds.
      for (let i = 0; i < 90; i++) {
        const y = 50 + ((i * 83) % 300);
        c.globalAlpha = 0.1;
        c.fillStyle = y > 190 ? PAINT.sunGold : i % 3 ? PAINT.skyMid : PAINT.sunset;
        c.beginPath();
        c.ellipse((i * 211) % 1024, y, 60 + ((i * 31) % 110), 4 + (i % 6) * 2.4, -0.08, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    }) }));
    sky.position.set(0, line * 2.2 + wide * 0.21, far - 2);
    world.add(sky);
    const sun = new Mesh(new CircleGeometry(W * 0.15, 48), new MeshBasicMaterial({ color: PAINT.fireHot, toneMapped: false, fog: false }));
    const halo = new Mesh(new CircleGeometry(W * 0.5, 48), new MeshBasicMaterial({ color: PAINT.sunset, transparent: true, opacity: 0.35, blending: AdditiveBlending, depthWrite: false, fog: false }));
    world.add(sun, halo);
    const seaMap = painted(512, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, PAINT.seaFar);
      g.addColorStop(0.4, PAINT.sea);
      g.addColorStop(1, PAINT.skyTop);
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 420; i++) {
        const y = ((i * 61) % 256) ** 1.12 % 256;
        c.globalAlpha = 0.1 + (i % 4) * 0.05;
        c.fillStyle = i % 2 ? PAINT.skyTop : PAINT.seaFar;
        c.fillRect((i * 97) % 512, y, 8 + y / 9, 1 + y / 110);
      }
    });
    const sea = new Mesh(new PlaneGeometry(wide, wide * 0.3), new MeshBasicMaterial({ map: seaMap, fog: false }));
    sea.position.set(0, line * 2.2 - wide * 0.15, far + 1);
    world.add(sea);
    const glints = Array.from({ length: lite ? 14 : 30 }, (_, i) => {
      const m = new Mesh(new PlaneGeometry(1, 0.16), new MeshBasicMaterial({ color: PAINT.sunGold, transparent: true, opacity: 0.8, toneMapped: false, fog: false }));
      m.position.set(0, line * 2.2 - 0.3 - i * 0.62, far + 1.2);
      world.add(m);
      return m;
    });

    // A plane: the nose and wing tips in the pilot's colour, the tail in the gunner's, a mark on each wing and each tailplane.
    const hull = new MeshStandardMaterial({ color: PAINT.hull, roughness: 0.38, metalness: 0.35 });
    const dark = matt(PAINT.hullDark, { rough: 0.4, metal: 0.3 });
    const put = (g: Group, geometry: BufferGeometry, m: Material, [x, y, z]: readonly [number, number, number], [sx, sy, sz]: readonly [number, number, number] = [1, 1, 1]): Mesh => {
      const mesh = new Mesh(geometry, m);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      g.add(mesh);
      return mesh;
    };
    const ballish = new SphereGeometry(1, lite ? 12 : 30, lite ? 8 : 18);
    const build = () => {
      const g = new Group();
      const own = { pilot: new MeshStandardMaterial({ roughness: 0.35 }), gunner: new MeshStandardMaterial({ roughness: 0.35 }) };
      const marks = { pilot: new MeshBasicMaterial({ toneMapped: false }), gunner: new MeshBasicMaterial({ toneMapped: false }) };
      put(g, new CapsuleGeometry(0.27, 1.9, 6, 16).rotateZ(Math.PI / 2), hull, [-0.1, 0, 0]);
      put(g, ballish, hull, [0.15, 0, 0], [0.5, 2.05, 0.09]);
      for (const side of [-1, 1]) put(g, ballish, own.pilot, [0.14, side * 1.72, 0], [0.33, 0.42, 0.1]);
      put(g, ballish, hull, [-1.25, 0, 0], [0.3, 0.82, 0.07]);
      for (const side of [-1, 1]) put(g, ballish, own.gunner, [-1.27, side * 0.62, 0], [0.24, 0.3, 0.08]);
      put(g, ballish, own.gunner, [-1.32, 0, 0.28], [0.3, 0.06, 0.38]);
      put(g, new ConeGeometry(0.26, 0.55, 18).rotateZ(-Math.PI / 2), own.pilot, [1.36, 0, 0]);
      put(g, ballish, dark, [0.02, 0, 0.24], [0.36, 0.16, 0.16]);
      const prop = put(g, new CircleGeometry(0.62, 26).rotateY(Math.PI / 2), new MeshBasicMaterial({ color: PAINT.cream, transparent: true, opacity: 0.4, side: DoubleSide, depthWrite: false }), [1.5, 0, 0], [1, 1, 1]);
      prop.rotation.y = 0.45;
      const discs = { pilot: [] as Mesh[], gunner: [] as Mesh[] };
      for (const who of ["pilot", "gunner"] as const) for (const side of [-1, 1]) {
        const [x, y, r] = who === "pilot" ? [0.15, side * 1.06, 0.36] : [-1.25, side * 0.4, 0.17];
        put(g, new CircleGeometry(r * 1.22, 30), new MeshBasicMaterial({ color: PAINT.dark }), [x, y, 0.1]);
        discs[who].push(put(g, new CircleGeometry(r, 30), marks[who], [x, y, 0.115]));
      }
      const beamShape = new BufferGeometry();
      const [long, side] = [metres(SKY.beam), metres(SKY.beamSide) + 0.4];
      beamShape.setAttribute("position", new Float32BufferAttribute([1.3, 0.12, 0, 1.3, -0.12, 0, long, -side, 0, 1.3, 0.12, 0, long, -side, 0, long, side, 0], 3));
      const beam = new Mesh(beamShape, new MeshBasicMaterial({ color: PAINT.white, transparent: true, opacity: 0.12, side: DoubleSide, depthWrite: false, toneMapped: false }));
      const body = new Group();
      body.add(g);
      const root = new Group();
      root.add(body, beam);
      world.add(root);
      const ribbon = new BufferGeometry();
      ribbon.setAttribute("position", new Float32BufferAttribute(new Float32Array(TRAIL * 6), 3));
      ribbon.setIndex(Array.from({ length: TRAIL - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
      const trail = new Mesh(ribbon, new MeshBasicMaterial({ transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false, toneMapped: false }));
      trail.frustumCulled = false;
      world.add(trail);
      const shots = Array.from({ length: 4 }, () => {
        const m = new Mesh(new CapsuleGeometry(0.09, 0.5, 3, 8).rotateZ(Math.PI / 2), new MeshBasicMaterial({ color: PAINT.fireHot, toneMapped: false }));
        m.visible = false;
        world.add(m);
        return m;
      });
      return { root, body, own, marks, discs, beam, trail, ribbon, shots, was: [] as [number, number][], who: "" };
    };
    const fleet: ReturnType<typeof build>[] = [];
    const lockRing = new Map<number, Mesh>();
    const gold = new Color(PAINT.yellow);

    return {
      on([kind, , seat, ex, ey]) {
        const [x, y] = [metres(ex), -metres(ey)];
        if (kind === SKY_EVENT.down) {
          kit.star([x, y, 1], 2.8, kit.ink(seat));
          kit.burst([x, y, 0.6], { ink: PAINT.fire, n: 30, speed: 8, up: 7, size: 0.24, ms: 900 });
          kit.burst([x, y, 0.6], { ink: PAINT.fireHot, n: 14, speed: 5, up: 5, size: 0.3 });
          kit.shake(0.72);
        }
      },
      draw({ s, n, k }) {
        const time = kit.time;
        // The sun goes under as the time does.
        const gone = s.part === 0 ? 0 : s.part === 2 ? 1 : (s.at + k) / SKY.runTicks;
        const sunY = line * 2.2 + lerp(W * 0.46, -W * 0.17, gone);
        sun.position.set(-W * 0.42, sunY, far);
        halo.position.set(-W * 0.42, sunY, far + 0.1);
        glints.forEach((m, i) => {
          m.position.x = -W * 0.42 + Math.sin(time / 700 + i * 1.7) * (0.3 + i * 0.05);
          m.scale.x = (1.4 + i * 0.22) * (0.7 + 0.3 * Math.sin(time / 260 + i * 2.3)) * (1 - gone * 0.6);
        });
        while (fleet.length < n.planes.length) fleet.push(build());
        const first1 = leader(s);
        const winners = s.part === 2 ? winnersOf(spitfire, n) : [];
        const size = 1.3;
        fleet.forEach((f, i) => {
          const [a, p] = [s.planes[i] ?? n.planes[i], n.planes[i]];
          f.shots.forEach((m) => (m.visible = false));
          f.root.visible = f.trail.visible = !!p;
          if (!a || !p) return;
          const crew = `${p.pilot},${p.gunner}`;
          if (crew !== f.who) {
            f.who = crew;
            for (const who of ["pilot", "gunner"] as const) {
              const player = kit.players.find((q) => q.seat === p[who]);
              const ink = player?.ink ?? PAINT.steel;
              f.own[who].color.set(ink);
              f.marks[who].color.set(ink);
              for (const disc of f.discs[who]) {
                const r = who === "pilot" ? 0.36 : 0.17;
                disc.geometry.dispose();
                disc.geometry = player?.mark === "ring" || !player ? new RingGeometry(r * 0.42, r, 30) : new CircleGeometry(r, SIDES[player.mark]);
              }
            }
          }
          const wins = winners.includes(p.pilot) || winners.includes(p.gunner);
          const jump = Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2;
          let [x, y] = [metres(lerp(jump ? p.x : a.x, p.x, k)), -metres(lerp(jump ? p.y : a.y, p.y, k))];
          const turned = jump ? p.way : a.way + ((((p.way - a.way + 98_304) % 65_536) + 65_536) % 65_536 - 32_768) * k;
          const way = -(turned / 65_536) * TAU;
          f.root.rotation.set(0, 0, way);
          f.root.scale.setScalar(size);
          f.body.rotation.set((lerp(a.bank, p.bank, k) / SKY.turn) * 0.75, 0, 0);
          f.beam.visible = false;
          if (s.part === 2) {
            // The winner's plane comes up in front, level, with them on its back.
            f.root.visible = wins && winners.length < 4;
            f.trail.visible = false;
            if (!f.root.visible) return;
            const t = Math.min(1, (s.at + k) / 30);
            const at = winners.findIndex((w) => w === p.pilot || w === p.gunner);
            const mid = (winners.length - 1) / 2;
            f.root.position.set((at - mid) * 3, -1.6 - (1 - t) * 9 + Math.sin(time / 500) * 0.1, 4);
            f.root.rotation.set(-1.16, 0, 0);
            f.root.scale.setScalar(2);
            return;
          }
          if (p.down) {
            // Down it goes, round and round, with smoke behind it.
            const since = SKY.downTicks - p.down + k;
            f.trail.visible = false;
            f.was.length = 0;
            f.root.visible = since < 80;
            if (!f.root.visible) return;
            const t = since / 60;
            y -= 2 * t + 9 * t * t;
            x += metres(SKY.fly) * 30 * t * Math.cos(way);
            f.root.position.set(x, y, 0.4);
            f.root.rotation.z = way + t * 9;
            f.body.rotation.x = t * 7;
            if (Math.floor(time / 50) % 2 === 0) kit.burst([x, y, 0], { ink: PAINT.dark, n: 2, speed: 1, up: 2, size: 0.34, ms: 700 });
          } else {
            f.root.position.set(x, y, i * 0.07);
            const pilot = kit.ink(p.pilot);
            const on = s.part === 1 && !p.wait;
            const locked = p.lock >= SKY.lockTicks;
            f.beam.visible = on;
            f.beam.rotation.z = -(lerp(a.aim, p.aim, k) / 65_536) * TAU;
            f.beam.material.color.set(p.sees >= 0 ? (locked ? PAINT.danger : PAINT.fireDeep) : pilot);
            f.beam.material.opacity = p.sees >= 0 && inBeam(p, n.planes[p.sees]!) ? 0.26 + (0.34 * p.lock) / SKY.lockTicks : 0.1;
            const blink = p.safe > 0 && s.part === 1 && Math.floor(time / 90) % 2 === 0;
            f.body.visible = !blink;
            // The trail: where it has been, thinner with age. The leader's is gold.
            const last = f.was[0];
            if (!last || Math.hypot(last[0] - x, last[1] - y) > 0.14) f.was.unshift([x, y]);
            if (last && Math.hypot(last[0] - x, last[1] - y) > 3) f.was.length = 1;
            f.was.length = Math.min(f.was.length, TRAIL);
            const at = f.ribbon.getAttribute("position") as Float32BufferAttribute;
            for (let q = 0; q < TRAIL; q++) {
              const [px, py] = f.was[Math.min(q, f.was.length - 1)]!;
              const [nx, ny] = f.was[Math.min(q + 1, f.was.length - 1)]!;
              const long = Math.hypot(nx - px, ny - py) || 1;
              const half = (i === first1 ? 0.34 : 0.17) * (1 - q / TRAIL);
              at.setXYZ(q * 2, px - ((ny - py) / long) * half, py + ((nx - px) / long) * half, -0.3);
              at.setXYZ(q * 2 + 1, px + ((ny - py) / long) * half, py - ((nx - px) / long) * half, -0.3);
            }
            at.needsUpdate = true;
            f.trail.material.color.set(i === first1 ? gold : pilot);
            f.trail.material.opacity = i === first1 ? 0.9 : 0.55;
            if (i === first1 && Math.floor(time / 40) % 3 === 0) kit.burst([x - Math.cos(way) * 1.6, y - Math.sin(way) * 1.6, -0.2], { ink: PAINT.yellow, n: 1, speed: 1.2, up: 1.5, size: 0.16, ms: 500 });
          }
          if (a.shot >= 0) {
            const to = n.planes[a.shot]!;
            const t = 1 - (a.lands - k) / SKY.shotTicks;
            f.shots.forEach((m, q) => {
              const u = Math.min(1, Math.max(0, t * 1.25 - q * 0.08));
              m.visible = u > 0 && u < 1;
              m.position.set(lerp(x, metres(to.x), u), lerp(y, -metres(to.y), u), 0.5);
              m.rotation.z = Math.atan2(-metres(to.y) - y, metres(to.x) - x);
            });
          }
          // A name over the nose, and the gunner's over the tail.
          const here = (seat: number, at: number): void => {
            if (n.seats[seat]?.here) kit.who(seat, { x: x + Math.cos(way) * at, y: y + 0.55 + (at < 0 ? -0.1 : 0.25), z: 0.5, bare: true, pose: "stand", faint: p.down > 0, size: 1 });
          };
          here(p.pilot, p.pilot === p.gunner ? 0 : 0.9);
          if (p.gunner !== p.pilot) here(p.gunner, -1.1);
        });
        // A ring closes on whoever is nearly caught: they see it too.
        for (const ring of lockRing.values()) ring.visible = false;
        if (s.part === 1) s.planes.forEach((p, i) => {
          const q = p.sees >= 0 ? n.planes[p.sees] : null;
          if (!q || q.down || p.down || p.lock < 6) return;
          let ring = lockRing.get(i);
          if (!ring) {
            ring = new Mesh(new RingGeometry(1.5, 1.66, 40), new MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, side: DoubleSide }));
            world.add(ring);
            lockRing.set(i, ring);
          }
          const how = p.lock / SKY.lockTicks;
          ring.visible = true;
          ring.position.set(metres(q.x), -metres(q.y), 0.9);
          ring.scale.setScalar(2.1 - how * 0.9);
          const m = ring.material as MeshBasicMaterial;
          m.color.set(how >= 1 ? PAINT.danger : kit.ink(p.pilot));
          m.opacity = 0.3 + how * 0.6;
        });
        for (const { seat } of kit.players) if (winners.length < 4) podium(kit, winners, seat, s.at + k, [0, -1.15, 4], 1.25, { lifted: true });
        if (s.part === 2) kit.camera({ at: [0, 0.3, 4], back: 13, down: 0.05, ease: 520 });
        else kit.camera({ at: [0, 0.3, 0], back, down: 0.001, ease: 900 });
      },
    };
  },
};
