/**
 * ghosts-check (stage 3 PR 4, 4 Dec 2026): course games' ghosts, live and recorded. No browser, no network.
 *
 *  1. The ghost book: a live ghost glides between packets, snaps on a jump and leaves when stale; a recorded track is played
 *     between its points and jumps where the run jumped.
 *  2. The recorded track's cut: never into the hidden final 20 %, at most 3 s ahead of the game's clock.
 *  3. Each course game's reading on stored runs (scripts/fixtures/replay-runs.json): finite positions all run long, progress
 *     inside 0–1000, Spacewalk's crossing in its x.
 *  4. The server's track (ghostTrack.server.ts) for each course game's stored run: a point every 250 ms from 0, rising, each the
 *     game's own reading of the replayed state at that tick; none for a game without a ghost.
 *  5. The feed, with stand-ins: positions sent with the score, others' kept as named ghosts that glide, go stale, clear when the
 *     rated hidden finish starts and when the feed stops; the dark final round opens nothing and hands over no ghost.
 *  6. The six renderers: with no ghost source (practice, replays, reveals, tiles, demos) and with an empty one, every frame is
 *     identical; a ghost given is drawn small, tinted in its player's colour, and a recorded one in silver.
 *  7. The wiring: each ghost is its game's own figure (never a disc), at about 40 % opacity with a 10 px or larger name,
 *     drawn under the player's figure; only the room's ghost layer sets the renderers' source; renderers never import the live modules; Apex keeps
 *     its own channel; the server's ghost answer is for a recorded match's current game only, never in the last game.
 *
 *   bun scripts/ghosts-check.ts
 */
import { createCanvas, Path2D as NapiPath2D } from "@napi-rs/canvas";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

(globalThis as unknown as { Path2D: unknown }).Path2D = NapiPath2D;
(globalThis as unknown as { OffscreenCanvas: unknown }).OffscreenCanvas = class {
  constructor(w: number, h: number) {
    return createCanvas(Math.max(1, w), Math.max(1, h));
  }
};

let passed = 0;
const failed: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passed += 1;
  else failed.push(label);
  console.log(`  ${ok ? "ok" : "FAIL"} ${label}`);
}

const COURSE = ["flip", "swing", "ricochet", "orbit", "cross", "hover", "racing", "storm"] as const;
type Run = { type: string; label: string; answer: string; score: number; puzzle: Record<string, unknown> & { type: string } };
const fixture = JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: Run[] };
const latest = (type: string): Run => {
  // Spacewalk shows no route ghosts from crossRev 18 (the cargo run, 22 Dec 2026): its reading is checked on the runs before.
  // Roofbound's flipRev 16 (22 Dec 2026) shows no ghosts (they would give the way through away): its last stamp that does.
  const all = fixture.runs.filter((r) => r.puzzle?.type === type && !(type === "cross" && Number(r.puzzle["crossRev"]) >= 18) && !(type === "flip" && Number(r.puzzle["flipRev"]) >= 16));
  return all[all.length - 1]!;
};

/* ------------------------------------------------------------------ 1. the ghost book */
{
  const { GhostBook, GHOST_DRAW_STALE_MS, trackAt } = await import("../src/lib/live/ghosts");
  const book = new GhostBook(100);
  const jo = { key: "2", name: "Jo", colour: "blue" };
  book.hear(jo, 0, 0, 1_000);
  check(book.now(1_000)[0]?.gx === 0 && book.now(1_000)[0]?.name === "Jo" && book.now(1_000)[0]?.recorded === false, "a live ghost: named, where its first packet put it");
  book.hear(jo, 50, 20, 2_000);
  const mid = book.now(2_500)[0]!;
  check(mid.gx === 25 && mid.gy === 10, `it glides to its next packet over the gap between them (${mid.gx}, ${mid.gy} halfway)`);
  check(book.now(3_000)[0]!.gx === 50, "and arrives as the next packet would");
  book.hear(jo, 900, 20, 3_000);
  check(book.now(3_000)[0]!.gx === 900, "a jump past the game's snap distance is drawn as a jump");
  check(book.now(3_000 + GHOST_DRAW_STALE_MS).length === 0, "a ghost not heard from for 2.5 s is no longer drawn");
  book.hear(jo, 1, 1, 1);
  book.clear();
  check(book.now(1).length === 0, "clear empties the book");
  const track = [
    [0, 0, 0],
    [250, 10, 0],
    [500, 500, 0],
  ] as const;
  check(trackAt(track, 125, 100)?.gx === 5, "a recorded track plays between its points");
  check(trackAt(track, 300, 100)?.gx === 10, "and holds a jump in the run until its point, never sliding across the course");
  check(trackAt(track, -1, 100) === null && trackAt(track, 501, 100) === null && trackAt([], 0, 100) === null, "nothing before the track's first point or past its last");
}

