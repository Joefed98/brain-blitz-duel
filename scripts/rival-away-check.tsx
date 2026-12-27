/**
 * rival-away-check (the whole-app audit of 26 Dec 2026, finding 2; happy-dom, no browser, a few seconds): two phones never
 * accuse each other over their own connections.
 *
 * In a rated match on a slow local server each phone said the other had left, though neither had. A phone learns when
 * anyone was last seen only from its own heartbeats' answers, and judged those times by the clock now: once its own answers
 * stalled, everyone else looked gone. This runs the real room hook (useDuel) on two phones against one stand-in room,
 * with the clock and the heartbeats' fate in the check's hands:
 *
 *  1. both here: neither phone says anything, however the two phones' beats fall against each other;
 *  2. both phones' answers stall (the server still hears them) or neither gets through: each speaks of its own connection,
 *     never of the other; both clear at the first answer;
 *  3. one phone drops: the one still here is told that the other lost connection, the dropped one about itself; a rival who
 *     tapped Leave has "left the game", and nobody else has;
 *  4. a phone back from the background, or with a clock that runs ahead, accuses nobody;
 *  5. the server: a heartbeat whose room can't be read answers with no times (never the caller's alone); one odd "no such
 *     table" answer never makes the server judge by the player rows, whose times are minutes old (a rated forfeit).
 *
 * When a match is forfeited is the server's rule (departureVerdict) and is not touched or tested here.
 *
 *   bun scripts/rival-away-check.tsx
 */
import { mock } from "bun:test";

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
const said: string[] = [];
console.error = (...args: unknown[]) => {
  const text = args.map(String).join(" ");
  if (!/not wrapped in act|^\[db\] presence/.test(text)) said.push(text.slice(0, 300));
};

/* ------------------------------------------------------------------ the clock: intervals fire as the check moves time */
const T0 = Date.parse("2026-12-26T12:00:00.000Z");
let clock = T0;
const timers = new Map<number, { run: () => void; ms: number; at: number }>();
let timerId = 1_000_000;
window.setInterval = ((run: () => void, ms = 0) => {
  timers.set(++timerId, { run, ms: Math.max(50, ms), at: clock + Math.max(50, ms) });
  return timerId;
}) as never;
window.clearInterval = ((id: number) => void timers.delete(id)) as never;
const iso = (ms: number) => new Date(ms).toISOString();

/* ------------------------------------------------------------------ the room on the server, and each phone's line to it */
type Line = "fine" | "answers lost" | "cut";
const phones = ["ali", "bo"] as const;
type Phone = (typeof phones)[number];
/** What the server last heard of each. */
const heard: Record<Phone, number> = { ali: T0, bo: T0 };
const line: Record<Phone, Line> = { ali: "fine", bo: "fine" };
const status: Record<Phone, string> = { ali: "active", bo: "active" };
/** How far ahead of the server each phone's idea of the time runs. */
const ahead: Record<Phone, number> = { ali: 0, bo: 0 };
const NAME: Record<Phone, string> = { ali: "Ali", bo: "Bo" };
const rowsNow = () =>
  phones.map((p, i) => ({
    // The player rows are as old as the join: only heartbeat answers carry later times (presence.server.ts).
    id: `p${i + 1}`, duel_id: "room", player_slot: i + 1, display_name: NAME[p], public_id: p, status: status[p], last_seen_at: iso(T0 - 60_000), joined_at: iso(T0 - 60_000),
    ready_round: 0, intro_ready_round: 0, muted_by_host: false, last_reaction_at: null, colour: i, icon: null,
  }));
