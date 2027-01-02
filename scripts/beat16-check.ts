/**
 * beat16-check (no browser, about 25 s): Tempo beatRev 16, the original tracks and their five choices
 * (docs/gameplay/games/beat.md, docs/arcade-standard/beat.md "beatRev 16").
 *
 *  1. The charts are what the tracks' own notes build (scripts/tempo-tracks), every note on a beat the audio plays.
 *  2. The deal: rooms, the Daily and challenges share the day's track; Practice plays the one picked; older stamps under
 *     their pins.
 *  3. Every track and level through the server's grade, on the inputs a phone sends (one a tick): 200 with every choice
 *     Advanced, 180 with every choice Standard, 150 plus what each choice pays for all 32 mixes.
 *  4. Two thumbs can play every branch: 0.23 s to change lanes, never more than two notes down, nothing falling while a
 *     choice is open.
 *  5. The rules, on built states: a choice let go by, the middle lane, a part's timing worth, 60 % of Advanced, and
 *     nothing extra for Fever, streaks or kinds of note.
 *  6. The words, the picture and the drawing.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { beatArtGame } from "../src/lib/arcade/beat.renderer";
import { BEAT_INPUT_FEVER, BEAT_INPUT_TAP, beatGameFor, type BeatState } from "../src/lib/arcade/beat";
import { BEAT_REV_SONG, BEAT_SONG_STD, beatSongParts, beatSongPoints, SONG_BLUE, SONG_GOLD, SONG_LET_GO, SONG_RUN_TICKS, SONG_TRACKS, songChart, songForkAt, songLanes, songRotation, songSide, songTrackIndex } from "../src/lib/arcade/beatSong";
import { SONG_CARDS_BEFORE, SONG_CHOICE_MISS, SONG_LEVELS, SONG_LIST, songSoundFor } from "../src/lib/arcade/beatSongTuning";
import { checkInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { dealOne, dealRounds } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import type { BeatPuzzleData } from "../src/lib/duel/types";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";
import { beatTwoThumbs } from "./beat-thumbs";
import { playEvents, runOf, songNotes, type Pick } from "./beat-song-player";
import { dealAt } from "./level-tune";
import { createCanvas } from "./retro-render-lib";
import { drumBar, leadNotes, sectionsOf, TRACKS } from "./tempo-tracks/tracks";

// beatRev 17 (2 Jan 2027, the difficulty pass) is a later deal on its own charts (beat17-check): this check proves beatRev 16.
setDealPin("arcadePreDifficulty", true);
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const SEEDS = [2, 3] as const;
const GOLD: Pick[] = [2, 2, 2, 2, 2];
const BLUE: Pick[] = [1, 1, 1, 1, 1];
const pass = (text: string) => console.log(`PASS ${text}`);
const puzzleOf = (seed: number, level: string): BeatPuzzleData => ({ type: "beat", seed, beatRev: BEAT_REV_SONG, ...(level === "normal" ? {} : { level }) }) as BeatPuzzleData;

/* 1. The charts. */
{
  const built = spawnSync("bun", ["scripts/tempo-tracks/charts.ts", "--check"], { encoding: "utf8" });
  assert.equal(built.status, 0, `the charts are what the tracks build: ${built.stdout}${built.stderr}`);
  assert.deepEqual(SONG_TRACKS.map((t) => ({ key: t.key, name: t.name, sound: t.sound })), SONG_LIST.map((t) => ({ ...t })));
  SONG_TRACKS.forEach((track, ti) => {
    const source = TRACKS[ti]!;
    const played = new Set(leadNotes(source).map((n) => n.at * track.step));
    for (const s of sectionsOf(source))
      for (let bar = s.from; bar < s.from + s.bars; bar++) {
        const d = drumBar(s.drums, bar - s.from, bar === s.from + s.bars - 1, false);
        for (const at of [...d.kick, ...d.snare, ...d.hat]) played.add((bar * 16 + at) * track.step);
      }
    for (const level of LEVELS)
      for (const picks of [GOLD, BLUE]) for (const tick of songNotes(ti, level, picks).ticks) assert(played.has(tick), `${track.key} ${level}: the note at tick ${tick} is on a beat the audio plays`);
    assert.equal(track.sections.map((s) => s.name).join(), "Intro,Verse,Build-up,Chorus,Instrumental,Finale");
    assert.equal(track.forks.map((f) => f.section).join(), "Verse,Build-up,Chorus,Instrumental,Finale");
    const url = SOUND_MANIFEST[track.sound as keyof typeof SOUND_MANIFEST].url!;
    assert(existsSync(`public${url}`), `${url} is there`);
  });
  pass("charts: built from the tracks' own notes, every note on a beat the audio plays");
}

