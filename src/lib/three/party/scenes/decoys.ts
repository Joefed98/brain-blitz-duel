/**
 * Decoys on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `decoys`): a marble hall in sun, sea green and cream,
 * with deep teal columns on gold feet, five black pedestals with a globe on each, and a crowd of Captains marching. Nobody has a
 * name or a colour until they are found out: this screen is not told who anybody is, so it can't show it. Display only.
 */
import { CylinderGeometry, DirectionalLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, RepeatWrapping, SphereGeometry } from "three";
import { crowdOf, DECOY, DECOY_EVENT, decoys, FINE, hallOf, postsOf, unmasked, wideAt, type DecoyState } from "@/lib/live/games/party/decoys";
import { turnOf, winnersOf } from "@/lib/live/games/party/kit";
import { marchers, type Marchers } from "../marchers";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, podium, type PartyScene } from "../stage";

const TILE = 2.6;
const HIGH = 3.1;
const away = (a: number): number => (a / 65_536) * Math.PI * 2;

export const scene: PartyScene<DecoyState> = {
  frameCast: true,
  light: "studio",
  air: { colour: PAINT.hallSky },
  make(kit, first) {
    const { scene: world, lite } = kit;
    const n = Math.max(3, kit.n, kit.players.length);
    const H = hallOf(first.n)[1] / FINE;
    const back = -H - 2.6;
    /** As near as the camera can stand with both front corners in the picture. */
    const near = (wideAt(hallOf(first.n), hallOf(first.n)[1]) / FINE + 0.9) / 0.543 + (H + 0.5) * Math.cos(0.54);

    const marble = painted(1024, 1024, (c) => {
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const green = (x + y) % 2 === 0;
          c.fillStyle = green ? [PAINT.marbleSea, PAINT.marbleSeaDeep][(x >> 1) % 2]! : [PAINT.marbleCream, PAINT.marbleHoney][(y >> 1) % 2]!;
          c.fillRect(x * 256, y * 256, 256, 256);
          const sheen = c.createLinearGradient(x * 256, y * 256, (x + 1) * 256, (y + 1) * 256);
          sheen.addColorStop(0, PAINT.globeLit);
          sheen.addColorStop(0.34, "transparent");
          sheen.addColorStop(1, PAINT.columnDark);
          c.fillStyle = sheen;
          c.globalAlpha = 0.33;
          c.fillRect(x * 256, y * 256, 256, 256);
          c.globalAlpha = 1;
          c.strokeStyle = PAINT.brass;
          c.lineWidth = 3;
          c.strokeRect(x * 256 + 4, y * 256 + 4, 248, 248);
          // Veins, each inside its own tile.
          c.save();
          c.beginPath();
          c.rect(x * 256, y * 256, 256, 256);
          c.clip();
          for (let i = 0; i < 9; i++) {
            c.globalAlpha = 0.1;
            c.strokeStyle = green ? PAINT.white : PAINT.stoneHoney;
            c.lineWidth = 2 + (i % 4) * 3;
            c.beginPath();
            const [ax, ay] = [x * 256 + ((i * 97 + x * 31) % 256), y * 256 + ((i * 61 + y * 47) % 256)];
            c.moveTo(ax - 120, ay - 60);
            c.bezierCurveTo(ax - 30, ay + 50, ax + 20, ay - 40, ax + 140, ay + 70);
            c.stroke();
          }
          c.restore();
        }
      c.globalAlpha = 0.35;
      c.strokeStyle = PAINT.columnDark;
      c.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        c.strokeRect(-9, i * 256, 1_050, 0);
        c.strokeRect(i * 256, -9, 0, 1_050);
      }
    }, [96 / (TILE * 4), 72 / (TILE * 4)]);
    marble.wrapS = marble.wrapT = RepeatWrapping;
    const floor = new Mesh(new PlaneGeometry(96, 72).rotateX(-Math.PI / 2), matt(PAINT.white, { map: marble, rough: 0.28, metal: 0.04 }));
    floor.position.z = 8;
    floor.receiveShadow = true;
    world.add(floor);

    // The far wall: tall windows on a blue sky, a column before every pier.
    const gap = 4.3;
    const across = 15;
    const sky = new Mesh(new PlaneGeometry(90, 24), new MeshBasicMaterial({ color: PAINT.hallSky, toneMapped: false }));
    sky.position.set(0, 11, back - 3.4);
    world.add(sky);
    const wall = matt(PAINT.hallWall, { rough: 0.9 });
    world.add(box(90, 1.5, 0.8, wall, [0, 0.75, back - 2]));
    for (let i = 0; i <= across; i++) {
      const x = (i - across / 2) * gap;
      world.add(box(1.7, 22, 0.8, wall, [x, 11, back - 2]));
      const bar = box(0.1, 22, 0.1, matt(PAINT.columnDark), [x + gap / 2, 11, back - 2.3]);
      bar.castShadow = false;
      world.add(bar);
    }
    const stone = painted(128, 512, (c) => {
      c.fillStyle = PAINT.column;
      c.fillRect(0, 0, 128, 512);
      for (let i = 0; i < 46; i++) {
        c.globalAlpha = 0.16;
        c.fillStyle = i % 2 ? PAINT.columnDark : PAINT.columnLight;
        c.beginPath();
        c.ellipse((i * 53) % 128, (i * 131) % 512, 6 + (i % 7) * 2, 30 + (i % 5) * 16, 0.25, 0, 7);
        c.fill();
      }
    });
    const columns = Array.from({ length: across + 1 }, (_, i) => ({ at: [(i - across / 2) * gap, 0, back] as const }));
    const sides = lite ? 10 : 28;
    const gold = matt(PAINT.gold, { rough: 0.24, metal: 0.8, glow: PAINT.orange, glowK: 0.12 });
    const shafts = new InstancedMesh(new CylinderGeometry(1.02, 1.1, 20, sides).translate(0, 10, 0), matt(PAINT.white, { map: stone, rough: 0.2, metal: 0.15 }), columns.length);
    const feet = new InstancedMesh(new CylinderGeometry(1.3, 1.5, 0.75, sides).translate(0, 0.37, 0), gold, columns.length);
    const collars = new InstancedMesh(new CylinderGeometry(1.2, 1.2, 0.2, sides).translate(0, 0.95, 0), gold, columns.length);
    for (const mesh of [shafts, feet, collars]) {
      mesh.castShadow = mesh.receiveShadow = !lite;
      world.add(many(mesh, columns));
    }
    const sun = new DirectionalLight(PAINT.sunGold, lite ? 0.9 : 1.1);
    sun.position.set(-14, 12, 10);
    world.add(sun);

    // The five lamps.
    const posts = postsOf(first.n).map(([x, y]) => [x / FINE, y / FINE] as const);
    const black = matt(PAINT.postBlack, { rough: 0.25, metal: 0.4 });
    const lamps = posts.map(([x, z], i) => {
      const put = (mesh: Mesh, y: number): Mesh => {
        mesh.position.set(x, y, z);
        mesh.castShadow = mesh.receiveShadow = !lite;
        world.add(mesh);
        return mesh;
      };
      put(new Mesh(new CylinderGeometry(1.02, 1.12, 0.34, 8), black), 0.17);
      put(new Mesh(new CylinderGeometry(0.58, 0.66, HIGH - 0.3, 8), black), 0.3 + (HIGH - 0.3) / 2);
      put(new Mesh(new CylinderGeometry(0.92, 0.72, 0.28, 8), gold), HIGH + 0.1);
      const glass = new MeshStandardMaterial({ color: PAINT.globeDark, roughness: 0.12, metalness: 0.35, emissive: PAINT.globeLit, emissiveIntensity: 0 });
      const globe = put(new Mesh(new SphereGeometry(0.58, 24, 18), glass), HIGH + 0.76);
      globe.castShadow = false;
      const light = lite ? null : new PointLight(PAINT.sunGold, 0, 11, 1.7);
      light?.position.set(x, HIGH + 0.9, z + 0.4);
      if (light) world.add(light);
      return { glass, light, lit: i === -1 ? 1 : 0 };
    });

    let crowd: Marchers | null = null;
    const most = Math.max(48, crowdOf(n));
    void marchers(most, !lite).then((made) => {
      crowd = made;
      world.add(made.mesh);
    }, (error: unknown) => console.error("The crowd did not load", error));
    const gone = new Float32Array(most);
    let still = 0;
    const SIZE = 1.14;
    const SHOW = 1.16;
    /** Whoever is shown steps out from behind a post, or the sofa misses who it was. */
    const sofa = near * Math.cos(0.54) - 0.5;
    const inSight = (x: number, z: number): number => {
      for (const [px, pz] of posts) {
        if (pz <= z || pz - z > HIGH / 0.6) continue;
        const seen = (sofa - pz) / (sofa - z);
        const off = x * seen - px;
        if (Math.abs(off) < 1.35) return (px + (off * px > 0 && Math.abs(off) > 0.5 ? Math.sign(px) : -Math.sign(px || 1)) * 1.35) / seen;
      }
      return x;
    };

    return {
      on(e, { n: now }) {
        const [kind, , seat, x, y, more] = e;
        const at = [inSight(x / FINE, y / FINE), 1.2, y / FINE] as const;
        if (kind === DECOY_EVENT.touch) kit.burst([posts[more]![0], HIGH + 0.9, posts[more]![1]], { ink: PAINT.globeLit, n: 14, speed: 3, up: 4, size: 0.13 });
        if (kind === DECOY_EVENT.found) {
          kit.burst(at, { ink: PAINT.postBlack, n: 20, speed: 6, up: 8, size: 0.26, ms: 900 });
          kit.burst(at, { ink: kit.ink(seat), n: 20, speed: 5, up: 9, size: 0.22, ms: 900 });
          kit.star(at, 1.3, kit.ink(seat));
          kit.shake(0.65);
        }
        if (kind === DECOY_EVENT.wrong) {
          const p = now.seats[seat];
          if (p) kit.burst([inSight(p.ox / FINE, p.oy / FINE), 1.2, p.oy / FINE], { ink: kit.ink(seat), n: 16, speed: 4, up: 7, size: 0.2 });
        }
        if (kind === DECOY_EVENT.end) for (const [px, pz] of posts) kit.burst([px, HIGH + 0.9, pz], { ink: PAINT.gold, n: 12, speed: 4, up: 7, size: 0.2, ms: 1_100 });
      },
      draw({ s, n: next, k }) {
        // From one race to the next nobody is where they were: no walking between the two.
        const a = s.race === next.race && s.x.length === next.x.length ? s : next;
        const open = unmasked(next);
        lamps.forEach((l, i) => {
          const want = next.part === 2 || next.lit[i]! > 0 ? 1 : 0;
          l.lit += (want - l.lit) * (1 - Math.exp(-kit.dt / 90));
          l.glass.emissiveIntensity = l.lit * 3.2;
          if (l.light) l.light.intensity = l.lit * 26;
        });
        const shown = new Map<number, number>();
        next.seats.forEach((p, seat) => {
          if (!p?.here) return;
          if (p.out) shown.set(p.of, seat);
          else if (open) shown.set(next.who[seat]!, seat);
        });
        const winners = next.part === 2 ? winnersOf(decoys, next) : [];
        const stage = [0, 0, H * 0.34] as const;
        const wait = open && next.at > 20 ? 1 : 0;
        still += (wait - still) * (1 - Math.exp(-kit.dt / 160));
        let i = 0;
        next.x.forEach((x, f) => {
          const jump = Math.hypot(x - a.x[f]!, next.y[f]! - a.y[f]!) > FINE;
          const [px, pz] = jump ? [x / FINE, next.y[f]! / FINE] : [lerp(a.x[f]!, x, k) / FINE, lerp(a.y[f]!, next.y[f]!, k) / FINE];
          const face = away(a.a[f]! + turnOf(a.a[f]!, next.a[f]!) * k);
          if (!open) gone[f]! += (kit.dt / 1_000) * 0.95;
          const seat = shown.get(f);
          // The winner has the middle to themselves.
          if (winners.length && Math.abs(px - stage[0]) < 1.6 + winners.length * 1.3 && pz > stage[2] - 2) return;
          if (seat !== undefined) {
            if (!winners.includes(seat)) kit.who(seat, { x: inSight(px, pz), z: pz, pose: next.part === 2 ? "sad" : next.part === 3 ? (next.first === seat ? "cheer" : "stand") : next.seats[seat]!.why === 1 ? "flail" : "sad", face: open ? Math.PI / 2 : face, size: SHOW });
            return;
          }
          if (i < most) crowd?.put(i++, px, pz, face, gone[f]! + f * 0.37, still, SIZE);
        });
        crowd?.done(i);
        for (const seat of winners) podium(kit, winners, seat, next.at - 1 + k, [...stage], 1.5);
        if (winners.length) kit.camera({ at: [0, 2.3, H * 0.34], back: 13, down: 0.2, ease: 620 });
        else kit.camera({ at: [0, 0.4, -0.5], back: near, down: 0.54, ease: 900 });
      },
    };
  },
};
