/**
 * room-bans-check (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md): bans and picks in rooms, the rules. Pure: no database, no
 * browser (room-draft-flow-check plays it through the server, ROOM_DRAFT_SCREENS draws it). It proves:
 *  1. the switch: off, no draft is offered, accepted or dealt, and it is off; on alone, only the draft is;
 *  2. rooms made before it deal exactly as before: every kind of room, to digests recorded on the commit before the change
 *     (room-draft-old-deals.ts), with the switch off, with it on for rooms without a draft, and, for a room with the old
 *     draft, with the `roomPreDraft` era pinned;
 *  3. the deal: a room's games come from its seed alone, are all different, and fit the room at every size and length;
 *  4. a room of two: seven games, the seed's first player, the decider drawn from the three left;
 *  5. three or more: bans, ties and the line-up come from the stored choices and the seed, in any order they arrive;
 *  6. nobody does anything: a whole room still plays; the time limits hold, and no draft takes as long as a minute;
 *  7. the lights on screen land on what the server decided; the scouting only says what the figures do.
 */
import { readFileSync } from "node:fs";

import { ROOM_DRAFT_ON } from "../src/config/roomDraftConfig";
import { setCheckOverride } from "../src/lib/checkOverride";
import { DEAL_PINS, withDealOptions } from "../src/lib/duel/dealEra";
import { DUEL_DRAW_MS, DUEL_LINEUP_MS, DUEL_TURN_MS, DRAFT_FILL_MS, DRAFT_TURN_MS, deciderLight, draftStateOf, type DraftRoomState } from "../src/lib/duel/roomFormats/draft";
import { scoutAt, scoutBest, scoutEdges, scoutWatch } from "../src/lib/duel/roomFormats/draftScout";
import { duelPlaces, duelTag, groupOutLine, groupTieLine, pickedBy } from "../src/lib/duel/roomFormats/draftView";
import {
  DUEL_DRAFT_POOL,
  GROUP_DRAFT_ROUNDS,
  GROUP_DRAFT_SHOWN,
  checkFormat,
  extraUnavailable,
  fittingExtras,
  formatAtStart,
  groupDraftPlan,
  offeredExtras,
  type RoomFormat,
} from "../src/lib/duel/roomFormats/format";
import {
  GROUP_BAN_MS,
  GROUP_CLOSE_AFTER_MS,
  GROUP_COUNTS_MS,
  GROUP_DRAFT_MOST_MS,
  GROUP_TIE_HOPS,
  GROUP_TIE_HOP_MS,
  groupDraftOf,
  groupLineupMs,
  groupOutMs,
  groupSlashAt,
  groupStepDue,
  groupTieLight,
  type GroupDraftState,
} from "../src/lib/duel/roomFormats/groupDraft";
import { draftGames, groupBans, groupLineup } from "../src/lib/duel/roomFormats/rules";
import { formatStartFor } from "../src/lib/duel/roomFormats/veto.server";
import { eligibleCount, readRoomSettings, validateRoomSettings, type RoomPick } from "../src/lib/duel/roomSettings";
import { roomScoringMode } from "../src/lib/duel/scoringMode";
import { oldRoomDeals } from "./room-draft-old-deals";

let passed = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passed++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const draftOn = (on: boolean | undefined) => setCheckOverride("__DUELZ_ROOM_DRAFT__", on);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const MIXED = ["word", "pattern", "logic", "retro", "action"];
const tokens = (rounds: number, ...extra: string[]) => [...MIXED, `rounds:${rounds}`, ...extra];
const start = (stored: string[], players: number, seed: number, recent: string[][] = []) =>
  formatStartFor(readRoomSettings(stored).settings, { seed, players, slots: Array.from({ length: players }, (_, i) => i + 1), recent: recent as never });
const duelOf = (s: ReturnType<typeof start>) => draftStateOf(s?.formatState)!;
const groupOf = (s: ReturnType<typeof start>) => groupDraftOf(s?.formatState)!;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => (Math.imul(i + 3, 0x9e37_79b1) ^ 0x51ed_270b) >>> 0);

