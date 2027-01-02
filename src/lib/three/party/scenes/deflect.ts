/**
 * Deflect on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `deflect`): an open observatory, a lapis floor
 * with brass lines under a violet night. Everybody's shield and stretch of rim are their own colour. Display only.
 */
import { AdditiveBlending, CircleGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, PlaneGeometry, PointLight, RingGeometry, SphereGeometry, TorusGeometry } from "three";
import { DEFLECT, DEFLECT_EVENT, deflect, halfShield, rimOf, shieldAt, type DeflectState } from "@/lib/live/games/party/deflect";
import { winnersOf } from "@/lib/live/games/party/kit";
import { matt, PAINT, painted } from "../props";
import { lampFlight, lerp, many, metres, podium, type PartyScene } from "../stage";

const TAU = Math.PI * 2;
/** An arc of a band round the middle, standing up; turned by its own `rotation.y`. */
const band = (r: number, high: number, wide: number): CylinderGeometry => new CylinderGeometry(r, r, high, 26, 1, true, Math.PI / 2 - wide, wide * 2);

export const scene: PartyScene<DeflectState> = {
  light: "lamp",
  air: { colour: PAINT.dusk, near: 40, far: 120 },
  make(kit, first) {
    const { scene: world, lite } = kit;
    const R = metres(rimOf(kit.n));
    const BIG = kit.n > 10 ? 1.28 : 1.45;
    const out = R + 2.7;

    const lapis = painted(1024, 1024, (c) => {
      c.fillStyle = PAINT.lapis;
      c.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 260; i++) {
        c.globalAlpha = 0.1 + (i % 5) * 0.06;
        c.fillStyle = i % 3 ? PAINT.lapisDeep : PAINT.blue;
        c.beginPath();
        c.arc((i * 389) % 1024, (i * 677) % 1024, 12 + ((i * 29) % 60), 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      c.fillStyle = PAINT.brass;
      for (let i = 0; i < 60; i++) {
        c.beginPath();
        c.arc((i * 619) % 1024, (i * 263) % 1024, 2 + (i % 4), 0, TAU);
        c.fill();
      }
      c.translate(512, 512);
      c.strokeStyle = PAINT.brass;
      c.lineWidth = 3.4;
      for (const r of [150, 300, 420, 506]) {
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 24; i++) {
        c.beginPath();
        c.moveTo(Math.cos((i / 24) * TAU) * 62, Math.sin((i / 24) * TAU) * 62);
        c.lineTo(Math.cos((i / 24) * TAU) * 512, Math.sin((i / 24) * TAU) * 512);
        c.stroke();
      }
    });
    const floor = new Mesh(new CircleGeometry(R, 90).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: lapis, color: PAINT.white, roughness: 0.16, metalness: 0.3, envMapIntensity: 1.4 }));
    floor.receiveShadow = true;
    const wood = matt(PAINT.cherry, { rough: 0.4 });
    const deck = new Mesh(new RingGeometry(R, out, 90).rotateX(-Math.PI / 2), wood);
    deck.receiveShadow = true;
    const skirt = new Mesh(new CylinderGeometry(out, out * 0.96, 3.2, 90, 1, true), matt(PAINT.cherryDark, { rough: 0.6 }));
    skirt.position.y = -1.6;
    const trim = new Mesh(new TorusGeometry(out, 0.11, 8, 110).rotateX(Math.PI / 2), matt(PAINT.brass, { rough: 0.25, metal: 0.9 }));
    const ground = new Mesh(new CircleGeometry(70, 40).rotateX(-Math.PI / 2), matt(PAINT.cherryDark, { rough: 0.9 }));
    ground.position.y = -3.2;
    world.add(floor, deck, skirt, trim, ground);
    // The wall behind, open to the sky, with brass ribs.
    const wall = new Mesh(new CylinderGeometry(out + 8, out + 8, 5.4, 60, 1, true, Math.PI * 0.55, Math.PI * 0.9), new MeshStandardMaterial({ color: PAINT.cherry, roughness: 0.7, side: DoubleSide }));
    wall.position.y = -0.4;
    world.add(wall);
    world.add(many(new InstancedMesh(new CylinderGeometry(0.09, 0.09, 26, 8), matt(PAINT.brass, { metal: 0.8, rough: 0.3 }), 13), Array.from({ length: 13 }, (_, i) => {
      const a = -Math.PI / 2 + ((i - 6) / 13) * Math.PI * 1.05;
      return { at: [Math.cos(a) * (out + 7.7), 12, Math.sin(a) * (out + 7.7)] as const };
    })));
    const stars = new Mesh(new PlaneGeometry(220, 90), new MeshBasicMaterial({ fog: false, map: painted(1024, 420, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 420);
      g.addColorStop(0, PAINT.night);
      g.addColorStop(0.55, PAINT.dusk);
      g.addColorStop(1, PAINT.duskGlow);
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 420);
      c.fillStyle = PAINT.white;
      for (let i = 0; i < 190; i++) {
        c.globalAlpha = 0.3 + (i % 6) / 9;
        c.fillRect((i * 389) % 1024, (i * 151) % 330, 1 + (i % 3), 1 + (i % 3));
      }
      c.globalAlpha = 1;
    }) }));
    stars.position.set(0, 24, -52);
    world.add(stars);
    const hub = new Mesh(new SphereGeometry(0.42, 24, 16), matt(PAINT.brass, { rough: 0.2, metal: 0.9 }));
    const plinth = new Mesh(new CylinderGeometry(0.78, 0.92, 0.22, 36), matt(PAINT.brass, { rough: 0.3, metal: 0.85 }));
    hub.position.y = 0.45;
    plinth.position.y = 0.11;
    world.add(hub, plinth);

    // Each player's stretch of rim and shield, cut again whenever the rim is.
    let cut = -1;
    const own = new Map(kit.players.map((p) => {
      const shield = new Mesh(band(R, 1, 0.1), new MeshBasicMaterial({ color: p.ink, transparent: true, opacity: 0.62, side: DoubleSide, toneMapped: false }));
      const top = new Mesh(band(R, 0.1, 0.1), new MeshBasicMaterial({ color: p.ink, side: DoubleSide, toneMapped: false }));
      const rim = new Mesh(band(R, 0.3, 0.1), new MeshStandardMaterial({ color: p.ink, emissive: p.ink, emissiveIntensity: 0.35, side: DoubleSide }));
      const seal = new Mesh(band(R + 0.03, 0.95, 0.1), new MeshStandardMaterial({ color: PAINT.brass, metalness: 0.8, roughness: 0.35, side: DoubleSide }));
      // The middle of it, which sends a ball back burning.
      const heart = new Mesh(band(R, 1, 0.1), new MeshBasicMaterial({ color: PAINT.fireHot, transparent: true, opacity: 0.8, side: DoubleSide, toneMapped: false }));
      world.add(shield, top, rim, seal, heart);
      const one = { shield, top, rim, seal, heart, hit: 0, lit: 0, flung: -1e9 };
      return [p.seat, one] as const;
    }));
    const posts = new InstancedMesh(new CylinderGeometry(0.17, 0.2, 1.3, 16), matt(PAINT.brass, { rough: 0.25, metal: 0.9 }), 16);
    posts.castShadow = true;
    world.add(posts);
    const recut = (s: DeflectState): void => {
      cut = s.cuts;
      const arc = Math.PI / s.cuts;
      const half = (halfShield(s) / 65_536) * TAU;
      for (const g of own.values()) {
        const shapes = [band(R - 0.05, 1.05, half), band(R - 0.05, 0.1, half), band(R + 0.06, 0.3, arc * 0.96), band(R + 0.02, 0.9, arc * 0.96), band(R - 0.08, 1.05, (half * DEFLECT.sweet) / 100)];
        [g.shield, g.top, g.rim, g.seal, g.heart].forEach((m, i) => {
          m.geometry.dispose();
          m.geometry = shapes[i]!;
        });
      }
      many(posts, Array.from({ length: s.cuts }, (_, i) => {
        const a = TAU / 4 + (i / s.cuts) * TAU;
        return { at: [Math.cos(a) * (R + 0.15), 0.65, Math.sin(a) * (R + 0.15)] as const };
      }));
    };
    recut(first);

    const balls = Array.from({ length: 10 }, () => {
      const g = new Group();
      const core = new Mesh(new SphereGeometry(metres(DEFLECT.ball), 22, 16), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false }));
      const halo = new Mesh(new SphereGeometry(metres(DEFLECT.ball) * 1.55, 22, 16), new MeshBasicMaterial({ color: PAINT.rim, transparent: true, opacity: 0.35, blending: AdditiveBlending, depthWrite: false }));
      const tail = new Mesh(new CylinderGeometry(0.04, metres(DEFLECT.ball) * 0.95, 1, 14, 1, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), new MeshBasicMaterial({ color: PAINT.rim, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
      g.add(core, halo, tail);
      if (!lite) g.add(new PointLight(PAINT.rim, 9, 7));
      g.visible = false;
      world.add(g);
      return { g, core, halo, tail, spark: 0 };
    });
    const lamps = lampFlight(kit, BIG);

    return {
      on([kind, , seat, ex, ey, from]) {
        const [x, z] = [metres(ex), metres(ey)];
        if (kind === DEFLECT_EVENT.save) {
          own.get(seat)!.hit = 1;
          kit.burst([x, 0.6, z], { ink: kit.ink(seat), n: 10, speed: 5, up: 4, size: 0.11 });
        } else if (kind === DEFLECT_EVENT.burn) {
          Object.assign(own.get(seat)!, { hit: 1, lit: 1 });
          kit.burst([x, 0.6, z], { ink: PAINT.fire, n: 18, speed: 7, up: 6, size: 0.17 });
          kit.shake(0.22);
        } else if (kind === DEFLECT_EVENT.take) {
          const g = own.get(from);
          if (g) g.flung = kit.time;
          kit.burst([x, 0.8, z], { ink: PAINT.fire, n: 40, speed: 10, up: 11, size: 0.26, ms: 950 });
          kit.shake(1);
          lamps.give([x * 1.15, 1.4, z * 1.15], seat);
        } else if (kind === DEFLECT_EVENT.past) {
          kit.star([x * 1.12, 1.4, z * 1.12], 2, kit.ink(seat));
          kit.burst([x, 0.6, z], { ink: PAINT.white, n: 26, speed: 8, up: 7, size: 0.16 });
          kit.shake(0.65);
        } else if (kind === DEFLECT_EVENT.back) kit.burst([x, 1, z], { ink: kit.ink(seat), n: 24, speed: 4, up: 8 });
      },
      draw({ s, n, k }) {
        const time = kit.time;
        if (cut !== s.cuts) recut(s);
        hub.rotation.y = time / 800;
        balls.forEach((ball, i) => {
          const { g, core, halo, tail } = ball;
          const [a, b] = [s.balls[i], n.balls[i]];
          g.visible = !!a && !!b && !a.wait && !b.wait;
          if (!a || !b) return;
          const near = Math.hypot(b.x - a.x, b.y - a.y) < 65_536 * 1.5;
          g.position.set(metres(lerp(near ? a.x : b.x, b.x, k)), 0.5, metres(lerp(near ? a.y : b.y, b.y, k)));
          g.rotation.y = -(a.turn / 65_536) * TAU;
          const hot = b.hot > 0;
          core.material.color.set(hot ? PAINT.fireHot : PAINT.white);
          halo.material.color.set(hot ? PAINT.fire : PAINT.rim);
          tail.material.color.set(hot ? PAINT.fireDeep : PAINT.rim);
          // Light added to blue is pink: fire is laid over it.
          halo.material.blending = tail.material.blending = hot ? NormalBlending : AdditiveBlending;
          halo.material.opacity = hot ? 0.55 : 0.35;
          tail.material.opacity = hot ? 0.85 : 0.4;
          tail.scale.set((1.2 + metres(a.fast) * 15) * (hot ? 1.7 : 1), hot ? 1.5 : 1, hot ? 1.5 : 1);
          halo.scale.setScalar((hot ? 1.4 : 1) + Math.sin(time / (hot ? 30 : 70) + i) * (hot ? 0.16 : 0.07));
          if (hot && g.visible && !lite && time - ball.spark > 70) {
            ball.spark = time;
            kit.burst([g.position.x, 0.5, g.position.z], { ink: PAINT.fire, n: 3, speed: 1.6, up: 3.5, size: 0.13, ms: 420 });
          }
        });
        const winners = s.part === 2 ? winnersOf(deflect, n) : [];
        for (const { seat } of kit.players) {
          const g = own.get(seat)!;
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          for (const m of [g.shield, g.top, g.rim, g.seal, g.heart]) m.visible = false;
          if (!a || !p?.here) continue;
          const spot = (p.spot / 65_536) * TAU;
          const [from, to] = [shieldAt(s, a), shieldAt(n, p)];
          const turned = (((to - from + 98_304) % 65_536) - 32_768) * k + from;
          const at = (turned / 65_536) * TAU;
          g.hit *= Math.exp(-kit.dt / 130);
          g.lit *= Math.exp(-kit.dt / 260);
          for (const m of [g.shield, g.top, g.heart]) {
            m.visible = true;
            m.rotation.y = -at;
          }
          g.shield.position.y = g.heart.position.y = 0.53;
          g.heart.material.opacity = (p.out ? 0.3 : 0.5) + g.lit * 0.5;
          g.top.position.y = 1.08;
          g.shield.material.opacity = (p.out ? 0.25 : 0.55) + g.hit * 0.4;
          g.rim.visible = !p.out;
          g.seal.visible = p.out > 0;
          g.rim.rotation.y = g.seal.rotation.y = -spot;
          g.rim.position.y = 0.15;
          g.seal.position.y = 0.45;
          if (podium(kit, winners, seat, s.at + k, [0, 0.24, 0], BIG * 1.1)) continue;
          // They stand behind the shield and go where it goes.
          const stand = R + 1.45;
          const swung = Math.abs(p.at - a.at) > 12;
          // Beaten by a burning ball: off their feet and back again.
          const t = (time - g.flung) / 950;
          const up = t < 1 && s.part === 1 ? Math.sin(t * Math.PI) : 0;
          const hurt = p.safe > DEFLECT.safeTicks - 26 && p.lamps < DEFLECT.lamps && s.part === 1;
          const pose = s.part === 2 ? "sad" : up > 0 ? "fall" : hurt ? "hit" : g.hit > 0.35 ? "shove" : swung ? "run" : lamps.won(seat) ? "cheer" : p.out ? "brace" : "ready";
          kit.who(seat, { x: Math.cos(at) * (stand + up * 1.5), z: Math.sin(at) * (stand + up * 1.5), y: up * 3.2, ground: 0, lifted: up > 0.1, pose, size: BIG, face: s.part === 2 ? Math.PI / 2 : at + Math.PI, lamps: [p.lamps, DEFLECT.lamps], faint: p.out > 0 });
        }
        lamps.draw((seat) => {
          const p = s.part === 1 ? n.seats[seat] : null;
          if (!p?.here) return null;
          const at = (shieldAt(n, p) / 65_536) * TAU;
          return [Math.cos(at) * (R + 1.45), 1.5, Math.sin(at) * (R + 1.45)];
        });
        if (winners.length) kit.camera({ at: [0, 1.8, 0], back: 12.5, down: 0.34, ease: 560 });
        else kit.camera({ at: [0, 0.5, 1.45], back: out * 2.06 + 4, down: 0.62, ease: 900 });
      },
    };
  },
};