/* ------------------------------------------------------------------ 2. the recorded track's cut */
{
  const { recordedGhostPart, ghostTrackCutMs, GHOST_TRACK_LEAD_MS } = await import("../src/lib/rated/recordedGhost");
  const { HIDDEN_FINISH_SHARE, opponentScoreHidden } = await import("../src/lib/rated/matchmaking");
  const limit = 90_000;
  const track = Array.from({ length: 361 }, (_, i) => [i * 250, i, i] as const);
  const early = recordedGhostPart(track, 10_000, limit);
  check(early.length > 0 && early[early.length - 1]![0] < 10_000 + GHOST_TRACK_LEAD_MS && early[early.length - 1]![0] >= 10_000 + GHOST_TRACK_LEAD_MS - 250, `10 s in, the track up to 3 s ahead (${early[early.length - 1]![0]} ms)`);
  const late = recordedGhostPart(track, 85_000, limit);
  const hiddenAt = limit * (1 - HIDDEN_FINISH_SHARE);
  check(late.every((p) => p[0] < hiddenAt) && late.length > 0, `never a point into the hidden final 20 % (last ${late[late.length - 1]![0]} ms, hidden from ${hiddenAt})`);
  check(late.every((p) => !opponentScoreHidden(p[0], limit)), "every point sent is from a moment the opponent's score shows too");
  check(ghostTrackCutMs(0, limit) === GHOST_TRACK_LEAD_MS && recordedGhostPart(track, -5, limit).length === 0 && recordedGhostPart(null, 1_000, limit).length === 0, "before the game starts, or with no track: nothing");
}

/* ------------------------------------------------------------------ 3. each course game's reading */
const { COURSE_GHOSTS, courseGhostOf, liveGhostGame, CROSSING_STRIDE } = await import("../src/lib/live/courseGhosts");
const { makeStepper, replayToEnd } = await import("../src/lib/replay/steppers");
const { PROGRESS_MAX } = await import("../src/lib/live/packet");
const finals = new Map<string, unknown>();
{
  check(JSON.stringify(Object.keys(COURSE_GHOSTS).sort()) === JSON.stringify([...COURSE].sort()), `the course games: Roofbound, Grappler, Moon Climb, Orbit, Spacewalk, Hover, Apex and The Storm (${Object.keys(COURSE_GHOSTS).join(", ")})`);
  check(COURSE.every((t) => (t === "racing" ? !liveGhostGame(t) : liveGhostGame(t))) && !liveGhostGame("breaker") && courseGhostOf("breaker") === null, "every course game but Apex rides the live channel; Apex keeps its own; other games have no ghost");
  for (const type of COURSE) {
    const run = latest(type);
    const stepper = makeStepper(run.puzzle as never, run.answer)!;
    const course = courseGhostOf(type)!;
    let ok = true;
    let prOk = true;
    let readings = 0;
    const end = replayToEnd(stepper, (state, tick) => {
      if (tick % 60 !== 0) return;
      const r = course.read(state, run.puzzle);
      readings += 1;
      if (!r || !Number.isFinite(r.gx) || !Number.isFinite(r.gy)) ok = false;
      if (r?.pr !== undefined && (r.pr < 0 || r.pr > PROGRESS_MAX || !Number.isInteger(r.pr))) prOk = false;
    });
    finals.set(type, end.state);
    check(ok && readings > 3, `${type}: a finite position every second of a stored run (${readings} readings, ${String(run.puzzle[Object.keys(run.puzzle).find((k) => /Rev$/.test(k)) ?? "type"])})`);
    check(prOk, `${type}: progress, where sent, is a whole number inside 0–1000`);
  }
  const cross = finals.get("cross") as { crossings: number };
  const read = courseGhostOf("cross")!.read(cross)!;
  check(Math.floor(read.gx / CROSSING_STRIDE) === cross.crossings && read.gx % CROSSING_STRIDE < 400, "Spacewalk: the crossing done is carried in x, the column centre beside it");
  const cargo = fixture.runs.filter((r) => r.puzzle?.type === "cross" && Number(r.puzzle["crossRev"]) >= 18);
  check(cargo.length > 0 && cargo.every((r) => courseGhostOf("cross")!.read(replayToEnd(makeStepper(r.puzzle as never, r.answer)!, () => {}).state) === null), "Spacewalk's cargo run shows no route ghost");
  check(courseGhostOf("flip")!.read({}) === null && courseGhostOf("ricochet")!.read({ x: 1, y: 1, best: 1, rev: 1 }) === null, "a state of another shape (or the old Ricochet shaft) is no ghost");
}

