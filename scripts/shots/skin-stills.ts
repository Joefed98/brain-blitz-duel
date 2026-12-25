/**
 * The game skins' shop pictures, taken from the games (24 Dec 2026, the shop art build): each skin is put on in its
 * game's own 3D view (src/lib/three/games/, the same model, paint, light and world a player sees), the camera is brought
 * down to it, and the frame is saved. Nothing is drawn for the shop alone, so what is sold is what is played.
 *
 *   bun scripts/shots/skin-stills.ts --url=<dev server> [ids…] [--out=docs/design/shop-art-dec24/stills] [--play[=WxH]]
 *
 * --play saves the game's own camera instead (what a player sees at the start), 390 x 700 or the size given, to <id>.play.webp.
 * Then `bun scripts/shop-previews.ts` and `bun scripts/look-previews.ts` cut the shop's files from the stills.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";
import { CHROMIUM } from "../player-card-lib";

const flag = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const URL_ = (flag("url") ?? "http://127.0.0.1:5191").replace(/\/$/, "");
const OUT = flag("out") ?? "docs/design/shop-art-dec24/stills";
const PLAY = process.argv.includes("--play") || !!flag("play");
const SIZE = (flag("play") ?? "390x700").split("x").map(Number) as [number, number];

/** Each still: where the camera stands from the piece (in its radii: right, up, back), the lens and the size. */
interface Shot {
  game: "minigolf" | "freekick" | "pool" | "racing" | "curling";
  eye: [number, number, number];
  aim?: [number, number, number];
  fov: number;
  /** The piece's own turn for the picture (degrees about y, x, z). */
  turn?: [number, number, number];
  /** Freeze the piece in flight, moving this way (the comet's flame). */
  fly?: boolean;
}
const SHOTS: Readonly<Record<string, Shot>> = {
  "game-skin.crazy-golf.watermelon": { game: "minigolf", eye: [-1.7, 0.5, 4.9], aim: [0.22, 0.16, 0], fov: 26, turn: [4, 8, -14] },
  "game-skin.crazy-golf.disco": { game: "minigolf", eye: [-1.0, 1.2, 5.6], aim: [0, 0.02, 0], fov: 24, turn: [10, 18, -12] },
  "game-skin.top-bins.retro-leather": { game: "freekick", eye: [-1.7, 0.25, 5.1], aim: [0, 0.06, 0], fov: 24.5, turn: [6, 14, 8] },
  "game-skin.top-bins.comet": { game: "freekick", eye: [-0.8, 0.35, 5.6], aim: [0.42, 0.18, 0], fov: 28, turn: [20, 10, 0], fly: true },
  "game-skin.cue-ball.pixel-pool": { game: "pool", eye: [-0.5, 2.3, 7.2], aim: [0.05, 0.15, -0.5], fov: 27, turn: [-22, -10, 0] },
  "game-skin.cue-ball.galaxy-set": { game: "pool", eye: [-0.5, 2.3, 7.2], aim: [0.05, 0.15, -0.5], fov: 27, turn: [-22, -10, 0] },
  "game-skin.cue-ball.neon-8-ball": { game: "pool", eye: [-0.5, 2.3, 7.2], aim: [0.05, 0.15, -0.5], fov: 27, turn: [-22, -10, 0] },
  "game-skin.cue-ball.neon-ball-set": { game: "pool", eye: [-0.5, 2.3, 7.2], aim: [0.05, 0.15, -0.5], fov: 27, turn: [-22, -10, 0] },
  "game-skin.apex.racing-stripes": { game: "racing", eye: [-3.5, 4.1, -5.5], aim: [-0.12, 0.3, -0.72], fov: 34 },
  "game-skin.apex.molten-gold": { game: "racing", eye: [-3.9, 1.8, -5.8], aim: [-0.1, 0.42, -0.6], fov: 30 },
  "game-skin.apex.neon-paint": { game: "racing", eye: [-3.9, 1.8, -5.8], aim: [-0.1, 0.42, -0.6], fov: 30 },
  "game-skin.curl-champ.glacier": { game: "curling", eye: [4.1, 1.7, 2.3], aim: [0, 0.46, 0], fov: 25 },
};

