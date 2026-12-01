/**
 * live-feed-check (stage 3 PR 2, 1 Dec 2026): the race strip's racers (src/lib/live/raceFeed.ts) and the dark final round
 * (finalRound.ts). No browser, ~1 s.
 *
 *   1. The dark rule is Lane B's: `liveDark` is `isFinalRound`, and the room route uses it for the strip's feed and Apex's ghosts.
 *   2. The racers: your own dot from your live score as a share of the game's maximum; rivals from kept packets; a rival not
 *      heard from for STALE_MS leaves; progress wins over score when sent; only your dot when dark.
 *   3. The feed with a stand-in Supabase and clock: a private channel on the round's live topic; sends at the agreed budget
 *      (1 a second up to 4 players, 0.5 with 8, 0.25 with 16); rivals appear from their packets; bad packets (your own seat,
 *      a seat not in the room, a score above the game's maximum, an older packet) never reach the strip; the final round opens
 *      no channel and shows your dot alone; a rated game's hidden final 20 % stops sending and clears the rivals; stop clears
 *      the strip, closes the channel, releases the score and leaves no timer.
 *   4. Wiring: the route feeds the strip only in a room's live arcade round of a game that publishes its live score (Lane A's
 *      LIVE_SCORE_GAMES; today all but Pull!, Tenfall and Bonk), for a player still in it; nothing but Lane A's store is written.
 */
import { existsSync, readFileSync } from "node:fs";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

const ROOM = "11111111-2222-4333-8444-555555555555";

/* ------------------------------------------------------------------ 1. the dark rule */
{
  const { liveDark } = await import("../src/lib/live/finalRound");
  const { isFinalRound } = await import("../src/components/moments/lastRoundSignal");
  const cases: [number, number][] = [[1, 6], [5, 6], [6, 6], [7, 6], [1, 1], [12, 12], [11, 12], [0, 6]];
  check(cases.every(([r, n]) => liveDark(r, n) === isFinalRound(r, n)), "liveDark is Lane B's isFinalRound, case for case");
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/&& !liveDark\(round, duel\.round_count \?\? TOTAL_ROUNDS\) \? round : null;/.test(route), "Apex's ghosts are off in the final round");
}

/* ------------------------------------------------------------------ 2. the racers */
{
  const { raceRacers } = await import("../src/lib/live/raceFeed");
  const { STALE_MS } = await import("../src/lib/live/budget");
  const input = { me: { key: "1", colour: "gold" }, seats: [{ key: "1", colour: "gold" }, { key: "2", colour: "blue" }, { key: "3", colour: "red" }], scoreMax: 200 };
  const heard = new Map([
    ["2", { packet: { k: "2", t: 1, sc: 100 }, at: 10_000 }],
    ["3", { packet: { k: "3", t: 1, sc: 50, pr: 800 }, at: 10_000 - STALE_MS }],
  ]);
  const r = raceRacers(input, 50, heard, 10_000, false);
  check(r[0]!.me === true && r[0]!.progress === 0.25 && r[0]!.colour === "gold", "your dot: your live score over the game's maximum, ringed");
  check(r.find((x) => x.id === "2")?.progress === 0.5, "a rival's dot from its packet's score");
  check(!r.some((x) => x.id === "3"), "a rival not heard from for 2.5 s leaves the strip");
  const fresh = new Map([["3", { packet: { k: "3", t: 1, sc: 50, pr: 800 }, at: 10_000 }]]);
  check(raceRacers(input, 50, fresh, 10_000, false).find((x) => x.id === "3")?.progress === 0.8, "progress along a course wins over score when sent");
  check(raceRacers(input, 50, heard, 10_000, true).length === 1, "dark: your own dot alone");
  check(raceRacers(input, null, new Map(), 0, false)[0]!.progress === 0 && raceRacers(input, 999, new Map(), 0, false)[0]!.progress === 1, "your dot before a reading sits at the start, and never past the flag");
}

