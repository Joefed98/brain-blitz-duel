/**
 * Arcade play check: every active arcade game, played for real in headless Chromium.
 *
 * For each of the 22 active arcade games (Pinball dealt in rooms since 14 Oct 2026; Junction is practice only since Tuning C), plus the engine games of other categories
 * that draw in an arcade world (ENGINE_GAME_WORLDS: Letterfall) and the engine games that draw their own
 * board (ENGINE_PLAY_GAMES: Tenfall, Mixed Signals, Bonk, Pull!), it opens /practice at 390 × 700, starts
 * the run and feeds seeded taps and swipes until 15 s of LIVE play are covered: a run
 * that ends early by game-over is restarted (a fresh practice run) and play continues.
 * It fails if:
 *  - the sim tick stops advancing for a second while a run is live (seen through the
 *    arcadeFeedback test hook, called once per drawn frame), or advances under half
 *    speed; time after game-over never counts;
 *  - the HUD timer can't be read (or reads NaN) while a run is live, or doesn't count
 *    down with live play (judged over the span the HUD was actually sampled: a run whose
 *    samples cover 3 s or more without the seconds dropping fails);
 *  - fewer than 15 s of live play could be covered (30 restarts at most);
 *  - any uncaught page error, or any console error that is not known
 *    environment noise (asset 404s from the Lovable CDN, unreachable Supabase);
 *  - the average frame time is far above the game's baseline recorded from main
 *    (scripts/fixtures/arcade-play-baseline.json, requestAnimationFrame gaps over the
 *    15 s, recorded from main with --record: more than 1.5 × baseline + 4 ms),
 *    or above 33.4 ms (under 30 fps) whatever the baseline says;
 *  - a tracked drawn object moves further between two frames than it physically can
 *    (per-game px-per-tick limits; respawns, new throws/levels and other listed
 *    resets are exempt);
 *  - the arcade play screen (15 Oct 2026, polish-layout/bottom.css) is wrong at any of
 *    375 × 667, 390 × 700, 390 × 844, 430 × 932 or a 1280 × 800 touch-screen laptop window (checked once
 *    per game on its own practice run with the clock frozen, as bottom-clearance-check, so a
 *    game that dies in seconds without input, Hover, stays on its play screen, and no played
 *    run loses its first seconds to the proof): READY off screen or the page scrolls; the game frame's
 *    header (Polish 2) not 52 px at the top (its timer centred, its text 12 px or more but the // Changed with Joe's approval, 1 Dec 2026 (52 px header)
 *    score block's 11 px "Score" / "Best" label); the box
 *    (arena slot) not the full screen width or not starting directly under the header (below
 *    the game's own HUD rows, ABOVE); the arena not the game's world aspect (within 1 px),
 *    not the largest uniform fit of its box, not top-anchored (Tilt, since 15 Oct 2026:
 *    centred vertically, data-arena-centred) and centred across, or its top moving between
 *    sizes (centred worlds excepted); the box or the space below the arena not the screen edge's
 *    black (#070709), or the page behind not that black; the column not ending 16 px
 *    above the bottom, or the lowest control not exactly 16 px above it, whatever the
 *    home-bar inset (at 390x844 also with a 34 px home bar emulated, where the arena must
 *    keep its no-inset size, and with a 47 px notch, where the header must sit just under
 *    the inset and the arena directly under it); a control below the arena under 44 px or
 *    off screen; the play column or the arena canvas not touch-action: none (engine games);
 *    and, as an iPhone 11 home-screen app (fix-up, 15 Oct 2026; scripts/device-emulation.ts:
 *    414 × 896 with 48 / 34 px insets, laid out in WebKit's 848 px viewport, navigator.standalone
 *    and display-mode: standalone), the column and the lowest control (or the box) not ending
 *    16 px above the screen's bottom, the arena not the same size as in Safari on that phone, the
 *    page scrolled, or the box, the world, the scene canvas or a control cut short by any
 *    clipping ancestor (html and body included);
 *    for the ARENA_SCENE_GAMES (15 Oct 2026; since the screen fill-ins of 17 Oct 2026 every
 *    active arcade game, its scene on the play screen itself, out to the screen's edges), the
 *    scene canvas missing, hidden, not filling the play screen, not behind the world, or taking
 *    touches (a point below the world must hit the bare slot); any other game carrying a scene;
 *    the world not centred vertically in its box for Tilt and the four centred fill-in games
 *    (Pinball, Meteor, Scrumper, Gemstone; ARENA_FILL_CENTRED);
 *  - Letterfall: its word list was not cached on the device (IndexedDB) after play.
 *
 * It starts its own Vite dev server unless --url=<origin> is given.
 *
 * --part=k/n plays one of n disjoint groups of games, balanced by how long each
 * game took on a CI runner (CI_SECONDS). CI runs the parts as separate jobs, each
 * still playing one game at a time in its own browser, so every game runs under
 * the same conditions as the recorded baseline (and as a whole run).
 *
 *   bun scripts/arcade-play-check.ts                 # all 22 games (and Letterfall)
 *   bun scripts/arcade-play-check.ts cross flip      # only these game ids
 *   bun scripts/arcade-play-check.ts --part=2/5      # the second of five groups
 *   bun scripts/arcade-play-check.ts --record        # play the same way, judge liveness, rewrite the frame-time baseline
 *   bun scripts/arcade-play-check.ts --url=http://127.0.0.1:5174
 *   bun scripts/arcade-play-check.ts snip --cpu-throttle=4   # a slow runner stand-in (CDP Emulation.setCPUThrottlingRate)
 *                                                         # on every page; frame times are reported, not judged
 *
 * Needs the pre-installed Chromium (/opt/pw-browsers/chromium, or PLAYWRIGHT_CHROMIUM);
 * a missing browser is an environment problem, reported as such.
 */
import { DESKTOP_MODES } from "../src/lib/duel/desktopModes";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"; // readdirSync: Changed with Joe's approval, 13 Nov 2026, vite's memory (viteRssMb)
import { availableParallelism } from "node:os";

import { LL_H, LL_W } from "../src/lib/arcade/landing";
import { FR_H, FR_W } from "../src/lib/arcade/fragile";
import { OM_H, OM_W } from "../src/lib/arcade/onematchView";
import { TF_H, TF_W } from "../src/lib/arcade/tightfit.renderer";
import { ACTIVE_ARCADE_GAMES, ARCADE_FX_SPECS, ARCADE_PLAY_VIEWS, ENGINE_FX_SPECS, ENGINE_GAME_WORLDS } from "../src/lib/arcade/arcadeFxGames.renderer";
import { ARENA_SCENE_GAMES } from "../src/lib/arcade/arenaScene.renderer";
import { ARENA_FILL_CENTRED } from "../src/lib/arcade/arenaFills.renderer";
import { TD_H, TD_W } from "../src/lib/arcade/tenDrop";
import { CLAY_TALL_H, CLAY_W } from "../src/lib/arcade/clayShoot";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { isPlayable } from "../src/lib/duel/catalogue";
import { WORDFALL_META } from "../src/lib/arcade/wordfallWords.meta";
import { freezeClock, gotoRetried, warmUp } from "./browser-load";
import { BROWSER, DEVICE_INIT, IPHONE11_APP, emulateDevice, type Clip } from "./device-emulation";
import { columnFoot, FULL_TABLES } from "./full-table-lib";
import { practiceGameUrl, showPracticeSide } from "./practice-side-lib";
import { allowedCoreCount, procCpu } from "./arcade-perf";

const args = process.argv.slice(2);
const RECORD = args.includes("--record");
/**
 * --desktop (31 Oct 2026, the computer layout): instead of the phone play, every game's live round at
 * 1440×900 and 1920×1080 with a mouse (the desktop layout and its desktop mode, desktopModes.ts), 6 s of
 * scripted clicks and drags each: no errors, the sim ticking, the play screen in its desktop mode (a rotor
 * exactly for `rotate` games), no page scroll, every arena canvas crisp within the pixel-ratio cap of 2,
 * and 60 fps (mean frame gap at most DESKTOP_FRAME_MS). arcade-play-desktop-check.ts runs it in CI.
 */
const DESKTOP = args.includes("--desktop");
const DESKTOP_SIZES: [number, number][] = [[1440, 900], [1920, 1080]];
/** 60 fps: requestAnimationFrame's mean gap, vsync-quantised at 16.7 ms, with 10 % for the odd late frame. */
const DESKTOP_FRAME_MS = (1000 / 60) * 1.1;
const DESKTOP_PLAY_MS = 6000;
/** --cpu-throttle=N: slow every page N× (a CI runner stand-in); frame times are then reported, not judged. */
const CPU_THROTTLE = Number(args.find((a) => a.startsWith("--cpu-throttle="))?.slice(15) ?? 0) || 0;
const URL_ARG = args.find((a) => a.startsWith("--url="))?.slice(6);
const PART_ARG = args.find((a) => a.startsWith("--part="))?.slice(7);
/**
 * Engine games of other categories that draw in their own canvas or board rather than an
 * arcade world (Tenfall, Mixed Signals, Bonk, Pull!). They run on the same engine and feed
 * the same per-frame probe (arcadeFeedback), so every play rule applies (sim tick and HUD
 * timer advance, no errors, frame time, READY on screen), and since 15 Oct 2026 their
 * board sits in the shared arena slot, so the layout proof applies too (ENGINE_PLAY_WORLDS).
 */
// Changed with Joe's approval, 13 Nov 2026: Mixed Signals retired (out of the app), so it is no longer played here.
// Landing Lights (Attention, 18 Dec 2026): a new engine game on the arena, played here like the others.
// One Match (Logic) and Tight Fit (Pattern), 27 Dec 2026: new engine games on the arena.
// Fragile (Speed, 27 Dec 2026): the same.
const ENGINE_PLAY_GAMES = ["tendrop", "whack", "clayshoot", "landing", "fragile", "onematch", "tightfit"] as const;
/** Their world (view) sizes; Bonk's world is its square board. */
const ENGINE_PLAY_WORLDS: Record<(typeof ENGINE_PLAY_GAMES)[number], { width: number; height: number }> = {
  tendrop: { width: TD_W, height: TD_H },
  // Taller worlds batch 2 (16 Oct 2026): the worlds rooms and practice deal today (clashRev 5, clayRev 6).
  whack: { width: 1, height: 1 },
  clayshoot: { width: CLAY_W, height: CLAY_TALL_H },
  landing: { width: LL_W, height: LL_H },
  fragile: { width: FR_W, height: FR_H },
  onematch: { width: OM_W, height: OM_H },
  tightfit: { width: TF_W, height: TF_H },
};
/**
 * New arcade games still practice only (not yet dealt in rooms), played with every rule,
 * the arena-layout proof included (none today: Pinball, the last, is in ACTIVE_ARCADE_GAMES since 14 Oct 2026).
 */
const PRACTICE_PLAY_GAMES: string[] = [];
const ONLY = args.filter((a) => !a.startsWith("--"));
const BASELINE_PATH = new URL("./fixtures/arcade-play-baseline.json", import.meta.url).pathname;
const CHROMIUM = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
const PLAY_MS = 15_000;
const PORT = 5179;

/** Max drawn movement per sim tick, px (world units), where the default (24) is too tight. */
// Jaywalk sidesteps are an instant 26 px column change; Meteor moves a whole cell per step.
const SPEED_LIMIT: Record<string, number> = { curling: 40, cross: 27, flip: 140 /* Changed with Joe's approval, 22 Dec 2026 (flipRev 16: a crystal crossing moves up to 134.1 px a tick by design) */, slice: 32, balltrack: 26.5, snake: 40, orbit: 40, swing: 40 };
const DEFAULT_LIMIT = 24;

/**
 * Seconds each game took on a CI runner (baseline record run of 12 Oct 2026, page load
 * and restarts included), used only to balance --part groups. Unlisted games count 25.
 */