/* ------------------------------------------------------------------ 4. the server's track */
{
  const { ghostTrack } = await import("../src/lib/rated/ghostTrack.server");
  const { GHOST_TRACK_STEP_TICKS } = await import("../src/lib/rated/recordedGhost");
  for (const type of COURSE) {
    const run = latest(type);
    const track = ghostTrack(run.puzzle as never, run.answer);
    if (!track) {
      check(false, `${type}: the server makes a track from the stored run`);
      continue;
    }
    const rising = track.every((p, i) => i === 0 || p[0] > track[i - 1]![0]);
    const steps = track.slice(1, -1).every((p, i) => p[0] - track[i]![0] === 250);
    const stepper = makeStepper(run.puzzle as never, run.answer)!;
    const course = courseGhostOf(type)!;
    const want: [number, number, number][] = [];
    const s0 = course.read(stepper.init(), run.puzzle);
    if (s0) want.push([0, Math.round(s0.gx), Math.round(s0.gy)]);
    replayToEnd(stepper, (state, tick) => {
      if (tick % GHOST_TRACK_STEP_TICKS !== 0) return;
      const r = course.read(state, run.puzzle);
      if (r) want.push([Math.round((tick * 1000) / 60), Math.round(r.gx), Math.round(r.gy)]);
    });
    const same = want.every((w, i) => track[i]?.[0] === w[0] && track[i]?.[1] === w[1] && track[i]?.[2] === w[2]);
    check(track[0]![0] === 0 && rising && steps && same, `${type}: a point every 250 ms from 0, each the game's own reading of the replayed state (${track.length} points)`);
  }
  const other = fixture.runs.find((r) => r.puzzle?.type === "breaker")!;
  check(ghostTrack(other.puzzle as never, other.answer) === null, "a game without a ghost has no track");
}

