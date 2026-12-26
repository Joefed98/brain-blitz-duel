/** Home Run, homerunRev 10: three innings of 25 s (26 Dec 2026, docs/gameplay/games/homerun.md). */
import {
  homerunCheckpoint, homerunGameFor, homerunStdParts, HOMERUN_CHECKPOINT_INTERVAL, HOMERUN_CHECKPOINT_KEYS, HOMERUN_REV_10, HOMERUN_STD_SPEC_V10, type HomerunState,
} from "../../src/lib/arcade/homerun";
import {
  homerunInningsPlan, HR10_INNINGS, HR10_INNINGS_TICKS, HR10_LATEST, HR10_OUTS, HR10_PITCHES, HR10_RUN_TICKS, hr10Bell, hr10Gap, hr10Kept, hr10Releases, hr10Start, HR5_BALL, HR5_FOUL, HR5_HOMER, HR5_OUT_CAUGHT, HR5_WHIFF,
  HR_LEVEL_SETTINGS, hrPlayLevel,
} from "../../src/lib/arcade/homerunInnings";
import * as dealt from "../../src/lib/duel/homerunDealV10.server";
import { HOMERUN10_TIME_MS, type PuzzleData } from "../../src/lib/duel/types";
import { HR_STYLES, HUMAN_REACT } from "../homerun-v8-oracle";
import { oracleRunV10, playLogV10, storedScoreV10 } from "../homerun-v10-oracle";
import { swipeEvents } from "../homerun-v9-oracle";
import { LEVELS, type GameplayProof } from "../sports-gameplay/proof";

/** The shortest wait from the plate to the next release a room may be dealt (1.8 s). */
export const HR10_MIN_GAP = 108;
const minGap = (seed: number, level: (typeof LEVELS)[number]) => Math.min(...[0, 1, 2].map((k) => hr10Gap(homerunInningsPlan(seed, hrPlayLevel(level, HOMERUN_REV_10)), k)));

