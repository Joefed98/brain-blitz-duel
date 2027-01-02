/**
 * Join the Storm on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `storm`): a wet roof over a lit blue
 * city, rain, red where a bolt will land, and the ones who were struck up on their violet clouds. Display only.
 */
import { AdditiveBlending, BoxGeometry, BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, PlaneGeometry, PointLight, RingGeometry, SphereGeometry, type Texture } from "three";
import { dryRadius, roofOf, STORM, STORM_EVENT, storm, type StormState } from "@/lib/live/games/party/storm";
import { winnersOf } from "@/lib/live/games/party/kit";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, metres, type PartyScene } from "../stage";

const BIG = 1.7;
const windows = (seed: number): Texture =>
  painted(256, 512, (c) => {
    c.fillStyle = PAINT.cityWall;
    c.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 20; y++)
      for (let x = 0; x < 9; x++) {
        const h = (x * 73 + y * 151 + seed * 997) % 100;
        if (h > 34) continue;
        c.fillStyle = h < 20 ? PAINT.lampWarm : PAINT.lampCool;
        c.globalAlpha = 0.45 + (h % 7) / 12;
        c.fillRect(10 + x * 27, 12 + y * 25, 15, 13);
      }
    c.globalAlpha = 1;
  });
/** A bolt from the sky to a spot: jagged, white, gone in a blink. */
function jag(from: readonly [number, number, number], to: readonly [number, number, number], seed: number, wide: number): BufferGeometry {
  const steps = 11;
  const spine = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const off = i && i < steps ? 1 : 0;
    return [lerp(from[0], to[0], t) + off * (((seed * 7 + i * 53) % 17) / 8.5 - 1) * 1.1, lerp(from[1], to[1], t), lerp(from[2], to[2], t) + off * (((seed * 3 + i * 31) % 13) / 6.5 - 1) * 0.5] as const;
  });
  const out: number[] = [];
  for (let i = 0; i < steps; i++) {
    const [a, b] = [spine[i]!, spine[i + 1]!];
    const w = wide * (1 - 0.35 * (i / steps));
    out.push(a[0] - w, a[1], a[2], a[0] + w, a[1], a[2], b[0] + w, b[1], b[2], a[0] - w, a[1], a[2], b[0] + w, b[1], b[2], b[0] - w, b[1], b[2]);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(out, 3));
  return g;
}

