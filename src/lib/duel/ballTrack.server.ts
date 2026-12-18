import { gameDisplayName } from "./gameNames";
import { BALL_TRACK_BANK_V7 } from "./ballTrackBankV7.server";
import type { BallTrackArcadePuzzleData, BallTrackLogicPuzzleData } from "./types";
import { BT_REV_LOGIC, BTL_TIME_MS, btlDeal, btlLevelOf } from "./ballTrackLogic";
import { random } from "./random";
import { BT_REV_D6, BT_REV_OC, BT_REV_STD } from "@/lib/arcade/ballTrack";
import { dealPinned } from "./dealEra";
import { btD6LevelDeal } from "./ballTrackLevelsD6.server";
import { BT_V8_DEAL } from "./ballTrackDealV8.server";
import { btLevelDeal } from "./ballTrackLevels.server";
import { NORMAL, type Level } from "@/lib/levels/levels";

/**
 * Ball Tracker's deals. btRev 11 (comebacks build 2, 18 Dec 2026): the Logic puzzle (`generateBallTrackLogic`,
 * ballTrackLogic.ts), one of the four signed-off boards at the level, a seeded solving start (kept on the server), the
 * marble order it gives and a shown start exactly par changes away (par proved by brute force). generate.server.ts deals
 * it unless `balltrackPreLogic` is pinned. `generateBallTrack` stays the arcade marble run exactly as rooms dealt it
 * before (the checks written for btRev 7–10 call it directly).
 */
export function generateBallTrack(level: Level = NORMAL): BallTrackArcadePuzzleData {
  return generateBallTrackArcade(level);
}

/** btRev 11: the Logic puzzle. The randomness is the deal's own (`random`, seeded by a room). */
export function generateBallTrackLogic(level: Level = NORMAL): BallTrackLogicPuzzleData {
  const lv = btlLevelOf(level);
  for (let attempt = 0; attempt < 20; attempt++) {
    const deal = btlDeal(lv, random);
    if (!deal) continue;
    return {
      type: "balltrack",
      btRev: BT_REV_LOGIC,
      seed: 1,
      colours: deal.colours,
      start: deal.start,
      par: deal.par,
      solution: deal.solution,
      timeLimitMs: BTL_TIME_MS,
    };
  }
  throw new Error(`${gameDisplayName("balltrack")} found no ${lv} deal`);
}

/** Draws one pre-proven course from the bank (built by scripts/ball-track-bank.ts). */
function generateBallTrackArcade(level: Level = NORMAL): BallTrackArcadePuzzleData {
  // Levels (Strategy overhaul stage 3, 15 Nov 2026): Easy, Hard and Expert draw one course from their own proved list
  // (ballTrackLevels.server.ts) with the same single draw; the deal stamps `level` itself. Normal is unchanged below.
  // D6 (27 Nov 2026): btRev 9, each part full at its level's own figure; the levels deal D6's courses (3 / 5 / 5 colours,
  // scripts/balltrack-d6-deal.ts). Checks written for btRev 8 pin balltrackPreD6; the levels before D6, d6PreLevels.
  const before = dealPinned("balltrackPreD6");
  // btRev 10 (Overcharge, stage 12 O3, 4 Dec 2026): btRev 9's play on the same courses at every level, with one seeded 8 s
  // window of double marbles home (balltrackPreOvercharge: btRev 9 as rooms dealt it before).
  const d6Rev = dealPinned("balltrackPreOvercharge") ? BT_REV_D6 : BT_REV_OC;
  if (level !== NORMAL && !before && !dealPinned("d6PreLevels") && (level === "easy" || level === "hard" || level === "expert")) {
    const list = btD6LevelDeal(level);
    const index = Math.floor(Math.random() * list.length);
    return { type: "balltrack", seed: index + 1, course: structuredClone(list[index]!), btRev: d6Rev };
  }
  if (level !== NORMAL) {
    const list = btLevelDeal(level);
    if (!list.length) throw new Error(`${gameDisplayName("balltrack")} has no ${level} courses`);
    const index = Math.floor(Math.random() * list.length);
    return { type: "balltrack", seed: index + 1, course: structuredClone(list[index]!), btRev: BT_REV_STD };
  }
  // btRev 7 (expansion E6): the 13-row board with gold marbles, boosters and crossovers, from its own proved bank
  // (scripts/ball-track-bank.ts --v7). Older rounds keep their stored course (btRev 4–6: the 12-row bank).
  // btRev 8 deals only the bank courses on its deal list (BT_V8_DEAL: every one reaches 200; the courses on which
  // not every marble can be routed home through a booster are left out). The same one draw picks from the list.
  const index = BT_V8_DEAL[Math.floor(Math.random() * BT_V8_DEAL.length)]!;
  const entry = BALL_TRACK_BANK_V7[index];
  if (!entry) throw new Error(`${gameDisplayName("balltrack")} bank is empty`);
  return {
    type: "balltrack",
    seed: index + 1,
    course: structuredClone(entry.course),
    tier: entry.tier,
    par: entry.par,
    playbook: entry.playbook,
    // Rev 2 only adds options (turning occupied tubes, switch points), so every banked playbook still proves the course;
    // rev 3 plays rev 2 on the Oct 2026 score bands; rev 4 plays rev 3 on the taller board; rev 7 adds the expansion.
    // btRev 8 (the arcade scoring standard, 29 Oct 2026): btRev 7's play on the same bank, scored to 200 on BT_STD.
    btRev: before ? BT_REV_STD : d6Rev,
  };
}
