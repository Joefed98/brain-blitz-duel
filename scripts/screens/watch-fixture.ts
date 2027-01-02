/**
 * Watching a match, as a friend's page sees it (2 Jan 2027, docs/rooms-tv-jan2.md; signed on PR 959, design D): the signed sheets' own rooms, each
 * picture made from what a player's phone really sends: a recorded run's inputs, or a board part way through.
 */
import { readFileSync } from "node:fs";

import type { Page } from "playwright";

import { decodeInputEvents, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { FollowSim } from "../../src/lib/live/follow/watch";
import { followChunks } from "../../src/lib/live/follow/wire";
import type { PuzzleData } from "../../src/lib/duel/types";
import { parseRun } from "../../src/lib/replay/steppers";
import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { ROOM_CARDS } from "./rooms-lobby";

const ROOM_ID = "d0000000-0000-4000-8000-000000000001";
type Run = { puzzle: unknown; events: ArcadeInputEvent[] };
const eventsOf = (answer: string) => decodeInputEvents(parseRun(answer).inputField) as ArcadeInputEvent[];
const demo = (type: string) => JSON.parse(readFileSync(new URL(`../fixtures/staged-demos/${type}.json`, import.meta.url), "utf8")) as { puzzle: unknown; log: { runs: string[] } };
const demoRun = (type: string): Run => {
  const { puzzle, log } = demo(type);
  return { puzzle, events: eventsOf(log.runs[0]!) };
};

/** What a phone has sent by this tick of its run. */
const sent = (seat: number, run: Run, tick: number) => {
  const chunks = followChunks(String(seat), { tick, events: run.events.filter((e) => e.t <= tick) }, 0, 0);
  const sim = FollowSim.for(run.puzzle as PuzzleData)!;
  for (const chunk of chunks) sim.buffer.accept(chunk);
  sim.advanceTo(tick, Infinity);
  return chunks.map((a) => ({ k: String(seat), sc: Math.max(0, Math.round(sim.score())), a }));
};
const board = (seat: number, far: number, v: Record<string, unknown>) => [{ k: String(seat), far, b: { r: 1, f: 0, v: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, JSON.stringify(x)])) } }];

interface Player {
  name: string;
  colour: number;
  icon?: string;
  finished?: boolean;
}
const watch = (
  name: string,
  features: Record<string, unknown>,
  { players, puzzle, streams, live = {}, startedAgo, lengthMs, round = 2, rounds = 3, who }: { players: Player[]; puzzle: unknown; streams: Record<string, unknown[]>; live?: Record<string, number>; startedAgo: number; lengthMs: number; round?: number; rounds?: number; who: string },
  go?: ThemeScreen["go"],
): ThemeScreen => ({
  name: `room-features: watch, ${name}`,
  mode: "friends",
  search: { watch: "K7QM", who },
  globals: {
    ...features,
    __harnessFriends: { account: { ...ACCOUNT_FIXTURE, rename: { free: true } }, overview: null, profile: null },
    __harnessLook: {
      room: {
        id: ROOM_ID, host: players[0]!.name, status: "playing", round, rounds, dark: false, play: puzzle ? { puzzle, startedAgo, lengthMs } : null, looks: {},
        cards: Object.fromEntries(Object.values(ROOM_CARDS.__harnessRoomCards.cards).slice(0, 8).map((c, i) => [String(i + 1), c])),
        players: players.map((p, i) => ({ slot: i + 1, name: p.name, colour: p.colour, icon: p.icon ?? null, character: null, finished: p.finished ?? false, gone: false })),
      },
      streams,
      live,
    },
  },
  go: async (page: Page) => {
    await page.locator("[data-look-view]").waitFor({ timeout: 30_000 });
    await page.locator("[data-look-waiting]").waitFor({ state: "detached", timeout: 30_000 });
    await go?.(page);
  },
  plain: true,
  sizes: ALL_SIZES,
  waitMs: 2_500,
});

