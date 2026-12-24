/**
 * home-hero-check (stage 10 PR 10.2, 3 Dec 2026; docs/stage10-tab-pages/README.md): Home's adaptive hero.
 *
 *   1. The order (src/lib/home/heroPriority.ts): a room playing, a friend's challenge, a live event entered, ranked
 *      play, pick up where you left off, a new player's first game; each source read from what it really holds (a
 *      lobby is no room playing, an expired challenge or a refunded or finished event is none, the soonest to close
 *      or end wins); a pick is final only once every source above it has answered; the new player's game is never
 *      today's Featured game; the time lines.
 *   2. The wiring: the banner's state comes from pickHero over the real reads (the last room, the friends overview,
 *      the tournaments hub, rated play's status, the device's games and the account's bests), drawn from the
 *      play-cards record until it is final and remembered once it is; one height for every state; the rail's Play
 *      starts what the banner last showed; Jump back in never repeats the hero's game; the Rooms page's Rejoin card
 *      reads the same last-room lookup.
 *   3. The banner (happy-dom): each state draws its words, art and one gold button, and the button goes where it says
 *      (Rejoin to the room, the challenge, the event, the game's round in practice).
 *
 *   bun scripts/home-hero-check.tsx
 */
import { readFileSync } from "node:fs";

import {
  backOf,
  challengeOf,
  closesIn,
  eventOf,
  firstGameFor,
  HERO_ORDER,
  leftIn,
  pickHero,
  roomOf,
  type HeroInputs,
} from "../src/lib/home/heroPriority";
import { WARM_UP_DEFAULTS } from "../src/lib/duel/practiceRecent";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

