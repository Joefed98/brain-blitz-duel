/**
 * Blast Maze on the TV (signed: docs/design/mockups-dec-2026/party-games, tv-round, `maze`): a desert court of gold and clay
 * stone, glazed teal blocks, wooden crates and glass ones. A bomb wears its owner's colour over a red square, and the squares it
 * will reach redden before it goes. Display only.
 */
import { AdditiveBlending, BoxGeometry, ConeGeometry, EdgesGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, TorusGeometry } from "three";
import { blastMaze, MAZE, MAZE_EVENT, mazeSize, onWall, SQUARE, THING, type MazeState } from "@/lib/live/games/party/blastMaze";
import { winnersOf } from "@/lib/live/games/party/kit";
import { box, matt, PAINT, painted } from "../props";
import { lerp, many, metres, podium, type PartyScene } from "../stage";

type Spots = Parameters<typeof many>[1][number][];
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
const FACE = [0, 0, Math.PI / 2, Math.PI, -Math.PI / 2] as const;
const CELL = metres(MAZE.cell);
const LOW = 0.35;

export const scene: PartyScene<MazeState> = {
  frameCast: true,
  light: "sunset",
  air: { colour: PAINT.clayDark, near: 50, far: 130 },
  make(kit, first) {
    const { scene: world, lite } = kit;
    const [cols, rows] = mazeSize(kit.n);
    const [hx, hz] = [(cols - 1) * (CELL / 2), (rows - 1) * (CELL / 2)];
    const all = cols * rows;
    const BIG = kit.n > 10 ? 1.42 : 1.53;
    const place = (i: number, y = 0): readonly [number, number, number] => [(i % cols) * CELL - hx, y, Math.floor(i / cols) * CELL - hz];
    const put = (x: number, y: number): [number, number] => [metres(x) - hx, metres(y) - hz];

    const tile = painted(256, 256, (c) => {
      const fired = c.createLinearGradient(0, 0, 192, 256);
      fired.addColorStop(0, PAINT.clayLine);
      fired.addColorStop(0.12, PAINT.clay);
      fired.addColorStop(0.8, PAINT.canvasLight);
      fired.addColorStop(1, PAINT.clay);
      c.fillStyle = fired;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 300; i++) {
        c.globalAlpha = 0.09;
        c.fillStyle = i % 2 ? PAINT.clayLine : PAINT.cream;
        c.fillRect((i * 97) % 256, (i * 61) % 256, 3 + (i % 9), 2 + (i % 4));
      }
      c.globalAlpha = 0.85;
      c.strokeStyle = PAINT.clayLine;
      c.lineWidth = 7;
      c.strokeRect(0, 0, 256, 256);
    }, [cols, rows]);
    const floor = new Mesh(new PlaneGeometry(cols * CELL, rows * CELL).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: tile, roughness: 0.75 }));
    floor.receiveShadow = true;
    world.add(floor);
    // The wall round it: whoever is out walks along the top.
    const clay = matt(PAINT.clayWall, { rough: 0.9 });
    const [ox, oz] = [hx + CELL, hz + CELL];
    // The near side is low, so that it hides nobody.
    world.add(box(ox * 2 + CELL, 1.3, CELL, clay, [0, 0.65, -oz]), box(ox * 2 + CELL, LOW, CELL, clay, [0, LOW / 2, oz]));
    for (const x of [-ox, ox]) world.add(box(CELL, 1.3, oz * 2 - CELL, clay, [x, 0.65, 0]));
    const ground = new Mesh(new PlaneGeometry(260, 200).rotateX(-Math.PI / 2), matt(PAINT.clayDark, { rough: 1 }));
    ground.position.y = -0.1;
    world.add(ground);

    const inst = (g: ConstructorParameters<typeof InstancedMesh>[0], m: ConstructorParameters<typeof InstancedMesh>[1], n: number, shadow = false): InstancedMesh => {
      const mesh = new InstancedMesh(g, m, n);
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = shadow;
      world.add(mesh);
      return mesh;
    };
    const glaze = new MeshStandardMaterial({ color: PAINT.glaze, roughness: 0.16, metalness: 0.2 });
    const blocks = inst(new BoxGeometry(1.78, 1.15, 1.78), glaze, all, true);
    const tops = inst(new BoxGeometry(1.3, 0.12, 1.3), new MeshStandardMaterial({ color: PAINT.glazeTop, roughness: 0.14, metalness: 0.2 }), all, true);
    const pushed = inst(new BoxGeometry(1.98, 1.3, 1.98), clay, all, true);
    const planks = painted(128, 128, (c) => {
      c.fillStyle = PAINT.wood;
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = PAINT.woodDark;
      for (const y of [30, 62, 94]) c.fillRect(0, y, 128, 3);
      c.strokeStyle = PAINT.woodDark;
      c.lineWidth = 19;
      c.beginPath();
      c.moveTo(12, 116);
      c.lineTo(116, 12);
      c.stroke();
      c.strokeStyle = PAINT.wood;
      c.lineWidth = 11;
      c.stroke();
      c.fillStyle = PAINT.steel;
      for (const x of [17, 111]) for (const y of [17, 111]) {
        c.beginPath();
        c.arc(x, y, 5, 0, Math.PI * 2);
        c.fill();
      }
      c.lineWidth = 20;
      c.strokeStyle = PAINT.woodDark;
      c.strokeRect(0, 0, 128, 128);
    });
    const crates = inst(new BoxGeometry(1.56, 1.35, 1.56), new MeshStandardMaterial({ map: planks, roughness: 0.75 }), all, true);
    const glassBox = new BoxGeometry(1.5, 1.35, 1.5);
    const glass = inst(glassBox, new MeshPhysicalMaterial({ color: PAINT.rim, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, depthWrite: false }), all);
    const edges = Array.from({ length: first.squares.filter((q) => q === SQUARE.glass).length }, () => {
      const line = new LineSegments(new EdgesGeometry(glassBox), new LineBasicMaterial({ color: PAINT.white, transparent: true, opacity: 0.7 }));
      world.add(line);
      return line;
    });
    // What is hidden: a cross for a longer reach, a bomb for another bomb, an arrow for a kick.
    const lit = (ink: string): MeshStandardMaterial => new MeshStandardMaterial({ color: ink, emissive: ink, emissiveIntensity: 0.55, roughness: 0.3 });
    const plus = [inst(new BoxGeometry(0.95, 0.3, 0.3), lit(PAINT.orange), all), inst(new BoxGeometry(0.3, 0.3, 0.95), lit(PAINT.orange), all)];
    const spare = inst(new SphereGeometry(0.36, 16, 12), lit(PAINT.teal), all);
    const boot = inst(new ConeGeometry(0.42, 0.95, 4).rotateZ(-Math.PI / 2), lit(PAINT.yellow), all);

    const ball = inst(new SphereGeometry(0.62, lite ? 10 : 26, lite ? 7 : 18), new MeshStandardMaterial({ color: PAINT.dark, roughness: 0.3, metalness: 0.1, envMapIntensity: 0.6 }), 40, true);
    const belt = inst(new TorusGeometry(0.6, 0.15, 8, 30).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, toneMapped: false }), 40);
    const spark = inst(new SphereGeometry(0.16, 8, 6), new MeshBasicMaterial({ color: PAINT.fireHot, toneMapped: false }), 40);
    const soft = painted(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, PAINT.fireHot);
      g.addColorStop(0.4, PAINT.fire);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    });
    const red = inst(new PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), 400);
    const burn = inst(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.fire, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false }), all);
    const flame = inst(new SphereGeometry(0.7, 12, 8), new MeshBasicMaterial({ color: PAINT.fireDeep, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false, toneMapped: false }), all * 2);
    const heart = inst(new PlaneGeometry(3.1, 3.1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: PAINT.white, map: soft, transparent: true, depthWrite: false, toneMapped: false }), all);
    const glow = new PointLight(PAINT.fire, 0, 22, 1.6);
    glow.position.set(0, 3, 0);
    world.add(glow);
    const came = new Map<number, number>();

    return {
      on([kind, tick, seat, ex, ey, v]) {
        const [x, z] = put(ex, ey);
        if (kind === MAZE_EVENT.boom) {
          glow.position.set(x, 2.6, z);
          glow.intensity = 170;
          kit.shake(0.35 + Math.min(0.4, v * 0.07));
          kit.burst([x, 0.7, z], { ink: PAINT.fireHot, n: 14, speed: 8, up: 8, size: 0.14 });
        } else if (kind === MAZE_EVENT.hit) kit.star([x, 1.5, z], 2, kit.ink(seat));
        else if (kind === MAZE_EVENT.crate) kit.burst([x, 0.6, z], { ink: PAINT.wood, n: 10, speed: 5, up: 7, size: 0.2 });
        else if (kind === MAZE_EVENT.got) kit.burst([x, 1.2, z], { ink: kit.ink(seat), n: 12, speed: 3, up: 7 });
        else if (kind === MAZE_EVENT.back) kit.burst([x, 1, z], { ink: kit.ink(seat), n: 24, speed: 4, up: 8 });
        else if (kind === MAZE_EVENT.wall) came.set(Math.round(ey / MAZE.cell) * cols + Math.round(ex / MAZE.cell), tick);
      },
      draw({ s, n, k, tick }) {
        const time = kit.time;
        glow.intensity *= Math.exp(-kit.dt / 160);
        const at = { block: [] as Spots, top: [] as Spots, pushed: [] as Spots, crate: [] as Spots, glass: [] as Spots, plus: [] as Spots, spare: [] as Spots, boot: [] as Spots, red: [] as Spots, burn: [] as Spots, flame: [] as Spots, heart: [] as Spots };
        s.squares.forEach((q, i) => {
          const pillar = (i % cols) % 2 === 1 && Math.floor(i / cols) % 2 === 1;
          if (q === SQUARE.block && pillar && !came.has(i)) at.block.push({ at: place(i, 0.57) }), at.top.push({ at: place(i, 1.19) });
          else if (q === SQUARE.block) {
            const t = Math.min(1, (tick - (came.get(i) ?? 0)) / 12);
            at.pushed.push({ at: place(i, 0.65 + (1 - t) ** 2 * 7) });
          } else if (q === SQUARE.crate) at.crate.push({ at: place(i, 0.68) });
          else if (q === SQUARE.glass) at.glass.push({ at: place(i, 0.68) });
          const thing = s.things[i]!;
          if (thing && (q === SQUARE.open || q === SQUARE.glass)) at[thing === THING.reach ? "plus" : thing === THING.bomb ? "spare" : "boot"].push({ at: place(i, 0.75 + Math.sin(time / 320 + i) * 0.09), turn: time / 900 });
          const fire = s.fire[i]!;
          if (!fire) return;
          const hot = Math.min(1, fire / 14);
          const wob = Math.sin(time / 38 + i * 2.1) * 0.12;
          at.burn.push({ at: place(i, 0.03), size: 0.6 + 0.4 * hot });
          at.heart.push({ at: place(i, 0.3 + (i % 5) * 0.01), size: hot * (1.05 + wob) });
          for (const side of [-0.4, 0.4]) at.flame.push({ at: [place(i)[0] + side, 0.62 + wob, place(i)[2] - side * 0.6], size: hot * (1.05 + wob) });
        });
        many(blocks, at.block);
        many(tops, at.top);
        many(pushed, at.pushed);
        many(crates, at.crate);
        many(glass, at.glass);
        edges.forEach((line, i) => {
          line.visible = !!at.glass[i];
          if (at.glass[i]) line.position.set(...(at.glass[i]!.at as [number, number, number]));
        });
        for (const m of plus) many(m, at.plus);
        many(spare, at.spare);
        many(boot, at.boot);
        many(burn, at.burn);
        many(flame, at.flame);
        many(heart, at.heart);

        const balls: Spots = [];
        const belts: Spots = [];
        const sparks: Spots = [];
        for (const b of s.bombs.slice(0, 40)) {
          const [x, z] = put(b.c * MAZE.cell + b.dx, b.r * MAZE.cell + b.dy);
          const swell = 1 + Math.sin((time / 1_000) * (6 + (1 - b.left / MAZE.fuse) * 22)) * 0.07;
          balls.push({ at: [x, 0.64, z], size: swell });
          belts.push({ at: [x, 0.64, z], size: swell, ink: kit.ink(b.by) });
          sparks.push({ at: [x + 0.18, 1.42, z], size: 0.8 + Math.sin(time / 30 + x) * 0.4 });
          const near = b.left < 48;
          at.red.push({ at: [x, 0.02, z], ink: PAINT.danger });
          if (near) for (const [dx, dy] of WAYS) for (let i = 1; i <= b.reach; i++) {
            const [c, r] = [b.c + dx * i, b.r + dy * i];
            if (c < 0 || r < 0 || c >= cols || r >= rows || s.squares[r * cols + c] === SQUARE.block) break;
            at.red.push({ at: place(r * cols + c, 0.021), ink: Math.floor(b.left / 8) % 2 ? PAINT.danger : PAINT.orange });
            if (s.squares[r * cols + c] !== SQUARE.open) break;
          }
        }
        many(ball, balls);
        many(belt, belts);
        many(spark, sparks);
        many(red, at.red.slice(0, 400));

        const winners = s.part === 2 ? winnersOf(blastMaze, n) : [];
        for (const { seat } of kit.players) {
          const [a, p] = [s.seats[seat] ?? n.seats[seat], n.seats[seat]];
          if (!a || !p?.here) continue;
          if (podium(kit, winners, seat, s.at + k, [0, LOW, oz], BIG * 1.2)) continue;
          const lamps = [p.lamps, MAZE.lamps] as const;
          if (p.out) {
            const from = onWall(s.n, a.round);
            const to = onWall(s.n, p.round);
            const hop = Math.abs(to.x - from.x) + Math.abs(to.y - from.y) > MAZE.cell * 2;
            const [x, z] = put(lerp(hop ? to.x : from.x, to.x, k), lerp(hop ? to.y : from.y, to.y, k));
            const went = Math.abs(p.round - a.round) > 200;
            kit.who(seat, { x, z, y: to.way === 4 ? LOW : 1.3, pose: s.part === 2 ? "sad" : p.wait > MAZE.tossTicks - 24 ? "shove" : went ? "run" : "stand", size: BIG * 0.92, faint: true, ...(went ? {} : { face: FACE[to.way]! }) });
            continue;
          }
          const hop = Math.abs(p.x - a.x) + Math.abs(p.y - a.y) > 65_536;
          const [x, z] = put(lerp(hop ? p.x : a.x, p.x, k), lerp(hop ? p.y : a.y, p.y, k));
          const hurt = p.hurt > 0 && p.safe > MAZE.safeTicks - 34;
          // For a moment after a hit nothing can hurt them: they blink.
          if (p.safe && !hurt && s.part === 1 && Math.floor(p.safe / 6) % 2) {
            kit.who(seat, { x, z, bare: true, y: 1.9 * BIG, pose: "stand" });
            continue;
          }
          kit.who(seat, { x, z, pose: s.part === 2 ? "sad" : hurt ? "fall" : p.going ? "run" : "ready", size: BIG, lamps, face: FACE[p.way]! });
        }
        if (winners.length) kit.camera({ at: [0, 1.9, oz], back: 12, down: 0.3, ease: 560 });
        else kit.camera({ at: [0, 0.4, 0.75], back: Math.max(cols * CELL * 0.98, rows * CELL * 1.5) + 3.4, down: 0.95, ease: 900 });
      },
    };
  },
};
