/**
 * The page side of scripts/cast-check.ts: draws the Captain and one of the cast the same way, twice, and measures what differs.
 * Every number is out of 255. Brightness is what a person sees by: Rec. 601 luma, over the ground it was drawn on.
 */
import { Color, DirectionalLight, HemisphereLight } from "three";
import { CHARACTER_IDS, characterIn, lumaOf, withCharacter, CAST_GAMES, type CharacterId } from "../../src/lib/arcade/cast/cast";
import { castSheet, onDressed, suitFor } from "../../src/lib/arcade/cast/castSuit.renderer";
import { loadModelColours } from "../../src/lib/arcade/cast/castModel";
import { CAST_SHEETS } from "../../src/lib/arcade/cast/castSheets.data";
import { drawSprintCaptain, loadSprintCaptain, type SprintPose } from "../../src/puzzles/sprintLook.renderer";
import { SPRINT_CAPTAIN } from "../../src/puzzles/sprintCaptain.data";
import { drawCaptain2D, type CaptainDrawing } from "../../src/lib/arcade/captain2d.renderer";
import { drawActionCaptain } from "../../src/lib/arcade/actionCaptain.renderer";
import { setCourseGhostSource } from "../../src/lib/arcade/courseGhosts.renderer";
import type { DownhillState } from "../../src/lib/arcade/downhill";
import { captain3D, CAST_SHINE } from "../../src/lib/three/captain3d";
import { CAPTAIN_3D_URL, CAPTAIN_POSES } from "../../src/lib/three/captain3d.data";
import type { CaptainPose } from "../../src/lib/three/captainPose";
import { DownhillMtnView } from "../../src/lib/three/games/downhillMtnView";
import { createHost } from "../../src/lib/three/host";
import { loadProps } from "../../src/lib/three/loader";
import type { ThreeViewModule } from "../../src/lib/three/view";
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
  /** The figure as a whole: his average brightness against the Captain's, and the same along his very edge (3 px in). */
  whole: number;
  rim: number;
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
  const s: Seen = { what, size: 0, alpha: 0, luma: 0, mean: 0, off: 0, worst: "", changed: 0, whole: 0, rim: 0, box: null };
  const near = (i: number): boolean => {
    for (const d of [4, -4, 8, -8, 12, -12, w * 4, w * -4, w * 8, w * -8, w * 12, w * -12]) if (!(a[i + d + 3]! > 127)) return true;
    return false;
  };
  let [edge, edged] = [0, 0];
  let [bright, x0, y0, x1, y1] = [0, 1e9, 1e9, -1, -1];
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3]! || b[i + 3]!) s.size++;
    s.alpha = Math.max(s.alpha, Math.abs(a[i + 3]! - b[i + 3]!));
    const [ka, kb] = [a[i + 3]! / 255, b[i + 3]! / 255];
    const d = lumaOf(b[i]!, b[i + 1]!, b[i + 2]!) * kb - lumaOf(a[i]!, a[i + 1]!, a[i + 2]!) * ka;
    bright += d;
    if (a[i + 3]! > 127 && near(i)) {
      edge += d;
      edged++;
    }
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
  s.whole = bright / Math.max(1, s.size);
  s.rim = edge / Math.max(1, edged);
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
async function model(who: CharacterId, part: number, parts: number, shine = false): Promise<Seen[]> {
  CAST_SHINE.on = shine;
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
  CAST_SHINE.on = true;
  return out;
}

