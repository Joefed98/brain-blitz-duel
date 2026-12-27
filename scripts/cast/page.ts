/**
 * The page side of scripts/cast-check.ts: draws the Captain and one of the cast the same way, twice, and measures what differs.
 * Every number is out of 255. Brightness is what a person sees by: Rec. 601 luma, over the ground it was drawn on.
 */
import { Color, DirectionalLight, HemisphereLight } from "three";
import { CHARACTER_IDS, characterIn, lumaOf, withCharacter, CAST_GAMES, type CharacterId } from "../../src/lib/arcade/cast/cast";
import { suitFor, castSheet } from "../../src/lib/arcade/cast/castSuit.renderer";
import { loadModelColours } from "../../src/lib/arcade/cast/castModel";
import { drawCaptain2D, type CaptainDrawing } from "../../src/lib/arcade/captain2d.renderer";
import { drawActionCaptain } from "../../src/lib/arcade/actionCaptain.renderer";
import { setCourseGhostSource } from "../../src/lib/arcade/courseGhosts.renderer";
import type { DownhillState } from "../../src/lib/arcade/downhill";
import { captain3D } from "../../src/lib/three/captain3d";
import { CAPTAIN_3D_URL, CAPTAIN_POSES } from "../../src/lib/three/captain3d.data";
import type { CaptainPose } from "../../src/lib/three/captainPose";
import { DownhillMtnView } from "../../src/lib/three/games/downhillMtnView";
import { createHost } from "../../src/lib/three/host";
import { loadProps } from "../../src/lib/three/loader";
import { cameraMatrices } from "../../src/lib/three/projection";
import { preloadGameArt } from "../../src/lib/arcade/gameArt.renderer";
import { analyseRound } from "../../src/lib/replay/analyse";
import { makePlaybackDrawer } from "../../src/lib/replay/playback.renderer";
import type { PuzzleData } from "../../src/lib/duel/types";

export interface Seen {
  what: string;
  /** Pixels he covers (any opacity). */
  size: number;
  /** The most any pixel's opacity differs: 0 is the same outline to the pixel. */
  alpha: number;
  /** The most any pixel's brightness differs, and on average over him. */
  luma: number;
  mean: number;
  /** Pixels more than 3 levels brighter or darker. */
  off: number;
  /** Where the brightness differs most: the Captain's colour there and the character's. */
  worst: string;
  /** Pixels whose colour changed: he is really dressed. */
  changed: number;
  /** The box of what changed. */
  box: [number, number, number, number] | null;
}
const px = (c: HTMLCanvasElement): Uint8ClampedArray => {
  const o = document.createElement("canvas");
  o.width = c.width;
  o.height = c.height;
  const g = o.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(c, 0, 0);
  return g.getImageData(0, 0, c.width, c.height).data;
};
function compare(what: string, w: number, a: Uint8ClampedArray, b: Uint8ClampedArray): Seen {
  const s: Seen = { what, size: 0, alpha: 0, luma: 0, mean: 0, off: 0, worst: "", changed: 0, box: null };
  let [bright, x0, y0, x1, y1] = [0, 1e9, 1e9, -1, -1];
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3]! || b[i + 3]!) s.size++;
    s.alpha = Math.max(s.alpha, Math.abs(a[i + 3]! - b[i + 3]!));
    const [ka, kb] = [a[i + 3]! / 255, b[i + 3]! / 255];
    const d = lumaOf(b[i]!, b[i + 1]!, b[i + 2]!) * kb - lumaOf(a[i]!, a[i + 1]!, a[i + 2]!) * ka;
    bright += d;
    if (Math.abs(d) > 3) s.off++;
    if (Math.abs(d) > s.luma) {
      s.luma = Math.abs(d);
      s.worst = `${(i / 4) % w},${Math.floor(i / 4 / w)}: ${[...a.slice(i, i + 4)].join(" ")} became ${[...b.slice(i, i + 4)].join(" ")}`;
    }
    if (Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!)) * kb > 3) {
      s.changed++;
      const [x, y] = [(i / 4) % w, Math.floor(i / 4 / w)];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
  }
  s.mean = s.changed ? Math.abs(bright) / Math.max(1, s.size) : 0;
  if (x1 >= 0) s.box = [x0, y0, x1, y1];
  return s;
}
const until = async (ready: () => unknown, what: string): Promise<void> => {
  for (let i = 0; i < 400; i++) {
    if (ready()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`${what} never arrived`);
};
const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })!];
};
const once = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): Uint8ClampedArray => {
  const [c, g] = canvas(w, h);
  draw(g);
  return px(c);
};

