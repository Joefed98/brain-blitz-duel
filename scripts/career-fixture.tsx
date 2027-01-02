/**
 * The career page and match report's fixtures for the screen harness (25 Dec 2026; docs/rated/career.md): the mockup's
 * own cast and numbers (draft PR 959, direction A), drawn by the app's components in the routes' shell, for theme-check,
 * no-wrap-check (scripts/screens/career.ts), career-check and scripts/shots/career-shots.ts.
 */
import type { JSX } from "react";

import { CareerScreen } from "@/components/career/CareerScreen";
import { MatchReport } from "@/components/career/MatchReport";
import { PhoneShell } from "@/components/duel/PhoneShell";
import type { NameplatePlayer } from "@/design/identity/nameplate";
import { nameplateLook } from "@/design/identity/nameplate";
import type { RatedPlayer, RatedResult } from "@/lib/rated/backend";
import type { CareerAnswer, CareerMatch, CareerRival, MyCareer, TheirCareer } from "@/lib/rated/career";
import { tierFor } from "@/lib/rated/tiers";

import { StoryHarness, type StoryRuns } from "./story-fixture";

type Who = "me" | "mar" | "kez" | "kit" | "jo" | "sol" | "bea" | "finn";
const CAST: Record<Who, [name: string, long: string, colour: number, avatar: string, art: string, frame: string, rating: number]> = {
  me: ["TheInventor_2026", "TheInventor_2026", 4, "captain-joulz", "neon-skyline", "gold", 1482],
  mar: ["Marlowe", "AlexandriaRiver1", 16, "flightpath", "galaxy", "diamond", 1559],
  kez: ["Kez", "Sam_Speedrunner1", 0, "meteor", "static", "gold", 1534],
  kit: ["Kit", "Quintessential_1", 18, "iron-wall", "sunset", "obsidian", 1451],
  jo: ["Jo", "Thunderstruck_22", 19, "apex", "grid-runner", "gold", 1467],
  sol: ["Sol", "Lightning_Bolt_7", 5, "hover", "frost", "silver", 1512],
  bea: ["Bea", "Electromagnetic9", 8, "gemstone", "emerald", "bronze", 1503],
  finn: ["Finn", "Supercalifragil_", 14, "pinball", "neon-wave", "neon-circuit", 1398],
};
type CardPlate = Extract<NameplatePlayer, { kind: "card" }>;
export function plate(id: Who, long = false, badges: string[] = []): CardPlate {
  const [name, longName, colour, avatarId, art, frame, rating] = CAST[id];
  return {
    kind: "card",
    name: long ? longName : name,
    card: { avatarId, colour, gem: null, cardArt: `card-art.${art}`, frame: `frame.${frame}`, nameColour: null, badges, title: "rookie" },
    playerNumber: 40 + colour,
    tier: tierFor(rating, null).tier,
  };
}
const ratedOf = (id: Who, long: boolean): RatedPlayer => {
  const p = plate(id, long);
  return { userId: `p-${id}`, username: p.name, playerNumber: p.playerNumber ?? null, look: nameplateLook(p.card), title: "Rookie", badges: [], rank: null, guest: false, deleted: false };
};

export const RATE = [1318, 1331, 1322, 1337, 1349, 1340, 1352, 1366, 1358, 1349, 1361, 1374, 1386, 1377, 1391, 1403, 1395, 1409, 1421, 1434, 1425, 1417, 1429, 1442, 1455, 1467, 1480, 1494, 1485, 1476, 1467, 1460, 1469, 1478, 1474, 1482];
const DAY = 86_400_000;
const matchOf = (now: number, long: boolean) => (id: Who, won: boolean, mine: number, theirs: number, change: number | null, days: number, i: number): CareerMatch => ({
  id: `m${i}`, atMs: now - days * DAY, result: won ? "win" : "loss", them: plate(id, long), players: null, place: null, recorded: false, score: { mine, theirs }, change, report: true,
});
const rival = (long: boolean) => (id: Who, wins: number, losses: number, run: number, won: boolean): CareerRival => ({
  playerId: `p-${id}`, them: plate(id, long), wins, losses, played: wins + losses, latest: [...Array.from({ length: run }, () => (won ? ("win" as const) : ("loss" as const))), won ? "loss" : "win"],
});
const BEST: [string, number][] = [["queens", 194], ["flow", 188], ["matchup", 183], ["hover", 179], ["wordsmith", 176], ["sudoku", 171], ["racing", 168], ["tetra", 164], ["minesweeper", 158]];

