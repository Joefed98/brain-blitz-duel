/**
 * Jump Start on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `jump`): the Joulz reactor over its glowing
 * blue pool. The floor lights up ahead of each arm, red for the low one and amber for the high one. Display only.
 */
import { AdditiveBlending, BoxGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, PointLight, RingGeometry, SphereGeometry, TorusGeometry } from "three";
import { ARM_ONE, ducking, JUMP, JUMP_EVENT, jumpStart, type JumpState } from "@/lib/live/games/party/jumpStart";
import { winnersOf } from "@/lib/live/games/party/kit";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, type PartyScene } from "../stage";

const TAU = Math.PI * 2;
/** How far out they stand, for this many. */
const ringOf = (n: number): number => 4.7 + Math.max(0, n - 4) * 0.36;

export const scene: PartyScene<JumpState> = {
  frameCast: true,
  light: "night",
  air: { colour: PAINT.reactorDark, near: 30, far: 76 },
  make(kit) {
    const { scene: world, lite } = kit;
    const stand = ringOf(kit.n);
    const R = stand + 2.1;
    const BIG = kit.n > 10 ? 1.46 : 1.68;

    const pool = new Mesh(new CircleGeometry(70, 64).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, map: painted(512, 512, (c) => {
      const g = c.createRadialGradient(256, 256, 10, 256, 256, 256);
      g.addColorStop(0, PAINT.reactorHot);
      g.addColorStop(0.16, PAINT.reactorBlue);
      g.addColorStop(0.42, PAINT.reactorDeep);
      g.addColorStop(1, PAINT.reactorDark);
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
    }) }));
    pool.position.y = -3.4;
    world.add(pool);
    const deep = new PointLight(PAINT.reactorBlue, 120, 60, 1.3);
    deep.position.set(0, 7, 2);
    world.add(deep);
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI / 2 + ((i - 7) / 15) * TAU * 0.72;
      const slab = box(4.6, 26, 2, matt(PAINT.reactorWall, { rough: 0.6 }), [Math.cos(a) * (R + 15), 6, Math.sin(a) * (R + 13)]);
      slab.rotation.y = -a + Math.PI / 2;
      slab.castShadow = false;
      world.add(slab);
    }

    // The floor: dark plates in rings, a lit edge.
    const plates = painted(1024, 1024, (c) => {
      const glow = c.createRadialGradient(512, 512, 94, 512, 512, 512);
      glow.addColorStop(0, PAINT.reactorEdge);
      glow.addColorStop(0.22, PAINT.reactorDeep);
      glow.addColorStop(0.66, PAINT.reactorFloor);
      glow.addColorStop(1, PAINT.reactorBlue);
      c.fillStyle = glow;
      c.fillRect(0, 0, 1024, 1024);
      c.translate(512, 512);
      c.save();
      c.fillStyle = PAINT.reactorHot;
      for (let i = 0; i < 96; i++) {
        c.rotate(TAU / 96);
        c.fillRect(-3, 470, 6, i % 4 ? 10 : 26);
      }
      c.restore();
      c.strokeStyle = PAINT.night;
      c.lineWidth = 5;
      for (const r of [190, 300, 400, 505]) {
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 48; i++) {
        c.beginPath();
        c.moveTo(Math.cos((i / 48) * TAU) * 190, Math.sin((i / 48) * TAU) * 190);
        c.lineTo(Math.cos((i / 48) * TAU) * 512, Math.sin((i / 48) * TAU) * 512);
        c.stroke();
      }
    });
    const floor = new Mesh(new CircleGeometry(R, 84).rotateX(-Math.PI / 2), matt(PAINT.white, { map: plates, rough: 0.35, metal: 0.55 }));
    floor.receiveShadow = true;
    const wall = new Mesh(new CylinderGeometry(R, R * 0.96, 3, 84, 1, true), matt(PAINT.reactorWall, { rough: 0.5, metal: 0.4 }));
    wall.position.y = -1.52;
    const rim = new Mesh(new TorusGeometry(R, 0.085, 8, 110).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: PAINT.reactorEdge, toneMapped: false }));
    world.add(floor, wall, rim);

    // The core: a low copper stack, glass, and light moving in it.
    const core = new Group();
    const copper = matt(PAINT.copper, { rough: 0.3, metal: 0.85 });
    core.add(new Mesh(new CylinderGeometry(1.95, 2.25, 0.5, 40), matt(PAINT.iron, { rough: 0.35, metal: 0.7 })));
    for (let i = 0; i < 4; i++) {
      const coil = new Mesh(new TorusGeometry(1.5, 0.14, 10, 44).rotateX(Math.PI / 2), copper);
      coil.position.y = 0.42 + i * 0.24;
      core.add(coil);
    }
    const drum = new Mesh(new CylinderGeometry(1.42, 1.5, 1.3, 40), matt(PAINT.iron, { rough: 0.3, metal: 0.75 }));
    drum.position.y = 0.72;
    const glass = new Mesh(new SphereGeometry(1.24, lite ? 20 : 36, lite ? 12 : 20, 0, TAU, 0, Math.PI / 2), lite ? matt(PAINT.reactorEdge, { rough: 0.2, glow: PAINT.reactorBlue, glowK: 0.6 }) : new MeshPhysicalMaterial({ color: PAINT.reactorEdge, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.36, envMapIntensity: 2 }));
    glass.position.y = 1.36;
    const heart = new Mesh(new IcosahedronGeometry(0.42, 2), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false }));
    heart.position.y = 1.8;
    const sparks = new InstancedMesh(new BoxGeometry(0.05, 0.05, 1), new MeshBasicMaterial({ color: PAINT.rim, toneMapped: false }), 7);
    sparks.position.y = 1.8;
    core.add(drum, glass, heart, sparks);
    core.traverse((o) => void (o.castShadow = o !== glass));
    world.add(core);
    const glow = new PointLight(PAINT.reactorEdge, 46, 24, 1.5);
    glow.position.y = 3.4;
    world.add(glow);

    // The arms: a bright bar from the core out past the players, each with the floor lit ahead of it.
    const reach = R - 0.35;
    const fan = (ink: string): Mesh => {
      const g = new RingGeometry(1.9, reach, 30, 1, 0, 1).rotateX(-Math.PI / 2);
      const m = new Mesh(g, new MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.6, depthWrite: false, side: DoubleSide, toneMapped: false, map: painted(64, 4, (c) => {
        const fade = c.createLinearGradient(0, 0, 64, 0);
        fade.addColorStop(0, PAINT.white);
        fade.addColorStop(1, "transparent");
        c.fillStyle = fade;
        c.fillRect(0, 0, 64, 4);
      }) }));
      // Its picture runs round it: full at the arm, nothing at the far end.
      const uv = g.getAttribute("uv");
      const at = g.getAttribute("position");
      for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.atan2(-at.getZ(i), at.getX(i)), 0.5);
      return m;
    };
    const arms = [0, 1, 2].map(() => {
      const g = new Group();
      const kinds = [PAINT.danger, PAINT.orange].map((ink, k) => {
        const arm = new Group();
        const high = k ? 2.55 * (BIG / 1.5) : 0.5;
        const bar = new Mesh(new BoxGeometry(reach - 2.1, 0.3, 0.3), new MeshBasicMaterial({ color: k ? PAINT.amberHot : PAINT.redHot, toneMapped: false }));
        bar.position.set((reach + 1.7) / 2, high, 0);
        const halo = new Mesh(new PlaneGeometry(reach - 1.9, 1.15), new MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.42, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, map: painted(4, 64, (c) => {
          const fade = c.createLinearGradient(0, 0, 0, 64);
          fade.addColorStop(0, "transparent");
          fade.addColorStop(0.5, PAINT.white);
          fade.addColorStop(1, "transparent");
          c.fillStyle = fade;
          c.fillRect(0, 0, 4, 64);
        }) }));
        halo.position.copy(bar.position);
        const iron = matt(PAINT.iron, { rough: 0.35, metal: 0.7 });
        arm.add(bar, halo, box(0.9, 0.62, 0.62, iron, [1.85, high, 0]), box(0.55, 0.56, 0.56, iron, [reach, high, 0]));
        if (k) arm.add(box(0.4, high, 0.4, iron, [1.7, high / 2, 0]));
        const ahead = fan(ink);
        ahead.position.y = 0.03;
        arm.add(ahead);
        g.add(arm);
        return { arm, ahead };
      });
      world.add(g);
      return { g, kinds, shown: 0 };
    });
    const pylons = [0.3, 0.7, 1.3, 1.7].map((a) => {
      const post = new Mesh(new CylinderGeometry(0.5, 0.5, 2.6, 20), matt(PAINT.iron, { metal: 0.6, rough: 0.4 }));
      const lamp = new Mesh(new CylinderGeometry(0.42, 0.42, 0.14, 20), new MeshBasicMaterial({ color: PAINT.rim, toneMapped: false }));
      post.position.set(Math.cos(a * Math.PI) * (R + 2), -1.6, Math.sin(a * Math.PI) * (R + 2));
      lamp.position.copy(post.position).setY(-0.24);
      world.add(post, lamp);
      return lamp;
    });
    void pylons;
    const jolts = new Map<number, number>();
    let winners: number[] = [];
    let zap = 0;

    return {
      on([kind, , seat], { n }) {
        const p = n.seats[seat];
        const a = p ? (p.spot / 65_536) * TAU : 0;
        const [x, z] = [Math.cos(a) * stand, Math.sin(a) * stand];
        if (kind === JUMP_EVENT.hit) {
          jolts.set(seat, kit.time);
          kit.star([x, 1.3, z], 1.9, kit.ink(seat));
          kit.burst([x, 0.8, z], { ink: PAINT.yellow, n: 20, speed: 6, up: 6, size: 0.11 });
          kit.shake(0.72);
        } else if (kind === JUMP_EVENT.back || kind === JUMP_EVENT.lamp) kit.burst([x, 0.3, z], { ink: kit.ink(seat), n: 18, speed: 3.5, up: 7 });
        else if (kind === JUMP_EVENT.arm || kind === JUMP_EVENT.turn) zap = 1;
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        winners = s.part === 2 ? winnersOf(jumpStart, n) : [];
        zap *= Math.exp(-kit.dt / 500);
        heart.scale.setScalar(1 + Math.sin(time / 90) * 0.06 + zap * 0.8);
        glow.intensity = 46 + Math.sin(time / 70) * 5 + zap * 190;
        many(sparks, Array.from({ length: 7 }, (_, i) => {
          const a = i * 0.9 + Math.floor(time / 90 + i) * 1.7;
          return { at: [Math.cos(a) * 0.55, Math.sin(i * 2.3 + Math.floor(time / 90)) * 0.25, Math.sin(a) * 0.55] as const, turn: -a + Math.PI / 2, size: [1, 1, 0.9] as const };
        }));
        let step = n.angle - s.angle;
        const TURN = 65_536 * ARM_ONE;
        if (Math.abs(step) > TURN / 2) step -= Math.sign(step) * TURN;
        const angle = (s.angle + step * k) / TURN;
        arms.forEach((arm, i) => {
          const kind = s.part === 2 ? 0 : s.arms[i]!;
          arm.shown = lerp(arm.shown, kind ? 1 : 0, 1 - Math.exp(-kit.dt / 160));
          arm.g.visible = arm.shown > 0.02;
          arm.g.scale.set(Math.max(0.05, arm.shown), 1, Math.max(0.05, arm.shown));
          arm.g.rotation.y = -(angle + i / 3) * TAU;
          arm.kinds.forEach((q, kk) => {
            if (kind) q.arm.visible = kk === kind - 1;
            q.ahead.scale.z = s.way > 0 ? -1 : 1;
            q.ahead.visible = !s.turning;
            (q.ahead.material as MeshBasicMaterial).opacity = s.turning ? 0 : 0.72 + 0.12 * Math.sin(time / 120);
          });
          // While they turn round, the arms blink.
          if (s.turning) arm.g.visible = Math.floor(time / 90) % 3 !== 0;
        });

        for (const { seat } of kit.players) {
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          if (!a || !p?.here) continue;
          const at = (p.spot / 65_536) * TAU;
          const won = s.part === 2 && winners.includes(seat);
          const one = won && winners.length === 1;
          const out = p.out > 0 && s.part !== 2;
          // Out of lamps they step back to the edge and hop for their way in again.
          const far = one ? 2.9 : s.part === 2 ? stand + 0.6 : stand + (out ? 1.15 : 0);
          const spin = one ? Math.PI / 2 : at;
          const t = p.air ? 1 - (p.air - (a.air ? k : 0)) / JUMP.airTicks : 0;
          const up = p.air ? Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 2.15 : 0;
          const hurt = p.stun > 0;
          const pose = s.part === 2 ? (won ? "proud" : "sad") : hurt ? "hit" : p.air ? "jump" : ducking(p) ? "duck" : p.due ? "brace" : "ready";
          const shake = hurt && p.stun > 30 ? Math.sin(time / 16) * 0.12 : 0;
          kit.who(seat, { x: Math.cos(spin) * far + shake, z: Math.sin(spin) * far, y: up + (hurt ? Math.sin((p.stun / JUMP.stunTicks) * Math.PI) * 0.7 : 0), ground: 0, pose, size: BIG * (out ? 0.86 : 1), face: Math.PI / 2 + (one || s.part === 2 ? 0 : Math.cos(at) * 0.5), lifted: up > 0.25 || hurt, lamps: [p.lamps, JUMP.lamps], faint: out });
        }
        void tick;
        if (s.part === 2) kit.camera({ at: [0, 1.4, 1.6], back: 11.5, down: 0.34, ease: 650 });
        else kit.camera({ at: [0, s.part === 0 ? 1.9 : 0.6, 1.35], back: R * 2.02 + 3.1, down: 0.56, ease: 1_000 });
      },
    };
  },
};