const DRAWINGS = import.meta.glob<Record<string, CaptainDrawing>>("../../src/lib/arcade/captain2d/*.data.ts");
/** Every drawing of him, phone and large, as the scenes draw it: 40 px tall, today's 62 and a big one, plain and lit from behind. */
async function drawings(who: CharacterId): Promise<Seen[]> {
  const out: Seen[] = [];
  for (const [file, load] of Object.entries(DRAWINGS)) {
    const name = /([^/]+)\.data\.ts$/.exec(file)![1]!;
    const d = (await load())[name]!;
    await until(() => suitFor(name, who), `${who}'s ${name}`);
    for (const height of [40, 62, 200]) {
      const side = Math.ceil(height * 3.4);
      for (const lit of [false, true]) {
        const draw = (g: CanvasRenderingContext2D): void =>
          lit
            ? drawActionCaptain(g, d, side / 2, side / 2, { height, hold: "chest", flip: height === 62, turn: height === 40 ? 0.3 : 0, light: { dir: [0.7, -0.7], colour: "#FFE7A0", alpha: 0.6, reach: 3 } } as never)
            : drawCaptain2D(g, d, side / 2, side / 2, { height, hold: "chest", flip: height === 62, turn: height === 40 ? 0.3 : 0 } as never);
        out.push(compare(`${name} at ${height} px${lit ? ", lit" : ""}`, side, once(side, side, draw), once(side, side, (g) => withCharacter(who, () => draw(g)))));
      }
    }
  }
  return out;
}

/** The 3D Captain in every signed pose from the front, the side and behind, 40 px tall and large. */
async function model(who: CharacterId, part: number, parts: number): Promise<Seen[]> {
  const el = document.createElement("canvas");
  const host = createHost(el, () => {}, { alpha: true })!;
  const him = captain3D(await loadProps(CAPTAIN_3D_URL));
  host.scene.background = null;
  host.scene.add(him.root, new HemisphereLight(new Color("#dfe8ff"), new Color("#28304a"), 1.6));
  const sun = new DirectionalLight(new Color("#fff2dc"), 2.4);
  sun.position.set(2, 4, 3);
  host.scene.add(sun);
  await loadModelColours(who);
  const out: Seen[] = [];
  for (const [name, pose] of (Object.entries(CAPTAIN_POSES) as [string, CaptainPose][]).filter((_, i) => i % parts === part))
    for (const [size, tall] of [[80, 40], [320, 170]] as const)
      for (const turn of size === 80 ? [0, 2.6] : [1.3]) {
        const fovY = (2 * Math.atan((size / tall) * 0.9 / 6) * 180) / Math.PI;
        host.setCamera(cameraMatrices({ eye: [Math.sin(turn) * 6, 1.2, Math.cos(turn) * 6], target: [0, 0.95, 0], up: [0, 1, 0], fovY, near: 0.5, far: 30 }, size, size));
        const shot = (w: CharacterId | null): Uint8ClampedArray => {
          withCharacter(w, () => him.pose(pose, 0));
          host.render(size, size, 1);
          return px(el);
        };
        const plain = shot(null);
        out.push(compare(`3D ${name} at ${tall} px, turned ${turn}`, size, plain, shot(who)));
        const back = compare("", size, plain, shot(null));
        if (back.changed || back.alpha) throw new Error(`3D ${name}: taking the suit off leaves a mark`);
      }
  him.dispose();
  host.dispose?.();
  return out;
}

/** Downhill's own 3D view through a stored run: his skis, poles and spray, and the mountain, with him on it. */
async function downhill3d(who: CharacterId, puzzle: PuzzleData, answer: string): Promise<Seen[]> {
  const el = document.createElement("canvas");
  const host = createHost(el, () => {})!;
  const { timeline } = analyseRound(puzzle, answer)!;
  timeline.scanAll();
  let state = timeline.stateAt(1) as DownhillState;
  const view = new DownhillMtnView(host, null, await loadProps(CAPTAIN_3D_URL), state);
  await loadModelColours(who);
  const out: Seen[] = [];
  const shot = (w: CharacterId | null): Uint8ClampedArray => {
    withCharacter(w, () => view.draw(state, { width: 390, height: 640 }, 1, 1000));
    return px(el);
  };
  for (const part of [0, 0.3, 0.6, 1]) {
    const t = Math.max(1, Math.round(timeline.endTick * part));
    state = timeline.stateAt(t) as DownhillState;
    for (let i = 0; i < 3; i++) shot(null);
    const [plain, worn] = [shot(null), shot(who)];
    out.push(compare(`Downhill 3D, tick ${t}`, el.width, plain, worn));
  }
  return out;
}

