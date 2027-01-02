/**
 * Bluff on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `bluff`): a card room, late, with the city outside. An
 * oval table of emerald cloth in red-brown wood, a leather cup each on a plate in their colour, their chips beside it, and the bid
 * in the middle, a big number and a big die. No die is drawn under a cup: this screen is not told. Display only.
 */
import { CanvasTexture, CylinderGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SpotLight, SRGBColorSpace, TorusGeometry, CircleGeometry, DirectionalLight } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BLUFF, BLUFF_EVENT, bluff, counts, holds, SAID_AT, tallied, turnOfTable, type BluffState } from "@/lib/live/games/party/bluff";
import { winnersOf } from "@/lib/live/games/party/kit";
import type { PartyPoseName } from "@/lib/party/cast";
import type { PartyMark } from "@/lib/party/look";
import { box, matt, PAINT, painted } from "../props";
import { many, podium, type PartyScene } from "../stage";
import type { Vec3 } from "../../projection";

const TOP = 1.02;
const SIDES: Record<PartyMark, number> = { ring: 28, diamond: 4, triangle: 3 };
const PIPS: Record<number, readonly (readonly [number, number])[]> = { 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const STACK = 8;
type Places = Parameters<typeof many>[1][number][];

/** One number on every side of a die, as signed: it reads the same from the sofa however it lies. */
const faceOf = (n: number): CanvasTexture =>
  painted(128, 128, (c) => {
    c.fillStyle = PAINT.ivory;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = PAINT.pip;
    if (n === 1) {
      c.fillStyle = PAINT.boltInk;
      c.beginPath();
      for (const [x, y] of [[74, 18], [36, 70], [60, 70], [50, 112], [94, 52], [68, 52]] as const) c.lineTo(x, y);
      c.fill();
    } else
      for (const [x, y] of PIPS[n]!) {
        c.beginPath();
        c.arc(64 + x * 32, 64 + y * 32, 13, 0, 7);
        c.fill();
      }
  }) as CanvasTexture;

export const scene: PartyScene<BluffState> = {
  frameCast: true,
  light: "lamp",
  air: { colour: PAINT.cardDark, near: 40, far: 90 },
  make(kit) {
    const { scene: world, lite, players } = kit;
    const n = players.length;
    const big = Math.min(1, Math.max(0, (n - 4) / 12));
    const [RX, RZ] = [6.1 + big * 3.7, 3.7 + big * 2.7];
    const size = 1.86 - big * 0.13;
    const wood = matt(PAINT.cardWood, { rough: 0.32, metal: 0.1 });
    const gold = matt(PAINT.gold, { rough: 0.25, metal: 0.85, glow: PAINT.orange, glowK: 0.14 });

    // The room.
    const back = -RZ - 6.5;
    const floor = new Mesh(new PlaneGeometry(90, 60).rotateX(-Math.PI / 2), matt(PAINT.cardFloor, { rough: 0.75 }));
    floor.receiveShadow = true;
    world.add(floor);
    const panel = painted(512, 128, (c) => {
      c.fillStyle = PAINT.cardWood;
      c.fillRect(0, 0, 512, 128);
      for (let i = 0; i < 130; i++) {
        c.globalAlpha = 0.14;
        c.fillStyle = i % 2 ? PAINT.woodDark : PAINT.wagonRust;
        c.beginPath();
        c.ellipse((i * 97) % 512, (i * 61) % 128, 20 + (i % 50), 8 + (i % 12), 0, 0, 7);
        c.fill();
      }
    }, [3, 1]);
    const night = painted(1024, 256, (c) => {
      const sky = c.createLinearGradient(0, 0, 0, 256);
      sky.addColorStop(0, PAINT.cardNight);
      sky.addColorStop(1, PAINT.cardDusk);
      c.fillStyle = sky;
      c.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 130; i++) {
        c.globalAlpha = 0.65 + (i % 4) * 0.1;
        c.fillStyle = [PAINT.fireHot, PAINT.brassSky, PAINT.lampCool, PAINT.sunGold][i % 4]!;
        c.beginPath();
        c.arc((i * 211.7) % 1024, 30 + ((i * 83.3) % 220), 2.5 + (i % 4) * 1.3, 0, 7);
        c.fill();
      }
    }, [2.2, 1]);
    const wide = 52;
    const lower = new Mesh(new PlaneGeometry(wide, 3.3), new MeshStandardMaterial({ map: panel, color: PAINT.steel, roughness: 0.8 }));
    lower.position.set(0, 1.65, back);
    const upper = new Mesh(new PlaneGeometry(wide, 12), matt(PAINT.cardWall, { rough: 0.9 }));
    upper.position.set(0, 9.2, back - 0.05);
    const view = new Mesh(new PlaneGeometry(wide, 6), new MeshBasicMaterial({ map: night, toneMapped: false }));
    view.position.set(0, 8.3, back);
    world.add(lower, upper, view, box(wide, 0.16, 0.25, gold, [0, 3.4, back + 0.1]), box(wide, 0.3, 0.3, wood, [0, 5.2, back + 0.1]), box(wide, 0.3, 0.3, wood, [0, 11.3, back + 0.1]));
    for (let i = -5; i <= 5; i++) world.add(box(0.5, 6, 0.3, wood, [i * 4.4, 8.3, back + 0.1]));
    const shade = new InstancedMesh(new CylinderGeometry(0.36, 0.56, 1, 18), new MeshBasicMaterial({ color: PAINT.fireHot, toneMapped: false }), 10);
    world.add(many(shade, Array.from({ length: 10 }, (_, i) => ({ at: [(i - 4.5) * 4.4, 5, back + 0.7] as const }))));
    if (!lite) for (const x of [-11, 0, 11]) {
      const glow = new PointLight(PAINT.lampWarm, 60, 16, 1.8);
      glow.position.set(x, 4.8, back + 2);
      world.add(glow);
    }

    // A soft light from the sofa's side, so nobody is a dark shape against the room.
    const front = new DirectionalLight(PAINT.cream, 1.5);
    front.position.set(0, 9, 16);
    world.add(front, front.target);

    // The table.
    const oval = (top: number, r: number, h: number, m: MeshStandardMaterial, under = 0.9): Mesh => {
      const mesh = new Mesh(new CylinderGeometry(r, r * under, h, 72), m);
      mesh.scale.z = (RZ + (r - RX)) / r;
      mesh.position.y = top - h / 2;
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    };
    const cloth = painted(512, 512, (c) => {
      const felt = c.createRadialGradient(236, 212, 32, 256, 256, 260);
      felt.addColorStop(0, PAINT.clothLight);
      felt.addColorStop(0.7, PAINT.cloth);
      felt.addColorStop(1, PAINT.clothDeep);
      c.fillStyle = felt;
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = PAINT.sunGold;
      c.globalAlpha = 0.66;
      for (const r of [222, 229]) {
        c.beginPath();
        c.arc(256, 256, r, 0, Math.PI * 2);
        c.stroke();
      }
      for (let i = 0; i < 240; i++) {
        c.globalAlpha = 0.07;
        c.fillStyle = i % 2 ? PAINT.clothDeep : PAINT.clothLight;
        c.beginPath();
        c.ellipse((i * 197) % 512, (i * 131) % 512, 16 + (i % 44), 10 + (i % 26), i, 0, 7);
        c.fill();
      }
    });
    world.add(oval(TOP - 0.02, RX + 0.42, 0.42, wood), oval(TOP + 0.01, RX + 0.08, 0.1, gold, 1), oval(TOP + 0.02, RX, 0.1, new MeshStandardMaterial({ map: cloth, roughness: 0.95 }), 1), oval(0.7, RX * 0.45, 0.7, matt(PAINT.woodDark), 0.7));

    // Where everybody stands: round the back of it, as far apart as each other.
    const reach = n <= 3 ? -0.5 : 0.02 + big * 0.4;
    const ring = (a: number, r: number): [number, number] => [Math.cos(a) * (RX + r), Math.sin(a) * (RZ + r)];
    const spots: number[] = [];
    {
      const [from, to] = [-Math.PI - reach, reach];
      const steps = 400;
      const long = [0];
      for (let i = 1; i <= steps; i++) {
        const [p, q] = [ring(from + ((to - from) * (i - 1)) / steps, 1), ring(from + ((to - from) * i) / steps, 1)];
        long.push(long[i - 1]! + Math.hypot(q[0] - p[0], q[1] - p[1]));
      }
      for (let i = 0, k = 0; i < n; i++) {
        const want = (long[steps]! * i) / Math.max(1, n - 1);
        while (k < steps && long[k]! < want) k++;
        spots.push(from + ((to - from) * k) / steps);
      }
    }
    const cupR = 0.47 - big * 0.08;
    const places = players.map((p, i) => {
      const a = spots[i]!;
      const [x, z] = ring(a, 0.95);
      const [cx, cz] = ring(a, -0.78 - cupR * 0.4);
      // Along the edge, to the right as the sofa sees it, and in toward the middle.
      const [tx, tz] = [-Math.sin(a) * RX, Math.cos(a) * RZ];
      const t = Math.hypot(tx, tz);
      const inward = Math.hypot(cx, cz);
      return { p, seat: p.seat, x, z, cup: [cx, TOP, cz] as Vec3, along: [tx / t, tz / t] as const, inward: [-cx / inward, -cz / inward] as const };
    });
    const at = new Map(places.map((q) => [q.seat, q]));
    const cups = places.map(({ p, cup }) => {
      const plate = new Mesh(new CylinderGeometry(cupR * 1.55, cupR * 1.55, 0.05, SIDES[p.mark]), new MeshBasicMaterial({ color: p.ink, toneMapped: false }));
      plate.position.set(cup[0], TOP + 0.03, cup[2]);
      const inner = new Mesh(new CylinderGeometry(cupR * 1.3, cupR * 1.3, 0.06, SIDES[p.mark]), matt(PAINT.clothDeep, { rough: 0.95 }));
      inner.position.set(cup[0], TOP + 0.035, cup[2]);
      if (p.mark === "triangle") plate.rotation.y = inner.rotation.y = Math.PI;
      const body = new Group();
      const leather = matt(PAINT.cup, { rough: 0.5, metal: 0.05 });
      const shell = new Mesh(new CylinderGeometry(cupR * 0.86, cupR * 1.06, cupR * 2.15, 26), leather);
      shell.position.y = cupR * 1.1;
      shell.castShadow = !lite;
      const band = new Mesh(new TorusGeometry(cupR * 1, cupR * 0.11, 10, 30).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: p.ink, toneMapped: false }));
      band.position.y = cupR * 1.3;
      const foot = new Mesh(new TorusGeometry(cupR * 1.07, cupR * 0.06, 8, 30).rotateX(Math.PI / 2), gold);
      foot.position.y = 0.07;
      body.add(shell, band, foot);
      world.add(plate, inner, body);
      return body;
    });

    const chipR = cupR * 0.56;
    const chipH = cupR * 0.27;
    const chipGeo = new CylinderGeometry(chipR, chipR, chipH * 0.9, 20);
    const chipMesh = new InstancedMesh(chipGeo, matt(PAINT.white, { rough: 0.45 }), n * 64);
    const sideMesh = new InstancedMesh(new CylinderGeometry(cupR * 0.62, cupR * 0.62, 0.12, 24), matt(PAINT.white, { rough: 0.45, glow: PAINT.ivory, glowK: 0.05 }), n);
    chipMesh.castShadow = !lite;
    world.add(chipMesh, sideMesh);
    chipMesh.frustumCulled = sideMesh.frustumCulled = false;

    const faces = [1, 2, 3, 4, 5, 6].map(faceOf);
    const dieGeo = new RoundedBoxGeometry(1, 1, 1, lite ? 2 : 4, 0.13);
    const dice = faces.map((map) => {
      const mesh = new InstancedMesh(dieGeo, new MeshStandardMaterial({ map, roughness: 0.35 }), 20);
      mesh.castShadow = !lite;
      mesh.frustumCulled = false;
      mesh.count = 0;
      world.add(mesh);
      return mesh;
    });

    // The bid, in the middle: a black plate edged with gold, whose front edge runs out with the time.
    const mid = new Group();
    const k = 1 + big * 0.28;
    mid.scale.setScalar(k);
    const bed: Vec3 = [0, TOP, 1.05 + big * 0.2];
    mid.position.set(...bed);
    mid.add(box(4.5, 0.14, 2, gold, [0, 0.07, 0]), box(4.36, 0.16, 1.86, matt(PAINT.cardPlate, { rough: 0.4, metal: 0.3 }), [0, 0.08, 0]));
    const edge = new Mesh(new PlaneGeometry(4.5, 0.15), new MeshBasicMaterial({ color: PAINT.fireHot, toneMapped: false }));
    edge.position.set(0, 0.08, 1.02);
    mid.add(edge);
    const page = document.createElement("canvas");
    Object.assign(page, { width: 320, height: 256 });
    const print = new CanvasTexture(page);
    print.colorSpace = SRGBColorSpace;
    let printed = "";
    const write = (text: string, ink: string): void => {
      if (printed === text + ink) return;
      printed = text + ink;
      const c = page.getContext("2d")!;
      c.clearRect(0, 0, 320, 256);
      c.font = "900 230px Archivo, system-ui, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = ink;
      c.shadowColor = PAINT.lampWarm;
      c.shadowBlur = 16;
      c.fillText(text, 160, 138);
      print.needsUpdate = true;
    };
    const number = new Mesh(new PlaneGeometry(2.1, 1.68), new MeshBasicMaterial({ map: print, transparent: true, toneMapped: false, depthWrite: false }));
    number.position.set(-0.98, 0.98, 0.1);
    number.renderOrder = 3;
    const bidDie = faces.map((map) => {
      const mesh = new Mesh(dieGeo, new MeshStandardMaterial({ map, roughness: 0.32, emissive: PAINT.ivory, emissiveMap: map, emissiveIntensity: 0.12 }));
      mesh.position.set(1.05, 0.84, 0);
      mesh.scale.setScalar(1.3);
      mesh.rotation.y = -0.07;
      mesh.castShadow = !lite;
      mid.add(mesh);
      return mesh;
    });
    mid.add(number);
    world.add(mid);

    // A light on whoever has to answer.
    const beam = new SpotLight(PAINT.fireHot, 0, 22, 0.24, 0.5, 1.1);
    const pool = new Mesh(new CircleGeometry(1.7, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.fireHot, transparent: true, opacity: 0, depthWrite: false }));
    world.add(beam, beam.target, pool);
    let bidAt = -1e9;
    const flung = new Map<number, number>();

    return {
      on([kind, , seat, , , v], { n: s }) {
        const q = at.get(seat);
        if (kind === BLUFF_EVENT.bid) bidAt = kit.time;
        if (kind === BLUFF_EVENT.lie) {
          kit.shake(0.65);
          if (q) kit.star([q.x, 2.6 * size, q.z + 0.4], 1.1, kit.ink(seat));
        }
        if (kind === BLUFF_EVENT.deal) kit.shake(0.2);
        if ((kind === BLUFF_EVENT.win || kind === BLUFF_EVENT.chip) && q) {
          flung.set(seat, kit.time);
          kit.burst([q.cup[0], TOP + 1, q.cup[2]], { ink: kind === BLUFF_EVENT.win ? kit.ink(seat) : PAINT.cream, n: kind === BLUFF_EVENT.win ? 26 : 6, speed: 3.5, up: 6, size: 0.13 });
        }
        if (kind === BLUFF_EVENT.win && s.bid && !holds(s)) kit.shake(0.3);
        void v;
      },
      draw({ s, n: next, k: part }) {
        const time = kit.time;
        const t = s.at + part;
        const over = s.part === 5;
        const winners = over ? winnersOf(bluff, next) : [];
        const said = s.part === 4 && t >= SAID_AT;
        const right = s.bid && s.part === 4 ? (holds(s) ? s.bidder : s.caller) : -1;
        const wrong = right < 0 ? -1 : right === s.bidder ? s.caller : s.bidder;

        // The cups: down with a bang, shaken, and off.
        const off = s.part === 4 ? Math.min(1, t / (BLUFF.liftTicks - 8)) : over || s.part === 0 ? 1 : 0;
        cups.forEach((cup, i) => {
          const q = places[i]!;
          const there = !!next.seats[q.seat]?.cup || s.part === 0;
          const down = s.part === 1 ? Math.min(1, t / 16) : 1;
          cup.visible = there && off < 1 && s.part > 0;
          const shake = s.part === 1 && t > 16 && t < 50 ? Math.sin(t * 1.5 + i) * 0.1 : 0;
          cup.position.set(q.cup[0] + shake * q.along[0], TOP + 0.06 + (1 - down) * 3 + off * off * 3.4 + Math.abs(shake) * 0.7, q.cup[2] + shake * q.along[1]);
          cup.rotation.set(-off * 0.9, 0, shake * 0.8);
          cup.scale.setScalar(1 - Math.max(0, off - 0.6) * 2.2);
        });

        // The dice, once everybody may see them. Those that count light up one after another.
        const lots: Places[] = [[], [], [], [], [], []];
        if (s.part === 4) {
          const lit = tallied(s);
          let seen = 0;
          for (const q of places) {
            const own = s.shown[q.seat] ?? [];
            const each = own.length === 1 ? cupR * 1.5 : own.length === 2 ? cupR * 1.15 : cupR * 0.98;
            own.forEach((die, j) => {
              const does = counts(die, s.bid![1]);
              const on = does && ++seen <= lit;
              const across = own.length === 1 ? 0 : (j % 2) - 0.5;
              const deep = own.length > 2 ? Math.floor(j / 2) - 0.5 : 0;
              const shift = own.length === 3 && j === 2 ? 0 : across;
              const hop = on && seen === lit && !said ? 0.24 : 0;
              lots[die - 1]!.push({ at: [q.cup[0] + shift * each * 1.1, TOP + 0.06 + each / 2 + hop, q.cup[2] + deep * each * 1.1], turn: 0.1 * ((j % 3) - 1), size: each * (on ? 1.1 : 0.98), ink: on ? PAINT.diceLit : does || t < BLUFF.liftTicks ? PAINT.white : PAINT.diceDim });
            });
          }
        }
        dice.forEach((mesh, i) => {
          many(mesh, lots[i]!);
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        });

        // Chips: a stack beside each cup, and the next one in front of it.
        const chips: Places = [];
        const backed: Places = [];
        for (const q of places) {
          const p = next.seats[q.seat];
          if (!p) continue;
          const fresh = kit.time - (flung.get(q.seat) ?? -1e9);
          for (let c = 0; c < Math.min(64, p.chips); c++) {
            const pile = Math.floor(c / STACK);
            const side = cupR * 1.06 + chipR * 1.25;
            const drop = c >= p.chips - p.won && fresh < 420 ? (1 - fresh / 420) * 2.4 : 0;
            chips.push({ at: [q.cup[0] + q.along[0] * side + q.inward[0] * pile * chipR * 2.1, TOP + 0.05 + ((c % STACK) + 0.5) * chipH + drop, q.cup[2] + q.along[1] * side + q.inward[1] * pile * chipR * 2.1], ink: c % 2 ? kit.ink(q.seat) : PAINT.ivory });
          }
          // Put down blind: which side it is shows with the dice.
          if (p.side && (s.part === 3 || s.part === 4)) backed.push({ at: [q.cup[0] + q.inward[0] * cupR * 2.5, TOP + 0.09, q.cup[2] + q.inward[1] * cupR * 2.5], ink: s.part === 3 ? PAINT.cardPlate : p.side === 1 ? PAINT.ivory : PAINT.red });
        }
        many(chipMesh, chips);
        many(sideMesh, backed);
        for (const mesh of [chipMesh, sideMesh]) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

        // The bid.
        mid.visible = !over;
        if (s.bid && s.part > 1) write(String(s.bid[0]), PAINT.fireHot);
        else write(s.part === 0 ? "" : "?", PAINT.brass);
        const pop = Math.max(0, 1 - (time - bidAt) / 260);
        number.visible = s.part > 0;
        number.scale.setScalar(1 + pop * 0.5);
        number.rotation.x = -0.2 - big * 0.26;
        bidDie.forEach((mesh, i) => {
          mesh.visible = !!s.bid && s.part > 1 && s.bid[1] === i + 1;
          mesh.position.y = 0.84 + pop * 0.9;
          mesh.rotation.y = -0.07 + pop * 2.4;
        });
        const left = s.part === 2 ? 1 - (s.tick + part - s.since) / turnOfTable(s) : s.part === 3 ? 1 - t / BLUFF.pauseTicks : 1;
        edge.scale.x = Math.max(0.001, left);
        edge.material.color.set(left < 0.3 && s.part === 2 ? PAINT.danger : PAINT.fireHot);

        const spot = s.part === 2 || (s.part === 1 && t > 34) ? at.get(s.spot) : s.part === 3 ? at.get(s.caller) : said ? at.get(right) : undefined;
        pool.visible = !!spot;
        beam.intensity = spot ? 260 : 0;
        if (spot) {
          beam.position.set(spot.x * 0.85, 11, spot.z + 4);
          beam.target.position.set(spot.x, 1, spot.z);
          pool.position.set(spot.x, 0.05, spot.z);
          pool.material.opacity = 0.4;
        }
        for (const q of places) {
          const p = next.seats[q.seat];
          if (!p?.here) continue;
          // Whoever wins comes round to the middle of the back, behind the chips.
          if (podium(kit, winners, q.seat, t, [0, 0, -RZ - 1.5], 1.45, { face: Math.PI / 2 })) continue;
          if (over && Math.abs(q.x) < 2.1 * winners.length + 0.4 && q.z < 0) continue;
          const mine = q === spot;
          let pose: PartyPoseName = "stand";
          if (over) pose = "sad";
          else if (said) pose = q.seat === right ? "cheer" : q.seat === wrong ? "flail" : p.won ? "cheer" : "stand";
          else if (s.part === 3) pose = q.seat === s.caller ? "aim" : q.seat === s.bidder ? "hit" : "stand";
          else if (s.part === 4) pose = "stand";
          else if (mine) pose = "aim";
          else if (s.part === 1 && t > 16 && t < 50) pose = "brace";
          const look = s.part === 3 && q.seat === s.caller ? at.get(s.bidder) : undefined;
          const hop = said && p.won ? Math.abs(Math.sin(time / 130)) * 0.3 : 0;
          kit.who(q.seat, { x: q.x, z: q.z, y: hop, ground: 0, pose, size: size * (mine ? 1.1 : 1), lifted: hop > 0.02, face: look ? Math.atan2(look.z - q.z, look.x - q.x) : Math.atan2(2.5 - q.z, -q.x * 0.7) });
        }
        if (winners.length) kit.camera({ at: [0, 1.9, -RZ - 1.5], back: 10.5, down: 0.16, ease: 620 });
        else {
          const close = s.part === 3 || said ? 0.92 : 1;
          kit.camera({ at: [0, 2.2 + big * 0.5, -0.9 + big * 0.1], back: (19 + big * 8.6) * close, down: 0.33 + big * 0.22, ease: 800 });
        }
      },
    };
  },
};