const BREAKER_AT = 38 * 60;
const two = (a: string, b: string): Player[] => [{ name: a, colour: 11 }, { name: b, colour: 1 }];
const EIGHT: Player[] = [
  { name: "Kez", colour: 4, icon: "comet" },
  { name: "Sol", colour: 8, icon: "ufo" },
  { name: "Maya", colour: 16, icon: "gem" },
  { name: "Ravi", colour: 3, icon: "car" },
  { name: "Ines", colour: 11, icon: "satellite" },
  { name: "Tom", colour: 26, icon: "invader" },
  { name: "Priya_P", colour: 24, icon: "bolt" },
  { name: "Jules", colour: 14, icon: "rocket" },
];
const LIVE_EIGHT = { "1": 570, "2": 563, "3": 555, "4": 549, "5": 533, "6": 500, "7": 487, "8": 453 };
const scaled = (live: Record<string, number>): Record<string, number> => Object.fromEntries(Object.entries(live).map(([k, v]) => [k, Math.round(v / 4)]));

export function watchScreens(features: Record<string, unknown>): ThemeScreen[] {
  const b = demoRun("breaker");
  const c = demoRun("racing");
  const breakers = { "1": sent(1, b, BREAKER_AT), "2": sent(2, b, BREAKER_AT + 900) };
  const clock = { startedAgo: 38_000, lengthMs: 100_000 };
  const flow = demo("flow").puzzle as { pairs: { colour: string }[] };
  const paths = (lines: Record<string, number[]>) => flow.pairs.map((p) => lines[p.colour] ?? []);
  const maya = { flowPaths: paths({ GREEN: [1, 10], LIME: [5, 6, 7, 8, 17] }), flowLines: 1 };
  const priya = { flowPaths: paths({ GREEN: [1, 10, 11, 20, 21, 22, 23, 24], LIME: [5, 6, 7, 8, 17], ORANGE: [19, 18, 9, 0], SILVER: [63, 72, 73] }), flowLines: 3 };
  const room = (streams: Record<string, unknown[]>, players: Player[], who: string, name: string, go?: ThemeScreen["go"]) =>
    watch(name, features, { players, puzzle: c.puzzle, streams, live: scaled(LIVE_EIGHT), startedAgo: 30_000, lengthMs: 95_000, round: 3, rounds: 6, who }, go);
  const cars = { "1": sent(1, c, 1_500), "2": sent(2, c, 1_300) };
  const long = EIGHT.map((p, i) => ({ ...p, name: ["Sam_Speedrunner1", "Lightning_Bolt_7", "MegaVoltage_2026", "NightOwl_Gaming_", "AlexandriaRiver1", "Bartholomew_Smit", "TheInventor_2026", "MontgomeryWilks1"][i]! }));
  const sixteen = [...EIGHT, ...long];
  return [
    watch("two", features, { players: two("Maya", "Priya_P"), puzzle: b.puzzle, streams: breakers, ...clock, who: "Maya" }),
    watch("two, switched", features, { players: two("Maya", "Priya_P"), puzzle: b.puzzle, streams: breakers, ...clock, startedAgo: 41_000, who: "Maya" }, async (page) => {
      await page.locator("[data-look-tab='2']").click();
      await page.waitForTimeout(600);
    }),
    watch("a puzzle", features, { players: two("Maya", "Priya_P"), puzzle: flow, streams: { "1": board(1, 90, maya), "2": board(2, 910, priya) }, ...clock, who: "Maya" }),
    room(cars, EIGHT, "Sol", "a room"),
    room(cars, EIGHT, "Sol", "a room, switched", async (page) => {
      await page.locator("[data-look-chip='1']").click();
      await page.waitForTimeout(600);
    }),
    watch("two, the longest names", features, { players: two("MegaVoltage_2026", "NightOwl_Gaming_"), puzzle: b.puzzle, streams: breakers, ...clock, startedAgo: 41_000, who: "MegaVoltage_2026" }),
    room(cars, long, "Lightning_Bolt_7", "a room, the longest names"),
    room(cars, sixteen, "Sol", "a room of 16"),
    watch("one has finished", features, { players: [{ name: "Maya", colour: 11 }, { name: "Priya_P", colour: 1, finished: true }], puzzle: b.puzzle, streams: breakers, ...clock, who: "Maya" }),
    { ...watch("between games", features, { players: two("Maya", "Priya_P"), puzzle: null, streams: {}, ...clock, who: "Maya" }), go: async (page) => page.locator("[data-look-between]").waitFor({ timeout: 30_000 }), waitMs: 600 },
  ];
}