/* ------------------------------------------------------------------ 5. the feed, with stand-ins */
{
  const { startRaceFeed } = await import("../src/lib/live/raceFeed");
  const { STALE_MS } = await import("../src/lib/live/budget");
  type Sent = { k: string; sc?: number; gx?: number; gy?: number; pr?: number };
  const world = () => {
    let now = 0;
    let id = 1;
    let timers: { at: number; fn: () => void; id: number }[] = [];
    const clock = {
      now: () => now,
      setTimeout: (fn: () => void, ms: number) => {
        timers.push({ at: now + ms, fn, id: id++ });
        return id - 1;
      },
      clearTimeout: (h: unknown) => {
        timers = timers.filter((t) => t.id !== h);
      },
    };
    const advance = async (ms: number) => {
      const end = now + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const next = timers[0];
        if (!next || next.at > end) break;
        timers.shift();
        now = next.at;
        next.fn();
        await Promise.resolve();
      }
      now = end;
      await Promise.resolve();
    };
    const opened: { topic: string; sent: Sent[]; closed: boolean; deliver?: (m: { payload?: unknown }) => void }[] = [];
    const opener = {
      open(topic: string) {
        const rec = { topic, sent: [] as Sent[], closed: false } as (typeof opened)[number];
        opened.push(rec);
        const ch = {
          on: (_t: "broadcast", _f: { event: string }, cb: (m: { payload?: unknown }) => void) => {
            rec.deliver = cb;
            return ch;
          },
          subscribe: (cb?: (s: string) => void) => {
            cb?.("SUBSCRIBED");
            return ch;
          },
          send: async (m: { payload: Sent }) => {
            rec.sent.push(m.payload);
            return "ok";
          },
        };
        return ch;
      },
      close() {
        const rec = opened[opened.length - 1];
        if (rec) rec.closed = true;
      },
    };
    let source: ((n: number) => { key: string; name: string; gx: number; gy: number }[]) | null = null;
    let sourceSets = 0;
    let ghostWanted = 0;
    const deps = {
      opener,
      clock,
      serverNow: () => 1_000_000 + now,
      readScore: () => 40,
      wantScore: () => () => undefined,
      readGhost: () => ({ gx: 5_000 + now, gy: 77, pr: 300 }),
      wantGhost: () => {
        ghostWanted += 1;
        return () => (ghostWanted -= 1);
      },
      publishGhosts: (fn: typeof source) => {
        source = fn;
        sourceSets += 1;
      },
      publish: () => undefined,
    };
    return { clock, advance, opened, deps, ghosts: () => (source ? source(now) : null), sourceSets: () => sourceSets, ghostWanted: () => ghostWanted, now: () => now };
  };
  const seats = [
    { key: "1", colour: "gold", name: "Me" },
    { key: "2", colour: "blue", name: "Jo" },
  ];
  const input = (round: number, quietFromMs: number | null = null) => ({
    roomId: "0d6f3c2a-1b2c-4d5e-8f90-1234567890ab",
    round,
    roundCount: 6,
    me: seats[0]!,
    seats,
    scoreMax: 200,
    roundStartMs: 1_000_000,
    roundEndMs: 1_090_000,
    quietFromMs,
    ghosts: { snap: 100_000 },
  });

  const w = world();
  const stop = startRaceFeed(input(2), w.deps);
  await w.advance(2_100);
  const sent = w.opened[0]!.sent;
  check(sent.length >= 2 && sent.every((p) => p.gx !== undefined && p.gy === 77 && p.pr === 300 && p.sc === 40), "your position and progress go out with your score, at the room's rate");
  check(w.ghostWanted() === 1, "the feed asks the stage for its position");
  w.opened[0]!.deliver?.({ payload: { k: "2", t: 1_002_000, sc: 10, gx: 1_000, gy: 50 } });
  await w.advance(100);
  w.opened[0]!.deliver?.({ payload: { k: "2", t: 1_003_000, sc: 12, gx: 2_000, gy: 50 } });
  const g = w.ghosts();
  check(!!g && g.length === 1 && g[0]!.name === "Jo" && g[0]!.gx === 1_000, "another player's packet becomes their ghost, named");
  await w.advance(50);
  const glide = w.ghosts()![0]!.gx;
  check(glide > 1_000 && glide < 2_000, `and glides towards their newest position (${Math.round(glide)})`);
  w.opened[0]!.deliver?.({ payload: { k: "9", t: 1_003_000, gx: 1, gy: 1 } });
  w.opened[0]!.deliver?.({ payload: { k: "2", t: 1_003_000, gx: "x", gy: 1 } });
  check(w.ghosts()!.length === 1, "packets from another seat or with a malformed position make no ghost");
  await w.advance(STALE_MS + 10);
  check(w.ghosts()!.length === 0, "a ghost not heard from for 2.5 s goes");
  stop();
  check(w.ghosts() === null && w.ghostWanted() === 0, "stopping the feed clears the ghosts and releases the stage");

  const dark = world();
  const stopDark = startRaceFeed(input(6), dark.deps);
  await dark.advance(3_000);
  check(dark.opened.length === 0 && dark.ghosts() === null && dark.sourceSets() === 0, "the dark final round: no channel, no ghost handed over");
  stopDark();

  const quiet = world();
  const stopQuiet = startRaceFeed(input(2, 1_005_000), quiet.deps);
  await quiet.advance(1_000);
  quiet.opened[0]!.deliver?.({ payload: { k: "2", t: 1_000_900, gx: 10, gy: 10 } });
  check((quiet.ghosts() ?? []).length === 1, "before a rated game's hidden finish, ghosts show");
  await quiet.advance(4_500);
  check(quiet.ghosts() === null && quiet.opened[0]!.closed, "from the hidden final 20 %: the channel closes and the ghosts go");
  stopQuiet();
}

