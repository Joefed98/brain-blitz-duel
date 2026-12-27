/**
 * round-waiting-check (the whole-app audit of 26 Dec 2026, finding 3; happy-dom, no browser, about a second): a round
 * whose game is slow to reach a phone never leaves a blank screen.
 *
 * The title is held on its last frame until the round's puzzle arrives, and that frame is an empty hall. The puzzle was
 * asked for once a phase, so one lost or early read left the hall up for the whole intro. This runs the real room hook:
 *
 *  1. a round begun without its puzzle asks again until it comes, then stops; a round not yet begun, and a room dealt with
 *     its puzzles, never ask;
 *  2. never two asks at once, whatever the line does;
 *  3. the words over the held title: the round and that its game is coming, or this phone's own connection trouble; they
 *     wait until the title is well over, and take no taps.
 *
 *   bun scripts/round-waiting-check.tsx
 */
import { mock } from "bun:test";
import { readFileSync } from "node:fs";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "MouseEvent", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "location"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The hook's intervals, fired by hand: each run is one tick of all of them. */
const timers = new Map<number, { run: () => void; ms: number }>();
let timerId = 1_000_000;
window.setInterval = ((run: () => void, ms = 0) => (timers.set(++timerId, { run, ms }), timerId)) as never;
window.clearInterval = ((id: number) => void timers.delete(id)) as never;

const room = { phase: "intro", current_round: 1, puzzles_public: null as unknown };
let asks = 0;
let open = 0;
let most = 0;
/** What each ask is answered with, in order; the last one stands. */
let answers: (() => Promise<unknown[]>)[] = [];
const src = (path: string) => `${process.cwd()}/src/${path}`;
const realApi = await import("../src/lib/duel/api");
mock.module(src("lib/duel/api.ts"), () => ({
  ...realApi,
  fetchDuelByCode: async (code: string) => ({ id: "room", room_code: code, status: "in_progress", round_count: 3, tournament_history: [], host_public_id: "a", disbanded_at: null, ...room }),
  fetchPlayers: async () => [{ id: "p1", duel_id: "room", player_slot: 1, display_name: "Ali", public_id: "a", status: "active", last_seen_at: new Date().toISOString(), joined_at: new Date().toISOString() }],
  fetchResults: async () => [],
  fetchReleasedRounds: async () => {
    const answer = answers[Math.min(asks, answers.length - 1)]!;
    asks++;
    most = Math.max(most, ++open);
    try {
      return await answer();
    } finally {
      open--;
    }
  },
  checkHostPresence: async () => undefined,
  heartbeat: async () => ({}),
}));
const realSeat = await import("../src/lib/duel/seatKey");
mock.module(src("lib/duel/seatKey.ts"), () => ({ ...realSeat, myPublicId: async (id: string) => id }));
mock.module(src("lib/duel/session.ts"), () => ({ ensureSession: async () => "a" }));
const realClock = await import("../src/lib/duel/clock");
mock.module(src("lib/duel/clock.ts"), () => ({ ...realClock, initServerClock: async () => undefined, calibrateServerClock: async () => undefined }));
const channel = { on: () => channel, subscribe: () => channel, unsubscribe: () => undefined };
mock.module(src("integrations/supabase/client.ts"), () => ({ supabase: { channel: () => channel, removeChannel: () => undefined, auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }) } } }));

const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { useDuel, PUZZLE_AGAIN_MS } = await import("../src/lib/duel/useDuel");
const { RoundOnItsWay, ROUND_WAIT_AFTER_MS } = await import("../src/components/duel/RoundTitle");

function Screen() {
  const { duel } = useDuel("ROOM");
  const list = duel?.puzzles_public;
  return <p>{Array.isArray(list) && list[(duel?.current_round ?? 1) - 1] ? "game" : "none"}</p>;
}
const settle = async () => {
  for (let i = 0; i < 12; i++) await act(async () => void (await Promise.resolve()));
};
const none = async () => [];
const lost = async () => [] as unknown[]; // a failed read answers with nothing (api.ts)
const dealt = (n: number) => async () => Array.from({ length: n }, () => ({ type: "sudoku" }));