/** The room's id as a phone knows it ("room:ali"), so its calls say whose they are. */
const phoneOf = (roomId: string) => roomId.split(":")[1] as Phone;
const src = (path: string) => `${process.cwd()}/src/${path}`;
const realApi = await import("../src/lib/duel/api");
mock.module(src("lib/duel/api.ts"), () => ({
  ...realApi,
  fetchDuelByCode: async (code: string) => ({ id: `room:${code.toLowerCase()}`, room_code: code, status: "in_progress", phase: "puzzle", current_round: 1, round_count: 3, puzzles_public: [{ type: "sudoku" }], tournament_history: [], host_public_id: "ali", disbanded_at: null }),
  fetchPlayers: async (roomId: string) => rowsNow().map((r) => ({ ...r, duel_id: roomId })),
  fetchResults: async () => [],
  fetchReleasedRounds: async () => [],
  checkHostPresence: async () => undefined,
  heartbeat: async (roomId: string) => {
    const me = phoneOf(roomId);
    if (line[me] === "cut") throw new Error("offline");
    heard[me] = clock;
    if (line[me] === "answers lost") throw new Error("timed out");
    return { ali: iso(heard.ali), bo: iso(heard.bo) };
  },
}));
let opening: Phone = "ali";
const realSeat = await import("../src/lib/duel/seatKey");
mock.module(src("lib/duel/seatKey.ts"), () => ({ ...realSeat, myPublicId: async (id: string) => id }));
mock.module(src("lib/duel/session.ts"), () => ({ ensureSession: async () => opening }));
const realClock = await import("../src/lib/duel/clock");
mock.module(src("lib/duel/clock.ts"), () => ({ ...realClock, serverNow: () => clock + ahead[opening], initServerClock: async () => undefined, calibrateServerClock: async () => undefined }));
const channel = { on: () => channel, subscribe: () => channel, unsubscribe: () => undefined };
mock.module(src("integrations/supabase/client.ts"), () => ({ supabase: { channel: () => channel, removeChannel: () => undefined, auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }) } } }));

const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { useDuel } = await import("../src/lib/duel/useDuel");
const { awayNotice } = await import("../src/lib/duel/roomFlow");
const { DropoutBanner, OwnConnectionBanner } = await import("../src/components/duel/DropoutBanner");
const { RATED_AWAY_MS } = await import("../src/lib/rated/rules");
const { DISCONNECT_MS } = await import("../src/lib/duel/types");

/** The room screen's own decision and banners, over the real hook. */
function PhoneScreen({ phone, awayMs }: { phone: Phone; awayMs: number }) {
  const { duel, players, myKey, seenAt, unanswered } = useDuel(phone.toUpperCase());
  if (duel?.status !== "in_progress") return null;
  const away = awayNotice(players, myKey, { seenAt, unanswered, awayMs });
  if (away.who === "me") return <OwnConnectionBanner graceSeconds={20} />;
  if (away.who === "rivals") return <DropoutBanner absentNames={away.absent.map((p) => p.display_name)} dropped={away.dropped} myTotal={0} absentTotal={0} graceText="Back." />;
  return <p>playing</p>;
}
const settle = async () => {
  for (let i = 0; i < 12; i++) await act(async () => void (await Promise.resolve()));
};
/** Two phones, one after the other in the clock (`apart` ms), each with its own page and its own line. */
async function open(apart: number, awayMs = RATED_AWAY_MS) {
  timers.clear();
  clock += 1_000_000;
  for (const p of phones) Object.assign(heard, { [p]: clock }), (line[p] = "fine"), (status[p] = "active"), (ahead[p] = 0);
  const owner = new Map<number, Phone>();
  const pages = {} as Record<Phone, { host: HTMLElement; root: ReturnType<typeof createRoot> }>;
  const claim = (p: Phone) => {
    for (const id of timers.keys()) if (!owner.has(id)) owner.set(id, p);
  };
  for (const p of phones) {
    opening = p;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    pages[p] = { host, root };
    await act(async () => root.render(<PhoneScreen phone={p} awayMs={awayMs} />));
    await settle();
    claim(p);
    clock += apart;
  }
  const seenOn: Record<Phone, Set<string>> = { ali: new Set(), bo: new Set() };
  const text = (p: Phone) => (pages[p].host.querySelector("p")?.textContent ?? "").trim();
  /** Moves the clock on, firing every interval that falls due in its order. */
  const pass = async (ms: number) => {
    const end = clock + ms;
    for (;;) {
      const due = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      const [id, t] = due;
      clock = t.at;
      t.at += t.ms;
      opening = owner.get(id) ?? "ali";
      await act(async () => {
        t.run();
        await Promise.resolve();
      });
      claim(opening);
      for (const p of phones) seenOn[p].add(text(p));
    }
    clock = end;
    await settle();
  };
  const close = async () => {
    for (const p of phones) {
      await act(async () => pages[p].root.unmount());
      pages[p].host.remove();
    }
  };
  /** What a phone has said since the last ask. */
  const saidOn = (p: Phone) => {
    const all = [...seenOn[p]].filter((s) => s && s !== "playing");
    seenOn[p].clear();
    return all;
  };
  return { pass, text, close, saidOn };
}
const mine = "Connection trouble";
const accuses = (s: string) => /left the game|lost connection/.test(s);