/* ------------------------------------------------------------------ 3. the feed, with stand-ins */
{
  const { startRaceFeed } = await import("../src/lib/live/raceFeed");
  type Timer = { at: number; fn: () => void; id: number };
  const world = () => {
    let now = 0;
    let id = 1;
    let timers: Timer[] = [];
    const clock = {
      now: () => now,
      setTimeout: (fn: () => void, ms: number) => {
        timers.push({ at: now + ms, fn, id: id++ });
        return id - 1;
      },
      clearTimeout: (h: unknown) => {
        timers = timers.filter((t) => t.id !== h);
      },
    };
    const advance = async (ms: number) => {
      const end = now + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const next = timers[0];
        if (!next || next.at > end) break;
        timers.shift();
        now = next.at;
        next.fn();
        await Promise.resolve();
      }
      now = end;
      await Promise.resolve();
    };
    const opened: { topic: string; options: unknown; sent: { k: string; sc?: number }[]; closed: boolean; status?: (s: string) => void; deliver?: (m: { payload?: unknown }) => void }[] = [];
    const opener = {
      open(topic: string, options: unknown) {
        const rec = { topic, options, sent: [] as { k: string; sc?: number }[], closed: false } as (typeof opened)[number];
        opened.push(rec);
        const ch = {
          on: (_t: "broadcast", _f: { event: string }, cb: (m: { payload?: unknown }) => void) => {
            rec.deliver = cb;
            return ch;
          },
          subscribe: (cb?: (s: string) => void) => {
            rec.status = cb;
            cb?.("SUBSCRIBED");
            return ch;
          },
          send: async (m: { payload: { k: string; sc?: number } }) => {
            rec.sent.push(m.payload);
            return "ok";
          },
        };
        return ch;
      },
      close() {
        const rec = opened[opened.length - 1];
        if (rec) rec.closed = true;
      },
    };
    let score: number | null = 40;
    let wanted = 0;
    const strips: (readonly { id: string; me?: boolean; progress: number }[] | null)[] = [];
    let serverMs = 1_000_000;
    const deps = {
      opener,
      clock,
      serverNow: () => serverMs + now,
      readScore: () => score,
      wantScore: () => {
        wanted++;
        return () => {
          wanted--;
        };
      },
      publish: (r: readonly { id: string; me?: boolean; progress: number }[] | null) => strips.push(r),
    };
    return {
      deps, advance, opened, strips,
      setScore: (s: number | null) => (score = s),
      wanted: () => wanted,
      timers: () => timers.length,
      setServer: (ms: number) => (serverMs = ms),
    };
  };
  const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ key: String(i + 1), colour: `c${i + 1}` }));
  const input = (n: number, extra: Partial<{ round: number; roundCount: number; quietFromMs: number | null }> = {}) => ({
    roomId: ROOM,
    round: extra.round ?? 2,
    roundCount: extra.roundCount ?? 6,
    me: { key: "1", colour: "c1" },
    seats: seats(n),
    scoreMax: 200,
    roundStartMs: 1_000_000,
    roundEndMs: 1_090_000,
    quietFromMs: extra.quietFromMs ?? null,
  });

  // A room of 4.
  {
    const w = world();
    const stop = startRaceFeed(input(4), w.deps);
    check(w.opened.length === 1 && w.opened[0]!.topic === `room-live-${ROOM}:2` && JSON.stringify(w.opened[0]!.options) === JSON.stringify({ private: true, self: false }), "a private channel on the round's live topic");
    check(w.wanted() === 1, "it asks the stage for its live score");
    await w.advance(10_000);
    const sent = w.opened[0]!.sent;
    check(sent.length >= 10 && sent.length <= 11 && sent.every((p) => p.k === "1" && p.sc === 40), `4 players: 1 send a second (${sent.length} in 10 s), this seat's score`);
    w.opened[0]!.deliver!({ payload: { k: "2", t: 1_005_000, sc: 100 } });
    w.opened[0]!.deliver!({ payload: { k: "1", t: 1_005_000, sc: 200 } }); // own seat
    w.opened[0]!.deliver!({ payload: { k: "9", t: 1_005_000, sc: 10 } }); // not in the room
    w.opened[0]!.deliver!({ payload: { k: "3", t: 1_005_000, sc: 201 } }); // above the game's maximum
    w.opened[0]!.deliver!({ payload: { k: "2", t: 1_004_000, sc: 10 } }); // older than seat 2's last
    await w.advance(300);
    const last = w.strips[w.strips.length - 1]!;
    check(last.length === 2 && last.find((r) => r.id === "2")?.progress === 0.5 && last.find((r) => r.me)?.progress === 0.2, "a rival appears from its packet; your own, unknown, out-of-range and older packets never reach the strip");
    await w.advance(3_000);
    check(w.strips[w.strips.length - 1]!.length === 1, "a rival gone quiet for 2.5 s leaves the strip");
    stop();
    check(w.strips[w.strips.length - 1] === null && w.opened[0]!.closed && w.wanted() === 0 && w.timers() === 0, "stop: the strip cleared, the channel closed, the score released, no timer left");
  }
  // Bigger rooms send less.
  for (const [n, want] of [[8, 5], [16, 2.5]] as const) {
    const w = world();
    const stop = startRaceFeed(input(n), w.deps);
    await w.advance(10_000);
    const got = w.opened[0]!.sent.length;
    check(Math.abs(got - want) <= 1, `${n} players: ${4 / n} a second each (${got} in 10 s)`);
    stop();
  }
  // The final round.
  {
    const w = world();
    const stop = startRaceFeed(input(4, { round: 6, roundCount: 6 }), w.deps);
    await w.advance(5_000);
    check(w.opened.length === 0, "the final round opens no channel: nothing is sent or received");
    check(w.strips.length > 0 && w.strips.every((s) => s === null || (s.length === 1 && s[0]!.me === true)), "the final round's strip: your own dot alone");
    stop();
  }
  // A rated game's hidden final 20 %.
  {
    const w = world();
    const stop = startRaceFeed(input(2, { quietFromMs: 1_000_000 + 4_000 }), w.deps);
    w.opened[0]!.deliver!({ payload: { k: "2", t: 1_000_500, sc: 60 } });
    await w.advance(1_000);
    check(w.strips[w.strips.length - 1]!.length === 2, "before the hidden finish the rival shows");
    await w.advance(4_000);
    check(w.opened[0]!.closed && w.strips[w.strips.length - 1]!.length === 1, "from the hidden finish: the channel is closed and the rival cleared");
    const atClose = w.opened[0]!.sent.length;
    w.opened[0]!.deliver?.({ payload: { k: "2", t: 1_009_000, sc: 90 } });
    await w.advance(5_000);
    check(w.opened[0]!.sent.length === atClose && w.opened.length === 1 && w.strips[w.strips.length - 1]!.length === 1, "after it nothing is sent, a late packet is ignored, and no channel reopens");
    stop();
  }
  // No opener (automation): your dot is still fed.
  {
    const w = world();
    const stop = startRaceFeed(input(4), { ...w.deps, opener: null });
    await w.advance(1_000);
    check(w.opened.length === 0 && w.strips[w.strips.length - 1]!.length === 1, "without a channel your own dot is still fed");
    stop();
  }
}