/* 1. The switch. */
const DRAFT: RoomFormat = { mode: "classic", extras: ["draft"] };
check((ROOM_DRAFT_ON as boolean) === false, "bans and picks are switched off for real players");
draftOn(false);
check(offeredExtras().length === 0, "switched off, the settings sheet offers no draft");
const asking = (mode: string, ...extras: string[]) => validateRoomSettings({ picks: MIXED, rounds: 6, format: { mode, extras } }).ok;
check(!asking("classic", "draft"), "switched off, the server refuses a draft");
draftOn(true);
check(same(offeredExtras(), ["draft"]), "on alone, the sheet offers the draft and nothing else of the formats");
check(asking("classic", "draft"), "on, the server takes a draft");
check(!asking("classic", "veto") && !asking("knockout") && !asking("knockout", "draft"), "on alone, the other formats are still refused");
check(asking("classic"), "on, a room without a draft is taken as before");
check(start(tokens(6), 2, 7) === null && start(tokens(6), 9, 7) === null, "on, a room without a draft starts as it does today");
check(start(tokens(6, "extra:veto"), 4, 7) === null, "on alone, a room saved with another format plays without it");

/* 2. Rooms made before it. */
const recorded = JSON.parse(readFileSync("scripts/fixtures/room-draft-old-deals.json", "utf8")) as Record<string, string>;
const proved = new Set<string>();
const matches = (deals: Record<string, string>, how: string) => {
  for (const [what, digest] of Object.entries(deals)) {
    proved.add(what);
    check(digest === recorded[what], `${what}, ${how}: exactly as before bans and picks`);
  }
};
draftOn(undefined);
for (const which of ["plain", "formats", "drafts"] as const) matches(oldRoomDeals(which), "the switch as it ships (off)");
draftOn(true);
for (const which of ["plain", "formats"] as const) matches(oldRoomDeals(which), "the switch on");
matches(oldRoomDeals("drafts", (choose) => withDealOptions({ pins: ["roomPreDraft"] }, choose)), "the switch on and the era pinned");
check(proved.size === Object.keys(recorded).length, `every recorded deal is compared (${proved.size} of ${Object.keys(recorded).length})`);
check("roomPreDraft" in DEAL_PINS, "the era is in DEAL_PINS");

/* 3. The deal. */
let sizes = 0;
for (const players of [2, 3, 4, 7, 10, 16])
  for (const rounds of [3, 6, 9, 12])
    for (const mode of ["", "format:knockout"]) {
      setCheckOverride("__DUELZ_ROOM_FORMATS__", mode !== "");
      for (const seed of seeds(12)) {
        const stored = tokens(rounds, ...(mode ? [mode] : []), "extra:draft");
        const a = start(stored, players, seed);
        if (!a) {
          check(false, `${players} players, ${rounds} rounds ${mode}: the draft starts`);
          continue;
        }
        sizes++;
        const ok = new Set(a.build).size === a.build.length && a.held === a.build.length && a.phase === "draft" && a.rounds! >= 1 && a.build.every((t) => t !== undefined);
        if (!ok) check(false, `${players} players, ${rounds} rounds ${mode}: every game dealt is a different one (${a.build.join()})`);
        if (!same(a, start(stored, players, seed))) check(false, `${players} players, ${rounds} rounds ${mode}: the same seed deals the same draft`);
        if (players > 2) {
          const g = groupOf(a);
          const played = g.rounds + (a.build.length - g.shown.length);
          if (played !== a.rounds || g.rounds > GROUP_DRAFT_ROUNDS || g.shown.length > GROUP_DRAFT_SHOWN || g.shown.length - g.bans <= g.rounds || g.bans < 1)
            check(false, `${players} players, ${rounds} rounds ${mode}: the bans always leave more games than the draft needs`);
        }
      }
    }