const CI_SECONDS: Record<string, number> = {
  hover: 21, breaker: 21, rally: 32, beat: 21, snake: 46, burst: 21, wavefront: 20, orbit: 35,
  skyline: 56, cross: 24, junction: 24, inkbridge: 21, slice: 22, bintoss: 24, bullseye: 24,
  bubble: 21, flip: 35, swing: 46, snip: 21, tilt: 21, balltrack: 21, matchup: 21,
};

/** Game group k of n (1-based): longest game first onto the lightest group, ties by name. */
function partOf(games: string[], k: number, n: number): string[] {
  const load = Array.from({ length: n }, () => 0);
  const groups: string[][] = Array.from({ length: n }, () => []);
  const cost = (g: string) => CI_SECONDS[g] ?? 25;
  for (const g of [...games].sort((a, b) => cost(b) - cost(a) || a.localeCompare(b))) {
    const i = load.indexOf(Math.min(...load));
    load[i] += cost(g);
    groups[i]!.push(g);
  }
  const order = new Map(games.map((g, i) => [g, i]));
  return groups[k - 1]!.sort((a, b) => order.get(a)! - order.get(b)!);
}

/**
 * In-page extractors: sim state -> tracked drawn points [id, x, y] in world px, plus a
 * "reset" key whose change exempts that frame (respawn, new throw, new level, new crossing…).
 * Runs inside the page, so it is plain JS source; helpers come from window.__mods.
 */
const EXTRACT = String.raw`
(game, s, m) => {
  const P = [];
  const fp = (v) => v / 256;
  let reset = "";
  switch (game) {
    case "hover": P.push(["disc", 0, fp(s.y)]); reset = s.crashed; break;
    // Listed exception: finger-driven paddles and ships sit under the finger by design (the sim
    // sets them to the drag x, so a new touch elsewhere moves them at once); only physics bodies are tracked.
    case "breaker": s.balls.forEach((b, i) => P.push(["ball" + i, fp(b.x), fp(b.y)])); reset = s.balls.length + ":" + s.losses + ":" + s.pause; break;
    // Changed with Joe's approval, 16 Nov 2026 (approved grace respawns count as resets): rallyRev 13 parks a missed ball on
    // the serve spot when a life is left; older revisions have no lives, so their key is as before.
    case "rally": P.push(["ball", fp(s.x), fp(s.y)]); reset = s.dead + ":" + (s.lives ?? ""); break;
    // Pinball: the ball; a drain puts it back in the shooter lane (a reset).
    // pinRev 4 (E4): a ball riding a ramp or the plunge rail is drawn on the ride (not tracked); a ride, a lock and a
    // multiball drain that hands play to another ball each put the ball somewhere new (a reset).
    case "pinball": if (!s.ride) P.push(["ball", fp(s.x), fp(s.y)]); reset = s.lost + ":" + s.live + (s.rev4 ? ":" + s.ride + ":" + s.ramps + ":" + s.locksMade + ":" + s.extras.length : ""); break;
    case "burst": P.push(["player", fp(s.x), 0]); s.balls.forEach((b, i) => P.push(["ball" + i, fp(b.x), fp(b.y)])); reset = s.balls.length + ":" + s.wave + ":" + s.lives; break;
    // The ship is finger-driven (see breaker) and invaders step on a grid; wavRev 2 divers and the boss fly.
    case "wavefront":
      (s.divers ?? []).forEach((d) => P.push(["diver" + d.cell, fp(d.x), fp(d.y)]));
      if (s.boss) P.push(["boss", s.boss.x, 0]);
      reset = s.wave + ":" + (s.divers ?? []).map((d) => d.cell + (d.t > 150 ? "h" : "d")).join(",");
      break;
    // Changed with Joe's approval, 16 Nov 2026 (approved grace respawns count as resets).
    case "orbit": P.push(["rocket", fp(s.x), fp(s.y)]); reset = s.respawns + ":" + s.checkpoint + ":" + s.cur + ":" + (s.autoRespawns ?? 0); break;
    // Changed with Joe's approval, 16 Nov 2026 (approved grace respawns count as resets).
    case "skyline": P.push(["block", fp(s.x), 0]); reset = s.placed + ":" + (s.livesLost ?? 0); break;
    case "inkbridge": if (s.ball) P.push(["ball", fp(s.ball.x), fp(s.ball.y)]); reset = s.level + ":" + s.levels + ":" + s.fails + ":" + s.dropping; break;
    case "bintoss": P.push(["ball", fp(s.x), fp(s.y)]); reset = s.throwIndex + ":" + s.phase; break;
    // Minigolf (30 Oct 2026): the ball; a new hole, water (the ball back where it was played) and holing out move it at once.
    // Speed Pool: every ball on the table; a pot (a ball gone) or a scratch (the cue ball respotted) is a reset.
    case "pool": s.balls.forEach((b) => { if (!b.down) P.push(["ball" + b.id, fp(b.x), fp(b.y)]); }); reset = s.pots + ":" + s.scratches + ":" + s.balls.filter((b) => b.down).length; break;
    // Curling: every stone in play as drawn (the broadcast view's projection); a throw, a stone leaving play and a new stone are resets.
    case "curling": s.x.forEach((x, i) => { if (s.live[i]) { const p = m.curlingRenderer.curlProject(x / 4096, s.y[i] / 4096, m.curlingRenderer.curlViewFor(s.rev)); P.push(["stone" + i, p.sx, p.sy]); } }); reset = s.thrown + ":" + s.live.join("") + ":" + s.phase; break;
    case "minigolf": P.push(["ball", fp(s.x), fp(s.y)]); reset = s.hole + ":" + s.waters + ":" + s.holedTick + ":" + s.phase + ":" + (s.tunnels ?? 0); break;
    case "bubble": if (s.flightColour) P.push(["shot", fp(s.x), fp(s.y)]); reset = s.shots + ":" + s.descents + ":" + s.flightColour; break;
    case "swing":
      // swingRev 24 (the race through the forest, 2 Jan 2027): its view is 820 units across, so its moves are measured at the
      // earlier race's 450 (the same share of the screen, the same limit). A fall, a catch by the bird and a knock are resets.
      if (s.flings !== undefined) {
        const k = 450 / 820;
        P.push(["player", fp(s.x) * k, fp(s.y) * k]);
        if (s.bird) P.push(["bird", fp(s.bx) * k, fp(s.by) * k]);
        reset = s.falls + ":" + s.birds + ":" + s.knocks + ":" + s.mode + ":" + s.bird;
        break;
      }
      P.push(["player", fp(s.x), fp(s.y)]);
      // swingRev 4: the chasing dragon and falling stalactites.
      if (s.chaseX) P.push(["dragon", fp(s.chaseX), fp(s.chaseY)]);
      (s.rocks ?? []).forEach((r, i) => { if (r.phase === 2) P.push(["rock" + i, fp(r.x), fp(r.y)]); });
      // swingRev 14: a restart (a miss or the dragon's catch) puts the hero back on the start ledge and the dragon behind it.
      reset = s.ended + ":" + (s.rocks ?? []).map((r) => r.phase).join("") + ":" + (s.restarts ?? 0);
      break;
    case "snip": P.push(["candy", fp(s.sx), fp(s.sy)]); reset = s.eaten + ":" + s.level; break;
    case "tilt": P.push(["ball", fp(s.x), fp(s.y)]); reset = s.level + ":" + s.mazes + ":" + s.caught; break;
    // snakeRev 9 (expansion E2): the wider grid's columns, and a wormhole trip is a jump by the rules.
    case "snake": { const head = s.body[0] ?? 0; const cols = m.snake.snakeColsOf(s); P.push(["head", m.snake.snakeCol(head, cols) * m.snake.SNAKE_CELL, m.snake.snakeRow(head, cols) * m.snake.SNAKE_CELL]); reset = s.dead + ":" + (s.warpsUsed ?? 0) + ":" + (s.lp?.wraps ?? 0) /* Changed with Joe's approval, 22 Dec 2026 (snakeRev 18: an edge wrap is a jump, like a wormhole) */ + (s.ru && s.body.length > 1 && Math.abs(m.snake.snakeCol(head, cols) - m.snake.snakeCol(s.body[1], cols)) + Math.abs(m.snake.snakeRow(head, cols) - m.snake.snakeRow(s.body[1], cols)) > 1 ? ":" + head : "") /* 31 Dec 2026 (snakeRev 19 keeps no wrap count: a head that is not beside its own neck has just crossed an edge) */; break; }
    case "junction": for (const c of s.cars) P.push(["car" + c.id, fp(c.s), 0]); break;
    case "cross": {
      const C = m.cross;
      const from = C.crossLaneCentre(s.lane), to = C.crossLaneCentre(s.lane + s.hopDir);
      const done = s.hop > 0 ? (C.CROSS_HOP_TICKS - s.hop) / C.CROSS_HOP_TICKS : 0;
      P.push(["walker", fp(C.crossColumnCentreFp(s.col)), s.hop > 0 ? from + (to - from) * done : from]);
      reset = s.crossings + ":" + s.hitTick;
      break;
    }
    case "slice": {
      s.objects.forEach((o, i) => {
        if (s.slicedAt[i] || m.slice.sliceSuppressed(s, o)) return;
        const at = m.slice.sliceObjectAt(o, s.tick, s.slowFrom, s.mayo ?? []);
        if (at) P.push(["o" + i, fp(at.x), fp(at.y)]);
      });
      break;
    }
    case "flip": {
      const lift = s.rev === 2 ? 18 : 14, F = m.flip;
      // flipRev 19 (1 Jan 2027, the lava sprint): where he stands on the screen's own six surfaces, or is between two of them; a stumble can throw him next door.
      if (s.fr) {
        const V = m.flipView, w = V.frWay({ width: 390, height: 792 }), at = V.frPoint(w, s.lane, 0);
        const f = s.to >= 0 ? (s.tick - s.t0) / (s.t1 - s.t0) : 0, to = s.to >= 0 ? V.frPoint(w, s.to, 0) : at;
        P.push(["runner", at.x + (to.x - at.x) * f, at.y + (to.y - at.y) * f]);
        reset = String(s.hits);
        break;
      }
      // flipRev 8: the cave's height changes along the run, so the drawn point comes from the game's own geometry.
      if (s.exp || s.cave) { P.push(["runner", 0, F.flipRunnerPoint(s).y]); break; }
      const target = s.side === 0 ? F.FLIP_FLOOR_Y - lift : F.FLIP_CEIL_Y + lift;
      let y = target;
      if (s.flipT > 0) { const from0 = s.side === 0 ? F.FLIP_CEIL_Y + lift : F.FLIP_FLOOR_Y - lift; const f = 1 - s.flipT / F.FLIP_ARC_TICKS; y = from0 + (target - from0) * f * f * (3 - 2 * f); }
      P.push(["runner", 0, y + s.warpY]);
      break;
    }
    // Letterfall: every tile, falling or settled (drops enter from above the well; ids are stable).
    case "wordfall": s.well.forEach((stack, c) => stack.forEach((t) => P.push(["t" + t.id, c * 60, fp(t.y)]))); reset = s.words + ":" + s.over; break;
    case "balltrack": for (const b of s.balls) if (b.cell >= 0 && b.from >= 0) { const p = m.bt.btArtBallPoint(s, b, m.btRot); P.push(["m" + b.id, p.x, p.y]); } break;
    // Tenfall: every falling tile (ids are stable; a new target clears the lanes).
    case "tendrop": s.tiles.forEach((t) => P.push(["t" + t.id, t.col * 90, fp(t.y)])); reset = s.stage; break;
    default: break; // beat, bullseye, matchup: no continuous movers
  }
  return { P, reset: String(reset) };
}`;