const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const want = ids.length ? ids : Object.keys(SHOTS);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 1 })).newPage();
page.on("console", (m) => (m.type() === "error" && !/Failed to load resource|WebSocket|hydrat/i.test(m.text()) ? console.log("page:", m.text().slice(0, 300)) : undefined));
// The full tier: what a phone's GPU draws (host.ts), not the software one.
await page.addInitScript(() => Object.assign(window, { __DUELZ_3D_FULL__: true }));
// A blank page of the dev server's own origin: only the modules asked for below are loaded.
await page.route("**/__stills", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><body style='margin:0;background:#000'></body>" }));
await page.goto(`${URL_}/__stills`);
for (const id of want) {
  const shot = SHOTS[id];
  if (!shot) throw new Error(`no still for ${id}`);
  const t0 = Date.now();
  const png = await page.evaluate(
    async ({ id, shot, play, size }) => {
      const load = (p: string) => import(/* @vite-ignore */ p);
      const canvas = document.createElement("canvas");
      document.body.replaceChildren(canvas);
      const [W, H] = size;
      canvas.style.cssText = `width:${W}px;height:${H}px`;
      const mods = { minigolf: "minigolf3d", freekick: "freekick3d", pool: "pool3d", racing: "racing3d", curling: "curling3d" } as const;
      // The game's own opening state, dealt as a normal round.
      let state: unknown;
      if (shot.game === "minigolf") {
        const m = await load("/src/lib/arcade/minigolf.ts");
        const b = await load("/src/lib/arcade/minigolfHolesV5.ts");
        void b;
        state = m.minigolfGameFor([3, 3, 3, 3, 3], m.MINIGOLF_REV_SIG, { holes: [0, 100, 200, 300, 400], level: "normal" }).init(1);
      } else if (shot.game === "freekick") {
        const m = await load("/src/lib/arcade/freekickV8.ts");
        state = m.fk8Init(7, "normal", m.FREEKICK_REV_10);
      } else if (shot.game === "pool") {
        const m = await load("/src/lib/arcade/pool.ts");
        state = m.poolGameFor(9, 0, "normal").init(5);
      } else if (shot.game === "racing") {
        const m = await load("/src/lib/arcade/racing.ts");
        // Out on the open track, past the chequered line (a copy of the state, for the picture only).
        state = { ...m.racingGameFor(m.RACING_REV_6 ?? 6, "normal").init(3), s: 4096 * 9 };
      } else {
        const m = await load("/src/lib/arcade/curling.ts");
        const s = m.curlingGameFor(m.CURL_REV_7 ?? 7, "normal").init(3);
        // One of the player's own stones, lying in the house (a copy of the state, for the picture only).
        state = { ...s, x: [0], y: [-(await load("/src/lib/three/games/curling3dLayout.ts")).CURL3D_TEE * 0], vx: [0], vy: [0], live: [1], team: [m.TEAM_MINE], curl: [0] };
      }
      const mod = await load(`/src/lib/three/games/${mods[shot.game]}.ts`);
      const T = await load("/node_modules/three/build/three.module.js").catch(() => null);
      void T;
      await mod.threeView.preload();
      const view = await mod.threeView.create(canvas, state, () => {});
      const v = view as Record<string, never> & { host: { scene: never; renderer: never; render: (w: number, h: number, r: number) => void; setCamera: (c: unknown) => void }; ball?: { position: { x: number; y: number; z: number }; rotation: { set: (...a: number[]) => void }; scale: { x: number }; geometry: { parameters: { radius: number } } } };
      const proj = await load("/src/lib/three/projection.ts");
      const frame = () => canvas.toDataURL("image/png");
      const look = { skin: id, world: null, back: null };
      view.setLook?.(look);
      let now = 100000;
      if (shot.game === "pool") {
        // Four of the set brought together on the cloth (a copy of the state, for the picture only).
        view.draw(state, { width: W, height: H }, 2, now);
        const s = state as { balls: { id: number; x: number; y: number }[] };
        const seen = (view as unknown as { balls: Map<number, { mesh: { position: { x: number; z: number } } }> }).balls;
        const [a, b] = [s.balls.find((q) => q.id === 8)!, s.balls.find((q) => q.id === 0)!];
        const [pa, pb] = [seen.get(8)!.mesh.position, seen.get(0)!.mesh.position];
        const k = Math.hypot(a.x - b.x, a.y - b.y) / Math.hypot(pa.x - pb.x, pa.z - pb.z);
        const rad = (await load("/src/lib/three/games/pool3dLayout.ts")).pool3dBallR(9) * k;
        // Away from the camera is up the table (the sim's -y).
        const put: Record<number, [number, number]> = { 1: [-1.95, -1.1], 3: [1.75, -1.5], 10: [-0.2, -2.7], 5: [2.6, -3.7], 0: [-2.3, -3.6] };
        state = { ...s, balls: s.balls.filter((q) => q.id === 8 || put[q.id]).map((q) => (q.id === 8 ? q : { ...q, x: a.x + put[q.id]![0] * rad, y: a.y + put[q.id]![1] * rad })) };
      }
      const draw = () => {
        view.setLook?.(look);
        view.draw(state, { width: W, height: H }, 2, (now += 16));
      };
      for (let i = 0; i < 4; i++) draw();
      await new Promise((r) => setTimeout(r, 600));
      if (play) {
        draw();
        return frame();
      }
      // The close camera: the next render is asked for with our own matrices in place of the game's.
      const [cw, ch] = [720, 548];
      const host = v.host;
      const real = host.render.bind(host);
      const set = host.setCamera.bind(host);
      // Where the piece is, and its radius: a ball the view keeps, the black among the pool balls, the car, a stone.
      const w = v as unknown as Record<string, never> & { car: { root: { position: P } }; balls: Map<number, { mesh: { position: P } }>; glacier: { body: { instanceMatrix: { array: number[] } } } };
      type P = { x: number; y: number; z: number };
      const m16 = shot.game === "curling" ? w.glacier.body.instanceMatrix.array : [];
      const piece: { position: P; radius: number } =
        shot.game === "racing"
          ? { position: w.car.root.position, radius: 1 }
          : shot.game === "pool"
            ? { position: w.balls.get(8)!.mesh.position, radius: (await load("/src/lib/three/games/pool3dLayout.ts")).pool3dBallR(9) }
            : shot.game === "curling"
              ? { position: { x: m16[12]!, y: 0, z: m16[14]! }, radius: 0.145 }
              : { position: v.ball!.position, radius: v.ball!.geometry.parameters.radius * v.ball!.scale.x };
      const pose = () => {
        const p = piece.position;
        const r = piece.radius;
        const a = shot.aim ?? [0, 0, 0];
        return { eye: [p.x + shot.eye[0] * r, p.y + shot.eye[1] * r, p.z + shot.eye[2] * r], target: [p.x + a[0]! * r, p.y + a[1]! * r, p.z + a[2]! * r], up: [0, 1, 0], fovY: shot.fov, near: r * 0.3, far: 2000 };
      };
      let hidden = false;
      host.setCamera = () => set(proj.cameraMatrices(pose(), cw, ch));
      host.render = () => {
        const turned = shot.game === "pool" ? (w.balls.get(8)!.mesh as unknown as NonNullable<typeof v.ball>) : v.ball;
        if (shot.turn && turned) turned.rotation.set((shot.turn[1] * Math.PI) / 180, (shot.turn[0] * Math.PI) / 180, (shot.turn[2] * Math.PI) / 180);
        // The aim's own helpers are not the item.
        if (!hidden) {
          hidden = true;
        }
        if (shot.game === "curling") {
          // The aim's rings and pools of light belong to the throw, not the stone.
          const aims = v as unknown as Record<"rings" | "pools", Record<string, { visible: boolean } | { visible: boolean }[]>>;
          for (const o of [...Object.values(aims.rings), ...Object.values(aims.pools)].flat()) o.visible = false;
        }
        for (const k of ["ring", "line", "trail", "clubs", "ballGlow", "spot", "dusk"]) {
          const o = (v as Record<string, { mesh?: { visible: boolean }; group?: { visible: boolean }; visible?: boolean; swing?: { visible: boolean } }>)[k];
          if (!o) continue;
          for (const q of [o, o.mesh, o.group, o.swing]) if (q && "visible" in q) q.visible = false;
        }
        if (shot.fly && v.ball) {
          // As it leaves the boot: the flame laid along the last few places it was.
          const worn = (v as unknown as { skin: { on: { skin: { light: { visible: boolean }; follow: (...a: unknown[]) => void } } } }).skin.on.skin;
          const p = v.ball.position as unknown as { clone: () => { x: number; y: number; z: number } };
          const r = v.ball.scale.x;
          for (let i = 14; i >= 0; i--) {
            const q = p.clone();
            q.x -= -i * 0.24 * r;
            q.y += i * 0.07 * r;
            q.z += -i * 0.1 * r;
            worn.follow(q, r, null, 0, now + 5000 - i * 8);
          }
        }
        real(cw, ch, 2);
      };
      draw();
      draw();
      return frame();
    },
    { id, shot, play: PLAY, size: SIZE },
  );
  const file = join(OUT, `${id}${PLAY ? ".play" : ""}.webp`);
  // Drawn at twice the still's size, then shrunk: clean edges.
  const img = await loadImage(Buffer.from(png.split(",")[1]!, "base64"));
  const c = createCanvas(img.width / 2, img.height / 2);
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, c.width, c.height);
  writeFileSync(file, await c.encode("webp", 92));
  console.log(`${file} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
await browser.close();