export const proof: GameplayProof = {
  type: "homerun",
  field: "homerunRev",
  rev: HOMERUN_REV_10,
  spec: HOMERUN_STD_SPEC_V10,
  game: (level) => homerunGameFor(HOMERUN_REV_10, level),
  checkpoint: homerunCheckpoint,
  keys: HOMERUN_CHECKPOINT_KEYS,
  interval: HOMERUN_CHECKPOINT_INTERVAL,
  parts: homerunStdParts,
  puzzle: (level, seed) => ({ type: "homerun", seed, homerunRev: HOMERUN_REV_10, ...(level === "normal" ? {} : { level }), timeLimitMs: HOMERUN10_TIME_MS }) as PuzzleData,
  // A seed is dealt only if smooth swipes alone and full swipes alone both reach 200 and no wait is too short to read.
  oracle: (level, seed) => {
    if (minGap(seed, level) < HR10_MIN_GAP) return null;
    if (storedScoreV10(seed, oracleRunV10(seed, level, "contact").events, level) !== 200) return null;
    return oracleRunV10(seed, level, "power").events;
  },
  seeds: (level) => dealt.HOMERUN10_DEAL[level],
  dealFile: "src/lib/duel/homerunDealV10.server.ts",
  dealName: "homerun10",
  candidates: 160,
  rules(ok) {
    ok(HR10_RUN_TICKS === 4800 && HOMERUN10_TIME_MS === 83_000 && HR10_INNINGS === 3 && HR10_INNINGS_TICKS === 1500, "three innings of 25 s in an 80 s run");
    for (const level of LEVELS) {
      const { v10: _ten, ...ten } = HR_LEVEL_SETTINGS[`${level}10`];
      ok(JSON.stringify(ten) === JSON.stringify(HR_LEVEL_SETTINGS[`${level}9`]), `${level}: homerunRev 9's pitches, windows, fielders and gaps`);
      let early = 0, late = 0, gap = 999, moved = 0;
      for (const seed of dealt.HOMERUN10_DEAL[level]) {
        const plan = homerunInningsPlan(seed, `${level}10`);
        const rel = hr10Releases(plan);
        gap = Math.min(gap, minGap(seed, level));
        for (let k = 0; k < HR10_INNINGS; k++) {
          if (rel[k * HR10_PITCHES]! <= hr10Start(k)) early++;
          const last = (k + 1) * HR10_PITCHES - 1;
          if (rel[last]! + plan.pitches[last]!.flight + HR10_LATEST >= hr10Bell(k)) late++;
        }
        for (const style of HR_STYLES) {
          const s = oracleRunV10(seed, level, style).state;
          if (s.inn!.hits.length !== rel.length || s.inn!.hits.some((h, i) => h.rel !== rel[i] || (h.st >= 0 && h.st - h.rel < HUMAN_REACT))) moved++;
          if (style === "contact" && s.inn!.hits.some((h) => h.out === HR5_HOMER)) moved++;
        }
      }
      ok(early === 0 && late === 0, `${level}: every pitch is thrown and decided between its innings' start and its bell`);
      ok(gap >= HR10_MIN_GAP, `${level}: at least ${HR10_MIN_GAP} ticks from the plate to the next release (${gap})`);
      ok(moved === 0, `${level}: both flawless styles face all 27 pitches on the schedule's ticks, no swing within ${HUMAN_REACT} ticks, smooth swipes with no home run`);
      const n = dealt.HOMERUN10_DEAL[level].filter((seed, i) => i % 6 === 0 && HR_STYLES.some((st) => storedScoreV10(seed, oracleRunV10(seed, level, st).events, level) !== 200)).length;
      ok(n === 0, `${level}: smooth swipes alone and full swipes alone both reach 200`);
    }

    const seed = dealt.HOMERUN10_DEAL.normal[0]!;
    // Leaving everything, and one swing then nothing: nobody is paid for watching.
    const idle = playLogV10(seed, [], "normal");
    ok(idle.inn!.hits.length === 27 && idle.tick === HR10_RUN_TICKS && hr10Kept(idle.inn!) === 0 && storedScoreV10(seed, [], "normal") === 0, "an untouched run faces all 27 pitches to the last bell and is 0");
    let most = 0;
    for (const s of dealt.HOMERUN10_DEAL.normal) most = Math.max(most, storedScoreV10(s, swipeEvents([{ t: hr10Releases(homerunInningsPlan(s, "normal10"))[0]! + 2, aim: 0, speed: 500 }]), "normal"));
    ok(most > 0 && most <= 15, `one early swing, then nothing, earns at most ${most} on any Normal deal`);

    // The outs: the third clears the bases and the batting goes on; the bell starts all of it again.
    let cleared = 0, held = 0, reset = 0, paid = 0, seen = 0;
    for (const s of dealt.HOMERUN10_DEAL.normal.slice(0, 30)) {
      const p = homerunInningsPlan(s, "normal10");
      const r = hr10Releases(p);
      const wild = swipeEvents(r.map((t, i) => ({ t: t + p.pitches[i]!.flight - 6 + (i % 3 ? 0 : 5), aim: ((i * 137) % 700) - 350, speed: i % 2 ? 2400 : 500 })));
      let was: HomerunState | null = null;
      const end = playLogV10(s, wild, "normal", (x) => {
        const inn = x.inn!;
        if (was && inn.hits.length > was.inn!.hits.length) {
          const h = inn.hits.at(-1)!;
          const out = h.out === HR5_OUT_CAUGHT || (was.inn!.outs < inn.outs);
          if (out && inn.outs === HR10_OUTS) {
            seen++;
            if (inn.bases === 0) cleared++;
          }
          if (inn.outs > HR10_OUTS) held++;
        }
        const k = [0, 1, 2].find((j) => x.tick === hr10Bell(j));
        if (k !== undefined) {
          if (inn.outs === 0 && inn.bases === 0 && inn.balls === 0 && inn.strikes === 0) reset++;
          if (inn.kept!.length === k + 1 && inn.kept![k] === HR10_OUTS - was!.inn!.outs) paid++;
        }
        was = x;
      });
      if (end.inn!.hits.length !== 27) held++;
    }
    ok(seen > 30 && cleared === seen && held === 0, `the third out and every out after it clears the bases, and the batting goes on (${seen} seen)`);
    ok(reset === 90 && paid === 90, "at each bell the bases, the count and the outs start again together, and the outs in hand are paid");

    // Chasing: a ball outside the zone hit fair is always caught; a strike never goes that way for being swung at well.
    let chased = 0, fair = 0;
    for (const level of LEVELS) for (const s of dealt.HOMERUN10_DEAL[level].slice(0, 10)) {
      const p = homerunInningsPlan(s, `${level}10`);
      const r = hr10Releases(p);
      for (const [i, pitch] of p.pitches.slice(0, 27).entries()) if (!pitch.zone) for (const aim of [-300, 0, 300]) {
        const h = playLogV10(s, swipeEvents([{ t: r[i]! + pitch.flight - 6, aim, speed: 1200 }]), level).inn!.hits[i]!;
        if (h.out === HR5_OUT_CAUGHT) chased++;
        else if (![HR5_FOUL, HR5_WHIFF, HR5_BALL].includes(h.out)) fair++;
      }
    }
    ok(chased > 200 && fair === 0, `a ball chased and hit fair is a pop-up, always caught (${chased} caught, ${fair} not)`);
  },
};