const INIT = String.raw`
window.__arcadeLog = null;
// Frame sampler independent of the game's probe hook (frame times come from here, the sim tick from the probe).
window.__frameGaps = null;
(function sample(last) {
  requestAnimationFrame((t) => { if (window.__frameGaps) window.__frameGaps.push(t - last); sample(t); });
})(performance.now());
window.__arcadeProbe = (state, over) => {
  const log = window.__arcadeLog;
  if (!log) return;
  const now = performance.now();
  try {
    const x = window.__extract(log.game, state, window.__mods);
    log.frames.push({ t: now, tick: state.tick, over, P: x.P, reset: x.reset });
  } catch (e) { log.errors.push(String(e && e.stack || e).slice(0, 300)); }
};
`;

interface Frame { t: number; tick: number; over: boolean; P: [string, number, number][]; reset: string }
interface Result {
  game: string;
  ok: boolean;
  problems: string[];
  ticks: number;
  timer: [number, number];
  meanFrameMs: number;
  maxStep: number;
  maxStepAt: string;
}

const NOISE = [/Failed to load resource/i, /\[sound\]/i, /ERR_TUNNEL/i, /supabase/i, /intro demo/i, /fetch failed/i, /net::ERR/i, /WebSocket/i, /realtime/i];

function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  if (URL_ARG) return { origin: URL_ARG.replace(/\/$/, ""), proc: null };
  // An 8 GB heap for this check's dev server (20 Nov 2026, Joe's brief J1; 4 GB from 5 Nov 2026, a stopgap as
  // app-shell-check's): on CI it sat at 1.9 GB of Node's ~2.2 GB default heap all run (the dev-server capture,
  // ci-results/dev-server), slowing pages until Hover's load timed out in the desktop pass (arcade-play-desktop-check
  // runs this script). The first-deal compile spike that drives it is on the later list. Runners have 16 GB.
  const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], {
    stdio: "ignore",
    detached: true,
    env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --max-old-space-size=8192`.trim() },
  });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${origin}/practice`);
      if (r.ok) return { origin, proc };
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("dev server did not start");
}

/**
 * Changed with Joe's approval, 13 Nov 2026 (checks and infrastructure, item 2, Joe's choice "restart when large"): between games the desktop pass
 * restarts its dev server when vite's own memory has passed RESTART_RSS_MB, then warms the fresh server (unmeasured)
 * before the next game, so no game is ever measured on a cold server. Why: its server once ran out of memory late in
 * play25 (about 3.9 GB, slow growth over a long run). Measured locally (13 Nov 2026): one server peaked at 3,239 MB
 * RSS for the whole part, and a fresh one reaches ~3.4–3.5 GB within its first game (the first-deal compile), each
 * restart costing ~45 s, so restarting before every game would take play25 past its time limit with no lower peak.
 * A production preview can't serve this check: the page imports the games' source (/src/lib/arcade/*.ts) through the
 * dev server. The phone passes keep one server (their frame-time baseline was recorded on one long-lived server).
 */
const RESTART_BETWEEN_GAMES = DESKTOP && !URL_ARG;
/**
 * Changed with Joe's approval, 13 Nov 2026: the line above which the desktop pass restarts its dev server between games (vite's RSS, MB).
 * Changed with Joe's approval, 20 Nov 2026 (brief J1): 7 GB (was 3.6 GB), under the 8 GB heap above, now the runners have 16 GB.
 */
const RESTART_RSS_MB = 7000;

/** Changed with Joe's approval, 13 Nov 2026: the resident memory (MB) of the vite process in the server's process group (not npx or esbuild). */
function viteRssMb(proc: ChildProcess | null): number | null {
  if (!proc?.pid) return null;
  let best: number | null = null;
  try {
    for (const pid of readdirSync("/proc")) {
      if (!/^\d+$/.test(pid)) continue;
      try {
        const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
        const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
        if (Number(fields[2]) !== proc.pid) continue; // its process group
        const cmd = readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0");
        if (!cmd.some((c) => /[\\/]vite(\.js)?$/.test(c) || /node_modules[\\/]\.bin[\\/]vite$/.test(c)) || !cmd.includes("dev")) continue;
        if (cmd.some((c) => /(^|[\\/])(npx|npm)(\.c?js)?$/.test(c))) continue; // the npx wrapper
        const rss = /VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, "utf8"));
        if (rss) best = Math.max(best ?? 0, Math.round(Number(rss[1]) / 1024));
      } catch { /* gone */ }
    }
  } catch {
    return null; // no /proc
  }
  return best;
}

/** Changed with Joe's approval, 13 Nov 2026 (the restart above): stops the server's whole process group and waits until its port answers no more. */
async function stopServer(proc: ChildProcess | null, origin: string): Promise<void> {
  if (!proc?.pid) return;
  try { process.kill(-proc.pid, "SIGTERM"); } catch { /* already gone */ }
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(`${origin}/practice`, { signal: AbortSignal.timeout(1000) });
    } catch {
      return;
    }
    if (i === 20) try { process.kill(-proc.pid, "SIGKILL"); } catch { /* gone */ }
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function main() {
  if (!existsSync(CHROMIUM)) {
    console.log(`FAIL: environment: no Chromium at ${CHROMIUM} (set PLAYWRIGHT_CHROMIUM)`);
    process.exit(1);
  }
  const { chromium } = await import("playwright");
  // Changed with Joe's approval, 13 Nov 2026: retired games can't be opened in Practice any more (Letterfall was played from its Retired section).
  let games = [...ACTIVE_ARCADE_GAMES, ...PRACTICE_PLAY_GAMES, ...Object.keys(ENGINE_GAME_WORLDS), ...ENGINE_PLAY_GAMES].filter((g) => isPlayable(g) && (ONLY.length === 0 || ONLY.includes(g)));
  if (PART_ARG) {
    const [k, n] = PART_ARG.split("/").map(Number) as [number, number];
    if (!(n >= 1 && k >= 1 && k <= n)) {
      console.log(`FAIL: bad --part=${PART_ARG} (expected k/n with 1 <= k <= n)`);
      process.exit(1);
    }
    games = partOf(games, k, n);
    console.log(`part ${k}/${n}: ${games.join(", ")}`);
  }
  if (DESKTOP) {
    const bad = desktopCpuProofs();
    if (bad.length) {
      for (const b of bad) console.log(`FAIL probe: ${b}`);
      console.log(`FAIL: the runner CPU probe (${bad.length})`);
      process.exit(1);
    }
  }
  const baseline: Record<string, number> = existsSync(BASELINE_PATH) ? JSON.parse(readFileSync(BASELINE_PATH, "utf8")) : {};
  // Changed with Joe's approval, 13 Nov 2026: `proc` is let (the desktop pass replaces it between games, RESTART_BETWEEN_GAMES).
  let { origin, proc } = await startServer();
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const results: Result[] = [];
  let peakRssMb = 0;
  let restarts = 0;
  try {
    // Compile the app once, unmeasured, so the first game's load does not race the cold dev server.
    // Changed with Joe's approval, 1 Dec 2026: warm what the first game's measured load loads (its ?game= intro, Ready and play screen), not just the catalogue tile.
    if (games.length)
      await warmUp(browser, practiceGameUrl(origin, games[0]!), async (page) => {
        const ready = page.getByRole("button", { name: /^Ready/ });
        await ready.waitFor({ timeout: 180_000 });
        await ready.click();
        await page.locator("[data-arcade-play] [data-game-stage]").first().waitFor({ timeout: 180_000 });
      });
    for (const [index, game] of games.entries()) {
      // Changed with Joe's approval, 13 Nov 2026: past RESTART_RSS_MB, a fresh dev server, warmed (unmeasured) before this desktop game is played.
      const before = RESTART_BETWEEN_GAMES && index > 0 ? viteRssMb(proc) : null;
      if (before !== null && before > RESTART_RSS_MB) {
        const started = Date.now();
        await stopServer(proc, origin);
        ({ origin, proc } = await startServer());
        await warmUp(browser, `${origin}/practice`, (page) => practiceGameButton(page, game, 180_000).then(() => undefined));
        restarts += 1;
        console.log(`  dev server restarted before ${game}: vite at ${before} MB, over the ${RESTART_RSS_MB} MB line; fresh server warmed in ${Math.round((Date.now() - started) / 1000)} s (now ${viteRssMb(proc) ?? "?"} MB)`);
      }
      const r = DESKTOP ? await desktopPlayJudged(browser, origin, game) : await playOne(browser, origin, game, baseline[game]);
      results.push(r);
      // Changed with Joe's approval, 13 Nov 2026: vite's memory after each game (printed only; nothing is judged on it).
      const rss = viteRssMb(proc);
      if (rss !== null) peakRssMb = Math.max(peakRssMb, rss);
      // Progress as each game finishes (the full summary follows at the end).
      console.log(`[${index + 1}/${games.length}] ${r.ok ? "ok  " : "FAIL"} ${game}${rss !== null ? ` (dev server ${rss} MB)` : ""}${r.problems.length ? `: ${r.problems[0]}` : ""}`);
    }
  } finally {
    await browser.close();
    if (proc?.pid) try { process.kill(-proc.pid); } catch { /* already gone */ }
  }
  // Changed with Joe's approval, 13 Nov 2026: the run's memory line.
  if (peakRssMb) console.log(`dev server memory: peak ${peakRssMb} MB after a game; ${restarts} restart(s) over the ${RESTART_RSS_MB} MB line${RESTART_BETWEEN_GAMES ? "" : " (restarts only in the desktop pass)"}`);
  for (const r of results) {
    console.log(`${r.ok ? "ok  " : "FAIL"} ${r.game.padEnd(10)} runs ${String((r as Result & { runs?: number }).runs ?? 0).padStart(2)} · ticks ${String(r.ticks).padStart(4)} · timer ${r.timer[0]}→${r.timer[1]} s · frame ${r.meanFrameMs.toFixed(1)} ms (baseline ${baseline[r.game]?.toFixed(1) ?? "—"}) · max step ${r.maxStep.toFixed(1)} px/tick${r.maxStepAt ? ` (${r.maxStepAt})` : ""}${r.problems.length ? `\n       ${r.problems.join("\n       ")}` : ""}`);
  }
  if (DESKTOP) {
    const failedDesktop = results.filter((r) => !r.ok);
    if (failedDesktop.length) {
      console.log(`FAIL: ${failedDesktop.length} of ${results.length} arcade games on the desktop layout: ${failedDesktop.map((r) => r.game).join(", ")}`);
      process.exit(1);
    }
    console.log(`Arcade play, desktop: ${results.length} of ${results.length} games at ${DESKTOP_SIZES.map(([w, h]) => `${w}x${h}`).join(" and ")} in their desktop mode, live, error-free, crisp, at 60 fps (mean frame ≤ ${DESKTOP_FRAME_MS.toFixed(1)} ms)`);
    return;
  }
  if (RECORD && results.some((r) => !r.ok)) {
    console.log(`FAIL: not recording the frame-time baseline: ${results.filter((r) => !r.ok).map((r) => r.game).join(", ")} failed (a baseline needs every game live)`);
  } else if (RECORD) {
    const next = { ...baseline };
    for (const r of results) next[r.game] = Math.round(r.meanFrameMs * 10) / 10;
    writeFileSync(BASELINE_PATH, JSON.stringify(next, null, 1) + "\n");
    console.log(`recorded frame-time baseline for ${results.length} games -> ${BASELINE_PATH}`);
  }
  const failed = results.filter((r) => !r.ok);
  if (failed.length) {
    console.log(`FAIL: ${failed.length} of ${results.length} arcade games: ${failed.map((r) => r.game).join(", ")}`);
    process.exit(1);
  }
  console.log(`Arcade play: ${results.length} of ${results.length} games covered 15 s of live play, advanced, timed, error-free, within frame-time and movement limits`);
}

/** Px from the bottom of the visible screen to the end of an arcade play column and its lowest control (15 Oct 2026). */
const ARCADE_BOTTOM_PX = 16;
/**
 * The game frame's header (Polish 2, 24 Oct 2026): at the top (or the notch's inset), 52 px, the box // Changed with Joe's approval, 1 Dec 2026 (52 px header)
 * directly under it. Until then one 44 px row 4 px down with 4 px to the box.
 */