async function show(at: Partial<typeof room>, replies: typeof answers) {
  Object.assign(room, { phase: "intro", current_round: 1, puzzles_public: null }, at);
  timers.clear();
  asks = open = most = 0;
  answers = replies;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<Screen />));
  await settle();
  const asked = () => [...timers.values()].filter((t) => t.ms === PUZZLE_AGAIN_MS);
  return {
    text: () => host.textContent,
    asking: () => asked().length,
    again: async () => {
      await act(async () => asked().forEach((t) => t.run()));
      await settle();
    },
    close: async () => {
      await act(async () => root.unmount());
      host.remove();
    },
  };
}

/* ------------------------------------------------------------------ 1: asked again until it comes */
for (const [round, phase] of [[1, "intro"], [2, "intro"], [2, "puzzle"]] as const) {
  // The hook's own reads (the opening one, and the phase's) come back without the round.
  const early = round > 1 ? dealt(round - 1) : none;
  const g = await show({ phase, current_round: round }, [early, early, early, lost, dealt(round)]);
  const before = asks;
  check(g.text() === "none" && g.asking() === 1, `1: round ${round}'s ${phase} without its game: asked for again every ${PUZZLE_AGAIN_MS} ms`);
  let turns = 0;
  while (g.text() === "none" && turns < 8) turns++, await g.again();
  check(g.text() === "game" && turns <= 5 - before + 1, `1: round ${round}'s ${phase}: it arrives after ${turns} more asks`);
  check(g.asking() === 0, `1: round ${round}'s ${phase}: and then nothing is asked for`);
  await g.close();
}
for (const phase of ["starting", "round_title", "result", "reveal"]) {
  const g = await show({ phase, current_round: 1 }, [none]);
  check(g.asking() === 0, `1: ${phase}: no asking for a game that isn't due`);
  await g.close();
}
{
  const g = await show({ puzzles_public: [{ type: "sudoku" }] }, [none]);
  check(g.text() === "game" && g.asking() === 0, "1: a room dealt with its games never asks");
  await g.close();
}

/* ------------------------------------------------------------------ 2: one ask at a time */
{
  let answer: (list: unknown[]) => void = () => undefined;
  const g = await show({}, [none, none, () => new Promise((r) => (answer = r))]);
  while (asks < 3) await g.again();
  most = open;
  const at = asks;
  for (let i = 0; i < 4; i++) await g.again();
  check(asks === at && most === 1, `2: a slow answer is waited for, never asked for twice (${asks - at} more, ${most} at once)`);
  await act(async () => answer([{ type: "sudoku" }]));
  await settle();
  check(g.text() === "game", "2: and it lands");
  await g.close();
}

/* ------------------------------------------------------------------ 3: the words */
{
  const say = async (connection: boolean) => {
    const host = document.createElement("div");
    const root = createRoot(host);
    await act(async () => root.render(<RoundOnItsWay round={2} connection={connection} />));
    const at = host.querySelector("[data-round-waiting]");
    const out = { text: (host.textContent ?? "").replace(/\s+/g, " ").trim(), role: at?.getAttribute("role") };
    await act(async () => root.unmount());
    return out;
  };
  const game = await say(false);
  const mine = await say(true);
  check(/^Round 2/.test(game.text) && /Getting your game ready/.test(game.text) && game.role === "status", `3: a slow game says so ("${game.text}")`);
  check(/^Connection trouble/.test(mine.text) && /Reconnecting/.test(mine.text), `3: this phone's own connection says so ("${mine.text}")`);
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/now >= heldTitleStart \+ phaseTitleMs \+ ROUND_WAIT_AFTER_MS \? <RoundOnItsWay /.test(route), "3: the held title carries them once it has played out");
  check(ROUND_WAIT_AFTER_MS >= 400 && ROUND_WAIT_AFTER_MS <= 1_000, `3: an ordinary hand-over shows nothing (${ROUND_WAIT_AFTER_MS} ms), a slow one speaks within a second`);
  const css = readFileSync("src/styles.css", "utf8").match(/\.round-waiting \{[^}]*\}/)?.[0] ?? "";
  check(/z-index: 61;/.test(css) && /pointer-events: none;/.test(css), "3: over the title's stage (60), and it takes no taps");
}

console.log(`\nround-waiting-check: ${checks - failures.length} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL round-waiting-check" : "PASS round-waiting-check");
process.exit(failures.length ? 1 : 0);
