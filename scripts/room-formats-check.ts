/**
 * room-formats-check (stage 9 PR 1, docs/stage9-rooms-tournaments/README.md): the room formats' stored setting and
 * rules, before any flow uses them.
 *
 *  1. Storage: Classic with no extras stores nothing new, so every room's stored settings encode as before; formats
 *     round-trip through selected_categories; unknown tokens are ignored.
 *  2. Validation: while ROOM_FORMATS_ON is false the server refuses every format (rooms play as before); with the
 *     check's stand-in on, each rule (veto 3–8 rounds and enough games, no underdog in knockout, the draft's six).
 *  3. Veto, underdog, knockout, draft, Mystery round and wheel rules, including every tie and missed turn.
 *  4. The format deal: no game twice, the veto's 8, the underdog's options apart from every earlier round, the
 *     draft's pool of six, the same answer for the same seed, and nothing for a room with no format.
 *
 *   bun scripts/room-formats-check.ts
 */
import { setCheckOverride } from "../src/lib/checkOverride";
import { ROOM_FORMATS_ON } from "../src/config/roomFormatsConfig";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import {
  CLASSIC,
  DRAFT_POOL,
  DRAFT_STEPS,
  checkFormat,
  draftApply,
  draftFirst,
  draftGames,
  draftOpen,
  encodeFormat,
  extraUnavailable,
  fittingExtras,
  formatAtStart,
  formatFact,
  knockoutDrops,
  knockoutOut,
  knockoutPlan,
  knockoutRounds,
  mysteryRound,
  mysteryWheel,
  readFormat,
  underdogChoice,
  underdogFallback,
  underdogOf,
  validateFormat,
  vetoOutcome,
  wheelSegments,
  wheelStopDegrees,
  type DraftState,
  type RoomFormat,
} from "../src/lib/duel/roomFormats";
import { dealFormat } from "../src/lib/duel/roomFormats/deal";
import {
  DEFAULT_SETTINGS,
  ROOM_PRESETS,
  eligibleCount,
  encodeRoomSettings,
  readRoomSettings,
  validateRoomSettings,
  withRoomFormat,
  type RoomSettings,
} from "../src/lib/duel/roomSettings";
import { rememberedSettings } from "../src/lib/duel/roomSettings.server";
import type { PuzzleType } from "../src/lib/duel/types";
import { familyLabel, familyOf } from "../src/lib/duel/roomFormats/extras";
import {
  VETO_MAX_SPINS,
  vetoNoVotes,
  vetoRevealMs,
  vetoSeededStays,
  vetoSpins,
  vetoWheelSpins,
  type VetoState,
} from "../src/lib/duel/roomFormats/veto";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const mixed = ROOM_PRESETS.find((p) => p.id === "mixed")!.picks;
const settingsOf = (rounds: number, picks = mixed): RoomSettings => ({ picks: [...picks], rounds });