const HEADER_TOP_PX = 0;
const HEADER_ROW_PX = 52; // Changed with Joe's approval, 1 Dec 2026 (52 px header)
/** The header's smallest text: 12 px, as before the frame. */
const HEADER_MIN_TEXT_PX = 12;
/** The one exception: the score block's "Score" / "Best" label, 11 px by the frame's spec (game-frame.css). */
const SCORE_LABEL_MIN_PX = 11;
/** The game's own HUD rows between the header and the box (presentation-geometry-check's ABOVE). */
// Ball Tracker: its 36px HUD pill strip since 3 Nov 2026 (BT_HUD_H).
const ABOVE_PX: Record<string, number> = { snip: 24, tendrop: 56, whack: 10 + 36 * 1.1 + 10 + 4 + 8 + 20 + 8, clayshoot: 0, balltrack: 36 };
/** Games whose strip above the board is in the arena's side panel instead (P4 desktop size PR 1, ballTrack.tsx stripInPanel). (Changed with Joe's approval, 29 Nov 2026) */
const STRIP_IN_PANEL = new Set<string>(["balltrack"]); // Changed with Joe's approval, 29 Nov 2026
/** The screen edge's black (--screen-edge), every gap on an arcade play screen. */
const EDGE_RGB = "rgb(7, 7, 9)";

/** Viewports the arena layout is proved at: four phones and a laptop window. */
const LAYOUT_VIEWPORTS: [number, number][] = [[375, 667], [390, 700], [390, 844], [430, 932], [1280, 800]];

/**
 * Sets a layout viewport. The 1280×800 window is proved as a touch-screen laptop (a coarse pointer,
 * CDP touch emulation, which stays on for the rest of the proof page), so it keeps the phone layout
 * proved here; a mouse-and-keyboard window that wide gets the desktop layout instead (17 Oct 2026,
 * polish-layout/desktop.css), proved by desktop-geometry-check. Phone sizes are below its width either way.
 */
const touchPages = new WeakSet<import("playwright").Page>();
async function layoutSize(page: import("playwright").Page, w: number, h: number): Promise<void> {
  if (w >= 1180 && !touchPages.has(page)) {
    touchPages.add(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  }
  await page.setViewportSize({ width: w, height: h });
}

/**
 * Let a resized layout settle: a few frames of the draw loop, which sizes the canvas to its box.
 * The layout page's clock is frozen (page.clock.pauseAt), which also holds requestAnimationFrame,
 * so the frames are run by hand: five passes of 40 ms of fake time, two or three frames and sim ticks a pass
 * (19 Dec 2026: five, so a slow-settling arena's canvas catches up), a fraction of a second of play a resize, so even
 * Hover (which crashes within 1.5 s without input) stays on its play screen.
 */
const nextFrames = async (page: import("playwright").Page) => {
  // Changed with Joe's approval, 19 Dec 2026: five passes, not one (Outpost's arena settles over two frames at 390x844 and its canvas follows a frame later).
  for (let pass = 0; pass < 5; pass++) {
    await page.clock.runFor(40);
    await page.waitForTimeout(60);
  }
};

/** READY must be on screen without scrolling at every layout viewport. */
async function readyFits(page: import("playwright").Page, problems: string[]): Promise<void> {
  for (const [w, h] of LAYOUT_VIEWPORTS) {
    await layoutSize(page, w, h);
    await nextFrames(page);
    const box = await page.getByRole("button", { name: /^Ready/ }).boundingBox();
    if (!box || box.y < 0 || box.y + box.height > h + 0.5) problems.push(`layout ${w}x${h}: READY not fully on screen`);
  }
  await page.setViewportSize({ width: 390, height: 700 });
  await nextFrames(page);
}

/**
 * Every game in its 2D view, which is what a weak phone gets (24 Dec 2026: 3D is on for the games in THREE_ENGINE_GAMES). The
 * frame limit below judges that view only: a machine with no graphics chip cannot judge 3D speed. That the 3D view starts,
 * draws and falls back is three-switch-check's; its speed is for a phone.
 */
const FLAT_INIT = "\nwindow.__DUELZ_3D__ = [];\n";

/** In-page: the play screen's header, box, arena, controls and colours. */
function playScreen() {
  const box = (el: Element | null) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  };
  const stage = document.querySelector("[data-game-stage]");
  const slot = stage?.querySelector("[data-arena-slot]") ?? null;
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the game frame restyle): in the arena a rotate
  // game's world (Cue Ball, desktopModes.ts) is turned 90° inside the slot's rotor (lib/gameFrame/arena.ts), so the
  // world is the slot's own or its rotor's; `turned` says which.
  const arena = slot?.querySelector(":scope > [data-game-arena], :scope > [data-arena-rotor] [data-game-arena]") ?? null;
  const turned = Boolean(arena?.closest("[data-arena-rotor]"));
  // A turned world's upright score strip (ArcadeCanvasStage's `hud`) sits above its box.
  const hudStrip = stage?.querySelector("[data-arena-hud]") ?? null;
  // …then the column's own gap between its children, when the strip and the box are siblings (else none).
  const hudGap = hudStrip && slot && hudStrip.parentElement === slot.parentElement ? Number.parseFloat(getComputedStyle(slot.parentElement!).rowGap) || 0 : 0;
  const hudBottom = hudStrip ? hudStrip.getBoundingClientRect().bottom + hudGap : null;
  const canvas = arena ? (arena instanceof HTMLCanvasElement ? arena : arena.querySelector("canvas:not([data-three-view])")) : null; // the game's own canvas: a 3D view's is wider than its world on purpose
  const below = slot ? [...(stage?.querySelectorAll("button, [data-game-controls]") ?? [])].filter((b) => slot.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING && !slot.contains(b) && b.getBoundingClientRect().height > 0) : [];
  const column = document.querySelector("[data-game-column]");
  const pad = column ? Number.parseFloat(getComputedStyle(column).paddingBottom) : 0;
  const header = document.querySelector("[data-arcade-header]");
  // The arena (15 Nov 2026, lib/gameFrame/arena.ts): no header; the one timer is in the side panel.
  const arenaPanelEl = document.querySelector("[data-arena-panel], .dk-room-panel");
  const timer = (header ?? arenaPanelEl)?.querySelector("[role='timer']") ?? null;
  const texts = header ? [...header.querySelectorAll("*")].filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim())) : [];
  // The score block's label ("Score" / "Best") is the only header text allowed under 12 px (Polish 2: 11 px).
  const scoreLabels = texts.filter((el) => el.matches(".game-frame-score-label"));
  const otherTexts = texts.filter((el) => !el.matches(".game-frame-score-label"));
  const doc = document.scrollingElement!;
  const shell = document.querySelector("[data-arcade-play]");
  // The box, the world and every control, each with the lowest point a clipping ancestor lets it draw to.
  const clipBottom = (window as unknown as { __clipBottom: (el: Element) => Clip }).__clipBottom;
  const clips: { what: string; bottom: number; clip: Clip }[] = [];
  if (slot) clips.push({ what: "arena box", bottom: slot.getBoundingClientRect().bottom, clip: clipBottom(slot) });
  if (arena) clips.push({ what: "world", bottom: arena.getBoundingClientRect().bottom, clip: clipBottom(arena) });
  // Arena scenes (15 Oct 2026): the scene canvas fills the box, so its bottom is the box's.
  const sceneEl = shell?.querySelector(":scope > [data-arena-scene]") ?? null;
  if (sceneEl) clips.push({ what: "scene canvas", bottom: sceneEl.getBoundingClientRect().bottom, clip: clipBottom(sceneEl) });
  for (const b of below) clips.push({ what: `control "${b.getAttribute("aria-label") ?? b.getAttribute("data-game-controls") ?? (b.textContent ?? "").trim().slice(0, 24)}"`, bottom: b.getBoundingClientRect().bottom, clip: clipBottom(b) });
  const arenaBox = arenaPanelEl ? arenaPanelEl.getBoundingClientRect() : null;
  // The HUD band the slot declares cut on the arena (lib/gameFrame/hudBands.ts, world units), out of view by design: the world's visible part starts that far down its box and ends that far up. (Changed with Joe's approval, 29 Nov 2026)
  const slotStyle = slot ? getComputedStyle(slot) : null; // Changed with Joe's approval, 29 Nov 2026
  const cutK = arena ? arena.getBoundingClientRect().height / (Number(slotStyle?.getPropertyValue("--arena-h").trim()) || Infinity) : 0; // Changed with Joe's approval, 29 Nov 2026
  const cut = { top: Number(slotStyle?.getPropertyValue("--arena-crop").trim() || 0) * cutK, bottom: Number(slotStyle?.getPropertyValue("--arena-crop-b").trim() || 0) * cutK }; // Changed with Joe's approval, 29 Nov 2026
  return {
    speedSurface: slot?.matches("[data-td-lane][data-arena-fill]") ? "tendrop" : slot?.matches("[data-bonk-lawn-slot][data-arena-fill]") ? "whack" : null,
    noFooterMask: slot && getComputedStyle(slot, "::after").display === "none",
    inputBox: (arena?.querySelector(".puzzle-board") ?? arena)?.getBoundingClientRect().toJSON(),
    cut, // Changed with Joe's approval, 29 Nov 2026
    arenaPanel: arenaBox ? { x: arenaBox.x, y: arenaBox.y, w: arenaBox.width, h: arenaBox.height } : null,
    timers: document.querySelectorAll("[role='timer']").length,
    turned,
    hudBottom,
    clips,
    scrolled: doc.scrollTop,
    standalone: (navigator as Navigator & { standalone?: boolean }).standalone === true,
    displayMode: matchMedia("(display-mode: standalone)").matches ? "standalone" : "browser",
    /** A slot whose world takes all of it (portraitFill; never on the arena beside the side panel). */
    slotFill: slot?.hasAttribute("data-arena-fill") ?? false,
    fill: arena?.hasAttribute("data-fill-slot") ?? false, // Changed with Joe's approval, 19 Dec 2026 (a [data-fill-slot] arena is judged against its slot)
    // Changed for the full-bleed arenas (21 Dec 2026): the world the slot declares (--arena-w, --arena-h), the one arena-world-check judges.
    declared: (() => { const cs = slot ? getComputedStyle(slot) : null; const v = (axis: "w" | "h") => Number((cs?.getPropertyValue(`--arena-view-${axis}`).trim() || cs?.getPropertyValue(`--arena-${axis}`).trim()) ?? ""); const w = v("w"), h = v("h"); return w > 0 && h > 0 ? { w, h } : null; })(),
    slot: box(slot), arena: box(arena), canvas: box(canvas), slots: stage?.querySelectorAll("[data-arena-slot]").length ?? 0,
    // Arena scenes (15 Oct 2026): the game's own scenery canvas behind the world, if any.
    scene: (() => {
      const el = shell?.querySelector(":scope > [data-arena-scene]");
      if (!el || !arena) return null;
      const cs = getComputedStyle(el);
      const a = arena.getBoundingClientRect();
      const centre = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      return {
        box: box(el), shell: box(shell), display: cs.display, pointer: cs.pointerEvents,
        behind: Boolean(centre && centre !== el && arena.contains(centre)),
        hit: (() => {
          const s = slot!.getBoundingClientRect(), a = arena.getBoundingClientRect();
          if (s.bottom - a.bottom < 4) return "none";
          const top = document.elementFromPoint(s.left + s.width / 2, (a.bottom + s.bottom) / 2);
          return top === el ? "scene" : top === slot || top === slot?.parentElement ? "slot" : top?.tagName ?? "nothing";
        })(),
      };
    })(),
    header: box(header), timer: box(timer), smallestText: Math.min(...otherTexts.map((el) => Number.parseFloat(getComputedStyle(el).fontSize))),
    scoreLabel: scoreLabels.length ? Math.min(...scoreLabels.map((el) => Number.parseFloat(getComputedStyle(el).fontSize))) : null,
    colours: {
      slot: slot ? getComputedStyle(slot).backgroundColor : "",
      below: slot ? getComputedStyle(slot, "::after").backgroundColor : "",
      shell: shell ? getComputedStyle(shell).backgroundColor : "missing",
      html: getComputedStyle(document.documentElement).backgroundColor,
      body: getComputedStyle(document.body).backgroundColor,
    },
    fillW: slot ? Number.parseFloat(getComputedStyle(slot, "::after").width) : 0,
    columnEnd: column ? column.getBoundingClientRect().bottom - pad : 0, pad,
    controls: below.filter((b) => b.tagName === "BUTTON").map((b) => box(b)!),
    lowest: Math.max(0, ...below.map((b) => b.getBoundingClientRect().bottom)),
    scroll: doc.scrollHeight - doc.clientHeight,
    // Only elements that take touches count (Tenfall, Pull! and Bonk draw on a pointer-events: none canvas).
    touch: [canvas, stage?.querySelector("[data-play-area]") ?? arena?.querySelector(".puzzle-board") ?? null].filter((el) => !el || getComputedStyle(el).pointerEvents !== "none").map((el) => (el ? getComputedStyle(el).touchAction : "missing")),
  };
}