export const scene: PartyScene<StormState> = {
  frameCast: true,
  staticSurfaces: true,
  light: "night",
  air: { colour: PAINT.stormSky, near: 46, far: 110 },
  make(kit) {
    const { scene: world, lite } = kit;
    const [W, D] = roofOf(kit.n).map(metres) as [number, number];

    // The roof: wet dark slabs, a kerb, and the drop all round.
    const slabs = painted(512, 512, (c) => {
      c.fillStyle = PAINT.slab;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 3 ? PAINT.slabLight : PAINT.slab;
        c.globalAlpha = 0.16 + (i % 4) * 0.06;
        c.fillRect((i % 4) * 128, Math.floor(i / 4) * 128, 128, 128);
      }
      c.globalAlpha = 1;
      // Window reflections broken up by rain on the tiles.
      for (let i = 0; i < 44; i++) {
        const x = (i * 193) % 512, y = (i * 71) % 512;
        c.fillStyle = i % 3 ? PAINT.lampCool : PAINT.lampWarm;
        for (let j = 0; j < 12; j++) {
          c.globalAlpha = (12 - j) / 80;
          c.fillRect(x + (j % 3) * 2, y + j * 4, 9 + (i % 4) * 3, 2);
        }
      }
      c.globalAlpha = 1;
      c.strokeStyle = PAINT.dark;
      c.lineWidth = 5;
      for (let i = 0; i <= 4; i++) {
        c.beginPath();
        c.moveTo(i * 128, 0);
        c.lineTo(i * 128, 512);
        c.moveTo(0, i * 128);
        c.lineTo(512, i * 128);
        c.stroke();
      }
    }, [W / 4.4, D / 4.4]);
    const roof = new Mesh(new PlaneGeometry(W * 2, D * 2).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: slabs, color: PAINT.white, roughness: 0.22, metalness: 0.45, envMapIntensity: 1.6 }));
    roof.receiveShadow = true;
    world.add(roof);
    const kerb = matt(PAINT.kerb, { rough: 0.5, metal: 0.3 });
    world.add(box(W * 2 + 1.6, 0.75, 0.8, kerb, [0, 0.1, -D - 0.4]), box(W * 2 + 1.6, 0.5, 0.8, kerb, [0, -0.05, D + 0.4]), box(0.8, 0.75, D * 2, kerb, [-W - 0.4, 0.1, 0]), box(0.8, 0.75, D * 2, kerb, [W + 0.4, 0.1, 0]));
    world.add(box(W * 2 + 1.6, 22, D * 2 + 1.6, matt(PAINT.cityDark), [0, -11.3, 0]));
    // The city.
    const faces = [0.46, 0.8, 1.1].map((light, i) => new MeshBasicMaterial({ map: windows(i + 1), color: new Color(PAINT.white).multiplyScalar(light) }));
    for (let i = 0; i < 20; i++) {
      const row = i % 2;
      const wide = 7 + ((i * 37) % 5);
      const tall = 24 + ((i * 53) % 17);
      const x = (i - 9.5) * 6.4 + (row ? 2 : 0);
      const tower = new Mesh(new BoxGeometry(wide, tall, 7), faces[row ? 0 : 1 + ((i >> 1) % 2)]);
      tower.position.set(x, tall / 2 - 17 + row * 4, -D - 15 - row * 13 - Math.abs(x) * 0.1);
      world.add(tower);
    }
    const glow = new Mesh(new PlaneGeometry(190, 15), new MeshBasicMaterial({ color: PAINT.brassSky, transparent: true, opacity: 0.55, map: painted(4, 64, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, "transparent");
      g.addColorStop(1, PAINT.white);
      c.fillStyle = g;
      c.fillRect(0, 0, 4, 64);
    }), fog: false }));
    glow.position.set(0, 4, -D - 46);
    world.add(glow);

    // Rain.
    const drops = lite ? 150 : 420;
    const fall = new Float32Array(drops * 6);
    const seeds = Array.from({ length: drops }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 1000) / 1000, ((i * 1299709) % 1000) / 1000] as const);
    const rainShape = new BufferGeometry();
    rainShape.setAttribute("position", new Float32BufferAttribute(fall, 3));
    const rain = new LineSegments(rainShape, new LineBasicMaterial({ color: PAINT.rim, transparent: true, opacity: 0.38 }));
    rain.frustumCulled = false;
    world.add(rain);

    // Red where it will land.
    const red = new MeshBasicMaterial({ color: PAINT.danger, transparent: true, opacity: 0.8, depthWrite: false });
    const edge = new MeshBasicMaterial({ color: PAINT.dangerEdge, toneMapped: false });
    const marks = Array.from({ length: 34 }, () => {
      const g = new Group();
      const disc = new Mesh(new CircleGeometry(1, 44).rotateX(-Math.PI / 2), red.clone());
      const rim = new Mesh(new RingGeometry(0.93, 1, 44).rotateX(-Math.PI / 2), edge.clone());
      const strip = new Mesh(new PlaneGeometry(2, D * 2).rotateX(-Math.PI / 2), disc.material);
      const sides = [-1, 1].map((side) => {
        const line = new Mesh(new PlaneGeometry(0.13, D * 2).rotateX(-Math.PI / 2), rim.material);
        line.position.set(side, 0.005, 0);
        return line;
      });
      rim.position.y = 0.005;
      g.add(disc, rim, strip, ...sides);
      g.visible = false;
      world.add(g);
      return { g, disc, rim, strip, sides };
    });
    const last = new Mesh(new PlaneGeometry(W * 2, D * 2).rotateX(-Math.PI / 2), red.clone());
    last.position.y = 0.02;
    last.visible = false;
    const dry = new Group();
    const r = metres(dryRadius(kit.n));
    dry.add(new Mesh(new CircleGeometry(r, 56).rotateX(-Math.PI / 2), matt(PAINT.slabLight, { glow: PAINT.blue, glowK: 0.5 })), new Mesh(new RingGeometry(r - 0.16, r, 56).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false })));
    dry.children[1]!.position.y = 0.01;
    dry.visible = false;
    world.add(last, dry);

    // The clouds, one for everybody, each with its mark on the roof and the dots between.
    const puff = new SphereGeometry(1, lite ? 8 : 16, lite ? 6 : 12);
    const dot = new BoxGeometry(0.34, 0.06, 0.13);
    const clouds = new Map(
      kit.players.map((p) => {
        const g = new Group();
        const fluff = matt(PAINT.cloud, { rough: 1, glow: PAINT.cloudGlow, glowK: 0.28 });
        g.add(many(new InstancedMesh(puff, fluff, 9), [[0, 0, 0, 1.25], [-1.3, -0.1, 0.1, 0.95], [1.3, -0.08, 0, 1], [-2.1, -0.28, 0, 0.62], [2.15, -0.24, 0.1, 0.66], [-0.6, 0.15, 0.5, 0.85], [0.75, 0.1, 0.45, 0.85], [0.2, -0.45, 0.2, 0.9], [-0.9, -0.4, -0.2, 0.8]].map(([x, y, z, size]) => ({ at: [x!, y!, z!] as const, size: [size!, size! * 0.62, size!] as const }))));
        const aim = new Mesh(new RingGeometry(0.8, 1, 36).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: p.ink, toneMapped: false }));
        const dots = new InstancedMesh(dot, new MeshBasicMaterial({ color: p.ink, toneMapped: false }), 14);
        dots.frustumCulled = false;
        for (const m of [g, aim, dots]) {
          m.visible = false;
          world.add(m);
        }
        return [p.seat, { g, aim, dots, rise: 0 }] as const;
      }),
    );
    const gems = Array.from({ length: 8 }, () => {
      const gem = new Mesh(new OctahedronGeometry(0.52), matt(PAINT.yellow, { rough: 0.2, metal: 0.2, glow: PAINT.orange, glowK: 0.75 }));
      gem.visible = false;
      world.add(gem);
      return gem;
    });
    const bolts: { m: Mesh; born: number }[] = [];
    const flash = new PointLight(PAINT.rim, 0, 60, 1.2);
    flash.position.set(0, 9, 0);
    world.add(flash);
    let lit = 0;
    const strike = (x: number, z: number, seed: number, wide = 0.15): void => {
      for (const [w, ink, k] of [[wide * 2.6, PAINT.blue, 0.4], [wide, PAINT.white, 1]] as const) {
        const m = new Mesh(jag([x + (((seed * 13) % 9) - 4), 21, z - 5], [x, 0, z], seed, w), new MeshBasicMaterial({ color: ink, transparent: true, opacity: k, toneMapped: false, blending: AdditiveBlending, depthWrite: false, fog: false, side: 2 }));
        world.add(m);
        bolts.push({ m, born: kit.time });
      }
      lit = 1;
      flash.position.set(x, 7, z);
    };
    const thrown = new Map<number, { tick: number; x: number; z: number }>();
    let winners: number[] = [];

    return {
      on([kind, tick, seat, ex, ey, v]) {
        const [x, z] = [metres(ex), metres(ey)];
        if (kind === STORM_EVENT.bolt) {
          if (v) for (const k of [-0.7, 0, 0.7]) strike(x, D * k, tick + k * 10);
          else strike(x, z, tick);
          kit.burst([x, 0.2, v ? 0 : z], { ink: PAINT.rim, n: 22, speed: 8, up: 7, size: 0.13 });
          kit.shake(0.7);
        } else if (kind === STORM_EVENT.struck) {
          thrown.set(seat, { tick, x, z });
          kit.star([x, 1.8, z], 2, kit.ink(seat));
          kit.shake(0.8);
        } else if (kind === STORM_EVENT.down) kit.burst([x, 0.2, z], { ink: kit.ink(seat), n: 12, speed: 4, up: 4 });
        else if (kind === STORM_EVENT.stone) kit.burst([x, 0.9, z], { ink: PAINT.yellow, n: 12, speed: 3.4, up: 5, size: 0.12 });
        else if (kind === STORM_EVENT.end) {
          for (let i = -3; i <= 3; i++) strike((i / 3.4) * W, D * (i % 2 ? 0.5 : -0.5), tick + i * 7, 0.15);
          kit.shake(1);
        }
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        winners = s.part === 3 ? winnersOf(storm, n) : [];
        seeds.forEach(([a, b, c], i) => {
          const y = 17 * (1 - ((time / (560 + c * 240) + b) % 1)) - 1;
          fall.set([(a - 0.5) * 46 + y * 0.12, y, (c - 0.5) * 30, (a - 0.5) * 46 + y * 0.12 + 0.1, y + 0.85, (c - 0.5) * 30], i * 6);
        });
        const at = rainShape.getAttribute("position") as Float32BufferAttribute;
        at.set(fall);
        at.needsUpdate = true;
        lit *= Math.exp(-kit.dt / 130);
        flash.intensity = lit * 620;
        for (const b of [...bolts]) {
          const age = (time - b.born) / 300;
          const m = b.m.material as MeshBasicMaterial;
          m.opacity = age < 0.25 || (age > 0.4 && age < 0.55) ? m.opacity : m.opacity * 0.8;
          if (age < 1) continue;
          b.m.removeFromParent();
          b.m.geometry.dispose();
          bolts.splice(bolts.indexOf(b), 1);
        }
        marks.forEach((m, i) => {
          const q = s.strikes[i];
          m.g.visible = !!q && q.at > tick;
          if (!q) return;
          // It fills as it comes, and flickers at the last.
          const done = Math.max(0, Math.min(1, (tick - q.from) / (q.at - q.from)));
          const wide = metres(q.r);
          m.disc.visible = m.rim.visible = !q.strip;
          m.strip.visible = m.sides[0]!.visible = m.sides[1]!.visible = !!q.strip;
          m.g.position.set(metres(q.x), 0.025 + i * 0.002, q.strip ? 0 : metres(q.y));
          if (q.strip) {
            m.strip.scale.x = wide;
            m.sides.forEach((line, side) => (line.position.x = side ? wide : -wide));
            m.disc.scale.setScalar(1);
          } else {
            m.disc.scale.setScalar(wide * (0.35 + 0.65 * done));
            m.rim.scale.setScalar(wide);
          }
          (m.disc.material as MeshBasicMaterial).opacity = (q.strip ? 0.25 + done * 0.6 : 0.82) * (done > 0.72 && Math.floor(time / 55) % 2 ? 0.55 : 1);
          (m.rim.material as MeshBasicMaterial).color.set(q.by >= 0 ? kit.ink(q.by) : PAINT.dangerEdge);
        });
        const final = s.part === 2;
        last.visible = dry.visible = final;
        if (final) {
          const done = Math.min(1, (s.at + k) / STORM.lastTicks);
          (last.material as MeshBasicMaterial).opacity = (0.3 + done * 0.55) * (Math.cos((s.at + k) / (9 - done * 5)) > -0.3 ? 1 : 0.7);
          dry.position.set(metres(s.dx), 0.035, metres(s.dy));
        }
        gems.forEach((gem, i) => {
          const q = s.stones[i];
          gem.visible = !!q;
          if (!q) return;
          gem.position.set(metres(q.x), 0.95 + Math.sin(time / 260 + i) * 0.14, metres(q.y));
          gem.rotation.y = time / 500 + i;
        });

        for (const { seat } of kit.players) {
          const c = clouds.get(seat)!;
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          c.g.visible = c.aim.visible = c.dots.visible = false;
          if (!a || !p?.here) continue;
          const hurl = thrown.get(seat);
          const since = hurl ? tick - hurl.tick : Infinity;
          if (p.up || (hurl && since < 34)) {
            // Centre out, so the first ones up are in the middle; a second row sits higher.
            const i = p.cloud % 8;
            const side = ((i + 1) >> 1) * (i % 2 ? 1 : -1);
            const [cx, cy, cz] = [side * W * 0.245 + (i % 2 ? 0 : 0.01), 6.1 + Math.floor(p.cloud / 8) * 3 + Math.sin(time / 900 + seat) * 0.18 + (i % 2) * 0.5, -D - 0.6];
            const t = hurl ? Math.max(0, Math.min(1, since / 34)) : 1;
            const up = 1 - (1 - t) ** 2;
            const [x, y, z] = t < 1 ? [lerp(hurl!.x, cx, up), lerp(0, cy + 0.5, up) + Math.sin(t * Math.PI) * 2.4, lerp(hurl!.z, cz, up)] : [cx, cy + 0.5, cz];
            kit.who(seat, { x, z, y, pose: t < 1 ? "fall" : p.held ? "shove" : "aim", lifted: true, size: BIG * 0.9, face: t < 1 ? time / 90 : Math.PI / 2, faint: t < 1 });
            if (!p.up) continue;
            c.g.visible = true;
            c.g.position.set(cx, cy, cz);
            c.g.scale.setScalar(0.82 * Math.min(1, t * 1.4));
            if (s.part !== 1 || t < 1) continue;
            const [ax, az] = [metres(lerp(a.up ? a.ax : p.ax, p.ax, k)), metres(lerp(a.up ? a.ay : p.ay, p.ay, k))];
            c.aim.visible = c.dots.visible = true;
            c.aim.position.set(ax, 0.06, az);
            const ready = 1 - p.wait / STORM.reload;
            c.aim.scale.setScalar(metres(STORM.ownRadius) * (0.55 + 0.45 * ready));
            const dx = ax - cx, dy = -cy + 0.6, dz = az - cz;
            const yaw = Math.atan2(-dz, dx);
            many(c.dots, Array.from({ length: 14 }, (_, q) => {
              const f = (q + 0.5 + ((time / 420) % 1)) / 14.5;
              return { at: [cx + dx * f, cy - 0.5 + dy * f, cz + dz * f] as const, turn: yaw, size: ready < 1 ? 0.55 : 1 };
            }));
            continue;
          }
          if (since > 40) thrown.delete(seat);
          const jump = Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2 || !!a.up;
          const [x, z] = [metres(lerp(jump ? p.x : a.x, p.x, k)), metres(lerp(jump ? p.y : a.y, p.y, k))];
          const fast = Math.hypot(p.vx, p.vy) / 65_536;
          const drop = p.safe > STORM.safeTicks - 18 ? ((p.safe - (STORM.safeTicks - 18)) / 18) ** 2 * 7 : 0;
          const won = s.part === 3 && winners.includes(seat);
          if (won && winners.length === 1 && s.at > 48) {
            // Whoever won it comes to the front, clear of everybody.
            const t = Math.min(1, (s.at + k - 48) / 24);
            kit.who(seat, { x: x * (1 - t), z: lerp(z, D * 0.5, t), y: Math.sin(t * Math.PI) * 2.2, pose: t < 1 ? "jump" : "proud", size: BIG, lifted: t < 1, face: Math.PI / 2 });
            continue;
          }
          const pose = s.part === 3 ? (won ? "proud" : p.dry ? "cheer" : "sad") : drop ? "jump" : fast > 0.02 ? "run" : "ready";
          kit.who(seat, { x, z, y: drop, pose, size: BIG, lifted: drop > 0.3, faint: p.safe > 0 && Math.floor(time / 110) % 2 === 0, ...(s.part === 3 || fast < 0.01 ? { face: Math.PI / 2 } : {}) });
        }
        if (s.part === 3 && s.at > 48 && winners.length === 1) kit.camera({ at: [0, 1.7, D * 0.5], back: 11, down: 0.3, ease: 380 });
        else kit.camera({ at: [0, s.part === 0 ? 3.5 : 3.45, 0.5], back: W * 1.84 + 5.2, down: 0.44, ease: 900 });
      },
    };
  },
};