// ── 1. Storage ──
check(ROOM_FORMATS_ON === false, "ROOM_FORMATS_ON must stay false until the flows (PRs 2–5) are on main");
check(encodeFormat(undefined).length === 0 && encodeFormat(CLASSIC).length === 0, "Classic with no extras stores tokens");
const stored = [
  ["word", "logic", "rounds:6", "groups:2"],
  ["pattern", "logic", "rounds:6", "groups:2", "level:hard"],
  ["word", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy", "rounds:9", "groups:2"],
  ["word", "number", "speed", "arcade"], // a legacy room
  ["action", "rounds:6"], // a settings room from before the Strategy split
];
for (const values of stored) {
  const read = readRoomSettings(values);
  check(!("format" in read.settings), `${values.join(",")} reads with a format`);
  if (!read.legacy) check(same(encodeRoomSettings(read.settings), encodeRoomSettings({ ...read.settings })), `${values.join(",")} encodes differently`);
}
check(same(encodeRoomSettings(withRoomFormat(DEFAULT_SETTINGS, CLASSIC)), encodeRoomSettings(DEFAULT_SETTINGS)), "an explicit Classic changes the stored tokens");
const ko: RoomFormat = { mode: "knockout", extras: ["veto", "mystery"] };
const koTokens = encodeRoomSettings(withRoomFormat(settingsOf(6), ko));
check(same(koTokens.slice(-3), ["format:knockout", "extra:veto", "extra:mystery"]), `format tokens ${koTokens.join(",")}`);
check(same(readRoomSettings(koTokens).settings.format, ko), "a format does not round-trip");
check(same(readRoomSettings([...koTokens, "extra:nonsense", "format:other"]).settings.format, ko), "unknown format tokens are not ignored");
check(same(readFormat(["extra:mystery", "extra:veto", "extra:veto"]).extras, ["veto", "mystery"]), "extras are not stored in order once each");
check(formatFact(undefined) === null && formatFact(CLASSIC) === null, "a Classic room shows a format line");
check(formatFact(ko) === "Knockout, veto, mystery round", `format line ${formatFact(ko)}`);

// ── 2. Validation ──
const withFormat = (rounds: number, format: unknown, picks = mixed) => validateRoomSettings({ picks: [...picks], rounds, format });
setCheckOverride("__DUELZ_ROOM_FORMATS__", undefined);
const off = withFormat(6, { mode: "knockout", extras: [] });
check(!off.ok && /aren’t available/.test(off.message), "a format is accepted while formats are off");
const offClassic = withFormat(6, { mode: "classic", extras: [] });
check(offClassic.ok && !("format" in offClassic.settings), "Classic with no extras is refused or stored while formats are off");
check(validateRoomSettings({ picks: [...mixed], rounds: 6 }).ok, "settings without a format are refused");
const remembered = rememberedSettings(koTokens);
check(!remembered.some((t) => t.startsWith("format:") || t.startsWith("extra:")), "a new room inherits a format while formats are off");

setCheckOverride("__DUELZ_ROOM_FORMATS__", true);
check(withFormat(6, ko).ok, "knockout with veto and mystery is refused with formats on");
check(same(rememberedSettings(koTokens).slice(-3), ["format:knockout", "extra:veto", "extra:mystery"]), "a new room loses its host's format while formats are on");
for (const bad of [{ mode: "league", extras: [] }, { mode: "classic", extras: ["veto", "veto"] }, { mode: "classic", extras: ["bonus"] }, "knockout"]) {
  check(!validateFormat(bad).ok, `format ${JSON.stringify(bad)} accepted`);
}
const knockUnder = withFormat(6, { mode: "knockout", extras: ["underdog"] });
check(!knockUnder.ok, "knockout with the underdog's pick accepted");
check(!withFormat(9, { mode: "classic", extras: ["veto"] }).ok && !withFormat(12, { mode: "classic", extras: ["veto"] }).ok, "a veto above 8 rounds accepted");
for (const r of [3, 6, 7]) check(withFormat(r, { mode: "classic", extras: ["veto"] }).ok, `a veto for ${r} rounds refused`);
// 8 rounds only with the underdog's pick (8 shown, 7 rounds before the final: one drops); alone it would drop none.
check(!withFormat(8, { mode: "classic", extras: ["veto"] }).ok && withFormat(8, { mode: "classic", extras: ["veto", "underdog"] }).ok, "a veto for 8 rounds");
// Two small categories: Logic alone holds plenty; find picks too small for the draft and the veto.
const small = (["word", "number", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy"] as const)
  .map((p) => [p] as const)
  .find(([p]) => eligibleCount([p]) < DRAFT_POOL);
if (small) {
  check(!withFormat(3, { mode: "classic", extras: ["draft"] }, small).ok, `the draft accepted with ${eligibleCount(small)} games`);
} else check(checkFormat({ mode: "classic", extras: ["draft"] }, 3, 5).ok === false, "the draft accepted with 5 games");
check(!checkFormat({ mode: "classic", extras: ["veto"] }, 6, 6).ok, "a veto that drops nothing accepted");
check(checkFormat({ mode: "classic", extras: ["veto"] }, 6, 7).ok, "a veto dropping 1 of 7 refused");
check(!checkFormat({ mode: "classic", extras: ["veto", "underdog"] }, 6, 10).ok && checkFormat({ mode: "classic", extras: ["veto", "underdog"] }, 6, 11).ok, "veto and underdog's games count wrong");
check(!checkFormat({ mode: "classic", extras: ["underdog"] }, 6, 7).ok && checkFormat({ mode: "classic", extras: ["underdog"] }, 6, 8).ok, "underdog's games count wrong");
check(extraUnavailable({ mode: "knockout", extras: [] }, "underdog", 6, 40) === "Not in knockout rooms", "the sheet's knockout reason");
check(extraUnavailable({ mode: "classic", extras: [] }, "veto", 9, 40) === "For 3 to 8 rounds", "the sheet's veto reason");
check(extraUnavailable({ mode: "classic", extras: [] }, "veto", 8, 40) === "Up to 7 rounds, 8 with the underdog’s pick", "the sheet's 8-round veto reason");
check(extraUnavailable({ mode: "classic", extras: ["underdog"] }, "veto", 8, 40) === null, "the veto blocked at 8 rounds with the underdog's pick");
check(extraUnavailable({ mode: "classic", extras: ["veto"] }, "underdog", 6, 10) === "Needs more games: add a category", "the sheet's games reason");
check(extraUnavailable({ mode: "classic", extras: [] }, "mystery", 6, 40) === null, "the Mystery round blocked");
check(same(fittingExtras({ mode: "classic", extras: ["veto", "underdog", "mystery"] }, 6, 10), ["veto", "mystery"]), "fittingExtras keeps an extra that no longer fits");
check(same(fittingExtras({ mode: "classic", extras: ["veto", "underdog"] }, 8, 40), ["veto", "underdog"]), "fittingExtras drops the 8-round veto beside the underdog's pick");
check(same(formatAtStart({ mode: "knockout", extras: ["veto", "draft"] }, 2), { mode: "classic", extras: ["draft"] }), "a room of two with the draft doesn't draft alone");
check(same(formatAtStart({ mode: "knockout", extras: ["veto"] }, 2), { mode: "classic", extras: ["veto"] }), "knockout with two players isn't Classic");
check(same(formatAtStart({ mode: "knockout", extras: ["veto", "draft"] }, 5), { mode: "knockout", extras: ["veto"] }), "the draft stays on above two players");
setCheckOverride("__DUELZ_ROOM_FORMATS__", undefined);

// ── 3. Rules ──
const G = ["matchup", "sudoku", "strikeout", "racing", "reaction", "fences", "kakuro", "blockfall"] as PuzzleType[];
{
  const r = vetoOutcome(G, ["sudoku", "sudoku", "sudoku", "reaction", "reaction", "kakuro", "racing", null, "notshown" as PuzzleType], 2, 7);
  check(same(r.counts, [0, 3, 0, 1, 2, 0, 1, 0]), `veto counts ${r.counts}`);
  check(same(r.dropped, ["sudoku", "reaction"]) && r.kept.length === 6 && !r.tieAtCut, "veto drops the two most-vetoed");
  check(same(r.kept, G.filter((t) => t !== "sudoku" && t !== "reaction")), "the kept games leave the dealt order");
  const t1 = vetoOutcome(G, ["sudoku", "sudoku", "kakuro", "racing"], 2, 7);
  check(t1.dropped.includes("sudoku") && t1.dropped.length === 2 && t1.tieAtCut, "a tie at the cut is not settled or not flagged");
  let differs = false;
  for (let s = 0; s < 40; s++) {
    const a = vetoOutcome(G, ["sudoku", "sudoku", "kakuro", "racing"], 2, s);
    check(same(a, vetoOutcome(G, ["sudoku", "sudoku", "kakuro", "racing"], 2, s)), "the veto differs for the same seed");
    if (!same(a.dropped, t1.dropped)) differs = true;
  }
  check(differs, "the seed never changes a tie at the cut");
  const none = vetoOutcome(G, [null, null, null], 3, 1);
  check(none.dropped.length === 3 && none.tieAtCut, "no votes: the seed drops nothing");
  // The wheel (question 2, Joe 4 Dec 2026): the tied games at the cut, and the ones it lands on stay in.
  check(r.tie === null, "no tie at the cut, but a wheel");
  check(same(t1.tie?.games, ["racing", "kakuro"]) && t1.tie?.stays.length === 1, `the tie's wheel games ${JSON.stringify(t1.tie)}`);
  check(!!t1.tie && t1.kept.includes(t1.tie.stays[0]!) && t1.dropped.includes(t1.tie.games.find((g) => g !== t1.tie!.stays[0])!), "the wheel's game didn't stay in");
  check(none.tie?.games.length === 8 && none.tie.stays.length === 5 && none.tie.stays.every((g) => none.kept.includes(g)), "no votes: the wheel holds every game and keeps five");
  check(new Set(none.tie?.stays).size === 5, "the wheel lands on a game twice");
  // Joe's review of #612 (4 Dec 2026): no vetoes, no wheel; at most two spins; further ties the seed's, shown together.
  const asState = (o: typeof none, drops: number): VetoState => ({ shown: G, drops, locked: 0, counts: o.counts, dropped: o.dropped, tie: o.tie });
  const noneState = asState(none, 3);
  check(vetoNoVotes(noneState) && vetoSpins(noneState) === 0 && vetoWheelSpins(noneState).length === 0, "no vetoes: no wheel");
  check(same(vetoSeededStays(noneState), none.tie!.stays), "no vetoes: every kept game is the room's draw");
  const one = asState(t1, 2);
  check(!vetoNoVotes(one) && vetoSpins(one) === 1 && vetoSeededStays(one).length === 0, "one tied game kept: one spin, nothing seeded");
  check(same(vetoWheelSpins(one)[0]?.games, t1.tie!.games) && vetoWheelSpins(one)[0]?.lands === t1.tie!.stays[0], "the spin holds the tied games and lands on the kept one");
  // Four tied on one veto with one dropping: three kept, two spins, one seeded.
  const four = vetoOutcome(G, ["sudoku", "sudoku", "kakuro", "racing", "fences", "matchup"] as PuzzleType[], 2, 11);
  const fourState = asState(four, 2);
  const spins = vetoWheelSpins(fourState);
  check(four.tie?.games.length === 4 && four.tie.stays.length === 3, `four tied, three kept (${JSON.stringify(four.tie)})`);
  check(spins.length === VETO_MAX_SPINS && vetoSeededStays(fourState).length === 1, "at most two spins; the third kept game is the seed's");
  check(!spins[0]!.games.includes(vetoSeededStays(fourState)[0]!), "the seed's kept game never goes on the wheel");
  check(spins[1]!.games.length === spins[0]!.games.length - 1 && !spins[1]!.games.includes(spins[0]!.lands), "the second spin drops the first spin's game");
  check(vetoRevealMs(fourState) > vetoRevealMs(one) && vetoRevealMs(noneState) < vetoRevealMs(one), "the reveal's length follows the spins");
}
{
  const rows = [
    { slot: 1, place: 1, lastRound: 120 },
    { slot: 2, place: 3, lastRound: 90 },
    { slot: 3, place: 3, lastRound: 60 },
    { slot: 4, place: 2, lastRound: 10 },
  ];
  check(underdogOf(rows, 5) === 3, "the underdog isn't last place with the lower latest round");
  const tie = [
    { slot: 2, place: 3, lastRound: 60 },
    { slot: 5, place: 3, lastRound: 60 },
  ];
  const seen = new Set(Array.from({ length: 30 }, (_, s) => underdogOf(tie, s)));
  check(seen.size === 2 && [...seen].every((s) => s === 2 || s === 5), "an exact tie for last isn't settled by the seed");
  check(underdogOf([], 1) === null, "an empty room has an underdog");
  const opts = ["orbit", "codeword", "tripeaks"] as PuzzleType[];
  check(underdogChoice(opts, "codeword", 3) === "codeword", "the underdog's choice ignored");
  check(underdogChoice(opts, "sudoku", 3) === underdogFallback(opts, 3) && opts.includes(underdogFallback(opts, 3)), "a choice off the list isn't the fallback");
  check(underdogChoice(opts, null, 3) === underdogFallback(opts, 3), "no choice isn't the fallback");
}
{
  check(same(knockoutPlan(16, 9), [2, 2, 2, 2, 2, 2, 1, 1, 1]), `16 over 9: ${knockoutPlan(16, 9)}`);
  for (let players = 3; players <= 16; players++)
    for (let rounds = 3; rounds <= 12; rounds++) {
      const plan = knockoutPlan(players, rounds);
      const sum = plan.reduce((a, b) => a + b, 0);
      if (sum !== players - 1 || plan.some((d) => d < 1) || plan.length !== knockoutRounds(players, rounds) || plan.some((d, i) => i > 0 && d > plan[i - 1]!))
        check(false, `knockout plan ${players}/${rounds}: ${plan}`);
      else passes++;
    }
  check(knockoutDrops(1, 3) === 0 && knockoutDrops(5, 0) === 0, "drops with one player or no rounds left");
  // A leaver shortens the room: 6 left with 2 rounds to go drops 3 then 2.
  check(knockoutDrops(6, 2) === 3 && knockoutDrops(3, 1) === 2, "drops after a leaver");
  const rows = [
    { slot: 1, score: 150, timeMs: 30_000 },
    { slot: 2, score: 90, timeMs: 40_000 },
    { slot: 3, score: 90, timeMs: 20_000 },
    { slot: 4, score: 200, timeMs: 10_000 },
  ];
  check(same(knockoutOut(rows, 1, 9, 1), [2]), "on the line, more time used doesn't go first");
  check(same(knockoutOut(rows, 2, 9, 1), [2, 3]), "two out isn't the two lowest");
  check(knockoutOut(rows, 9, 9, 1).length === 3, "knockout leaves nobody");
  const tied = [
    { slot: 1, score: 50, timeMs: 10_000 },
    { slot: 2, score: 50, timeMs: 10_000 },
  ];
  const outs = new Set(Array.from({ length: 30 }, (_, s) => knockoutOut(tied, 1, s, 2)[0]));
  check(outs.size === 2, "an exact tie on the line isn't settled by the seed");
}
{
  const pool = ["tilt", "strikeout", "freecell", "skyline", "kakuro", "reaction"] as PuzzleType[];
  check(DRAFT_STEPS.map((s) => `${s.action}${s.by}`).join(",") === "ban0,ban1,pick0,pick1", "the draft order");
  const firsts = new Set(Array.from({ length: 30 }, (_, s) => draftFirst([4, 2], s)));
  check(firsts.size === 2 && [...firsts].every((s) => s === 2 || s === 4), "who drafts first isn't seeded between the two");
  let state: DraftState = { pool, banned: [], picked: [] };
  state = draftApply(state, "strikeout", 1);
  state = draftApply(state, "strikeout", 1); // already banned: a missed turn, filled by the seed
  state = draftApply(state, "tilt", 1);
  state = draftApply(state, "nonsense", 1);
  check(state.banned[0] === "strikeout" && state.banned.length === 2 && state.banned[1] !== "strikeout", "a repeated ban isn't refilled");
  check(state.picked[0] === "tilt" && state.picked.length === 2, "the picks");
  const all = [...state.banned, ...state.picked];
  check(new Set(all).size === 4 && all.every((t) => pool.includes(t)), "a draft game repeats or isn't in the pool");
  check(same(draftApply(state, "kakuro", 1), state), "a fifth step changes the draft");
  const games = draftGames(state, 1);
  check(!!games && games.length === 3 && games[0] === "tilt" && draftOpen(state).includes(games[2]!), `the draft's games ${games}`);
  check(draftGames({ pool, banned: [], picked: ["tilt"] }, 1) === null, "an unfinished draft has games");
}
{
  for (let rounds = 3; rounds <= 12; rounds++)
    for (let seed = 0; seed < 25; seed++) {
      const m = mysteryRound(rounds, seed)!;
      if (m <= 1 || m >= rounds) check(false, `mystery round ${m} of ${rounds}`);
      else passes++;
    }
  check(mysteryRound(2, 1) === null, "a 2-round room has a mystery round");
  // The Mystery wheel (PR 3): its game and two decoys, unplayed picks first, the same for the same seed.
  {
    const picks = ["sudoku", "kakuro", "fences", "racing", "reaction", "strikeout"] as PuzzleType[];
    const rounds = ["sudoku", "fences", "reaction"];
    for (let seed = 0; seed < 200; seed++) {
      const w = mysteryWheel("fences" as PuzzleType, picks, rounds, seed);
      if (!(w.length === 3 && w.includes("fences" as PuzzleType) && new Set(w).size === 3)) { check(false, `mystery wheel: three games, the game among them (seed ${seed}: ${w})`); break; }
      if (w.some((t) => t !== "fences" && rounds.includes(t))) { check(false, `mystery wheel: decoys are unplayed picks when there are two (seed ${seed}: ${w})`); break; }
      if (!same(w, mysteryWheel("fences" as PuzzleType, picks, rounds, seed))) { check(false, `mystery wheel: the same for the same seed (${seed})`); break; }
    }
    check(true, "mystery wheel: 200 seeds");
    const positions = new Set(Array.from({ length: 60 }, (_, seed) => mysteryWheel("fences" as PuzzleType, picks, rounds, seed).indexOf("fences" as PuzzleType)));
    check(positions.size === 3, "mystery wheel: the game isn't always in the same place");
    const few = mysteryWheel("fences" as PuzzleType, ["fences", "sudoku", "kakuro"] as PuzzleType[], ["fences", "sudoku", "kakuro"], 7);
    check(few.length === 3 && few.includes("fences" as PuzzleType), "mystery wheel: with no unplayed picks, any other picks are decoys");
    check(familyOf("racing" as PuzzleType) === "sports" && familyLabel(familyOf("racing" as PuzzleType)) === "Sports", "the backs: Apex shows Sports");
    check(familyLabel(familyOf("freecell" as PuzzleType)) === "Cards & Board" && familyLabel(familyOf("hover" as PuzzleType)) === "Retro", "the backs: Cards & Board and Retro");
    check(familyLabel(familyOf("tilt" as PuzzleType)) === "Strategy" && familyLabel(familyOf("orbit" as PuzzleType)) === "Action", "the backs: Strategy and Action");
    check(familyLabel(familyOf("kakuro" as PuzzleType)) === "Number" && familyLabel(familyOf("fences" as PuzzleType)) === "Logic", "the backs: a puzzle shows its category");
  }
  const seg = wheelSegments(["a", "b", "c"]);
  check(seg.length === 6 && seg[3] === "a", `wheel segments ${seg}`);
  check(wheelSegments(["a", "b"]).length === 6 && wheelSegments([]).length === 0, "wheel segments of two or none");
  for (let i = 0; i < 6; i++) {
    const deg = wheelStopDegrees(i, 6);
    // After turning `deg` clockwise, segment i's centre (i × 60° clockwise from the pointer at rest) is at the pointer.
    if (((i * 60 + deg) % 360) !== 0 || deg < 4 * 360) check(false, `wheel stop ${i}: ${deg}`);
    else passes++;
  }
}

// ── 4. The format deal ──
{
  const base = settingsOf(6);
  const vetoUnder: RoomFormat = { mode: "classic", extras: ["veto", "underdog"] };
  for (let seed = 1; seed <= 60; seed++) {
    const d = dealFormat(base, vetoUnder, { seed, players: 6 });
    const all = [...(d.vetoShown ?? []), ...(d.finalOptions ?? [])];
    if (d.vetoShown?.length !== 8 || d.finalOptions?.length !== 3 || new Set(all).size !== 11 || d.roundsBefore !== null || d.draftPool !== null)
      check(false, `veto + underdog deal on seed ${seed}: ${JSON.stringify(d)}`);
    else passes++;
    check(same(d, dealFormat(base, vetoUnder, { seed, players: 6 })), `the deal differs for seed ${seed}`);
  }
  const under = dealFormat(base, { mode: "classic", extras: ["underdog", "mystery"] }, { seed: 4, players: 5 });
  check(under.roundsBefore?.length === 5 && under.finalOptions?.length === 3 && new Set([...under.roundsBefore!, ...under.finalOptions!]).size === 8, "underdog deal without the veto");
  check(!!under.mystery && under.mystery > 1 && under.mystery < 6, "the deal's mystery round");
  const draft = dealFormat(base, { mode: "classic", extras: ["draft", "veto"] }, { seed: 4, players: 2 });
  check(draft.draftPool?.length === 6 && new Set(draft.draftPool).size === 6 && draft.vetoShown === null && draft.rounds === 3, "the draft deal");
  const knock = dealFormat(settingsOf(9), { mode: "knockout", extras: [] }, { seed: 4, players: 5 });
  check(knock.rounds === 4 && knock.roundsBefore?.length === 4, "a knockout room of five deals 4 rounds");
  // A room with a format never moves another room's deal: dealRoomRounds is unchanged for the same seed.
  check(same(dealRoomRounds(base, { seed: 4 }), dealRoomRounds(base, { seed: 4 })), "dealRoomRounds isn't pure");
}

// Knockout rooms (PR 4): the shared ranking's stage, the tie line, the spread and the round title's line.
{
  const { compareRank, placesOf } = await import("../src/lib/duel/ranking");
  const { knockoutDropsFor, knockoutTieLine, knockoutTitleLine, stillInPlayers, knockoutStateOf, isKnockedOut } = await import("../src/lib/duel/roomFormats/knockout");
  check(compareRank({ total: 50, timeMs: 9, stage: 3, stageScore: 10 }, { total: 400, timeMs: 1, stage: 2, stageScore: 90 }) < 0, "ranking: a later round out ranks above any total");
  check(compareRank({ total: 50, timeMs: 9, stage: 2, stageScore: 40 }, { total: 400, timeMs: 1, stage: 2, stageScore: 30 }) < 0, "ranking: out in the same round, that round's score next");
  check(compareRank({ total: 90, timeMs: 9, stage: 2, stageScore: 40 }, { total: 80, timeMs: 1, stage: 2, stageScore: 40 }) < 0, "ranking: then the total");
  const level = placesOf([{ total: 80, timeMs: 5, stage: 2, stageScore: 40 }, { total: 80, timeMs: 5, stage: 2, stageScore: 40 }, { total: 99, timeMs: 1, stage: 1, stageScore: 99 }]);
  check(level.map((x) => x.place).join(",") === "1,1,3", "ranking: level on everything shares a place");
  check(compareRank({ total: 90, timeMs: 1 }, { total: 80, timeMs: 1 }) < 0 && compareRank({ total: 80, timeMs: 1 }, { total: 80, timeMs: 2 }) < 0, "ranking: rows with no stage rank exactly as before");
  // 16 over 9 rounds: 2, 2, 2, 2, 2, 2, 1, 1, 1 (question 9's spread, worked out from who is still in).
  let left = 16;
  const spread: number[] = [];
  for (let r = 1; r <= 9; r++) {
    const d = knockoutDropsFor(left, r, 9);
    spread.push(d);
    left -= d;
  }
  check(spread.join(",") === "2,2,2,2,2,2,1,1,1" && left === 1, `knockout: 16 over 9 rounds (${spread})`);
  check(knockoutDropsFor(3, 1, 2) === 1 && knockoutDropsFor(2, 2, 2) === 1, "knockout: three players over two rounds");
  check(knockoutDropsFor(5, 2, 4) === 2, "knockout: a leaver respreads the drops from who is still in");
  check(knockoutTitleLine(2) === "2 players knocked out this round" && knockoutTitleLine(1) === "1 player knocked out this round" && knockoutTitleLine(0) === null, "knockout: the round title's line");
  const kRow = (slot: number, name: string, score: number, timeMs: number) => ({ slot, name, score, total: score, timeMs });
  check(knockoutTieLine([kRow(1, "Ali", 120, 1), kRow(2, "Sam", 80, 40_000)], [kRow(3, "Priya", 80, 55_000)]) === "Sam and Priya were level on 80 points. Sam used less time and stays.", "knockout: the tie line, settled by time");
  check(knockoutTieLine([kRow(2, "Sam", 80, 40_000)], [kRow(3, "Priya", 80, 40_000)]) === "Sam and Priya were level on 80 points. The room’s draw kept Sam.", "knockout: the tie line, settled by the room's draw");
  check(knockoutTieLine([kRow(2, "Sam", 90, 1)], [kRow(3, "Priya", 80, 1)]) === null, "knockout: no tie, no line");
  const st = knockoutStateOf({ knockout: { out: [{ slot: 3, round: 1 }] } });
  check(isKnockedOut(st, 3) && !isKnockedOut(st, 3, 0) && !isKnockedOut(st, 2), "knockout: out from the round after the drop");
  check(stillInPlayers([{ player_slot: 1 }, { player_slot: 3 }], { knockout: { out: [{ slot: 3, round: 1 }] } }).length === 1 && stillInPlayers([{ player_slot: 3 }], null).length === 1, "knockout: who a round waits for");
}

// ── The 1v1 draft's shared half (stage 9 PR 5): turns, history, marks, the step row's labels, the match.
{
  const d = await import("../src/lib/duel/roomFormats/draft");
  const pool = ["strikeout", "codeword", "pinball", "blockfall", "fences", "kakuro"] as PuzzleType[];
  const base = { pool, banned: [], picked: [], seats: [3, 1] as [number, number], filled: [] };
  check(d.draftStateOf({ draft: base })?.seats.join(",") === "3,1" && d.draftStateOf(null) === null && d.draftStateOf({ draft: { pool } }) === null, "draft: the state read defensively");
  check(JSON.stringify(d.draftTurn(base)) === JSON.stringify({ step: 0, slot: 3, action: "ban" }), "draft: the first player bans first");
  const two = { ...base, banned: [pool[0]!, pool[1]!] as PuzzleType[], filled: [false, true] };
  check(JSON.stringify(d.draftTurn(two)) === JSON.stringify({ step: 2, slot: 3, action: "pick" }), "draft: then the first player picks");
  const done = { ...two, picked: [pool[2]!, pool[3]!] as PuzzleType[], filled: [false, true, false, false], left: [pool[4]!, pool[5]!] as PuzzleType[] };
  check(d.draftTurn(done) === null, "draft: no turn once four steps are taken");
  check(["Ban 1", "Ban 2", "Pick 1", "Pick 2"].every((l, i) => d.draftStepLabel(i) === l) && d.draftStepLabel(4) === "", "draft: the step row's labels");
  const hist = d.draftHistory(two);
  check(hist.map((h) => `${h.action}:${h.slot}:${h.game ?? "-"}:${h.filled}`).join(" ") === `ban:3:strikeout:false ban:1:codeword:true pick:3:-:false pick:1:-:false`, `draft: the history (${hist.map((h) => h.game)})`);
  check(JSON.stringify(d.draftMark(done, pool[1]!)) === JSON.stringify({ action: "ban", slot: 1, filled: true }) && d.draftMark(done, pool[4]!) === null, "draft: a game's mark");
  check(d.draftLeft(done).join(",") === "fences,kakuro", "draft: the games left");
  const match = d.draftMatch(done);
  check(match?.map((m) => `${m.label}:${m.game}:${m.by}`).join(" ") === "Game 1:pinball:3 Game 2:blockfall:1", "draft: the match's two picks, whose each is");
  check(d.draftStateOf({ draft: done })?.left?.join(",") === "fences,kakuro", "draft: the two left read back");
  check(d.draftMatch(two) === null, "draft: no match before the close");
  check(!d.draftFillDue(d.DRAFT_TURN_MS) && d.draftFillDue(d.DRAFT_FILL_MS), "draft: a missed turn is filled only after the grace");
  const { roomScoringMode } = await import("../src/lib/duel/scoringMode");
  check(roomScoringMode({ scoring_mode: "total", format_state: { draft: base } }) === "placings" && roomScoringMode({ scoring_mode: "total", format_state: { veto: {} } }) === "total" && roomScoringMode({ scoring_mode: "placings" }) === "placings", "draft: the match ranks as games won; every other room keeps its mode");
}

if (failures.length) {
  console.log(`room-formats-check: FAIL (${failures.length} failed, ${passes} passed)`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`room-formats-check: ${passes} checks passed`);