/* ------------------------------------------------------------------ 1: both here */
for (const apart of [0, 1_300, 3_900]) {
  const g = await open(apart);
  await g.pass(16_000);
  check(g.text("ali") === "playing" && g.text("bo") === "playing" && !g.saidOn("ali").length && !g.saidOn("bo").length, `1: both here, beats ${apart} ms apart: no banner on either phone`);
  await g.close();
}

/* ------------------------------------------------------------------ 2: both phones' own connections stall */
for (const fate of ["answers lost", "cut"] as const)
  for (const awayMs of [RATED_AWAY_MS, DISCONNECT_MS]) {
    const g = await open(1_300, awayMs);
    await g.pass(9_000);
    line.ali = line.bo = fate;
    await g.pass(24_000);
    const [a, b] = [g.saidOn("ali"), g.saidOn("bo")];
    const what = `${fate}, ${awayMs === RATED_AWAY_MS ? "rated" : "ordinary"}`;
    check(![...a, ...b].some(accuses), `2: ${what}: neither phone says the other has gone (${[...a, ...b].join(" / ")})`);
    check(g.text("ali") === mine && g.text("bo") === mine, `2: ${what}: each speaks of its own connection (${g.text("ali")} / ${g.text("bo")})`);
    // Back, Bo first: Ali is still out, and Bo is told so only once Bo's own answers say it.
    line.bo = "fine";
    if (fate === "answers lost") {
      await g.pass(5_000);
      check(g.text("bo") === "playing", `2: ${what}: the first answer clears it, the server having heard both all along (${g.text("bo")})`);
    }
    line.ali = "fine";
    await g.pass(9_000);
    check(g.text("ali") === "playing" && g.text("bo") === "playing", `2: ${what}: both back, both clear (${g.text("ali")} / ${g.text("bo")})`);
    await g.close();
  }

/* ------------------------------------------------------------------ 3: one really goes */
{
  const g = await open(1_300);
  await g.pass(9_000);
  g.saidOn("ali"), g.saidOn("bo");
  line.ali = "cut";
  await g.pass(16_000);
  check(g.text("bo") === "Ali lost connection", `3: the phone still here is told of the other's connection (${g.text("bo")})`);
  check(g.text("ali") === mine && !g.saidOn("ali").some(accuses), `3: the dropped phone speaks of itself, never of Bo (${g.text("ali")})`);
  line.ali = "fine";
  await g.pass(5_000);
  check(g.text("ali") === "playing" && g.text("bo") === "playing", "3: back again, both clear");
  await g.close();
}
{
  // Leave is stored in the room: said plainly, even while this phone's own answers stall.
  status.bo = "left";
  const rows = rowsNow() as never;
  const at = clock;
  check(JSON.stringify(awayNotice(rows, "ali", { seenAt: at, unanswered: false }), ["who", "dropped"]) === '{"who":"rivals","dropped":false}', "3: a rival who tapped Leave has left the game");
  check(awayNotice(rows, "ali", { seenAt: 0, unanswered: true }).who === "rivals", "3: and still has while this phone's own connection is poor");
  check(awayNotice(rows, "bo", { seenAt: at, unanswered: true }).who === "nobody", "3: the one who left is told nothing");
  status.bo = "active";
  const { renderToStaticMarkup } = await import("react-dom/server");
  const words = (dropped: boolean | undefined) => renderToStaticMarkup(<DropoutBanner absentNames={["Bo"]} myTotal={1} absentTotal={0} graceText="x" dropped={dropped} />);
  check(words(false).includes("Bo left the game") && words(undefined).includes("Bo left the game") && words(true).includes("Bo lost connection") && !words(true).includes("left the game"), "3: the banner's two lines");
}