/* ------------------------------------------------------------------ 6. the renderers: absent by default */
{
  const { setCourseGhostSource } = await import("../src/lib/arcade/courseGhosts.renderer");
  const { flipArtGameFor } = await import("../src/lib/arcade/flipArt.renderer");
  const { swingArtGameFor } = await import("../src/lib/arcade/swing.renderer");
  const { drawGrapplerRace } = await import("../src/lib/arcade/grapplerRaceEnd.renderer");
  const { moonArtGameFor } = await import("../src/lib/arcade/ricochetNinja.renderer");
  const { orbitRev3ArtGame } = await import("../src/lib/arcade/orbit.renderer");
  const { drawCrossArt } = await import("../src/lib/arcade/cross.renderer");
  const { hoverArtGame } = await import("../src/lib/arcade/hover.renderer");
  const { drawHoverRace } = await import("../src/lib/arcade/hoverRace.renderer");
  const { drawHoverSkim } = await import("../src/lib/arcade/hoverSkim.renderer");
  const rev = (p: Record<string, unknown>, k: string) => (typeof p[k] === "number" ? (p[k] as number) : undefined);
  const draws: Record<string, (ctx: CanvasRenderingContext2D, s: never, size: { width: number; height: number }) => void> = {
    flip: (c, s, z) => flipArtGameFor(rev(latest("flip").puzzle, "flipRev")).draw(c, s, z),
    // swingRev 24 (the race through the forest, 2 Jan 2027) has its own renderer.
    swing: (c, s, z) => ((rev(latest("swing").puzzle, "swingRev") ?? 0) >= 24 ? drawGrapplerRace(c, s, z) : swingArtGameFor(rev(latest("swing").puzzle, "swingRev")).draw(c, s, z)),
    ricochet: (c, s, z) => (moonArtGameFor(rev(latest("ricochet").puzzle, "ricoRev")) as { draw: (c: CanvasRenderingContext2D, s: never, z: unknown) => void }).draw(c, s, z),
    orbit: (c, s, z) => (orbitRev3ArtGame as unknown as { draw: (c: CanvasRenderingContext2D, s: never, z: unknown) => void }).draw(c, s, z),
    cross: (c, s, z) => drawCrossArt(c, s, z as never, true, true),
    // hoverRev 16 (the flight race, 22 Dec 2026) and 17 and 18 (the agreed race, 31 Dec 2026, and its levels, 2 Jan 2027; before: 17 alone) have their own renderers.
    hover: (c, s, z) => ((rev(latest("hover").puzzle, "hoverRev") ?? 0) >= 17 ? drawHoverSkim(c, s, z) : (rev(latest("hover").puzzle, "hoverRev") ?? 0) >= 16 ? drawHoverRace(c, s, z as never) : hoverArtGame.draw!(c, s, z as never)),
  };
  const size = { width: 390, height: 730 };
  // (Grappler's captain and jungle, on the stamps since swingRev 20, are drawn once onto a canvas of their own.)
  const page = globalThis as { document?: unknown };
  page.document ??= { createElement: () => createCanvas(1, 1), documentElement: { dataset: {} } };
  // Renderers animate on the wall clock: every frame is drawn at the same frozen moment.
  const frozen = 1_700_000_000_000;
  performance.now = () => 123_456;
  Date.now = () => frozen;
  const frame = (type: string, state: unknown): Buffer => {
    const canvas = createCanvas(size.width, size.height);
    const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
    draws[type]!(ctx, state as never, size);
    return Buffer.from(canvas.getContext("2d").getImageData(0, 0, size.width, size.height).data);
  };
  // A state mid-run (a third of the way through the stored run), so the player is on screen.
  for (const type of Object.keys(draws)) {
    const run = latest(type);
    const stepper = makeStepper(run.puzzle as never, run.answer)!;
    let state = stepper.init();
    const stopAt = Math.floor(stepper.lastTick / 3);
    for (let t = 1; t <= stopAt && !stepper.isOver(state); t++) state = stepper.step(state, t);
    try {
      setCourseGhostSource(null);
      const none = frame(type, state);
      setCourseGhostSource(() => []);
      const empty = frame(type, state);
      const me = courseGhostOf(type)!.read(state, run.puzzle)!;
      const offset = type === "cross" ? { gx: me.gx + 52, gy: me.gy } : type === "ricochet" ? { gx: me.gx + 60, gy: me.gy } : { gx: me.gx + 40 * 256, gy: me.gy };
      setCourseGhostSource(() => [{ key: "2", name: "Jo", colour: "#4FA3FF", recorded: false, ...offset }]);
      const one = frame(type, state);
      setCourseGhostSource(null);
      const again = frame(type, state);
      check(none.equals(empty) && none.equals(again), `${type}: with no ghost source or an empty one, every pixel as before`);
      let changed = 0;
      for (let i = 0; i < none.length; i += 4) if (none[i] !== one[i] || none[i + 1] !== one[i + 1] || none[i + 2] !== one[i + 2]) changed += 1;
      const share = changed / (none.length / 4);
      check(changed > 0, `${type}: a ghost given is drawn`);
      // A ghost is the player's own figure and its name tag: it changes a few hundred pixels, never the whole view.
      check(share < 0.02, `${type}: and drawn small, at the player's own size (${changed} pixels, ${(share * 100).toFixed(2)} % of the frame)`);
      // Tinted in the player's colour (Joe, 4 Dec 2026): the same ghost in red and in blue leans red and blue where it changed
      // the frame; a recorded run's ghost is silver whatever colour it is given.
      const tinted = (colour: string, recorded: boolean) => {
        setCourseGhostSource(() => [{ key: "2", name: "Jo", colour, recorded, ...offset }]);
        const f = frame(type, state);
        setCourseGhostSource(null);
        return f;
      };
      const red = tinted("#FF2020", false);
      const blue = tinted("#2040FF", false);
      let lean = 0;
      for (let i = 0; i < none.length; i += 4) if (none[i] !== red[i] || none[i + 2] !== red[i + 2]) lean += red[i]! - red[i + 2]! - (blue[i]! - blue[i + 2]!);
      check(lean > 0, `${type}: tinted in the player's colour (red against blue: ${lean})`);
      check(tinted("#FF2020", true).equals(tinted("#2040FF", true)), `${type}: the recorded "Ghost" is silver whatever colour it is given`);
    } catch (error) {
      setCourseGhostSource(null);
      check(false, `${type}: drawn without error (${(error as Error).message.split("\n")[0]})`);
    }
  }
}

