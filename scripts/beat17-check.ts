/**
 * beat17-check (no browser, about 15 s): Tempo beatRev 17, the difficulty pass (2 Jan 2027; docs/arcade-standard/beat.md
 * "beatRev 17"). The rules, the choices and the music are beatRev 16's (beat16-check); this proves what is its own.
 *
 *  1. The charts: every note on a beat the audio plays, a plain verse and a finale as busy as beatRev 16's or busier.
 *  2. Two thumbs can play every mix of choices, 0.23 s to change lanes, with nothing falling while a choice is open.
 *  3. Through the server: 200 with every choice Advanced and 180 Standard, hits early and late inside the Perfect window too.
 *  4. What each timing is worth, and the lever picture's share of notes.
 */
import assert from "node:assert/strict";
import { BEAT_INPUT_TAP, beatGameFor } from "../src/lib/arcade/beat";
import { BEAT_BUILD_STD, BEAT_REV_BUILD, SONG_BLUE, SONG_GOLD, SONG_TRACKS, songChart, songLanes } from "../src/lib/arcade/beatSong";
import { SONG17_LEVELS, SONG17_WORTH } from "../src/lib/arcade/beatSongTuning";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { BeatPuzzleData } from "../src/lib/duel/types";
import { beatNotesShare } from "../src/lib/levels/pictures/retro-action/beat";
import { playEvents, runOf, songNotes, type Pick } from "./beat-song-player";
import { beatTwoThumbs } from "./beat-thumbs";
import { drumBar, leadNotes, sectionsOf, TRACKS } from "./tempo-tracks/tracks";

const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const REV = BEAT_REV_BUILD;
const mixOf = (mix: number) => [0, 1, 2, 3, 4].map((i) => (mix & (1 << i) ? SONG_GOLD : SONG_BLUE) as Pick);
const GOLD = mixOf(31), BLUE = mixOf(0);
const totals = { easy: 0, normal: 0, hard: 0, expert: 0 };

for (const level of LEVELS)
  for (const seed of [2, 3]) {
    const ti = seed % 2;
    const track = SONG_TRACKS[ti]!;
    const source = TRACKS[ti]!;
    const at = `${level} ${track.key}`;
    const played = new Set(leadNotes(source).map((n) => n.at * track.step));
    for (const s of sectionsOf(source))
      for (let bar = s.from; bar < s.from + s.bars; bar++) {
        const d = drumBar(s.drums, bar - s.from, bar === s.from + s.bars - 1, false);
        for (const k of [...d.kick, ...d.snare, ...d.hat]) played.add((bar * 16 + k) * track.step);
      }
    for (const picks of [GOLD, BLUE]) for (const t of songNotes(seed, level, picks, REV).ticks) assert(played.has(t), `${at}: the note at ${t} is on a beat the audio plays`);
    const between = (rev: number, from: number, to: number) => songNotes(seed, level, BLUE, rev).ticks.filter((t) => t >= from && t < to).length;
    const [verse, build, finale] = [track.sections[1]!.from, track.sections[2]!.from, track.sections[5]!.from];
    assert(between(REV, verse, build) < between(REV, finale, 4500) && between(REV, verse, build) <= between(16, verse, build) + 1 && between(REV, finale, 4500) >= between(16, finale, 4500), `${at}: a plain verse, and a finale as busy as beatRev 16's or busier`);
    totals[level] += songNotes(seed, level, GOLD, REV).ticks.length;
    const chart = songChart(ti, level, REV);
    assert.equal(chart.lanes.join(), [SONG17_LEVELS[level].lanes, SONG17_LEVELS[level].later].join());
    for (let mix = 0; mix < 32; mix++) {
      const notes = songNotes(seed, level, mixOf(mix), REV);
      const v = beatTwoThumbs(notes, 14);
      assert(v.ok && v.most <= 2, `${at} mix ${mix}: two thumbs (${v.at}, ${v.most} down)`);
      notes.ticks.forEach((t, i) => {
        assert(notes.lanes[i]! < songLanes({ track: ti, level, rev: REV }, t), `${at}: a note is in a lane on screen`);
        for (const f of track.forks) assert(t + (notes.holds[i] ?? 0) + SONG17_LEVELS[level].ok < f.open || t - SONG17_LEVELS[level].ok > f.close, `${at}: the note at ${t} is clear of the choice at ${f.open}`);
      });
      const want = 150 + mixOf(mix).reduce((a, p) => a + (p === SONG_GOLD ? 10 : 6), 0);
      assert.equal(runOf(seed, level, playEvents(seed, level, { picks: mixOf(mix), rev: REV }), REV).score, want, `${at} mix ${mix}`);
    }
    chart.forks.forEach((f, i) => assert(f.advanced.ticks.length > f.standard.ticks.length, `${at} choice ${i}: Advanced has more notes`));
    for (const off of [0, SONG17_LEVELS[level].perfect - 1])
      for (const [picks, want] of [[GOLD, 200], [BLUE, 180]] as const) {
        const puzzle = { type: "beat", seed, beatRev: REV, ...(level === "normal" ? {} : { level }) } as BeatPuzzleData;
        const g = gradeAnswer(puzzle, runOf(seed, level, playEvents(seed, level, { picks, off, rev: REV }), REV).raw, 0);
        assert(g.score === want && g.extra!["flagged"] === false && g.extra!["desyncTick"] === null, `${at} ±${off}: ${g.score} (${want})`);
      }
    // One note at each distance from the line (Neon Highway opens on a long one).
    if (seed === 3) continue;
    const lv = SONG17_LEVELS[level];
    const first = chart.shared;
    assert(!first.holds[0] && !first.swipes[0]);
    const game = beatGameFor(REV, level);
    for (const [off, want] of [[0, 100], [lv.perfect, 100], [lv.perfect + 1, SONG17_WORTH.good], [-lv.good, SONG17_WORTH.good], [lv.good + 1, SONG17_WORTH.ok], [lv.ok, SONG17_WORTH.ok]] as const) {
      let s = game.init(seed);
      const t = first.ticks[0]! + off;
      while (s.tick <= t) s = game.step(s, s.tick + 1 === t ? { t, k: BEAT_INPUT_TAP, a: first.lanes[0]!, b: 0, c: 0, d: 0 } : null);
      assert.equal(s.song!.sharedGot, want, `${at}: ${off} ticks off pays ${want}`);
    }
  }
assert(totals.easy < totals.normal && totals.normal < totals.hard && totals.hard < totals.expert, `busier each level: ${JSON.stringify(totals)}`);
for (const level of LEVELS) assert(Math.abs(beatNotesShare(level) - (100 * totals[level]) / totals.expert) <= 1, `the ${level} picture is as busy as its charts (${Math.round((100 * totals[level]) / totals.expert)})`);
assert.equal(BEAT_BUILD_STD.parts.reduce((a, p) => a + p.max, 0), 200);
console.log(`PASS beat17-check: charts on the beat, two thumbs, 200 and 180 through the server on both tracks at every level (notes with every gold part: ${JSON.stringify(totals)})`);