/* ------------------------------------------------------------------ 4: the background, and a clock that runs ahead */
{
  const g = await open(1_300);
  await g.pass(9_000);
  g.saidOn("ali"), g.saidOn("bo");
  // Ali's phone sleeps for a minute: no timer of its own runs, then they all do.
  ahead.ali = 0;
  const vis = (hidden: boolean) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: hidden ? "hidden" : "visible" });
    Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  };
  vis(true);
  await act(async () => void document.dispatchEvent(new Event("visibilitychange") as never));
  clock += 60_000;
  for (const t of timers.values()) t.at = Math.max(t.at, clock);
  g.saidOn("ali"), g.saidOn("bo");
  vis(false);
  opening = "ali";
  await act(async () => void document.dispatchEvent(new Event("visibilitychange") as never));
  await g.pass(300);
  const back = [...g.saidOn("ali"), ...g.saidOn("bo")];
  check(!back.some((s) => /left the game/.test(s)), `4: back from the background, nobody "left" (${back.join(" / ")})`);
  await g.pass(9_000);
  check(g.text("ali") === "playing" && g.text("bo") === "playing", `4: and the game carries on (${g.text("ali")} / ${g.text("bo")})`);
  await g.close();

  const fast = await open(1_300);
  ahead.ali = 9_000;
  await fast.pass(12_000);
  check(![...fast.saidOn("ali"), ...fast.saidOn("bo")].some(accuses), "4: a phone whose clock runs 9 s ahead accuses nobody");
  await fast.close();
}

/* ------------------------------------------------------------------ 5: the server's side */
{
  const presence = await import("../src/lib/duel/presence.server");
  const MISSING = { code: "PGRST205", message: "Could not find the table 'public.duel_presence' in the schema cache" };
  const BLIP = { code: "57014", message: "canceling statement due to statement timeout" };
  let readError: { code: string; message: string } | null = null;
  const old = iso(clock - 180_000);
  const fresh = iso(clock);
  /** Just enough of supabase-js for players.server.ts: heartbeat rows fresh, player rows three minutes old. */
  const client = {
    from: (table: string) => ({
      upsert: async () => ({ error: null }),
      update: () => ({ eq: () => ({ eq: () => ({ select: async () => ({ data: [{ id: "p1" }], error: null }) }) }) }),
      select: () => ({
        eq: async () =>
          table === "duel_presence"
            ? readError
              ? { data: null, error: readError }
              : { data: [{ user_id: "a", last_seen_at: fresh }, { user_id: "b", last_seen_at: fresh }], error: null }
            : { data: [{ user_id: "a", last_seen_at: old }, { user_id: "b", last_seen_at: old }], error: null },
      }),
    }),
  } as never;
  const players = [{ user_id: "a", last_seen_at: old }, { user_id: "b", last_seen_at: old }] as never;
  const seen = async () => {
    try {
      return (await presence.withPresence(client, "room", players)).map((p) => (p.last_seen_at === fresh ? "here" : "gone")).join();
    } catch {
      return "refused";
    }
  };
  presence.resetPresenceCache();
  check(Object.keys((await presence.recordHeartbeat(client, "room", "a", fresh)) ?? {}).join() === "a,b", "5: a heartbeat answers with the room's times");
  readError = BLIP;
  check(Object.keys((await presence.recordHeartbeat(client, "room", "a", fresh)) ?? { none: "" }).length === 0, "5: one whose room can't be read answers with no times, never the caller's alone");
  readError = MISSING;
  check((await seen()) === "refused", `5: "no such table" from a server that has used it decides nothing (${await seen()})`);
  readError = null;
  check((await seen()) === "here,here", "5: and it isn't remembered: the next read sees both here");
  presence.resetPresenceCache();
  readError = MISSING;
  await seen();
  readError = null;
  check((await seen()) === "here,here", "5: nor by a server whose very first read got it: both here once it can be read");
  presence.resetPresenceCache();
}

check(said.length === 0, `no errors on the console (${said.slice(0, 2).join(" | ")})`);
console.log(failures.length ? `FAIL: ${failures.length} of ${checks} checks failed` : `PASS: ${checks} checks (two phones, their own connections, and who really left)`);
process.exit(failures.length ? 1 : 0);