export function careerFixture(now: number, long = false): MyCareer {
  const m = matchOf(now, long);
  const r = rival(long);
  const first: CareerMatch[] = [m("finn", true, 2, 1, 8, 0, 1), m("kez", false, 1, 2, -4, 0, 2), m("jo", true, 2, 0, 9, 1, 3), m("bea", true, 2, 1, 9, 1, 4), m("sol", false, 0, 2, -7, 8, 5)];
  const more = Array.from({ length: 35 }, (_, i) => m((["kit", "finn", "kez", "jo"] as const)[i % 4]!, i % 3 !== 0, i % 3 ? 2 : 1, i % 3 ? 1 : 2, i % 3 ? 9 : -9, 9 + i, 6 + i));
  return {
    kind: "mine", season: "Season 1", colour: 4,
    placement: { played: 5, of: 5, done: true, label: null, results: [] },
    rating: 1482, tier: tierFor(1482, null), peak: 1494, week: 22, played: 40, wins: 23, listed: 40, points: RATE,
    matches: [...first, ...more],
    categories: [["pattern", 1572], ["word", 1540], ["logic", 1525], ["speed", 1498], ["number", 1466], ["cards", 1460], ["sports", 1452], ["attention", 1431], ["strategy", 1405], ["retro", 1388], ["action", 1370]].map(([category, rating]) => ({ category, rating }) as MyCareer["categories"][number]),
    best: BEST.map(([type, score]) => ({ type, score })),
    rivals: [r("finn", 7, 3, 2, true), r("kez", 4, 6, 1, false), r("jo", 5, 1, 4, true), r("sol", 3, 2, 1, false), r("bea", 2, 2, 1, true)],
  };
}
const EMPTY = { rating: null, tier: null, peak: null, week: null, points: [], categories: [], best: [], rivals: [] };
/** Two placement matches in, as the mockup draws it. */
export function placingFixture(now: number, long = false): MyCareer {
  const m = matchOf(now, long);
  return {
    ...careerFixture(now, long), ...EMPTY,
    placement: { played: 2, of: 5, done: false, label: "Placement 3 of 5", results: [{ n: 1, result: "win", at: "2026-12-24" }, { n: 2, result: "loss", at: "2026-12-25" }] },
    played: 2, wins: 1, listed: 2,
    matches: [m("kit", false, 0, 2, null, 0, 1), m("finn", true, 2, 1, null, 0, 2)],
  };
}
const NOBODY: NameplatePlayer = { kind: "hidden" };
export function careers(now: number): Record<string, CareerAnswer> {
  const ok = (career: MyCareer | TheirCareer): CareerAnswer => ({ ok: true, career });
  const full = careerFixture(now);
  const theirs: TheirCareer = {
    kind: "theirs", playerId: "p-sol", them: plate("sol", true, ["champion", "century", "hot-streak"]), rating: 1512, tier: tierFor(1512, null), puzzles: 1539, arcade: 1403,
    categories: full.categories.map((c) => ({ ...c, rating: c.rating + 30 })), colour: 4, met: { ...rival(true)("sol", 3, 2, 1, false), playerId: null },
  };
  return {
    full: ok(full),
    long: ok(careerFixture(now, true)),
    placing: ok(placingFixture(now)),
    none: ok({ ...placingFixture(now), season: null, played: 0, wins: 0, listed: 0, matches: [], placement: { played: 0, of: 5, done: false, label: "Placement 1 of 5", results: [] } }),
    // One stored rating, and a peak above the ones on the page: the line starts where the history does.
    first: ok({ ...full, points: [1337], peak: 1337, rating: 1337, tier: tierFor(1337, null), week: 19, played: 6, wins: 4, listed: 6, matches: full.matches.slice(0, 6), best: full.best.slice(0, 2) }),
    season: ok({ ...full, season: "Season 2", points: [], played: 0, wins: 0, listed: 0, matches: [], week: null, peak: 1482 }),
    mixed: ok({
      ...full,
      matches: [
        { ...full.matches[0]!, them: NOBODY, report: false },
        { ...full.matches[1]!, them: { kind: "hidden", deleted: true }, recorded: true },
        { ...full.matches[2]!, them: null, players: 8, place: 3, score: null, report: false },
        { ...full.matches[3]!, result: "draw", score: { mine: 1, theirs: 1 }, change: 0 },
        { ...full.matches[4]!, them: { kind: "plain", name: "Swift Volt 48", colour: 3 }, change: null, recorded: true },
      ],
    }),
    theirs: ok(theirs),
    "theirs-unrated": ok({ ...theirs, rating: null, tier: null, puzzles: null, arcade: null, categories: [], met: null, them: plate("sol", true) }),
    unavailable: { ok: false, reason: "unavailable" },
    error: { ok: false, reason: "error" },
  };
}