setCheckOverride("__DUELZ_ROOM_FORMATS__", undefined);
check(sizes === 6 * 4 * 2 * 12, `a draft starts for every size, length and mode (${sizes})`);
check(new Set(seeds(40).map((s) => groupOf(start(tokens(6, "extra:draft"), 8, s)).shown.join())).size === 40, "another seed deals other games");
// The seats only decide how many play: nothing on the deal is about who they are.
check(same(start(tokens(6, "extra:draft"), 5, 99)!.build, start(tokens(6, "extra:draft"), 14, 99)!.build), "a room of 5 and a room of 14 with one seed are shown the same games");
const last = groupOf(start(tokens(6, "extra:draft"), 8, 5)).shown;
check(formatAtStart(DRAFT, 1, 2).extras.length === 0, "one player has nobody to draft with");
// Settings too thin for a draft, as the host finds them.
const narrow = (picks: RoomPick[], rounds: number) => checkFormat(DRAFT, rounds, eligibleCount(picks, false));
let thin = 0;
for (const picks of ["word", "number", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy"] as RoomPick[])
  for (let rounds = 3; rounds <= 12; rounds++) {
    const games = eligibleCount([picks], false);
    if (rounds > games) continue;
    const allowed = narrow([picks], rounds).ok;
    if (!allowed) thin++;
    for (const players of allowed ? [2, 3, 16] : []) {
      const s = start([picks, `rounds:${rounds}`, "groups:2", "games:2", "extra:draft"], players, 11) /* games:2: a room saved today, counted as `games` above counts it (roomPreJan2Games) */;
      if (!s || (players === 2 ? duelOf(s).pool.length !== DUEL_DRAFT_POOL : groupDraftPlan(rounds, games).bans !== groupOf(s).bans)) check(false, `${picks} alone, ${rounds} rounds, ${players} players: the draft the sheet allows is dealt`);
    }
  }
check(thin > 0, `settings with too few games for a draft are refused (${thin} of them)`);
check(extraUnavailable({ mode: "classic", extras: ["veto"] }, "draft", 6, 60) !== null && extraUnavailable(DRAFT, "veto", 6, 60) !== null, "the draft and the veto don't go together, and the sheet says so");
check(same(fittingExtras(DRAFT, 6, 60), ["draft"]), "the draft stands alone");

/* 4. Two players. */
const firsts = new Set<number>();
const deciders = new Set<number>();
for (const seed of seeds(300)) {
  const s = duelOf(start(tokens(6, "extra:draft"), 2, seed));
  firsts.add(s.seats[0]);
  const full: DraftRoomState = { ...s, banned: [s.pool[0]!, s.pool[1]!], picked: [s.pool[2]!, s.pool[3]!], filled: [false, false, false, false] };
  const games = draftGames(full, seed)!;
  const left = s.pool.slice(4);
  deciders.add(left.indexOf(games[2]!));
  if (s.pool.length !== 7 || s.rev !== 2 || games.length !== 3 || !left.includes(games[2]!) || !same(games, draftGames(full, seed))) check(false, `seed ${seed}: seven games, and the decider one of the three left`);
  const closed = { ...full, decider: games[2]! };
  if (!deciderLight(closed, DUEL_DRAW_MS).landed || deciderLight(closed, DUEL_DRAW_MS).on !== games[2] || deciderLight(closed, DUEL_DRAW_MS - 1).landed) check(false, `seed ${seed}: the light lands on the decider`);
  for (let t = 0; t < DUEL_DRAW_MS; t += 100) if (!left.includes(deciderLight(closed, t).on!)) check(false, `seed ${seed}: the light only ever stands on a game that is left`);
}
check(firsts.size === 2, "the seed chooses who goes first, either way");
check(deciders.size === 3, "each of the three games left can be the decider");
check(roomScoringMode({ format_state: { draft: duelOf(start(tokens(6, "extra:draft"), 2, 5)) } } as never) === "placings", "a room of two is won on games won");
check(roomScoringMode({ format_state: { draft: groupOf(start(tokens(6, "extra:draft"), 5, 5)) }, scoring_mode: "total" } as never) !== "placings", "a bigger room keeps the scoring its host chose");

/* 5. Three or more. */
const G = last;
const turned = <T>(a: readonly T[], by: number) => [...a.slice(by), ...a.slice(0, by)];
for (const seed of seeds(200)) {
  const votes = Array.from({ length: 16 }, (_, i) => G[(Math.imul(seed, i + 1) >>> 7) % 5]!);
  const a = groupBans(G, votes, 3, seed);
  if (!same(a, groupBans(G, turned(votes, 5), 3, seed))) check(false, `seed ${seed}: the bans come out the same in whatever order they arrived`);
  const counts = G.map((t) => votes.filter((v) => v === t).length);
  if (!same(a.counts, counts)) check(false, `seed ${seed}: the counts are the bans`);
  const least = Math.min(...a.dropped.map((t) => counts[G.indexOf(t)]!));
  const most = Math.max(0, ...G.filter((t) => !a.dropped.includes(t)).map((t) => counts[G.indexOf(t)]!));
  if (a.dropped.length !== Math.min(3, new Set(votes).size) || least < 1 || most > least) check(false, `seed ${seed}: the most-banned go (${counts})`);
  const open = G.filter((t) => !a.dropped.includes(t));
  const picks = Array.from({ length: 16 }, (_, i) => ({ slot: i + 1, game: open[(Math.imul(seed, i + 9) >>> 5) % 4]! }));
  const line = groupLineup(open, picks, 6, seed);
  if (!same(line, groupLineup(open, turned(picks, 7), 6, seed))) check(false, `seed ${seed}: the line-up comes out the same in whatever order the picks arrived`);
  const n = line.map((r) => r.by.length);
  if (line.length !== 6 || new Set(line.map((r) => r.game)).size !== 6 || n.some((x, i) => i > 0 && x < n[i - 1]!) || n.reduce((x, y) => x + y, 0) !== 16) check(false, `seed ${seed}: six different rounds, fewest picks first, every pick kept (${n})`);
  const lit: GroupDraftState = { rev: 2, group: true, shown: G, bans: 3, rounds: 6, step: "out", in: [], counts: a.counts, out: a.dropped, tie: a.tie ? { games: a.tie.games, goes: a.tie.games.filter((g) => a.dropped.includes(g)) } : null };
  for (const [i, game] of (lit.tie?.goes ?? []).entries()) {
    const end = GROUP_COUNTS_MS + ((i + 1) * GROUP_TIE_HOPS - 1) * GROUP_TIE_HOP_MS;
    if (groupTieLight(lit, end).on !== game) check(false, `seed ${seed}: the tie's light lands on ${game}`);
  }
  for (let t = 0; t < groupSlashAt(lit); t += 75) {
    const on = groupTieLight(lit, t).on;
    if (on && !lit.tie!.games.includes(on)) check(false, `seed ${seed}: the light stays on the tied games`);
  }
}
const three = groupBans(G, [G[0]!, G[1]!, G[2]!], 3, 1);
check(same(new Set(three.dropped), new Set(G.slice(0, 3))) && three.dropped.length === 3, "three players who ban three games lose those three");
const ties = seeds(200).map((s) => groupBans(G, [G[0]!, G[1]!, G[2]!, G[3]!, G[4]!], 3, s).dropped.join());
check(new Set(ties).size > 3, "five games level: the seed chooses which three go, not their order on screen");
check(groupBans(G, [G[4]!, G[4]!, G[4]!], 3, 1).dropped.length === 1, "one game banned by everybody: one goes, and no game nobody banned");
const fav = groupLineup(G, [{ slot: 1, game: G[7]! }, { slot: 2, game: G[7]! }, { slot: 3, game: G[2]! }], 3, 4);
check(fav[2]!.game === G[7] && same(fav[2]!.by, [1, 2]) && fav[1]!.game === G[2] && fav[0]!.by.length === 0, "the favourite is the last round, one pick before it, the draw's first");

/* 6. Nobody does anything; the clock. */
const quiet = groupBans(G, [], 3, 8);
check(quiet.dropped.length === 0, "nobody bans: every game stays");
check(groupLineup(G, [], 6, 8).length === 6 && !same(groupLineup(G, [], 6, 8), groupLineup(G, [], 6, 9)), "nobody picks: the room's seed fills all six rounds");
const base: GroupDraftState = { rev: 2, group: true, shown: G, bans: 3, rounds: 6, step: "ban", in: [1, 2] };
check(!groupStepDue(base, 9_999, [1, 2, 3]) && groupStepDue(base, 1, [1, 2]) && groupStepDue({ ...base, in: [1, 2, 3] }, 1, [1, 2, 3]), "a step closes as soon as everyone still in has locked in");
check(groupStepDue({ ...base, in: [] }, GROUP_BAN_MS + GROUP_CLOSE_AFTER_MS, [1, 2, 3]) && !groupStepDue({ ...base, in: [] }, GROUP_BAN_MS, [1, 2, 3]), "and at the end of its ten seconds whoever hasn't");
check(!groupStepDue({ ...base, step: "out", out: [], counts: [] }, groupOutMs(base) - 1, [1, 2]) && !groupStepDue({ ...base, step: "done" }, 1e9, [1]), "the reveals run their length");
const duelMost = 4 * (DUEL_TURN_MS + (DRAFT_FILL_MS - DRAFT_TURN_MS)) + DUEL_LINEUP_MS;
check(duelMost < 50_000, `two players, every turn run out: ${duelMost / 1000} s`);
check(GROUP_DRAFT_MOST_MS < 40_000, `three or more, every step run out and every cut tied: ${GROUP_DRAFT_MOST_MS / 1000} s`);
check(groupLineupMs(12) <= 6_000 && groupLineupMs(3) >= 4_000, "the line-up is long enough to read and never drags");

/* 7. The screens' words. */
const state = groupDraftOf({ draft: { ...base, scout: { "1": [150, null, 90], "2": [120, 60, null], "3": [150, 170, 10] } } })!;
const name = (s: number) => (s === 1 ? "You" : `P${s}`);
check(scoutAt(G, state.scout, 1, G[1]!) === null && scoutAt(G, state.scout, 9, G[0]!) === null, "no figure where there isn't one");
check(same(scoutBest(G, state.scout, G[0]!, [3, 2, 1]), { slot: 1, average: 150 }) && scoutBest(G, state.scout, G[5]!, [1, 2, 3]) === null, "the player to beat is the best average");
check(scoutBest(G, state.scout, G[1]!, [1, 2])?.slot === 2, "a player who has gone isn't the one to beat");
check(same(scoutWatch(G, G, state.scout, [2, 3]).map((w) => [w.slot, w.average]), [[3, 170], [2, 120]]), "the ones to watch, one game each");
const edges = scoutEdges(G, state.scout, 1, 2);
check(same(edges.ahead, [{ game: G[0], by: 30 }]) && edges.behind.length === 0, "an edge needs both players' figures");
check(groupOutLine({ ...base, step: "out", out: [], counts: [] }) === "Nobody banned a game, so they all stay", "no bans is said plainly");
check(groupTieLine({ ...base, counts: G.map(() => 1), tie: { games: G.slice(0, 4), goes: G.slice(0, 1) } })!.includes("4 games tied on 1 ban,"), "a tie is explained");
check(pickedBy([2, 1], name) === "You and P2" && pickedBy([], name) === "The room’s draw" && pickedBy([2, 3, 4], name) === "3 picks", "who picked a round");
const s2 = duelOf(start(tokens(6, "extra:draft"), 2, 5));
const mid: DraftRoomState = { ...s2, seats: [2, 1], banned: [s2.pool[0]!, s2.pool[1]!], picked: [s2.pool[2]!], filled: [false, true, false] };
check(duelPlaces(mid, 3, false).map((p) => `${p.label}${p.now ? "*" : ""}`).join() === "Banned,Banned,Game 1,Game 2*,Decider", "the five places, as signed");
check(duelTag(mid, s2.pool[0]!, name, false)!.text === "Banned · P2" && duelTag(mid, s2.pool[1]!, name, false)!.text === "Banned · time ran out" && duelTag(mid, s2.pool[2]!, name, false)!.text === "Game 1 · P2’s pick", "each game says what happened to it");
check(!readFileSync("src/components/duel/formats/DuelDraft.tsx", "utf8").includes("Math.random") && !readFileSync("src/components/duel/formats/GroupDraft.tsx", "utf8").includes("Math.random"), "nothing is random on a phone");

draftOn(undefined);
console.log(`room-bans-check: ${passed} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL" : "PASS");
if (failures.length) process.exit(1);
