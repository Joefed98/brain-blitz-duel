/**
 * Ring Out on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `ring`): fight night. A warm round canvas
 * under the lamps, a dark ring of plates lit at the edge, the next to go in red, beams and a dark crowd. Display only.
 */
import { BufferGeometry, CircleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, RingGeometry, Shape, TorusGeometry } from "three";
import { middleOf, pairAt, plateAt, RING, RING_EDGES, RING_EVENT, RING_PLATES, ringOut, ringRadius, type RingState } from "@/lib/live/games/party/ringOut";
import { winnersOf } from "@/lib/live/games/party/kit";
import { beams, matt, nightCrowd, PAINT, painted } from "../props";
import { lerp, metres, type PartyScene } from "../stage";

const TAU = Math.PI * 2;
const BIG = 1.82;
const THICK = 0.9;
/** How long a fall off the edge is watched, ticks. */
const FALL_TICKS = 52;

/** The canvas from above: warm, worn, with two thin dark rings. Mapped by place, so a plate cut from it matches its neighbours. */
const canvasTop = (): ReturnType<typeof painted> =>
  painted(1024, 1024, (c) => {
    const spot = c.createRadialGradient(490, 430, 60, 512, 512, 520);
    spot.addColorStop(0, PAINT.canvasLight);
    spot.addColorStop(0.74, PAINT.canvas);
    spot.addColorStop(1, PAINT.canvasDark);
    c.fillStyle = spot;
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 240; i++) {
      const [x, y] = [(i * 7_919) % 1024, (i * 104_729) % 1024];
      const r = 30 + ((i * 37) % 80);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 3 ? PAINT.canvasDark : PAINT.canvasLight);
      g.addColorStop(1, "transparent");
      c.globalAlpha = 0.16;
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Printed rounds of the fight-night canvas, scuffed through at the centre.
    c.save();
    c.translate(512, 512);
    c.globalAlpha = 0.46;
    c.fillStyle = PAINT.canvasDark;
    for (let i = 0; i < 48; i++) {
      c.rotate(TAU / 48);
      c.fillRect(-4, 414, 8, i % 4 ? 14 : 36);
    }
    c.beginPath();
    c.moveTo(50, -125);
    c.lineTo(-92, 24);
    c.lineTo(-12, 24);
    c.lineTo(-48, 125);
    c.lineTo(92, -28);
    c.lineTo(12, -28);
    c.closePath();
    c.fill();
    c.restore();
    c.globalAlpha = 0.9;
    c.strokeStyle = PAINT.dark;
    c.lineWidth = 5;
    for (const r of [150, 486]) {
      c.beginPath();
      c.arc(512, 512, r, 0, TAU);
      c.stroke();
    }
  });
/** A wedge of a ring, its top at nought, its texture laid by place out to `whole`. */
function wedge(from: number, to: number, a: number, b: number, whole: number): BufferGeometry {
  const shape = new Shape();
  const steps = 8;
  for (let i = 0; i <= steps; i++) shape[i ? "lineTo" : "moveTo"](Math.cos(lerp(a, b, i / steps)) * to, Math.sin(lerp(a, b, i / steps)) * to);
  for (let i = steps; i >= 0; i--) shape.lineTo(Math.cos(lerp(a, b, i / steps)) * from, Math.sin(lerp(a, b, i / steps)) * from);
  const g = new ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false }).rotateX(Math.PI / 2);
  const at = g.getAttribute("position");
  g.setAttribute("uv", new Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => [0.5 + at.getX(i) / whole / 2, 0.5 - at.getZ(i) / whole / 2]).flat(), 2));
  return g;
}