// ------------------------------------------------------------------ 1. the order
const NOW = Date.UTC(2026, 11, 3, 18, 0, 0);
const ROOM = { code: "ZK4P", players: 5, round: 3, rounds: 6 };
const CHALLENGE = { code: "K7QM2X", from: { username: "Nova", colour: 7 }, expiresAt: NOW + 2 * 86_400_000 };
const EVENT = { id: "arena:2026-12-03:2000", kind: "arena", title: "The Arena", endsAt: NOW + 31 * 60_000 };
const PLACED = { state: "placed" as const, rating: 1278, tier: "volt", division: "II" as const, rank: null, label: "Volt II", fraction: 0.6, next: "122 to Volt I", puzzles: 1300, arcade: 1200 };
const all: HeroInputs = { room: ROOM, challenge: CHALLENGE, event: EVENT, rated: PLACED, back: "unblock", first: "hover" };
{
  check(HERO_ORDER.join(",") === "room,challenge,event,rated,back,new", "the order: room, challenge, event, rated, back, new");
  const order: string[] = [];
  let inputs: HeroInputs = { ...all };
  for (const key of ["room", "challenge", "event", "rated", "back"] as const) {
    order.push(pickHero(inputs).hero.state);
    inputs = { ...inputs, [key]: null };
  }
  order.push(pickHero(inputs).hero.state);
  check(order.join(",") === "room,challenge,event,placed,back,new", `each state shows only when every state above it has nothing (${order.join(",")})`);
  check(pickHero(all).final, "a room playing is final at once (nothing above it)");
  const unsure = pickHero({ ...all, room: undefined, challenge: null, event: null, rated: undefined });
  check(unsure.hero.state === "back" && !unsure.final, "a pick with an unanswered source above it is not final");
  check(pickHero({ ...all, room: null, challenge: undefined }).final === false, "an unanswered challenge read holds the event below it");
  check(pickHero({ ...all, room: null, challenge: null, event: null, rated: null, back: undefined }).final === false, "the back source still out: not final");
  const fresh = pickHero({ room: null, challenge: null, event: null, rated: null, back: null, first: "hover" });
  check(fresh.hero.state === "new" && fresh.final && (fresh.hero as { type: string }).type === "hover", "nothing else: a new player's first game, final");
  check(pickHero({ room: null, challenge: null, event: null, rated: { state: "placement", played: 2 }, back: "pool", first: "hover" }).hero.state === "placement", "placement outranks pick up where you left off");

  check(roomOf({ code: "ZK4P", players: 4, lobby: true }) === null, "a lobby is no room playing");
  check(roomOf({ code: "ZK4P", players: 4, lobby: false }) === null, "a room not known to be on a round is none");
  check(JSON.stringify(roomOf({ code: "ZK4P", players: 5, lobby: false, round: 3, rounds: 6 })) === JSON.stringify(ROOM), "a playing room: its round of its rounds");
  check(roomOf(null) === null, "no last room: none");

  const iso = (ms: number) => new Date(ms).toISOString();
  const ch = (code: string, username: string, ms: number) => ({ code, username, colour: 3, expiresAt: iso(ms) });
  const picked = challengeOf([ch("AAAAAA", "Later", NOW + 3 * 86_400_000), ch("BBBBBB", "Soon", NOW + 3_600_000), ch("CCCCCC", "Gone", NOW - 1000)], NOW);
  check(picked?.code === "BBBBBB" && picked.from.username === "Soon", "the challenge closing soonest, expired ones never");
  check(challengeOf([ch("CCCCCC", "Gone", NOW - 1)], NOW) === null && challengeOf([], NOW) === null, "no open challenge: none");

  const ev = (id: string, endsAt: number, mine: { refunded: boolean } | null, status = "live") => ({ id, kind: "arena", title: id, status, endsAt, mine });
  const live = eventOf([ev("later", NOW + 3_600_000, { refunded: false }), ev("soon", NOW + 600_000, { refunded: false }), ev("notmine", NOW + 60_000, null), ev("refunded", NOW + 60_000, { refunded: true }), ev("over", NOW - 1, { refunded: false }), ev("next", NOW + 60_000, { refunded: false }, "scheduled")], NOW);
  check(live?.id === "soon", `the entered live event ending soonest; never one not entered, refunded, over or not live (${live?.id})`);
  check(eventOf([], NOW) === null, "no live event: none");

  check(backOf(["pool", "tubes"], undefined) === "pool", "the last game on this device, without waiting for the account's bests");
  check(backOf([], undefined) === undefined, "no game on the device: wait for the account's bests");
  check(backOf([], { sudoku: 140, unblock: 168, pool: 168 }) === "pool", "else the best-scored game (ties by name)");
  check(backOf([], {}) === null && backOf([], null) === null, "no game anywhere: a new player");

  for (const featured of [...WARM_UP_DEFAULTS, null, "pool" as const]) {
    const first = firstGameFor(featured as never);
    check(!!first && first !== featured, `the first game is never today's Featured game (${featured} → ${first})`);
  }

  check(closesIn(NOW + 2 * 86_400_000 + 5000, NOW) === "Closes in 2 days", "closes in days");
  check(closesIn(NOW + 5 * 3_600_000, NOW) === "Closes in 5 hours" && closesIn(NOW + 90 * 60_000, NOW) === "Closes in 1 hour", "closes in hours");
  check(closesIn(NOW + 20 * 60_000, NOW) === "Closes in 20 min" && closesIn(NOW + 1000, NOW) === "Closes in 1 min", "closes in minutes, at least 1");
  check(leftIn(NOW + 31 * 60_000, NOW) === "31 min left" && leftIn(NOW + 65 * 60_000, NOW) === "1 h 5 min left" && leftIn(NOW + 120 * 60_000, NOW) === "2 h left", "the time left");
}