/* 2. The deal. */
{
  const day = 86_400_000;
  assert.deepEqual([0, 1, 2, 3].map((d) => songRotation(d * day + 5)), [0, 1, 0, 1], "a track a day, in turn");
  const now = Date.now();
  for (const seed of [11, 12, 13, 14, 15, 16]) {
    const [a, b] = dealRounds(["beat", "beat"], { seed, level: "hard" }) as BeatPuzzleData[];
    for (const p of [a!, b!]) assert(p.beatRev === BEAT_REV_SONG && [songRotation(now), songRotation(Date.now())].includes(songTrackIndex(p.seed)), "rooms play the day's track");
    assert(songSoundFor(a!, now) === SONG_TRACKS[songTrackIndex(a!.seed)]!.sound);
    SONG_LIST.forEach((song, i) => {
      const p = dealOne("beat", { bankSeed: seed, track: song.key }) as BeatPuzzleData;
      assert(p.beatRev === BEAT_REV_SONG && songTrackIndex(p.seed) === i, `Practice plays ${song.name} when it is picked`);
    });
  }
  const shuffled = new Set(Array.from({ length: 60 }, (_, i) => songTrackIndex((dealOne("beat", { bankSeed: i }) as BeatPuzzleData).seed)));
  assert.equal(shuffled.size, SONG_TRACKS.length, "a shuffle deals every track");
  assert.equal(songSoundFor({ type: "beat", seed: 3, beatRev: 15 }, now), "music_beat", "an older round keeps its bed");
  for (const level of LEVELS)
    for (const [pin, rev] of [["beatPreSong", 15], ["beatPreRedesign", 14], ["beatPreOvercharge", 13], ["beatPreLanes", 12], ["preRetro", 11]] as [DealPin, number][])
      assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("beat", level, 11)) as BeatPuzzleData).beatRev, rev);
  pass("deal: the day's track in rooms, the picked one in Practice, older stamps under their pins");
}

/* 3. The server's grade. */
for (const level of LEVELS)
  for (const seed of SEEDS) {
    const game = beatGameFor(BEAT_REV_SONG, level);
    const grade = (picks: readonly Pick[], off: number) => {
      const events = playEvents(seed, level, { picks, off });
      assert.equal(new Set(events.map((e) => e.t)).size, events.length, "one input a tick");
      assert.equal(checkInputEvents(events, SONG_RUN_TICKS, game.inputRanges!).events.length, events.length, "every input is one a phone can send");
      const g = gradeAnswer(puzzleOf(seed, level), runOf(seed, level, events).raw, 0);
      assert(g.extra!["flagged"] === false && g.extra!["desyncTick"] === null, `${level} ${seed}: a clean replay`);
      return g;
    };
    // Within the Perfect window either way, less the tick a second finger's input may wait.
    for (const off of [0, SONG_LEVELS[level].perfect - 1]) {
      const g = grade(GOLD, off);
      assert(g.score === 200 && g.extra!["misses"] === 0 && g.extra!["advanced"] === 5, `${level} ${seed} ±${off}: ${g.score}`);
      const reveal = g.extra!["reveal"] as { lines: string[] };
      assert(reveal.lines.at(-1) === "Total → 200 of 200" && !reveal.lines.join(" ").includes("Overcharge"), JSON.stringify(reveal.lines));
      assert.equal(grade(BLUE, off).score, 180);
    }
    for (let mix = 0; mix < 32; mix++) {
      const picks = [0, 1, 2, 3, 4].map((i) => (mix & (1 << i) ? SONG_GOLD : SONG_BLUE) as Pick);
      const want = 150 + picks.reduce((a, p) => a + (p === SONG_GOLD ? 10 : 6), 0);
      assert.equal(runOf(seed, level, playEvents(seed, level, { picks })).score, want, `${level} ${seed} mix ${mix}`);
    }
  }
pass("grade: 200 with every choice Advanced and 180 Standard, on every track and level, for hits early and late too");