export const scene: PartyScene<RingState> = {
  light: "lamp",
  frameCast: true,
  air: { colour: PAINT.dusk, near: 24, far: 58 },
  make(kit) {
    const { scene: world, lite } = kit;
    const R = metres(ringRadius(kit.n));
    const [mid, inner] = [(R * RING_EDGES[0]) / 100, (R * RING_EDGES[1]) / 100];
    const people = nightCrowd(kit, { from: R + 7, rows: lite ? 5 : 9, y: -2.6 });
    world.add(people.group);
    const lights = beams(kit, { far: R + 9, high: 15, inks: [PAINT.blue, PAINT.violet, PAINT.teal, PAINT.violet, PAINT.blue, PAINT.teal] });
    world.add(lights.group);

    const canvas = canvasTop();
    const warm = matt(PAINT.white, { map: canvas, rough: 0.85 });
    const side = matt(PAINT.canvasDark, { rough: 0.8 });
    const seam = 0.035;
    const plates = Array.from({ length: RING_PLATES }, (_, i) => {
      const outer = i >= RING.wedges;
      const k = i % RING.wedges;
      const [a, b] = [(k / RING.wedges) * TAU, ((k + 1) / RING.wedges) * TAU];
      const [from, to] = outer ? [inner + seam, R] : [mid + seam, inner];
      const gap = (outer ? 2.4 * seam : 0.02) / from;
      const top = outer ? matt(PAINT.navyPlate, { rough: 0.35, metal: 0.3, glow: PAINT.navyPlate, glowK: 0.35 }) : matt(PAINT.white, { map: canvas, rough: 0.85 });
      const g = new Group();
      const slab = new Mesh(wedge(from, to, a + gap, b - gap, inner), [top, outer ? matt(PAINT.dark) : side]);
      slab.receiveShadow = true;
      g.add(slab);
      if (outer) {
        // The edge of everything, lit.
        const rim = new Mesh(new RingGeometry(R - 0.2, R - 0.02, 12, 1, -b + gap, b - a - 2 * gap).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.rim, toneMapped: false }));
        rim.position.y = 0.012;
        g.add(rim);
      }
      world.add(g);
      return { g, top, k, outer, tilt: (a + b) / 2, gone: 0 };
    });
    const middle = new Group();
    const drum = new Mesh(new CylinderGeometry(mid, mid * 0.9, THICK * 1.6, 72), [side, warm, side]);
    drum.position.y = -THICK * 0.8;
    drum.receiveShadow = true;
    const uv = drum.geometry.getAttribute("uv");
    const at = drum.geometry.getAttribute("position");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + at.getX(i) / inner / 2, 0.5 - at.getZ(i) / inner / 2);
    middle.add(drum);
    world.add(middle);
    const stem = new Mesh(new CylinderGeometry(mid * 0.5, mid * 0.72, 9, 36), matt(PAINT.navy, { rough: 0.5, metal: 0.4 }));
    stem.position.y = -5.6;
    world.add(stem);
    // What will be left of the middle next, in red, in the last stand.
    const danger = new Mesh(new RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.danger, toneMapped: false }));
    danger.position.y = 0.02;
    world.add(danger);

    // A shove being wound up: an arrow that fills, in their colour. Everybody can see it coming.
    const arrow = new Shape();
    arrow.moveTo(0, -0.3);
    for (const [x, y] of [[0.68, -0.3], [0.68, -0.62], [1.25, 0], [0.68, 0.62], [0.68, 0.3], [0, 0.3]] as const) arrow.lineTo(x, y);
    const arrowShape = new ExtrudeGeometry(arrow, { depth: 0.04, bevelEnabled: false }).rotateX(Math.PI / 2);
    const marks = new Map(
      kit.players.map((p) => {
        const wind = new Mesh(arrowShape, new MeshBasicMaterial({ color: p.ink, toneMapped: false, transparent: true, opacity: 0.95 }));
        const crown = new Mesh(new TorusGeometry(0.62, 0.11, 8, 28).rotateX(Math.PI / 2), matt(PAINT.yellow, { metal: 0.6, rough: 0.25, glow: PAINT.yellow, glowK: 0.9 }));
        const trail = new Mesh(new CircleGeometry(1, 3), new MeshBasicMaterial({ color: p.ink, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }));
        trail.rotation.x = -Math.PI / 2;
        for (const m of [wind, crown, trail]) {
          m.visible = false;
          world.add(m);
        }
        return [p.seat, { wind, crown, trail }] as const;
      }),
    );
    const falls = new Map<number, { tick: number; x: number; z: number; vx: number; vz: number }>();
    let joy = 0;
    let wobble = 0;

    return {
      on([kind, tick, seat, ex, ey, v], { s }) {
        const [x, z] = [metres(ex), metres(ey)];
        if (kind === RING_EVENT.hit) {
          kit.star([x, 1.7, z], 1.1 + v / 90, kit.ink(seat));
          kit.shake(0.25 + v / 160);
        } else if (kind === RING_EVENT.clash) {
          kit.star([x, 1.7, z], 2.4);
          kit.burst([x, 1.4, z], { n: 24, speed: 9, up: 5 });
          kit.shake(0.9);
        } else if (kind === RING_EVENT.shove) kit.burst([x, 0.2, z], { ink: kit.ink(seat), n: 6 + v / 12, speed: 3.5, up: 2, size: 0.11, ms: 380 });
        else if (kind === RING_EVENT.over) {
          const p = s.seats[seat];
          const out = Math.hypot(x, z) || 1;
          const [vx, vz] = p ? [(p.vx / 65_536) * 60, (p.vy / 65_536) * 60] : [0, 0];
          const way = Math.hypot(vx, vz) > 2 ? 1 : 0;
          kit.star([x, 0.6, z], 1.6, kit.ink(seat));
          kit.shake(0.5);
          falls.set(seat, { tick, x, z, vx: way ? vx : (x / out) * 4, vz: way ? vz : (z / out) * 4 });
          joy = 1;
        } else if (kind === RING_EVENT.plate && v >= 100) {
          kit.shake(0.5);
          wobble = 1;
        } else if (kind === RING_EVENT.back) kit.burst([x, 0.3, z], { ink: kit.ink(seat), n: 14, speed: 4, up: 4 });
        else if (kind === RING_EVENT.end) joy = 1;
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        const winners = s.part === 3 ? winnersOf(ringOut, n) : [];
        joy *= Math.exp(-kit.dt / 1_100);
        wobble *= Math.exp(-kit.dt / 400);
        people.move(time, joy);
        lights.move(time, joy);
        const clock = s.part === 1 ? s.at + k : s.part === 0 ? 0 : 1e9;
        s.order.forEach((first, i) => {
          const since = clock - pairAt(i);
          for (const id of [first, first + 6]) {
            const p = plates[id]!;
            const red = since >= 0;
            const fell = (since - RING.warnTicks) / 60;
            p.g.visible = fell < 1.6 && s.part < 2;
            // It pulses quicker and quicker, and rattles just before it goes.
            const late = Math.max(0, Math.min(1, since / RING.warnTicks));
            const beat = 0.5 + 0.5 * Math.cos((since * (1 + late * 1.6)) / 9);
            p.top.color.set(red ? PAINT.dangerDeep : p.outer ? PAINT.navyPlate : PAINT.white);
            if (!p.outer) p.top.map = red ? null : canvas;
            if (!p.outer && p.gone !== Number(red)) {
              p.gone = Number(red);
              p.top.needsUpdate = true;
            }
            p.top.emissive.set(red ? PAINT.danger : PAINT.navyPlate);
            p.top.emissiveIntensity = red ? 0.25 + beat * 0.4 : p.outer ? 0.35 : 0;
            const rattle = red && late > 0.7 && fell < 0 ? Math.sin(time / 21) * 0.045 : 0;
            p.g.position.y = fell > 0 ? -(fell * fell) * 15 : rattle;
            p.g.rotation.set(fell > 0 ? Math.sin(p.tilt) * fell * 0.5 : 0, 0, fell > 0 ? -Math.cos(p.tilt) * fell * 0.5 : 0);
          }
        });
        const now = metres(lerp(middleOf(s), middleOf(n), k));
        middle.scale.set(now / mid, 1, now / mid);
        danger.visible = s.part === 2;
        danger.scale.setScalar(now);

        for (const { seat } of kit.players) {
          const m = marks.get(seat)!;
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          m.wind.visible = m.crown.visible = m.trail.visible = false;
          if (!a || !p?.here) continue;
          const fall = falls.get(seat);
          const since = fall ? tick - fall.tick : Infinity;
          if (fall && since >= 0 && since < FALL_TICKS) {
            const t = since / 60 * (0.62 + 0.38 * since / FALL_TICKS);
            kit.who(seat, { x: fall.x + fall.vx * t / (1 + 2 * t), z: fall.z + fall.vz * t / (1 + 2 * t), y: 0.4 + 5 * t - 21 * t * t, pose: "fall", lifted: true, size: BIG, face: Math.atan2(fall.vz, fall.vx) + t * 9 });
            continue;
          }
          // At the end whoever won is on the canvas, in from above if they weren't; the others have gone.
          const winner = s.part === 3 ? winners.indexOf(seat) : -1;
          if (winner >= 0) {
            const t2 = Math.min(1, (s.at + k) / 26);
            const x = (winner - (winners.length - 1) / 2) * 2.6;
            kit.who(seat, { x, z: 0, y: (1 - t2) ** 2 * 9, pose: t2 < 1 ? "jump" : "proud", size: BIG, lifted: t2 < 0.9, face: Math.PI / 2 });
          }
          if (p.out || s.part === 3) continue;
          if (since > 0) falls.delete(seat);
          const jump = Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536 * 2;
          const [x, z] = [metres(lerp(jump ? p.x : a.x, p.x, k)), metres(lerp(jump ? p.y : a.y, p.y, k))];
          const fast = Math.hypot(p.vx, p.vy) / 65_536;
          const face = (p.face / 65_536) * TAU;
          const red = plates[Math.max(0, plateAt(n, p.x, p.y))];
          const shaky = plateAt(n, p.x, p.y) >= 0 && n.plates[plateAt(n, p.x, p.y)] === 1;
          // Anyone just back drops in from above, and can't be touched for a moment.
          const drop = p.safe > RING.safeTicks - 20 ? ((p.safe - (RING.safeTicks - 20)) / 20) ** 2 * 9 : 0;
          const pose = p.reel ? "hit" : p.dash ? "shove" : p.charge ? "windup" : drop ? "jump" : fast > 0.02 ? "run" : "ready";
          const hop = p.reel ? Math.min(1, p.reel / 18) * 0.5 : 0;
          kit.who(seat, { x, z, y: (shaky ? red!.g.position.y : 0) + drop + hop, pose, size: BIG, lifted: drop > 0.3, face: p.reel ? Math.atan2(-p.vy, -p.vx) : face, faint: p.safe > 0 && Math.floor(time / 110) % 2 === 0 });
          if (p.charge) {
            const full = p.charge / RING.chargeTicks;
            m.wind.visible = true;
            m.wind.position.set(x + Math.cos(face) * 1.25, 0.16, z + Math.sin(face) * 1.25);
            m.wind.rotation.y = -face;
            m.wind.scale.set(0.5 + full * 1.35, 1, 0.75 + full * 0.5 + (full >= 1 ? Math.sin(time / 45) * 0.12 : 0));
          }
          if (n.crown === seat) {
            m.crown.visible = true;
            m.crown.position.set(x, 3.85 + Math.sin(time / 300) * 0.06 + drop + hop, z);
            m.crown.rotation.y = time / 700;
          }
          if (p.dash && !lite) {
            m.trail.visible = true;
            m.trail.position.set(x - Math.cos(face) * 1.9, 0.14, z - Math.sin(face) * 1.9);
            m.trail.rotation.z = -face;
            m.trail.scale.set(2.6, 0.9, 1);
            (m.trail.material as MeshBasicMaterial).opacity = 0.42;
          }
        }

        const left = n.seats.filter((p) => p?.here && !p.out);
        const [mx, mz] = left.length ? [left.reduce((v, p) => v + metres(p!.x), 0) / left.length, left.reduce((v, p) => v + metres(p!.y), 0) / left.length] : [0, 0];
        if (s.part === 3) kit.camera({ at: [0, 1.5, 0], back: 11.5, down: 0.34, turn: 0.15, ease: 600 });
        else {
          // In as the floor goes, so the figures grow as it gets worse.
          const rim = n.plates.some((v, i) => i >= RING.wedges && v < 2);
          const wide = s.part === 2 ? mid * 1.45 : rim || s.part === 0 ? R : inner * 1.12;
          kit.camera({ at: [mx * 0.18, s.part === 0 ? 2.9 : 0.7, mz * 0.14 + 0.05 * R], back: wide * 2.12 + 2.7, down: 0.56, turn: Math.sin(time / 9_000) * 0.05, ease: 1_100 });
        }
      },
    };
  },
};