/** Downhill's own 3D view through a stored run: his skis, poles and spray, and the mountain, with him on it. */
async function downhill3d(who: CharacterId, puzzle: PuzzleData, answer: string): Promise<Seen[]> {
  CAST_SHINE.on = false;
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

const VIEWS: Record<string, () => Promise<{ threeView: unknown }>> = {
  flip: () => import("../../src/lib/three/games/flipCave3d"),
  slipstream: () => import("../../src/lib/three/games/slipstream3d"),
  minigolf: () => import("../../src/lib/three/games/minigolf3d"),
};
/** Another game's own 3D view through a stored run, exactly as the stage makes it: the world with him in it, and with one of the cast. */
async function view3d(who: CharacterId, puzzle: PuzzleData, answer: string, ats: number[], pictures?: string[]): Promise<Seen[]> {
  CAST_SHINE.on = Boolean(pictures);
  await preloadGameArt(puzzle.type as never).catch(() => undefined);
  await loadModelColours(who);
  const { timeline } = analyseRound(puzzle, answer)!;
  timeline.scanAll();
  const el = document.createElement("canvas");
  const module = (await VIEWS[puzzle.type]!()).threeView as ThreeViewModule<unknown>;
  const view = (await module.create(el, timeline.stateAt(1) as never, () => {}))!;
  await new Promise((r) => setTimeout(r, 2500)); // what a view goes on fetching once it is up (Crazy Golf's Captain)
  const out: Seen[] = [];
  // Crazy Golf shows him only in the sweep before the clock: there `ats` are seconds of it, elsewhere shares of the run.
  const sweep = puzzle.type === "minigolf";
  const over = canvas(390, 640)[1];
  for (const at of ats) {
    const t = sweep ? 0 : Math.max(1, Math.round(timeline.endTick * at));
    const state = timeline.stateAt(t) as never;
    const shot = (w: CharacterId | null, ms = sweep ? 1 + at * 1000 : 1000): Uint8ClampedArray => {
      withCharacter(w, () => {
        view.draw(state, { width: 390, height: 640 }, 1, ms);
        view.overlay(over, state, { width: 390, height: 640 }); // Roofbound draws both here, as one frame
      });
      return px(el);
    };
    if (sweep) shot(null, 1);
    for (let i = 0; i < 3; i++) shot(null);
    const plain = shot(null);
    pictures?.push(el.toDataURL("image/png"));
    const worn = shot(who);
    pictures?.push(el.toDataURL("image/png"));
    out.push(compare(`${puzzle.type} 3D, ${sweep ? `${at} s into the sweep` : `tick ${t}`}`, el.width, plain, worn));
  }
  view.dispose();
  return out;
}

/** Hundred Metres' own drawing of the runner, in every pose, as the race draws him and in the reveal's strip. */
async function sprinter(who: CharacterId): Promise<Seen[]> {
  await new Promise<void>((done) => loadSprintCaptain(done));
  // The first draw asks for his dressed picture; it is an image of its own, so it arrives a moment later.
  const ask = (w: CharacterId | null, tall: number): unknown => once(300, 260, (g) => withCharacter(w, () => drawSprintCaptain(g, "ready", 150, 200, tall)));
  await new Promise<void>((done) => {
    onDressed(done);
    ask(who, 138);
  });
  // The browser keeps each picture at the sizes it was asked for, and shrinks from those: both are asked for alike.
  for (const tall of [138, 40]) for (const w of [null, who]) ask(w, tall);
  return Object.keys(SPRINT_CAPTAIN).flatMap((pose) =>
    [40, 138].map((tall) => {
      // The browser settles how it shrinks a picture on its first asking at a size.
      const draw = (g: CanvasRenderingContext2D): void => drawSprintCaptain(g, pose as SprintPose, 150, 200, tall, { shadow: true });
      for (const w of [null, who]) once(300, 260, (g) => withCharacter(w, () => draw(g)));
      return compare(`Hundred Metres, ${pose} at ${tall} px`, 300, once(300, 260, draw), once(300, 260, (g) => withCharacter(who, () => draw(g))));
    }),
  );
}

/** A stored run through the replays' own drawer, as its player and as the Captain: the frames, and the run itself. */
async function run(who: CharacterId, puzzle: PuzzleData, answer: string, frames: number): Promise<{ seen: Seen[]; score: number | null; state: boolean }> {
  await preloadGameArt(puzzle.type as never).catch(() => undefined);
  if (characterIn(puzzle.type, who)) {
    for (const v of CAST_GAMES[puzzle.type]!) await until(() => suitFor(v, who), `${who}'s ${v}`);
    if (puzzle.type in CAST_SHEETS) await until(() => castSheet(puzzle.type, who), `${who}'s flat ${puzzle.type}`);
  }
  const { timeline } = analyseRound(puzzle, answer)!;
  timeline.scanAll();
  const [plain, worn] = [makePlaybackDrawer(puzzle)!, makePlaybackDrawer(puzzle, { skin: null, world: null, character: `character.${who}` })!];
  const [w, h] = [Math.round(plain.worldW), Math.round(plain.worldH)];
  const seen: Seen[] = [];
  let state = true;
  // What is dressed by the pixel is an image made on the first asking.
  for (const f of [0, 0.5, 1]) {
    once(w, h, (g) => plain.draw(g, timeline.stateAt(Math.max(1, Math.round(timeline.endTick * f))), true));
    await new Promise((r) => setTimeout(r, 400));
    once(w, h, (g) => worn.draw(g, timeline.stateAt(Math.max(1, Math.round(timeline.endTick * f))), true));
    await new Promise((r) => setTimeout(r, 400));
  }
  for (let i = 0; i <= frames; i++) {
    const t = Math.max(1, Math.round((timeline.endTick * i) / frames));
    const s = timeline.stateAt(t);
    const before = JSON.stringify(s);
    const shot = (d: typeof plain): Uint8ClampedArray => once(w, h, (g) => d.draw(g, s, true));
    shot(plain); // the pictures it keeps, and any effect's memory, settle on the first
    await new Promise((r) => setTimeout(r, i ? 0 : 1200));
    shot(plain);
    shot(worn);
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

/** Crazy Golf's sweep for the build sheets, as the Captain and as `who`, polished as a player sees it. */
async function sweepStills(who: CharacterId, puzzle: PuzzleData, answer: string, at: number): Promise<string[]> {
  const out: string[] = [];
  await view3d(who, puzzle, answer, [at], out);
  return out;
}

/** Hundred Metres' runner for the build sheets. */
async function runnerStill(who: CharacterId | null, tall: number, w: number, h: number): Promise<string> {
  await new Promise<void>((done) => loadSprintCaptain(done));
  const pose = Object.keys(SPRINT_CAPTAIN).find((p) => /run/i.test(p)) as SprintPose;
  const [c, g] = canvas(w * 2, h * 2);
  g.scale(2, 2);
  // The first draw asks for his dressed picture, and the second shows it.
  for (const wait of [1500, 0]) {
    g.clearRect(0, 0, w, h);
    withCharacter(who, () => drawSprintCaptain(g, pose, w / 2, h * 0.92, tall, { shadow: true }));
    await new Promise((r) => setTimeout(r, wait));
  }
  return c.toDataURL("image/png");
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

/** The 3D Captain on his own at rest or in a pose, shine and all, for the build sheets. */
async function still3d(who: CharacterId | null, pose: string, turn: number, size: number, tall: number, shine = true): Promise<string> {
  CAST_SHINE.on = shine;
  const el = document.createElement("canvas");
  const host = createHost(el, () => {}, { alpha: true })!;
  const him = captain3D(await loadProps(CAPTAIN_3D_URL));
  host.scene.background = null;
  host.scene.add(him.root, new HemisphereLight(new Color("#dfe8ff"), new Color("#28304a"), 1.6));
  const sun = new DirectionalLight(new Color("#fff2dc"), 2.4);
  sun.position.set(2, 4, 3);
  host.scene.add(sun);
  if (who) await loadModelColours(who);
  const fovY = (2 * Math.atan((size / tall) * 0.9 / 6) * 180) / Math.PI;
  host.setCamera(cameraMatrices({ eye: [Math.sin(turn) * 6, 1.2, Math.cos(turn) * 6], target: [0, 0.95, 0], up: [0, 1, 0], fovY, near: 0.5, far: 30 }, size, size));
  withCharacter(who, () => him.pose(CAPTAIN_POSES[pose as keyof typeof CAPTAIN_POSES], 0.6));
  host.render(size, size, 2);
  const out = el.toDataURL("image/png");
  him.dispose();
  host.dispose?.();
  CAST_SHINE.on = true;
  return out;
}

Object.assign(window, { castCheck: { still, still3d, sweepStills, runnerStill, poses: Object.keys(CAPTAIN_POSES), ids: CHARACTER_IDS, drawings, model, downhill3d, view3d, sprinter, run, ghost } });