type G = [type: string, mine: number, theirs: number, ms: number];
const WON: G[] = [["wordsmith", 164, 151, 80_000], ["hover", 131, 158, 60_000], ["flow", 188, 176, 41_000]];
const LOST: G[] = [["wordsmith", 151, 164, 91_000], ["hover", 158, 131, 60_000], ["flow", 171, 186, 58_000]];
export function reportFixture(kind: string, now: number): RatedResult {
  const long = kind === "long";
  const lost = kind === "lost";
  const placing = kind === "placement" || kind === "placed";
  const games = lost ? LOST : WON;
  const after = lost ? 1475 : 1490;
  return {
    match: {
      id: "m-report", pick: "mixed", format: "bo3", bestOf: 3, roomCode: null, me: ratedOf("me", long), them: kind === "recorded" ? { ...ratedOf("mar", true), userId: null, username: "Deleted player", deleted: true } : ratedOf("mar", long),
      source: kind === "recorded" ? { kind: "recorded", label: "Recorded 3 days ago" } : { kind: "live" }, headToHead: null, placement: placing ? 3 : null,
    },
    games: games.map(([type, myScore, theirScore, myTimeMs]) => ({ type, myScore, theirScore, myTimeMs })),
    myGames: lost ? 1 : 2, theirGames: lost ? 2 : 1, outcome: lost ? "lost" : "won",
    rating: placing || kind === "recorded" ? null : {
      after: { ...tierFor(after, null), rating: after }, change: after - 1482,
      puzzles: lost ? { rating: 1522, change: -8 } : { rating: 1539, change: 9 }, arcade: lost ? { rating: 1416, change: 6 } : { rating: 1403, change: -7 },
    },
    frozen: kind === "recorded" ? "same_opponent_today" : null,
    placementResults: kind === "placed" ? ["won", "lost", "won", "won", "lost"] : placing ? ["won", "lost", "won"] : null,
    ...(placing ? { placementOf: 5 as const } : {}),
    reveal: kind === "placed" ? { rank: { ...tierFor(1318, null), rating: 1318 }, betterThan: null, puzzles: { rating: 1330, matches: 5 }, arcade: { rating: 1290, matches: 5 }, won: 3, lost: 2 } : null,
    joules: null, star: null, nearMiss: null, friend: false, rematchUntil: kind === "recorded" || kind === "old" ? null : new Date(now + 6000).toISOString(), moved: [], ending: null,
  };
}

/** window.__harnessCareer: { screen: "full" | … } for the career page, { report: "won" | … } for the report. */
export function CareerHarnessScreen(): JSX.Element {
  const h = (window as unknown as { __harnessCareer?: { screen?: string; report?: string; story?: { page: string; runs: StoryRuns; long?: boolean } } }).__harnessCareer ?? {};
  const now = Date.now();
  const nothing = () => undefined;
  // Ranked story's pages (scripts/screens/competitive.ts).
  if (h.story) return <StoryHarness {...h.story} />;
  return (
    <PhoneShell skin="profile" bare results slate>
      {h.report ? (
        <MatchReport result={reportFixture(h.report, now)} nowMs={now} onBack={nothing} onNext={nothing} onRematch={h.report === "old" ? undefined : nothing} onCareer={nothing} />
      ) : (
        <CareerScreen answer={careers(now)[h.screen ?? "full"] ?? null} nowMs={now} onBack={nothing} onRetry={nothing} onPlay={nothing} onReport={nothing} onCareer={nothing} onBadges={nothing} />
      )}
    </PhoneShell>
  );
}