// ------------------------------------------------------------------ 2. the wiring
{
  const banner = readFileSync("src/components/home/PlayerBanner.tsx", "utf8");
  const home = readFileSync("src/routes/index.tsx", "utf8");
  const rooms = readFileSync("src/routes/rooms.tsx", "utf8");
  const css = readFileSync("src/polish-layout/home-play.css", "utf8");
  check(/const pick = device\s*\?\s*pickHero\(\{/.test(banner), "the banner's state is pickHero's");
  for (const [source, re] of [
    ["the last room", /room: known\(room\.settled \? roomOf\(room\.open \? room\.shown : null\) : undefined\)/],
    ["the friends overview's challenges", /overview \? challengeOf\(overview\.challenges, now\)/],
    ["the tournaments hub", /hub && hub\.open \? eventOf\(hub\.live, Date\.now\(\)\) : null/],
    ["rated play's status", /rated: live === null \? undefined : live\.state === "off" \? null/],
    ["the device's games and the account's bests", /back: known\(backOf\(device\.recent, bests\)\)/],
  ] as const)
    check(re.test(banner), `the hero reads ${source}`);
  check(/hero: mounted \? \(final \?\? cached \?\? pick\?\.hero/.test(banner), "drawn from the record until final");
  check(/if \(final\) writePlayCards\(\{ hero: final \}\)/.test(banner), "remembered once final");
  check(/const recorded = readPlayCards\(\)\.hero;[\s\S]*?heroAction\(router, recorded, status, null\)/.test(banner), "the rail's Play starts what the banner last showed");
  for (const state of ["room", "challenge", "event", "placed", "placement"]) check(banner.includes(`data-hp-banner="${state}"`), `the ${state} state is drawn`);
  check(/hero\.state === "back" \|\| hero\.state === "new"[\s\S]*?data-hp-banner=\{hero\.state\}/.test(banner), "the back and new states are drawn");
  check((css.match(/height: var\(--hp-banner-h\)/g) ?? []).length === 1 && /--hp-banner-h: 244px/.test(css), "one height for every state (244 px)");
  check(!/\.hp-banner\[data-hp-banner="(room|challenge|event|back|new)"\]\s*\{[^}]*height/.test(css), "no state sets its own height");
  check(/recent\.filter\(\(t\) => !\(hero\?\.state === "back" && hero\.type === t\)\)/.test(home), "Jump back in never repeats the hero's game");
  check(/import \{ useLastOpenRoom \} from "@\/lib\/home\/lastRoom"/.test(rooms) && !/function useLastOpenRoom/.test(rooms), "the Rooms page's Rejoin reads the same last-room lookup");
}

// ------------------------------------------------------------------ 3. the banner, drawn
{
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "HTMLInputElement", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo", "DOMParser", "InputEvent"] as const) {
    const value = (win as unknown as Record<string, unknown>)[key];
    const bind = typeof value === "function" && !/^[A-Z]/.test(key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
  }
  Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: true });
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  console.error = () => {};
  console.warn = () => {};

  const React = await import("react");
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } = await import("@tanstack/react-router");
  const { PlayerBanner } = await import("../src/components/home/PlayerBanner");
  const { puzzleName } = await import("../src/lib/duel/catalogue");
  const settle = async (ms = 40) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

  async function draw(hero: unknown) {
    document.body.innerHTML = "";
    const host = document.createElement("div");
    document.body.appendChild(host);
    const rootRoute = createRootRoute({ component: () => React.createElement(Outlet) });
    const routes = ["/", "/duel/$code", "/challenge", "/tournament", "/practice", "/rated"].map((p) =>
      createRoute({
        getParentRoute: () => rootRoute,
        path: p,
        component: p === "/" ? () => React.createElement(PlayerBanner, { hero: hero as never, status: null }) : () => React.createElement("p", null, p),
      }),
    );
    const router = createRouter({ routeTree: rootRoute.addChildren(routes), history: createMemoryHistory({ initialEntries: ["/"] }) });
    (router as unknown as { _rendered?: unknown[] })._rendered ??= [];
    await router.load();
    const went: Record<string, unknown>[] = [];
    (router as unknown as { navigate: (o: unknown) => Promise<void> }).navigate = async (o: unknown) => void went.push(o as Record<string, unknown>);
    const root = createRoot(host as unknown as Element);
    await act(async () => root.render(React.createElement(RouterProvider, { router } as never)));
    await settle();
    const section = document.querySelector("[data-hp-banner]") as unknown as HTMLElement | null;
    const gold = [...document.querySelectorAll(".jz-btn[data-variant='gold']")] as unknown as HTMLElement[];
    const text = section?.textContent ?? "";
    const title = section?.querySelector("h2")?.textContent?.trim();
    const eyebrow = section?.querySelector(".hp-banner-eyebrow")?.textContent?.trim();
    if (gold.length === 1) await act(async () => void gold[0]!.click());
    await act(async () => root.unmount());
    return { state: section?.getAttribute("data-hp-banner"), gold: gold.map((g) => g.textContent?.trim()), text, went, label: section?.getAttribute("aria-label"), title, eyebrow };
  }

  const room = await draw({ state: "room", ...ROOM });
  check(room.state === "room" && /LiveRound 3 of 6/.test(room.text) && /Your room is playing/.test(room.text) && /ZK4P, 5 players/.test(room.text), `the room playing: live, its round, code and players (${room.text})`);
  check(room.gold.join() === "Rejoin" && room.went[0]?.["to"] === "/duel/$code" && (room.went[0]?.["params"] as { code?: string })?.code === "ZK4P", "Rejoin goes back into the room");

  const challenge = await draw({ state: "challenge", ...CHALLENGE, expiresAt: Date.now() + 2 * 86_400_000 + 60_000 });
  check(challenge.state === "challenge" && /Your turn/.test(challenge.text) && /Nova challenged you/.test(challenge.text) && /Closes in 2 days/.test(challenge.text), `a friend's challenge: who and when it closes (${challenge.text})`);
  check(challenge.gold.join() === "Play the challenge" && challenge.went[0]?.["to"] === "/challenge" && (challenge.went[0]?.["search"] as { code?: string })?.code === "K7QM2X", "Play the challenge opens it");

  const event = await draw({ state: "event", ...EVENT, endsAt: Date.now() + 31 * 60_000 + 30_000 });
  check(event.state === "event" && /LiveYou’re in/.test(event.text) && /31 min left/.test(event.text), `a live event entered: LIVE in the eyebrow and the time left (${event.text})`);
  check(event.title === EVENT.title && event.eyebrow === "LiveYou’re in", `the event's name is the title line, never cut into the eyebrow (${event.title} / ${event.eyebrow})`);
  check(event.gold.join() === "Back to the event" && event.went[0]?.["to"] === "/tournament" && (event.went[0]?.["search"] as { id?: string })?.id === EVENT.id, "Back to the event opens its page");

  const back = await draw({ state: "back", type: "unblock" });
  check(back.state === "back" && back.label === "Pick up where you left off" && /Return to practice/.test(back.text) && back.text.includes(puzzleName("unblock")), `pick up where you left off: the game by name (${back.text})`);
  check(back.gold.join() === "Play again" && back.went[0]?.["to"] === "/practice" && (back.went[0]?.["search"] as { game?: string })?.game === "unblock", "Play opens that game's round");

  const fresh = await draw({ state: "new", type: "hover" });
  check(fresh.state === "new" && /New here/.test(fresh.text) && fresh.text.includes(puzzleName("hover")) && /A quick first game/.test(fresh.text), `a new player's first game (${fresh.text})`);
  check(fresh.gold.join() === "Play" && (fresh.went[0]?.["search"] as { game?: string })?.game === "hover", "Play opens the first game's round");

  const placement = await draw({ state: "placement", played: 2 });
  check(placement.state === "placement" && placement.gold.join() === "Find a match", "ranked play's states are unchanged");
}

console.log(`home-hero-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) console.log("FAIL");
process.exit(failures.length ? 1 : 0);