/** Games whose world is centred vertically in its box (ArcadeCanvasStage centreWorld). */
const CENTRED_WORLDS = new Set<string>(["tilt", ...ARENA_FILL_CENTRED]);

/**
 * The live arcade play screen at every layout viewport: the compact header, the edge-to-edge
 * box, the world's aspect at the largest uniform scale that fits it, top-anchored at a fixed
 * edge, every gap black, the column and the lowest control 16 px up, controls 44 px or more.
 */
export async function arenaFits(page: import("playwright").Page, game: string, problems: string[], historicalSpeed = false): Promise<void> {
  // The live round's play view where it differs from the effects world (ARCADE_PLAY_VIEWS, 3 Nov 2026: Swish, Flightpath, Crazy Golf).
  const spec = ({ ...ARCADE_FX_SPECS, ...ARCADE_PLAY_VIEWS, ...ENGINE_FX_SPECS, ...ENGINE_PLAY_WORLDS } as Record<string, { width: number; height: number }>)[game];
  if (!spec) {
    problems.push(`layout: no world size for ${game}`);
    return;
  }
  const engine = game in ENGINE_GAME_WORLDS || (ENGINE_PLAY_GAMES as readonly string[]).includes(game);
  const tops: number[] = [];
  /** Tilt's world sits centred vertically in its box (data-arena-centred, 15 Oct 2026); every other world is top-anchored. */
  const centred = CENTRED_WORLDS.has(game);
  for (const [w, h] of LAYOUT_VIEWPORTS) {
    await layoutSize(page, w, h);
    await nextFrames(page);
    let m = await page.evaluate(playScreen);
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the game frame restyle): the 1280×800 touch window
    // switches the whole layout to the arena (a re-render, the side panel portalled in, then the draw loop sizing the
    // canvas), which a slow runner doesn't finish in one settle. It settles until two reads agree (at most 8 more
    // passes, 40 ms of the frozen clock each, this window only, so Hover still stays on its play screen); every assertion
    // below is judged on that settled layout, as before.
    for (let pass = 0; w >= 1024 && pass < 8; pass++) {
      await nextFrames(page);
      const again = await page.evaluate(playScreen);
      const same = JSON.stringify([again.slot, again.arena, again.canvas, again.arenaPanel]) === JSON.stringify([m.slot, m.arena, m.canvas, m.arenaPanel]);
      m = again;
      if (same) break;
    }
    const at = `layout ${w}x${h}`;
    if (m.slots !== 1 || !m.slot || !m.arena) {
      problems.push(`${at}: expected one arena slot holding the arena (slots ${m.slots})`);
      continue;
    }
    const { slot, arena } = m;
    // The world's visible part: its box less the declared HUD band (the whole box off the arena or with no band). (Changed with Joe's approval, 29 Nov 2026)
    const seen = { y: arena.y + m.cut.top, h: arena.h - m.cut.top - m.cut.bottom }; // Changed with Joe's approval, 29 Nov 2026
    if (m.scroll > 0) problems.push(`${at}: page scrolls by ${m.scroll} px`);
    // Changed with Joe's approval, 15 Nov 2026 (sideways tablets get the arena): the 1280×800 touch laptop is the arena
    // (lib/gameFrame/arena.ts): no header, the one timer in the side panel, the box from the top and left of the panel.
    const inArena = Boolean(m.arenaPanel) && w >= 1024 && w > h;
    if (inArena) {
      if (m.header) problems.push(`${at}: a header in the arena (the panel carries it)`);
      if (!m.timer || m.timers !== 1 || m.timer.x < m.arenaPanel!.x - 0.5) problems.push(`${at}: the arena's timer is not the one timer, in the panel`);
    } else {
    if (!m.header || Math.abs(m.header.y - HEADER_TOP_PX) > 0.5 || Math.abs(m.header.h - HEADER_ROW_PX) > 0.5) problems.push(`${at}: header ${m.header ? `${m.header.h.toFixed(1)} px tall at ${m.header.y.toFixed(1)}` : "missing"}, want one ${HEADER_ROW_PX} px row ${HEADER_TOP_PX} px down`);
    // Changed with Joe's approval, 19 Dec 2026 (the signed Hybrid A header, #760): the timer ring is the 46 px slot at the header's left, 8 px in from the screen's edge, no longer centred.
    if (!m.timer || Math.abs(m.timer.x - 8) > 1 || Math.abs(m.timer.w - 46) > 1) problems.push(`${at}: header timer ring not the 46 px slot 8 px from the left edge`);
    }
    if (!(m.smallestText >= HEADER_MIN_TEXT_PX)) problems.push(`${at}: header text ${m.smallestText} px, want ${HEADER_MIN_TEXT_PX} px or more`);
    if (m.scoreLabel !== null && !(m.scoreLabel >= SCORE_LABEL_MIN_PX)) problems.push(`${at}: the score label ${m.scoreLabel} px, want ${SCORE_LABEL_MIN_PX} px or more`);
    // Changed with Joe's approval, 15 Nov 2026 (turned worlds judged turned): a turned world's box starts under its
    // upright score strip (and the column's gap); it is centred in its box rather than top-anchored, its shape held to arena-world-check's
    // 2.5 px (the rotor's whole-pixel rounding) and its black fill measured on the turned box. Upright worlds as before.
    // Speed redesign uses all of the slot, with coordinates mapped to the rendered surface.
    const speed = !historicalSpeed && (game === "whack" || game === "tendrop");
    if (m.speedSurface !== (speed ? game : null)) problems.push(`${at}: unexpected Speed surface ${m.speedSurface}`);
    const boxTop = m.turned && m.hudBottom !== null ? m.hudBottom : (inArena ? 0 : HEADER_TOP_PX + HEADER_ROW_PX) + (inArena && STRIP_IN_PANEL.has(game) ? 0 : (game === "whack" && m.speedSurface === game ? 64 : ABOVE_PX[game] ?? 0)); // Bonk's signed 64 px Now / Next banner (Dec 2026). // Changed with Joe's approval, 29 Nov 2026 (Ball Tracker's strip in the arena's panel)
    if (Math.abs(slot.y - boxTop) > 0.5) problems.push(`${at}: box starts at ${slot.y.toFixed(1)} px, want ${boxTop.toFixed(1)} (${m.turned ? "under the turned world's score strip" : inArena ? "the top, no header in the arena" : "4 px under the header"}${!m.turned && ABOVE_PX[game] ? " and the game's HUD" : ""})`);
    if (inArena) {
      if (slot.x < -0.5 || slot.x + slot.w > m.arenaPanel!.x + 0.5) problems.push(`${at}: box ${slot.x.toFixed(1)}..${(slot.x + slot.w).toFixed(1)} px runs under the arena panel (from ${m.arenaPanel!.x.toFixed(1)})`);
    } else if (Math.abs(slot.x) > 0.5 || Math.abs(slot.w - w) > 0.5) problems.push(`${at}: box ${slot.x.toFixed(1)}..${(slot.x + slot.w).toFixed(1)} px, want the full ${w} px width`);
    if (engine && m.touch.some((t) => t !== "none")) problems.push(`${at}: arena canvas / play area touch-action ${m.touch.join(" / ")}, want none`);
    if (m.turned && !inArena) problems.push(`${at}: the world is turned outside the arena`);
    // A turned world's on-screen box has the world's aspect swapped (the rotor's 90°).
    const [aw, ah] = m.turned ? [spec.height, spec.width] : [spec.width, spec.height];
    if (speed && m.speedSurface === game) {
      const input = m.inputBox;
      if (!input || Math.max(Math.abs(input.x-slot.x), Math.abs(input.y-slot.y), Math.abs(input.width-slot.w), Math.abs(input.height-slot.h)) > 1)
        problems.push(`${at}: live input does not fill the Speed slot`);
      if (m.turned || !m.noFooterMask || Math.abs(arena.w-slot.w)>1 || Math.abs(arena.h-slot.h)>1)
        problems.push(`${at}: expected an unmasked full-slot Speed board`);
    } else if (m.fill) {
      // Changed with Joe's approval, 19 Dec 2026: a [data-fill-slot] arena (Roofbound, Puck Rush, Vertigo) fills its slot, so it is judged against the slot, not the world's aspect.
      // It fills the slot's height; and its width too, or, where the slot is wider than the world (the sideways arena), the world's aspect.
      const fillsWidth = Math.abs(arena.w - slot.w) <= 1;
      // Changed for the full-bleed arenas (21 Dec 2026): where the slot is wider than the world, a filling arena keeps the ratio of the
      // world its slot declares (arena-world-check proves that), which for Tempo, Swish, Ringer and Flightpath is not the effects spec's.
      const aspectOk = Math.abs(arena.h - (arena.w * ah) / aw) <= (m.turned ? 2.5 : 1) || (!!m.declared && Math.abs(arena.h - (arena.w * m.declared.h) / m.declared.w) <= 2.5);
      if (Math.abs(arena.h - slot.h) > 1 || !(fillsWidth || aspectOk)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} does not fill its ${slot.w.toFixed(1)}x${slot.h.toFixed(1)} slot`);
    } else if (FULL_TABLES.has(game) && m.slotFill) {
      // Changed with Joe's approval, 24 Dec 2026: a card table runs to the bottom edge as signed, so it is judged against its slot, both ways.
      if (Math.abs(arena.w - slot.w) > 1 || Math.abs(arena.h - slot.h) > 1) problems.push(`${at}: table ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} does not fill its ${slot.w.toFixed(1)}x${slot.h.toFixed(1)} slot`);
    } else if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
    if (arena.w > slot.w + 0.5 || seen.h > slot.h + 0.5) problems.push(`${at}: arena overflows its slot`); // Changed with Joe's approval, 29 Nov 2026 (the visible part)
    if (arena.w < slot.w - 1 && seen.h < slot.h - 1) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the largest fit in ${slot.w.toFixed(1)}x${slot.h.toFixed(1)}`); // Changed with Joe's approval, 29 Nov 2026 (the visible part)
    if (centred || m.turned) {
      // The play-centred fill-in games round their offset down to a whole pixel (17 Oct 2026): within 1 px.
      if (Math.abs(seen.y - slot.y - (slot.h - seen.h) / 2) > (game === "tilt" ? 0.5 : 1)) problems.push(`${at}: arena not centred vertically in its slot`); // Changed with Joe's approval, 29 Nov 2026 (the visible part)
    } else if (Math.abs(seen.y - slot.y) > 0.5) problems.push(`${at}: arena not top-anchored in its slot`); // Changed with Joe's approval, 29 Nov 2026 (the visible part)
    if (Math.abs(arena.x - slot.x - (slot.w - arena.w) / 2) > 0.5) problems.push(`${at}: arena not centred across its slot`);
    if (m.canvas && (Math.abs(m.canvas.w - arena.w) > 1 || Math.abs(m.canvas.h - arena.h) > 1)) problems.push(`${at}: canvas does not fill the arena`);
    // Changed for the full-bleed arenas (21 Dec 2026): a [data-fill-slot] arena with no scene canvas draws the whole play area itself (the
    // Reactor, Outpost, Night Shift and the redrawn Swish, Ringer, Flightpath and Swerve), so there is no scenery to require; one that does draw a scene is still judged.
    if (!m.speedSurface && (ARENA_SCENE_GAMES as readonly string[]).includes(game) && !(m.fill && !m.scene)) {
      const sc = m.scene;
      if (!sc || !sc.box) problems.push(`${at}: no arena scene canvas`);
      else {
        if (sc.display === "none") problems.push(`${at}: arena scene hidden on the play screen`);
        const scr = sc.shell ?? { x: 0, y: 0, w, h };
        if (Math.abs(sc.box.x - scr.x) > 0.5 || Math.abs(sc.box.y - scr.y) > 0.5 || Math.abs(sc.box.w - scr.w) > 0.5 || Math.abs(sc.box.h - scr.h) > 0.5) problems.push(`${at}: arena scene ${sc.box.w.toFixed(1)}x${sc.box.h.toFixed(1)} does not fill the play screen ${scr.w.toFixed(1)}x${scr.h.toFixed(1)}`);
        if (sc.pointer !== "none") problems.push(`${at}: arena scene takes touches (pointer-events ${sc.pointer})`);
        if (!sc.behind) problems.push(`${at}: arena scene is not behind the world`);
        if (sc.hit === "scene" || (sc.hit !== "none" && sc.hit !== "slot")) problems.push(`${at}: a touch below the world lands on ${sc.hit}, want the slot (no game handler)`);
      }
    } else if (m.scene) problems.push(`${at}: arena scene on a game not in ARENA_SCENE_GAMES`);
    // A scene game's slot and the space below its world are see-through over the scene (17 Oct 2026).
    const sceneGame = (ARENA_SCENE_GAMES as readonly string[]).includes(game);
    for (const [where, colour] of Object.entries(m.colours))
      if (colour !== EDGE_RGB && !(sceneGame && (where === "slot" || where === "below") && colour === "rgba(0, 0, 0, 0)"))
        problems.push(`${at}: ${where} painted ${colour}, not the screen edge's black ${EDGE_RGB}${sceneGame ? " (or see-through over the scene)" : ""}`);
    if (!m.speedSurface && Math.abs(m.fillW - arena.w) > 1) problems.push(`${at}: black below the arena is ${m.fillW.toFixed(1)} px wide, not the arena's ${arena.w.toFixed(1)}`);
    const gap = h - m.columnEnd;
    const foot = m.slotFill ? columnFoot(game, ARCADE_BOTTOM_PX) : ARCADE_BOTTOM_PX; // Changed with Joe's approval, 24 Dec 2026 (the card tables run to the bottom edge)
    if (Math.abs(gap - foot) > 0.5) problems.push(`${at}: play column ends ${gap.toFixed(1)} px above the bottom (want ${foot})`);
    if (m.lowest > 0 && Math.abs(h - m.lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: lowest control ends ${(h - m.lowest).toFixed(1)} px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
    for (const c of m.controls) {
      if (Math.min(c.w, c.h) < 44) problems.push(`${at}: control ${c.w.toFixed(0)}x${c.h.toFixed(0)} under 44 px`);
      // Fission's two holds stand over the arena's last 44 px on purpose (fission-repeat-check), and no higher.
      if (c.y < slot.y + slot.h - (game === "burst" ? 44 : 0) - 0.5 || c.y + c.h > h + 0.5) problems.push(`${at}: control not between the arena and the bottom edge`);
    }
    // The arena has no header above its world, so only the phone sizes share one arena top.
    if (!centred && !inArena) tops.push(arena.y);
  }
  if (tops.length && Math.max(...tops) - Math.min(...tops) > 0.5) problems.push(`layout: arena top moves between sizes (${tops.map((t) => t.toFixed(1)).join(", ")})`);
  // A 34 px home bar (CDP safe-area emulation) must not shrink the arena or move the column's end;
  // a 47 px notch puts the header just under it and the box directly under the header.
  await page.setViewportSize({ width: 390, height: 844 });
  await nextFrames(page);
  const plain = await page.evaluate(playScreen);
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 0, bottom: 34, left: 0, right: 0 } } as never);
    await nextFrames(page);
    const inset = await page.evaluate(playScreen);
    // Changed with Joe's approval, 24 Dec 2026: a card table has no strip to give up, so it ends exactly at the home bar.
    const bar = FULL_TABLES.has(game) ? 34 : 0;
    const pad = columnFoot(game, ARCADE_BOTTOM_PX, 34);
    if (!plain.arena || !inset.arena || Math.abs(inset.arena.w - plain.arena.w) > 0.5 || Math.abs(inset.arena.h + bar - plain.arena.h) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: arena ${inset.arena?.w.toFixed(1)}x${inset.arena?.h.toFixed(1)}, not its no-inset ${plain.arena?.w.toFixed(1)}x${plain.arena?.h.toFixed(1)}${bar ? ` less the ${bar} px bar` : ""}`);
    if (Math.abs(inset.pad - pad) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: play column padded ${inset.pad} px at the bottom (want ${pad})`);
    if (inset.lowest > 0 && Math.abs(844 - inset.lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: lowest control ${(844 - inset.lowest).toFixed(1)} px above the bottom (want ${ARCADE_BOTTOM_PX})`);
    await cdp.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 47, bottom: 34, left: 0, right: 0 } } as never);
    await nextFrames(page);
    const notch = await page.evaluate(playScreen);
    if (!notch.header || Math.abs(notch.header.y - 47) > 0.5) problems.push(`layout 390x844 with a 47 px notch: header at ${notch.header?.y.toFixed(1)} px, want just under the inset (47)`);
    const notchTop = 47 + HEADER_ROW_PX + (game === "whack" && plain.speedSurface === game ? 64 : ABOVE_PX[game] ?? 0);
    if (!notch.slot || Math.abs(notch.slot.y - notchTop) > 0.5) problems.push(`layout 390x844 with a 47 px notch: box at ${notch.slot?.y.toFixed(1)} px, want ${notchTop.toFixed(1)} (directly under the header)`);
    for (const [where, colour] of Object.entries(notch.colours))
      if (colour !== EDGE_RGB && !((ARENA_SCENE_GAMES as readonly string[]).includes(game) && (where === "slot" || where === "below") && colour === "rgba(0, 0, 0, 0)"))
        problems.push(`layout 390x844 with a notch and home bar: ${where} painted ${colour}, not ${EDGE_RGB}`);
  } finally {
    await cdp.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 0, bottom: 0, left: 0, right: 0 } } as never).catch(() => {});
    await cdp.detach().catch(() => {});
  }
  // An iPhone 11 home-screen app (fix-up, 15 Oct 2026): laid out 48 px short of its 896 px screen, the play
  // screen adds the shortfall, so the column and the lowest control (or box) end 16 px above the screen's
  // bottom, the arena is the size Safari shows on that phone, and nothing (html and body included) clips
  // the box, the world or a control.
  const at = `layout ${IPHONE11_APP.label}`;
  try {
    await emulateDevice(page, { ...IPHONE11_APP, key: "iphone11-safari", standalone: false, h: IPHONE11_APP.screenH });
    await nextFrames(page);
    const safari = await page.evaluate(playScreen);
    await emulateDevice(page, IPHONE11_APP);
    await nextFrames(page);
    const app = await page.evaluate(playScreen);
    if (app.slots !== 1 || !app.slot || !app.arena) {
      problems.push(`${at}: no arcade play screen (slots ${app.slots}): the run ended before it was measured?`);
      return;
    }
    if (!app.standalone || app.displayMode !== "standalone") problems.push(`${at}: home-screen app emulation not applied (standalone ${app.standalone}, display-mode ${app.displayMode})`);
    if (app.scrolled) problems.push(`${at}: page scrolled by ${app.scrolled} px`);
    if (!app.header || Math.abs(app.header.y - IPHONE11_APP.top) > 0.5) problems.push(`${at}: header at ${app.header?.y.toFixed(1)} px, want just under the inset (${IPHONE11_APP.top})`);
    const screenGap = IPHONE11_APP.screenH - app.columnEnd;
    const foot = columnFoot(game, ARCADE_BOTTOM_PX, IPHONE11_APP.bottom); // Changed with Joe's approval, 24 Dec 2026 (the card tables run to the bottom edge)
    if (Math.abs(screenGap - foot) > 0.5) problems.push(`${at}: play column ends ${screenGap.toFixed(1)} px above the bottom of the screen (want ${foot})`);
    const lowest = app.lowest > 0 ? app.lowest : app.slot ? app.slot.y + app.slot.h : 0;
    // Bonk's signed lawn (Dec 2026) runs through the column's 16 px foot to the very edge; the column itself still ends 16 px up.
    const wantBottom = (game === "whack" || game === "clayshoot") && !(app.lowest > 0) ? 0 : foot;
    if (Math.abs(IPHONE11_APP.screenH - lowest - wantBottom) > 0.5) problems.push(`${at}: ${app.lowest > 0 ? "lowest control" : "arena box"} ends ${(IPHONE11_APP.screenH - lowest).toFixed(1)} px above the bottom of the screen (want exactly ${wantBottom})`);
    if (!safari.arena || !app.arena || Math.abs(app.arena.w - safari.arena.w) > 0.5 || Math.abs(app.arena.h - safari.arena.h) > 0.5) problems.push(`${at}: arena ${app.arena?.w.toFixed(1)}x${app.arena?.h.toFixed(1)}, not Safari's ${safari.arena?.w.toFixed(1)}x${safari.arena?.h.toFixed(1)} on the same phone`);
    for (const c of app.clips)
      if (c.clip.bottom < c.bottom - 0.5) problems.push(`${at}: ${c.what} (ends ${c.bottom.toFixed(1)} px down) is cut ${(c.bottom - c.clip.bottom).toFixed(1)} px short by ${c.clip.by} (ends ${c.clip.bottom.toFixed(1)} px down)`);
  } finally {
    await emulateDevice(page, BROWSER);
  }
  await page.setViewportSize({ width: 390, height: 700 });
  await nextFrames(page);
}