/* ------------------------------------------------------------------ 4. wiring */
{
  // The strip is fed only for a game whose stage publishes its live score: Lane A's LIVE_SCORE_GAMES, which score-bug-check
  // proves against the stages. The arcade screens outside it draw no strip (no stuck dots). Today that is Tenfall, Bonk and
  // Pull!: adding a publisher to them (and to the list) is a proposal for Joe and Lane A, since it also shows their live score
  // in the score bug.
  const { ACTIVE_PUZZLE_TYPES, puzzleDef } = await import("../src/lib/duel/registry");
  const { LIVE_SCORE_GAMES } = await import("../src/lib/gameFrame/scoreBug");
  const outside = (ACTIVE_PUZZLE_TYPES as string[]).filter((t) => {
    const d = puzzleDef(t as never) as { category: string; arcadeRun?: unknown };
    return (d.arcadeRun || d.category === "arcade") && !LIVE_SCORE_GAMES.has(t as never);
  });
  check(JSON.stringify(outside.sort()) === JSON.stringify(["clayshoot", "tendrop", "whack"]), `the arcade screens with no live score are exactly Pull!, Tenfall and Bonk (${outside.join(", ")})`);
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/duel\?\.status === "in_progress" && me && me\.status !== "left" && phase === "puzzle" && puzzle && isArcadeScreenType\(puzzle\.type\) && LIVE_SCORE_GAMES\.has\(puzzle\.type\) && phaseStart !== null/.test(route), "the route feeds the strip only in a room's live arcade round of a game that publishes its score, for a player still in it");
  check(/scoreMax: liveScoreMax\(puzzle\.type\)/.test(route) && /quietFromMs: ratedMatchId \? ghostQuietFrom\(phaseStart, puzzleTimeLimitMs\(puzzle\)\) : null/.test(route), "each game's own maximum, and a rated game's hidden final 20 %");
  const feed = readFileSync("src/lib/live/raceFeed.ts", "utf8");
  check(/setRaceStripFeed\(racers \? \{ racers \} : null\)/.test(feed) && !/document\.|querySelector|className|style/.test(feed), "the feed writes only Lane A's store: no markup, class or style of its own");
}

console.log(`live-feed-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