/** A stored run through the replays' own drawer, as its player and as the Captain: the frames, and the run itself. */
async function run(who: CharacterId, puzzle: PuzzleData, answer: string, frames: number): Promise<{ seen: Seen[]; score: number | null; state: boolean }> {
  await preloadGameArt(puzzle.type as never).catch(() => undefined);
  if (characterIn(puzzle.type, who)) {
    for (const v of CAST_GAMES[puzzle.type]!) await until(() => suitFor(v, who), `${who}'s ${v}`);
    if (puzzle.type === "downhill") await until(() => castSheet("downhill", who), `${who}'s skier`);
  }
  const { timeline } = analyseRound(puzzle, answer)!;
  timeline.scanAll();
  const [plain, worn] = [makePlaybackDrawer(puzzle)!, makePlaybackDrawer(puzzle, { skin: null, world: null, character: `character.${who}` })!];
  const [w, h] = [Math.round(plain.worldW), Math.round(plain.worldH)];
  const seen: Seen[] = [];
  let state = true;
  for (let i = 0; i <= frames; i++) {
    const t = Math.max(1, Math.round((timeline.endTick * i) / frames));
    const s = timeline.stateAt(t);
    const before = JSON.stringify(s);
    const shot = (d: typeof plain): Uint8ClampedArray => once(w, h, (g) => d.draw(g, s, true));
    shot(plain); // the pictures it keeps, and any effect's memory, settle on the first
    await new Promise((r) => setTimeout(r, i ? 0 : 1200));
    shot(plain);
    seen.push(compare(`${puzzle.type}, tick ${t}`, w, shot(plain), shot(worn)));
    state &&= JSON.stringify(s) === before;
  }
  return { seen, score: timeline.finalScore ?? null, state };
}

/** A ghost beside the player: theirs dressed and the player's own not, then the other way round. */
async function ghost(who: CharacterId, puzzle: PuzzleData, answer: string): Promise<{ theirs: Seen; mine: Seen }> {
  await preloadGameArt(puzzle.type as never).catch(() => undefined);
  for (const v of CAST_GAMES[puzzle.type]!) await until(() => suitFor(v, who), `${who}'s ${v}`);
  const { timeline } = analyseRound(puzzle, answer)!;
  timeline.scanAll();
  const s = timeline.stateAt(Math.round(timeline.endTick / 2)) as { x: number; y: number };
  const drawer = makePlaybackDrawer(puzzle)!;
  const [w, h] = [Math.round(drawer.worldW), Math.round(drawer.worldH)];
  const shot = (own: CharacterId | null, theirs: string | null): Uint8ClampedArray => {
    setCourseGhostSource(() => [{ key: "2", name: "Sam", colour: "#4FC3F7", character: theirs, gx: s.x, gy: s.y - 90 * 256, recorded: false }]);
    const p = once(w, h, (g) => withCharacter(own, () => drawer.draw(g, s, true)));
    setCourseGhostSource(null);
    return p;
  };
  shot(null, null);
  await new Promise((r) => setTimeout(r, 1200));
  shot(null, null);
  const base = shot(null, null);
  return { theirs: compare("their ghost", w, base, shot(null, `character.${who}`)), mine: compare("their ghost", w, base, shot(who, null)) };
}

/** One drawing of him for the build sheets (scripts/shots/cast-stills.ts), two pixels to a point. */
async function still(who: CharacterId | null, view: string, height: number, w: number, h: number): Promise<string> {
  const d = (await DRAWINGS[`../../src/lib/arcade/captain2d/${view}.data.ts`]!())[view]!;
  if (who) await until(() => suitFor(view, who), `${who}'s ${view}`);
  const [c, g] = canvas(w * 2, h * 2);
  g.scale(2, 2);
  withCharacter(who, () => drawCaptain2D(g, d, w / 2, h / 2, { height, hold: "hip" } as never));
  return c.toDataURL("image/png");
}

Object.assign(window, { castCheck: { still, ids: CHARACTER_IDS, drawings, model, downhill3d, run, ghost } });