/** --cpu-throttle: slow the page's CPU N× through CDP. */
async function throttle(page: import("playwright").Page): Promise<void> {
  if (!CPU_THROTTLE) return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE });
}

/**
 * The layout proof (READY on screen, then the live play screen at every size and as an iPhone 11
 * home-screen app) on its own practice run, with the clock frozen once the run is live (freezeClock:
 * relative to the page's own clock, never a time already past), so the run cannot end while it is
 * measured and no played run loses time to it.
 */
/**
 * A game's button on the practice list. Retired games (Letterfall since 20 Oct 2026, practice only) sit in the
 * list's collapsed "Retired" section, so it is opened first; active games are found exactly as before.
 */
async function practiceGameButton(page: import("playwright").Page, game: string, timeout: number) {
  await showPracticeSide(page, game, timeout);
  const row = page.locator(`[data-practice-game="${game}"]`).first();
  await row.waitFor({ state: "attached", timeout });
  const retired = page.locator(`details:has([data-practice-game="${game}"])`).first();
  if ((await retired.count()) && !(await retired.evaluate((d) => (d as HTMLDetailsElement).open))) await retired.locator("summary").click();
  const button = page.getByRole("button", { name: gameDisplayName(game as never), exact: true }).first();
  await button.waitFor({ timeout });
  return button;
}