/* ------------------------------------------------------------------ 7. the wiring */
{
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : []));
  const files = walk("src");
  const setters = files.filter((f) => /setCourseGhostSource\(/.test(readFileSync(f, "utf8")) && !f.endsWith("courseGhosts.renderer.ts"));
  check(JSON.stringify(setters) === JSON.stringify(["src/lib/live/useGhostLayer.ts"]), `only the room's ghost layer gives the renderers ghosts (${setters.join(", ")})`);
  const layer = files.filter((f) => /useGhostLayer\(/.test(readFileSync(f, "utf8")) && !f.endsWith("useGhostLayer.ts"));
  check(JSON.stringify(layer) === JSON.stringify(["src/routes/duel.$code.tsx"]), "and only the room screen mounts it (never practice, a replay or a reveal)");
  const renderers = files.filter((f) => /\.renderer\.ts$/.test(f) && /from "@\/lib\/live\//.test(readFileSync(f, "utf8")));
  check(renderers.length === 0, `renderers never import the live modules (${renderers.join(", ")})`);
  // Each ghost is the game's own figure (Joe, 4 Dec 2026), drawn before (so under) the player's own figure in the same draw.
  const look = readFileSync("src/lib/arcade/courseGhosts.renderer.ts", "utf8");
  const { GHOST_ALPHA, GHOST_TAG_PX } = await import("../src/lib/arcade/courseGhosts.renderer");
  check(GHOST_ALPHA >= 0.35 && GHOST_ALPHA <= 0.45 && GHOST_TAG_PX >= 10 && !/\.arc\(/.test(look), `ghosts are figures at about 40 % opacity with a name of 10 px or more, never discs (${GHOST_ALPHA}, ${GHOST_TAG_PX} px)`);
  const figures: [string, string, string][] = [
    ["flipArt", "drawRunnerHero(c, ghostState", "drawRunnerHero(ctx, state, y, still, sink);"],
    ["swing", "drawHero(c, hero);", "drawHero(ctx, hero);"],
    ["ricochetNinja", "drawNinja(c, g.gx, gy, pose", "drawNinja(ctx, at.x, at.y, pose, face, t, spin"],
    ["orbit", "drawRev3RocketBody(c, false", "drawRev3RocketBody(ctx, dead, Boolean(state.xp));"],
    ["cross", "drawAstronaut(c, gx, gh.gy", "drawAstronaut(ctx, cx, cy, crossPlayerR(state), memory.facing, stride"],
    ["hover", "drawSaucerBody(c, ghostState", "drawSaucer(ctx, state, crashIndicator);"],
  ];
  for (const [name, ghostFig, playerFig] of figures) {
    const src = readFileSync(`src/lib/arcade/${name}.renderer.ts`, "utf8");
    let at = src.indexOf("drawGhostFigure(ctx");
    let ok = at > 0;
    let count = 0;
    while (at > 0) {
      count += 1;
      const fig = src.indexOf(ghostFig, at);
      const mine = src.indexOf(playerFig, at);
      const between = src.slice(at, mine);
      ok &&= fig > at && fig < mine && mine > 0 && !between.includes("\n}\n");
      at = src.indexOf("drawGhostFigure(ctx", at + 1);
    }
    check(ok, `${name}: the ghost is the game's own figure, drawn under the player's (${count} place${count === 1 ? "" : "s"})`);
  }
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/ghosts: liveGhostGame\(puzzle\.type\) \? \{ snap: courseGhostOf\(puzzle\.type\)!\.snap \} : null/.test(route), "the room sends positions only in a course game's round");
  check(/startRaceGhosts\(duel\.id, ghostRound/.test(route) && /\.channel\(`race-ghosts-\$\{tag\}`/.test(readFileSync("src/lib/duel/raceGhosts.ts", "utf8")), "Apex's live ghosts stay on their own channel in this PR");
  const server = readFileSync("src/lib/rated/rated.server.ts", "utf8");
  const fn = server.slice(server.indexOf("export async function opponentGhost"), server.indexOf("/* ------------------------------------------------------------------ settling */"));
  check(/match\.kind !== "recorded" \|\| room\.phase !== "puzzle"/.test(fn) && /if \(liveDark\(round, room\.round_count\)\) return null;/.test(fn) && /recordedGhostPart\(game\.ghost, elapsedMs/.test(fn) && /participantMatch\(client, matchId, userId\)/.test(fn), "the server's ghost: a recorded match's players only, while the game plays, never its last game, cut at the hidden finish");
  check(/if \(!withTimeline \|\| !round\.answer \|\| round\.flagged\) return \{\};/.test(server), "a flagged run makes no ghost, and only a course game's run carries a track");
}

console.log(`ghosts-check: ${passed} passed, ${failed.length} failed`);
if (failed.length) {
  console.log(`FAIL: ${failed.join("; ")}`);
  process.exit(1);
}
console.log("PASS: course ghosts glide, stop in the dark final round and the hidden finish, recorded tracks are cut on the server, and renderers draw nothing new without a ghost");