/* 4. Two thumbs. */
const totals = {} as Record<(typeof LEVELS)[number], number>;
for (const level of LEVELS)
  for (const seed of SEEDS) {
    const track = SONG_TRACKS[songTrackIndex(seed)]!;
    const chart = songChart(songTrackIndex(seed), level);
    totals[level] = (totals[level] ?? 0) + songNotes(seed, level, GOLD).ticks.length;
    assert.equal(chart.lanes.join(), [SONG_LEVELS[level].lanes, SONG_LEVELS[level].later].join());
    for (let mix = 0; mix < 32; mix++) {
      const notes = songNotes(seed, level, [0, 1, 2, 3, 4].map((i) => (mix & (1 << i) ? SONG_GOLD : SONG_BLUE) as Pick));
      const v = beatTwoThumbs(notes, 14);
      assert(v.ok && v.most <= 2, `${level} ${track.key} mix ${mix}: two thumbs (${v.at}, ${v.most} down)`);
      notes.ticks.forEach((t, i) => assert(notes.lanes[i]! < songLanes({ track: songTrackIndex(seed), level }, t), "a note is in a lane on screen"));
      // Nothing to hit while a choice is open, with time to react and to reach a lane before the next note.
      for (const f of track.forks)
        notes.ticks.forEach((t, i) => assert(t + (notes.holds[i] ?? 0) + SONG_LEVELS[level].ok < f.open || t - SONG_LEVELS[level].ok > f.close, `${level} ${track.key}: the note at ${t} is clear of the choice at ${f.open}`));
    }
    for (const f of track.forks) assert(f.close - f.open >= 60 && f.close - f.open + SONG_CARDS_BEFORE >= 160 && f.from - f.close >= 60, "a choice is open over a second, on cards seen for two and a half, and its part starts a second after");
    chart.forks.forEach((f, i) => {
      assert(f.advanced.ticks.length > f.standard.ticks.length, `${level} ${track.key} choice ${i}: Advanced has more notes`);
      for (const b of [f.standard, f.advanced]) assert(b.ticks[0]! >= track.forks[i]!.from && b.ticks.at(-1)! + b.holds.at(-1)! < track.forks[i]!.to, "a branch keeps to its own bars");
    });
  }
assert(totals.easy < totals.normal && totals.normal < totals.hard && totals.hard < totals.expert, `busier each level: ${JSON.stringify(totals)}`);
pass(`thumbs: every mix playable by two thumbs, choices in quiet bars (notes with every gold part, both tracks: ${JSON.stringify(totals)})`);