async function layoutProof(browser: import("playwright").Browser, origin: string, game: string, problems: string[]): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
  page.on("pageerror", (e) => problems.push(`page error (layout): ${String(e.message ?? e).slice(0, 200)}`));
  await page.addInitScript(DEVICE_INIT + FLAT_INIT);
  await page.clock.install();
  await throttle(page);
  try {
    // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Games catalogue: a tile opens the game's
    // page, so the round's full intro is opened by its ?game= link, practiceGameUrl).
    await gotoRetried(page, practiceGameUrl(origin, game), game, { waitUntil: "domcontentloaded" });
    const ready = page.getByRole("button", { name: /^Ready/ });
    await ready.waitFor({ timeout: 60_000 });
    await readyFits(page, problems);
    await ready.click();
    await page.locator("[data-arcade-play] [data-game-stage]").first().waitFor({ timeout: 30_000 });
    // Freeze the run where it stands (Hover can crash within 1.5 s without input).
    const margin = await freezeClock(page);
    if (margin > 100) console.log(`  ${game}: layout clock paused ${margin} ms ahead (the page's clock outran the first ${margin / 2} ms margin)`);
    await page.waitForTimeout(600);
    await arenaFits(page, game, problems);
  } catch (e) {
    problems.push(`layout harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
  } finally {
    await page.close();
  }
}

/** Each desktop game's /proc reading through its play windows (desktopPlay fills it). */
const desktopCpu = new Map<string, { others: number; ms: number }>();

/** A desktop play's only problem is its mean frame time (DESKTOP_FRAME_MS). */
const onlyFrameTime = (r: Result) => r.problems.length === 1 && r.problems[0]!.startsWith("mean frame ");

/**
 * The --desktop pass for one game, with the runner's CPU read from /proc (7 Nov 2026, build-health audit: the desktop
 * frame-time limit failed on two Full suite runs, 18.5 ms against 18.3, and passed on the re-run with no change).
 * A 2-core CI runner shared with the dev server and this script can itself run short of CPU, so, as in
 * arcade-lowend-check (Joe's rule there), a mean frame over the limit is put down to the runner only when, through
 * the play windows whose frame gaps are judged (not the page loads), processes outside the browser left it less than BROWSER_CORES of the machine's cores (runnerShortOfCpu,
 * proved on synthetic samples in desktopCpuProofs). Such a game is printed with the evidence and played once more,
 * and that second play is judged on the same limit whatever the runner did; a slow game on a machine with CPU to
 * spare fails at once, as before. DESKTOP_FRAME_MS is unchanged.
 */
async function desktopPlayJudged(browser: import("playwright").Browser, origin: string, game: string): Promise<Result> {
  const first = await desktopPlay(browser, origin, game);
  if (first.ok || !onlyFrameTime(first)) return first;
  const cpu = desktopCpu.get(game);
  const runner = runnerShortOfCpu(cpu?.ms ? 0 : undefined, cpu?.ms ? cpu.others : undefined, cpu?.ms ?? 0, allowedCoreCount(availableParallelism()));
  if (!runner.short) {
    first.problems.push(`the runner had CPU to spare (${runner.why})`);
    return first;
  }
  console.log(`note ${game}: ${first.problems[0]} while ${runner.why}; played once more`);
  return desktopPlay(browser, origin, game);
}

/** The browser was short of CPU when other processes left it less than this many cores (arcade-lowend-check's figure). */
const BROWSER_CORES = 1.25;

/** Whether, between two /proc readings `ms` apart, processes outside the browser left it under BROWSER_CORES. */
function runnerShortOfCpu(othersBefore: number | undefined, othersAfter: number | undefined, ms: number, cores: number): { short: boolean; why: string } {
  if (othersBefore === undefined || othersAfter === undefined || ms <= 0) return { short: false, why: "no CPU readings (no /proc)" };
  const others = (othersAfter - othersBefore) / (ms / 1000);
  const left = cores - others;
  return { short: left < BROWSER_CORES, why: `other processes used ${others.toFixed(2)} of ${cores} cores through the play, leaving the browser ${left.toFixed(2)}` };
}

/** runnerShortOfCpu on synthetic readings: run before any browser starts. */
function desktopCpuProofs(): string[] {
  const bad: string[] = [];
  const at = (coresBusy: number, cores: number) => runnerShortOfCpu(10, 10 + coresBusy * 12, 12_000, cores).short;
  if (at(0.1, 2)) bad.push("a quiet 2-core runner read as short of CPU");
  if (at(0.6, 2)) bad.push("a 2-core runner leaving 1.4 cores read as short of CPU");
  if (!at(1.2, 2)) bad.push("a 2-core runner with 1.2 cores busy elsewhere not read as short of CPU");
  if (at(2, 4)) bad.push("a 4-core machine leaving 2 cores read as short of CPU");
  if (runnerShortOfCpu(undefined, 5, 1000, 2).short) bad.push("no readings (no /proc) read as short of CPU");
  if (!onlyFrameTime({ problems: ["mean frame 18.5 ms on the desktop layout (under 60 fps; limit 18.3 ms)"] } as Result)) bad.push("a frame-time-only failure not recognised");
  if (onlyFrameTime({ problems: ["mean frame 18.5 ms", "1440x900: page error: x"] } as Result)) bad.push("a failure with a page error taken for frame time only");
  return bad;
}

/** The --desktop pass for one game (see DESKTOP). */
async function desktopPlay(browser: import("playwright").Browser, origin: string, game: string): Promise<Result> {
  const problems: string[] = [];
  const result: Result = { game, ok: false, problems, ticks: 0, timer: [Number.NaN, Number.NaN], meanFrameMs: 0, maxStep: 0, maxStepAt: "" };
  const rand = seeded(game.length * 7919 + 29);
  const gaps: number[] = [];
  /** CPU-seconds used outside the browser, and the ms, through the play windows (the frame gaps' windows). */
  const cpu = { others: 0, ms: 0 };
  desktopCpu.set(game, cpu);
  const wantMode = DESKTOP_MODES[game as keyof typeof DESKTOP_MODES]?.mode;
  for (const [w, h] of DESKTOP_SIZES) {
    const at = `${w}x${h}`;
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on("pageerror", (e) => problems.push(`${at}: page error: ${String(e.message ?? e).slice(0, 200)}`));
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const text = m.text();
      if (!NOISE.some((re) => re.test(text))) problems.push(`${at}: console error: ${text.slice(0, 200)}`);
    });
    await page.addInitScript(INIT);
    await page.addInitScript(DEVICE_INIT + FLAT_INIT);
    try {
      // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Games catalogue: a tile opens the game's
      // page, so the round's full intro is opened by its ?game= link, practiceGameUrl).
      await gotoRetried(page, practiceGameUrl(origin, game), game, { waitUntil: "domcontentloaded" });
      const ready = page.getByRole("button", { name: /^Ready/ });
      await ready.waitFor({ timeout: 60_000 });
      await page.evaluate((g) => {
        const win = window as unknown as Record<string, unknown>;
        win.__extract = () => ({ P: [], reset: "" });
        win.__mods = {};
        win.__arcadeLog = { game: g, frames: [], errors: [] };
      }, game);
      await ready.click();
      await page.locator("[data-arcade-play] [data-game-stage]").first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(600);
      await page.evaluate(() => { (window as unknown as { __frameGaps: number[] }).__frameGaps = []; });
      const shape = await page.evaluate(() => {
        const screen = document.querySelector("[data-arcade-play]");
        const arena = document.querySelector("[data-arcade-play] [data-game-arena]") as HTMLElement | null;
        const turned = Boolean(arena?.closest("[data-arena-rotor]"));
        const r = arena?.getBoundingClientRect();
        const own = r ? (turned ? { w: r.height, h: r.width } : { w: r.width, h: r.height }) : null;
        const canvases = arena ? [...arena.querySelectorAll("canvas")].map((c) => ({ w: c.width, h: c.height, cssW: c.offsetWidth, cssH: c.offsetHeight })) : [];
        return {
          mode: screen?.getAttribute("data-desktop-mode") ?? null,
          layout: screen?.getAttribute("data-layout") ?? null,
          rotor: Boolean(document.querySelector("[data-arena-rotor]")),
          own,
          canvases,
          dpr: window.devicePixelRatio,
          scrollX: document.documentElement.scrollWidth - window.innerWidth,
          scrollY: (document.scrollingElement?.scrollHeight ?? 0) - window.innerHeight,
        };
      });
      if (shape.layout !== "desktop") problems.push(`${at}: the play screen is not on the desktop layout (data-layout ${shape.layout})`);
      if (shape.mode !== wantMode) problems.push(`${at}: desktop mode ${shape.mode}, the registry says ${wantMode}`);
      if (shape.rotor !== (wantMode === "rotate")) problems.push(`${at}: ${shape.rotor ? "a rotor on a game that is not rotate" : "no rotor on a rotate game"}`);
      if (shape.scrollX > 0 || shape.scrollY > 0) problems.push(`${at}: the page scrolls (${shape.scrollX}, ${shape.scrollY})`);
      const ratio = Math.min(2, shape.dpr);
      for (const c of shape.canvases) {
        if (c.cssW < 2 || c.cssH < 2) continue;
        if (Math.abs(c.w - Math.round(c.cssW * ratio)) > 2 && Math.abs(c.w - c.cssW * ratio) > 2) problems.push(`${at}: canvas ${c.w}px wide for ${c.cssW}px CSS at pixel ratio ${ratio} (not crisp, or past the cap of 2)`);
      }
      const box = await page.locator("[data-arcade-play] [data-game-arena]").first().boundingBox();
      const cpuAt = procCpu();
      const startAt = Date.now();
      while (Date.now() - startAt < DESKTOP_PLAY_MS) {
        const over = await page.evaluate(() => {
          const log = (window as unknown as { __arcadeLog: { frames: Frame[] } | null }).__arcadeLog;
          return Boolean(log?.frames[log.frames.length - 1]?.over);
        });
        if (over) break;
        if (box) {
          const x = box.x + box.width * (0.15 + rand() * 0.7);
          const y = box.y + box.height * (0.2 + rand() * 0.65);
          if (rand() < 0.5) await page.mouse.click(x, y);
          else {
            const angle = Math.floor(rand() * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.6;
            await page.mouse.move(x, y);
            await page.mouse.down();
            for (let k = 1; k <= 5; k++) await page.mouse.move(x + Math.cos(angle) * 18 * k, y + Math.sin(angle) * 18 * k);
            await page.mouse.up();
          }
        }
        await page.waitForTimeout(150 + Math.floor(rand() * 200));
      }
      const cpuEnd = procCpu();
      if (cpuAt && cpuEnd) {
        cpu.others += cpuEnd.others - cpuAt.others;
        cpu.ms += Date.now() - startAt;
      }
      const log = (await page.evaluate(() => (window as unknown as { __arcadeLog: unknown }).__arcadeLog)) as { frames: Frame[]; errors: string[] };
      gaps.push(...((await page.evaluate(() => (window as unknown as { __frameGaps: number[] }).__frameGaps)) ?? []));
      const live = log.frames.filter((f) => !f.over);
      if (log.frames.length < 2) problems.push(`${at}: no frames observed: the game's draw loop never ran`);
      else if (live.length >= 2) {
        const ticks = live[live.length - 1]!.tick - live[0]!.tick;
        const liveS = (live[live.length - 1]!.t - live[0]!.t) / 1000;
        result.ticks += ticks;
        if (liveS >= 1 && ticks < 0.5 * 60 * liveS) problems.push(`${at}: sim tick advanced only ${ticks} ticks in ${liveS.toFixed(1)} s of live play`);
      }
    } catch (e) {
      problems.push(`${at}: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
    } finally {
      await page.close();
    }
  }
  result.meanFrameMs = mean(gaps);
  if (!CPU_THROTTLE && gaps.length > 30 && result.meanFrameMs > DESKTOP_FRAME_MS) problems.push(`mean frame ${result.meanFrameMs.toFixed(1)} ms on the desktop layout (under 60 fps; limit ${DESKTOP_FRAME_MS.toFixed(1)} ms)`);
  result.ok = problems.length === 0;
  return result;
}

/** How long a live run may go without its sim tick changing before it counts as frozen. */
const FROZEN_MS = 1000;
/** Give up topping up play after this many restarts (a game that dies every second). */
const MAX_SEGMENTS = 30;

/** timer: the HUD's seconds at each sample while the run was live; timerAt: when (ms) each was read. */
interface Segment { frames: Frame[]; gaps: number[]; liveMs: number; timer: number[]; timerAt: number[]; ended: boolean }

/**
 * One game: plays segments (a fresh practice run each) until PLAY_MS of live play is
 * covered. A run that ends early by game-over is restarted; time after game-over
 * never counts as play, and freezes are judged only while a run is live.
 */
async function playOne(browser: import("playwright").Browser, origin: string, game: string, base: number | undefined): Promise<Result> {
  const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`page error: ${String(e.message ?? e).slice(0, 200)}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (!NOISE.some((re) => re.test(text))) problems.push(`console error: ${text.slice(0, 200)}`);
  });
  await page.addInitScript(INIT);
  await page.addInitScript(DEVICE_INIT + FLAT_INIT);
  await throttle(page);
  const result: Result = { game, ok: false, problems, ticks: 0, timer: [Number.NaN, Number.NaN], meanFrameMs: 0, maxStep: 0, maxStepAt: "" };
  const rand = seeded(game.length * 7919 + 17);
  const segments: Segment[] = [];
  const timerOf = async () => {
    const label = await page.locator('[aria-label$="seconds remaining"]').first().getAttribute("aria-label", { timeout: 1500 }).catch(() => null);
    return label ? Number.parseInt(label, 10) : Number.NaN;
  };
  const lastFrame = () => page.evaluate(() => {
    const log = (window as unknown as { __arcadeLog: { frames: Frame[] } | null }).__arcadeLog;
    const f = log?.frames[log.frames.length - 1];
    return f ? { tick: f.tick, over: f.over, n: log!.frames.length } : null;
  });
  let liveTotal = 0;
  try {
    await layoutProof(browser, origin, game, problems);
    for (let segment = 0; segment < MAX_SEGMENTS && liveTotal < PLAY_MS; segment++) {
      // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Games catalogue: a tile opens the game's
      // page, so the round's full intro is opened by its ?game= link, practiceGameUrl).
      await gotoRetried(page, practiceGameUrl(origin, game), game, { waitUntil: "domcontentloaded" });
      const ready = page.getByRole("button", { name: /^Ready/ });
      await ready.waitFor({ timeout: 60_000 });
      await page.evaluate(async ({ src, g }) => {
        const w = window as unknown as Record<string, unknown>;
        w.__extract = (0, eval)(src);
        const imp = (p: string) => import(/* @vite-ignore */ p);
        const [cross, slice, flip, flipView, snake, bt, curlingRenderer] = await Promise.all([
          imp("/src/lib/arcade/cross.ts"), imp("/src/lib/arcade/slice.ts"), imp("/src/lib/arcade/flip.ts"), imp("/src/lib/arcade/flipRaceView.ts"),
          imp("/src/lib/arcade/snake.ts"), imp("/src/lib/arcade/ballTrackArt.renderer.ts"), imp("/src/lib/arcade/curling.renderer.ts"),
        ]);
        // Only turned tiles (state.turned) can swing a marble, so every cell may count as rotatable here.
        w.__mods = { cross, slice, flip, flipView, snake, bt, curlingRenderer, btRot: { has: () => true } };
        w.__arcadeLog = { game: g, frames: [], errors: [] };
        w.__frameGaps = [];
      }, { src: EXTRACT, g: game });
      await ready.click();
      await page.waitForTimeout(400);
      // The first run's frame gaps count from here, as they did after the layout proof's last resize.
      if (segment === 0) await page.evaluate(() => { (window as unknown as { __frameGaps: number[] }).__frameGaps = []; });
      const seg: Segment = { frames: [], gaps: [], liveMs: 0, timer: [], timerAt: [], ended: false };
      const startAt = Date.now();
      const arena = await page.locator("[data-game-arena]").first().boundingBox();
      // Play until the run ends or the game's 15 s of live play are covered.
      for (;;) {
        const live = await lastFrame();
        if (live?.over) {
          seg.ended = true;
          break;
        }
        const t = await timerOf();
        const stillLive = !(await lastFrame())?.over;
        if (stillLive) {
          if (!Number.isFinite(t)) problems.push(`HUD timer unreadable while the run is live (segment ${segment + 1}, ${((Date.now() - startAt) / 1000).toFixed(1)} s in)`);
          else {
            seg.timer.push(t);
            seg.timerAt.push(Date.now());
          }
        }
        if (liveTotal + (Date.now() - startAt) >= PLAY_MS) break;
        if (arena) {
          const x = arena.x + arena.width * (0.15 + rand() * 0.7);
          const y = arena.y + arena.height * (0.2 + rand() * 0.65);
          if (rand() < 0.5) await page.mouse.click(x, y);
          else {
            const angle = Math.floor(rand() * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.6;
            await page.mouse.move(x, y);
            await page.mouse.down();
            for (let k = 1; k <= 5; k++) await page.mouse.move(x + Math.cos(angle) * 16 * k, y + Math.sin(angle) * 16 * k);
            await page.mouse.up();
          }
        }
        await page.waitForTimeout(150 + Math.floor(rand() * 200));
      }
      const log = (await page.evaluate(() => (window as unknown as { __arcadeLog: unknown }).__arcadeLog)) as { frames: Frame[]; errors: string[] };
      seg.gaps = (await page.evaluate(() => (window as unknown as { __frameGaps: number[] }).__frameGaps)) ?? [];
      for (const e of log.errors.slice(0, 3)) problems.push(`probe: ${e}`);
      seg.frames = log.frames;
      const firstOver = seg.frames.find((f) => f.over);
      const first = seg.frames[0];
      // Live play: from the first drawn frame to game-over (or the end of input).
      seg.liveMs = first ? (firstOver ?? seg.frames[seg.frames.length - 1]!).t - first.t : 0;
      if (seg.frames.length < 2) {
        problems.push(`segment ${segment + 1}: no frames observed: the game's draw loop never ran`);
        break;
      }
      if (seg.frames.length && seg.liveMs < 50 && !seg.ended) {
        problems.push(`segment ${segment + 1}: run never went live`);
        break;
      }
      liveTotal += Math.max(seg.liveMs, 1);
      segments.push(seg);
    }
    if (game === "wordfall") {
      // The word list loaded for play must now sit in the device cache, keyed by its version.
      const version = await page.evaluate(() => new Promise<string | null>((done) => {
        const open = indexedDB.open("duelz-wordfall", 1);
        open.onerror = () => done(null);
        open.onsuccess = () => {
          try {
            const get = open.result.transaction("words", "readonly").objectStore("words").get("packed");
            get.onsuccess = () => done((get.result as { version?: string } | undefined)?.version ?? null);
            get.onerror = () => done(null);
          } catch { done(null); }
        };
      }));
      const want = `${WORDFALL_META.hash}:${WORDFALL_META.count}`;
      if (version !== want) problems.push(`word list not cached on the device (IndexedDB version ${version}, want ${want})`);
    }
    result.meanFrameMs = mean(segments.flatMap((sg) => sg.gaps));
    judge(result, segments, liveTotal, base, game);
  } catch (e) {
    problems.push(`harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
  } finally {
    await page.close();
  }
  result.ok = problems.length === 0;
  return result;
}

function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

function judge(result: Result, segments: Segment[], liveTotal: number, base: number | undefined, game: string): void {
  const problems = result.problems;
  if (liveTotal < PLAY_MS) problems.push(`only ${(liveTotal / 1000).toFixed(1)} s of live play covered in ${segments.length} runs`);
  let timerDrop = 0;
  const limit = SPEED_LIMIT[game] ?? DEFAULT_LIMIT;
  segments.forEach((seg, index) => {
    const live = seg.frames.filter((f) => !f.over);
    if (live.length >= 2) {
      const ticks = live[live.length - 1]!.tick - live[0]!.tick;
      result.ticks += ticks;
      const liveS = (live[live.length - 1]!.t - live[0]!.t) / 1000;
      if (ticks < 0.5 * 60 * liveS) problems.push(`run ${index + 1}: sim tick advanced only ${ticks} ticks in ${liveS.toFixed(1)} s of live play`);
      // Frozen: the tick stops changing while the run is live.
      let since = live[0]!;
      for (const f of live) {
        if (f.tick !== since.tick) since = f;
        else if (f.t - since.t >= FROZEN_MS) {
          problems.push(`run ${index + 1}: frozen at tick ${f.tick} for ${((f.t - since.t) / 1000).toFixed(1)} s while live`);
          break;
        }
      }
    }
    const [t0, t1] = [seg.timer[0], seg.timer[seg.timer.length - 1]];
    if (Number.isFinite(t0) && Number.isFinite(t1)) timerDrop += t0! - t1!;
    if (index === 0) result.timer = [t0 ?? Number.NaN, t1 ?? Number.NaN];
    else result.timer[1] = t1 ?? result.timer[1];
    // Movement: per tracked id, distance between consecutive frames per sim tick advanced.
    for (let i = 1; i < seg.frames.length; i++) {
      const a = seg.frames[i - 1]!, b = seg.frames[i]!;
      const dt = b.tick - a.tick;
      if (dt <= 0 || a.reset !== b.reset || b.over) continue;
      const prev = new Map(a.P.map(([id, x, y]) => [id, [x, y] as const]));
      for (const [id, x, y] of b.P) {
        const q = prev.get(id);
        if (!q) continue;
        const step = Math.hypot(x - q[0], y - q[1]) / dt;
        if (step > result.maxStep) {
          result.maxStep = step;
          result.maxStepAt = `${id} at tick ${b.tick}`;
        }
      }
    }
  });
  // The HUD counts down with live play: every run live for 3 s or more shows it dropping, and in
  // total by at least half a second per live second beyond each run's first two (its read cadence).
  let required = 0;
  segments.forEach((seg, index) => {
    const liveS = seg.liveMs / 1000;
    const drop = (seg.timer[0] ?? Number.NaN) - (seg.timer[seg.timer.length - 1] ?? Number.NaN);
    // Judged over the span the HUD was sampled (from the first read to the last while live), not the run's
    // frame span: a run that ends soon after sampling began has shown nothing, and a frozen HUD still fails.
    const sampledS = seg.timerAt.length ? (seg.timerAt[seg.timerAt.length - 1]! - seg.timerAt[0]!) / 1000 : 0;
    if (sampledS >= 3 && !(drop >= 1)) problems.push(`run ${index + 1}: HUD timer did not count down (${seg.timer[0]} → ${seg.timer[seg.timer.length - 1]}) over ${sampledS.toFixed(1)} s sampled (${liveS.toFixed(1)} s live)`);
    required += Math.max(0, Math.floor(liveS) - 2);
  });
  if (timerDrop < Math.floor(required / 2))
    problems.push(`HUD timer counted down only ${timerDrop} s over ${(liveTotal / 1000).toFixed(1)} s of live play`);
  (result as Result & { runs: number }).runs = segments.length;
  // Recording measures frame times (and movement) without judging them; every liveness rule above still applies.
  // So does a --cpu-throttle run: the baseline was recorded unthrottled.
  if (RECORD || CPU_THROTTLE) return;
  if (result.meanFrameMs > 33.4) problems.push(`average frame ${result.meanFrameMs.toFixed(1)} ms (under 30 fps)`);
  if (base !== undefined && result.meanFrameMs > base * 1.5 + 4)
    problems.push(`average frame ${result.meanFrameMs.toFixed(1)} ms vs baseline ${base.toFixed(1)} ms`);
  if (result.maxStep > limit) problems.push(`${result.maxStepAt} moved ${result.maxStep.toFixed(1)} px in one tick (limit ${limit})`);
}

if (import.meta.main) await main();