/* 5. The rules. */
{
  const tap = (t: number, a: number, k = BEAT_INPUT_TAP): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const game = beatGameFor(BEAT_REV_SONG, level);
      const fork = SONG_TRACKS[songTrackIndex(seed)]!.forks[0]!;
      const lanes = songLanes({ track: songTrackIndex(seed), level }, fork.open);
      const before = playEvents(seed, level, { picks: [0, 0, 0, 0, 0] }).filter((e) => e.t < fork.open);
      const upTo = (tick: number, more: ArcadeInputEvent[]) => {
        const at = new Map([...before, ...more].map((e) => [e.t, e]));
        let s = game.init(seed);
        while (s.tick < tick) s = game.step(s, at.get(s.tick + 1) ?? null);
        return s;
      };
      // Every lane is a side, but the middle one of an odd number.
      for (let lane = 0; lane < lanes; lane++) {
        const side = songSide(lane, lanes);
        assert.equal(side === 0, lanes % 2 === 1 && lane === (lanes - 1) / 2);
        assert(side === 0 || side === (lane < lanes / 2 ? SONG_BLUE : SONG_GOLD), "blue on the left, gold on the right");
        const s = upTo(fork.open + 1, [tap(fork.open + 1, lane)]);
        assert.equal(s.song!.picks[0], side, `${level} lane ${lane}`);
        assert(s.misses === 0 && s.strays - upTo(fork.open, []).strays === (side ? 0 : 1), "a choosing tap is not a hit or a stray");
      }
      // Too early: no choice. The first one stands; the last tick still counts, the next does not.
      assert.equal(upTo(fork.open - 1, [tap(fork.open - 1, 0)]).song!.picks[0], 0);
      assert.equal(upTo(fork.open + 9, [tap(fork.open + 1, 0), tap(fork.open + 8, lanes - 1)]).song!.picks[0], SONG_BLUE);
      assert.equal(upTo(fork.close, [tap(fork.close - 1, lanes - 1)]).song!.picks[0], SONG_GOLD);
      const late = upTo(fork.close, [tap(fork.close, lanes - 1)]);
      assert.equal(late.song!.picks[0], SONG_LET_GO, "let go by: Standard");
      assert(late.misses === 1 && late.combo === 0 && late.meter === 0 && late.song!.of[0] === songChart(songTrackIndex(seed), level).forks[0]!.standard.ticks.length + SONG_CHOICE_MISS, "with one miss, in its own part");
      assert(!game.isOver(late), "and the song goes on");
      assert.equal(songForkAt(late.song!, fork.close - 1)!.open, true);

      // Never choosing, else flawless: the five branches lose one note each.
      const none = runOf(seed, level, playEvents(seed, level, { picks: [0, 0, 0, 0, 0] })).state;
      const share = none.song!.of.reduce((a, of) => a + (6 * (of - 1)) / of, 0);
      assert(none.misses === 5 && beatSongPoints(none).total === Math.floor(150 + share + 1e-9), "never choosing costs a note a choice, not a life");

      const full = runOf(seed, level, playEvents(seed, level)).state;
      const with_ = (song: Partial<NonNullable<BeatState["song"]>>, more: Partial<BeatState> = {}): BeatState => ({ ...full, ...more, song: { ...full.song!, ...song } }) as BeatState;
      const parts = (s: BeatState) => Object.fromEntries(beatSongParts(s).map((p) => [p.key, p.points]));
      // 60 % of Advanced is a perfect Standard.
      assert.equal(parts(with_({ of: [10, 10, 10, 10, 10], got: [600, 600, 600, 600, 600] })).choices, 30);
      assert.equal(parts(with_({ of: [10, 10, 10, 10, 10], got: [600, 1000, 1000, 1000, 1000] })).choices, 46);
      // Exact until the end: a share lost in one place is not rounded off in each.
      const of = full.song!.sharedOf;
      for (const got of [0, 25, 100 * of - 100, 100 * of - 25, 37 * of]) assert.equal(parts(with_({ sharedGot: got })).core, Math.floor((150 * got) / (100 * of) + 1e-9));
      assert.equal(beatSongPoints(with_({ sharedGot: 100 * of - 25 })).total, 199, "one OK in place of a Perfect is no longer 200");
      // Fever, the streak and doubles pay nothing.
      assert.deepEqual(beatSongParts(with_({}, { fevers: 9, fever: 400, maxStreak: 999, doublesDone: 99, goldsHit: 9, swipesHit: 0 })), beatSongParts(full));
      assert(full.fevers! >= 3 && full.maxCombo === full.chart.ticks.length, `${level} ${seed}: a flawless run has its fevers (${full.fevers}) and a full combo`);
      // No tap starts Fever, and a tap on nothing costs nothing.
      assert.equal(checkInputEvents([tap(100, 0, BEAT_INPUT_FEVER)], SONG_RUN_TICKS, game.inputRanges!).events.length, 0);
      const strayed = runOf(seed, level, [...playEvents(seed, level).filter((e) => e.t !== 4495), tap(4495, 0)]);
      assert.equal(strayed.score, 200);
    }
  const idle = runOf(2, "normal", []);
  assert.equal(idle.score, 0);
  // A timing's worth: one note of a level hit at each distance.
  for (const level of LEVELS) {
    const lv = SONG_LEVELS[level];
    const first = songChart(0, level).shared;
    assert(!first.holds[0] && !first.swipes[0]);
    const game = beatGameFor(BEAT_REV_SONG, level);
    for (const [off, want] of [[0, 100], [lv.perfect, 100], [lv.perfect + 1, 75], [lv.good, 75], [lv.good + 1, 25], [lv.ok, 25], [-lv.ok, 25], [-lv.perfect, 100]] as const) {
      let s = game.init(0);
      const at = first.ticks[0]! + off;
      while (s.tick <= at) s = game.step(s, s.tick + 1 === at ? tap(at, first.lanes[0]!) : null);
      assert.equal(s.song!.sharedGot, want, `${level}: ${off} ticks off pays ${want}`);
    }
  }
  pass("rules: sides, one tap to choose, a choice let go by, timing worth, 60 % of Advanced, no points for Fever or streaks");
}

/* 6. Words, picture and drawing. */
{
  assert.equal(BEAT_SONG_STD.parts.reduce((a, p) => a + p.max, 0), 200);
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.beat);
  assert(!/overcharge|golden notes|TAP FEVER/i.test(help) && /Advanced/.test(help) && /Standard/.test(help), "the help is beatRev 16's");
  // The lever picture shows beatRev 17's charts since 2 Jan 2027: beat17-check.
  for (const level of LEVELS)
    for (const seed of SEEDS) {
      const game = beatGameFor(BEAT_REV_SONG, level);
      const at = new Map(playEvents(seed, level).map((e) => [e.t, e]));
      let s = game.init(seed);
      while (!game.isOver(s)) {
        s = game.step(s, at.get(s.tick + 1) ?? null);
        if (s.tick % 90 !== 0 && !game.isOver(s)) continue;
        const was = JSON.stringify(s);
        const canvas = createCanvas(390, 700);
        beatArtGame.draw(canvas.getContext("2d") as never, s, { width: 390, height: 700 });
        assert.equal(JSON.stringify(s), was, "drawing changes nothing");
      }
    }
  pass("words, picture and drawing");
}
console.log("PASS beat16-check");
