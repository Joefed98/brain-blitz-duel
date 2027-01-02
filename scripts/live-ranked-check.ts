/**
 * live-ranked-check (docs/rated/live-ranked.md): who may be dealt live games in Ranked, and that everybody else's match is today's.
 * Joulz's own server functions on a local PostgreSQL 16 with every migration, and the real scripts/live-ranked.ts with a stand-in
 * for Supabase that runs its words on that database. Nothing leaves this machine. Whole matches: live-ranked-match-check.
 *
 *  1. Off in the repo. A build has it only when asked for, and only with the live games themselves in it. One list says which games.
 *  2. The list and the switch start empty and shut, and no phone can read or change either. Joe's tool changes them, and nothing else does.
 *  3. A phone says what it can play only after its own line was tried: too slow, no socket, or no answer, and it says nothing.
 *  4. A match found through the queue is dealt live only between two accounts let in whose phones both said so just now. Every doubt is today's match.
 *  5. While the switch is off: the same match, and nothing is asked, kept or answered.
 *  6. Every live game of a ranked match is played to a winner, and its words say so; a friendly room's and a tournament's are as they were.
 *
 *   bun scripts/live-ranked-check.ts
 */
import { readFileSync } from "node:fs";
import { LIVE_RANKED_ENABLED } from "../src/config/liveRankedConfig";
import { setCheckOverride } from "../src/lib/checkOverride";
import type { PuzzleData } from "../src/lib/duel/types";
import { isPlayedToWin, liveFieldOf } from "../src/lib/live/field/round";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import type { LiveDealing } from "../src/lib/live/match/dealing";
import { RANKED_LIVE_GAMES, rankedDealing } from "../src/lib/live/match/rankedGames";
import { lineMs, lineOpens, RANKED_LINE_MS, rankedGamesHere, type RankedLine } from "../src/lib/live/match/rankedWord";
import { rankedNoGame, rankedNoShow } from "../src/lib/live/match/rankedWords";
import { liveWordsOf } from "../src/lib/live/match/words";
import { liveAbsence } from "../src/lib/live/attempt/round";
import { checker, same } from "./live-field-prove";
import { HOSTS_SWITCHES } from "./live-hosts/plugin";
import { liveRankedPlugin, RANKED_SWITCH_FILE, rankedSource } from "./live-hosts/ranked";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-ranked-check");
const DEBUG = process.env["SAY"];
const quiet = { log: console.log, warn: console.warn, error: console.error };
const RALLY = "rallylive@1";
const ON: LiveDealing = { field: true, crowd: false, stages: [RALLY], door: true };
/** As a live Ranked build has it. */
const turn = (on: boolean): void => {
  setCheckOverride("__DUELZ_LIVE_DEAL__", on ? ON : undefined);
  setCheckOverride("__DUELZ_LIVE_RANKED__", on ? true : undefined);
};
const refuses = (run: () => unknown): boolean => {
  try {
    run();
    return false;
  } catch {
    return true;
  }
};

/* 1. */
check(!LIVE_RANKED_ENABLED && rankedDealing() === null, "off in the repo");
const source = readFileSync(RANKED_SWITCH_FILE, "utf8");
check(rankedSource(source) === source.replace("LIVE_RANKED_ENABLED: boolean = false;", "LIVE_RANKED_ENABLED: boolean = true;") && rankedSource(source) !== source && refuses(() => rankedSource("export const SOMETHING = 1;")), "a build changes that one word, or is refused");
check(liveRankedPlugin(false, true) === false && liveRankedPlugin(false, false) === false && !!liveRankedPlugin(true, true) && refuses(() => liveRankedPlugin(true, false)), "only a build that asks for it has it, and never one without the live games");
check(!(RANKED_SWITCH_FILE in HOSTS_SWITCHES), "a build with live games for friendly rooms hasn't got it");
check(same([...RANKED_LIVE_GAMES], [RALLY]), `the one list of ranked live games (${RANKED_LIVE_GAMES.join(", ")})`);
turn(true);
check(same([...(rankedDealing()?.stages ?? [])], [RALLY]) && rankedDealing()?.door === true, "with both on, the list's games that this build can play, always behind the door");
setCheckOverride("__DUELZ_LIVE_DEAL__", { ...ON, stages: ["another@1"] });
check(rankedDealing() === null, "a live game that isn't on the list is never ranked");
turn(false);

/* 3. */
let clock = 0;
const line = (over: { ms?: number; health?: boolean; games?: string[]; socket?: "opens" | "closes" | "throws" } = {}): RankedLine & { asked: string[] } => {
  const { ms = 40, health = true, games = [RALLY], socket = "opens" } = over;
  const asked: string[] = [];
  return {
    origin: "https://joulz.uk", asked, now: () => clock,
    fetch: (async (url: string) => {
      asked.push(String(url));
      clock += ms;
      if (!health) throw new Error("no answer");
      return String(url).endsWith("/live/health") ? new Response("ok") : Response.json({ v: 1, on: true, games });
    }) as unknown as typeof fetch,
    socket: class {
      onopen: (() => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(url: string) {
        asked.push(url);
        if (socket === "throws") throw new Error("blocked");
        setTimeout(() => (socket === "opens" ? this.onopen?.() : this.onclose?.()), 1);
      }
      close(): void {}
    } as unknown as RankedLine["socket"],
  };
};
check((await rankedGamesHere(line())).length === 0, "switched off, a phone has nothing to say and asks nothing");
turn(true);
const good = line();
check(same(await rankedGamesHere(good), [RALLY]) && good.asked.some((u) => /^wss:\/\/joulz\.uk\/live\/field\/ws\?room=00000000-0000-4000-8000-0000000000[0-3]\d&gi=0&round=0$/.test(u)), "a good line: it says Rally live, having opened a real line to a room that isn't one");
check((await lineMs(line({ ms: 180 }))) === 180 && same(await rankedGamesHere(line({ ms: RANKED_LINE_MS })), [RALLY]) && same(await rankedGamesHere(line({ ms: RANKED_LINE_MS + 1 })), []), `slower than ${RANKED_LINE_MS} ms there and back: nothing`);
for (const socket of ["closes", "throws"] as const) check(!(await lineOpens(line({ socket }))) && same(await rankedGamesHere(line({ socket })), []), `a network that lets no live line through (it ${socket}): nothing`);
check(same(await rankedGamesHere(line({ health: false })), []) && same(await rankedGamesHere(line({ games: [] })), []) && same(await rankedGamesHere(line({ games: ["rallylive@2"] })), []), "a live server that is down, off or has another Rally: nothing");

/* 6. */
const plain = { type: "rally", seed: 7, level: "normal", timeLimitMs: 63_000 } as unknown as PuzzleData;
const live = dealOneLive(plain, [[RALLY], [RALLY]], ON);
const words = (ranked: boolean): string => liveWordsOf(live, ranked)!.how.map((line) => line.detail).join(" | ");
check(/Level, and the next point wins/.test(words(true)) && /Level is a draw/.test(words(false)), "the intro and the help say a ranked game is played to a winner, and a friendly one's are as they were");
const row = (endTick: number, left: number[], seat: number) => liveAbsence({ live: { endTick, left, seat } });
check(same([row(0, [1], 0).missed, row(0, [1], 1).missed, row(900, [1], 0).missed, row(0, [0, 1], 0).missed, liveAbsence(null).missed], ["them", "me", null, null, null]) && row(900, [1], 0).rivalLeft && !row(900, [1], 1).rivalLeft && !row(900, [], 0).rivalLeft, "a stored game says who never came, and who came and went");
check(/20 seconds to come back/.test(rankedNoShow(true, "Marlowe", { over: false }).body) && /Stay here to play the next one/.test(rankedNoShow(false, "Marlowe", { over: false }).body) && !/next|come back/.test(rankedNoShow(true, "M", { over: true }).body + rankedNoShow(false, "M", { over: true }).body), "a player who missed the start is told how to go on, unless the match is over");
check((["void", "never", "none", "held", null] as const).every((e) => /nobody scores/i.test(rankedNoGame(e).body)), "every game without a result says nobody scores it");

if (!postgresBin()) {
  check.note("NOTE: no PostgreSQL programs here: no match was dealt");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-ranked-");
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  const supabase = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    async fetch(req) {
      const { query } = (await req.json()) as { query: string };
      const out = db.psql(/^\s*SELECT/.test(query) ? `SELECT coalesce(json_agg(r), '[]') FROM (${query}) r` : `WITH r AS (${query}) SELECT coalesce(json_agg(r), '[]') FROM r`);
      return out.ok ? new Response(out.out) : Response.json({ message: out.err }, { status: 400 });
    },
  });
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, VITE_SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, VITE_SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    const { phoneToken } = await import("./rated-phones");
    await installServerFnPlugin({ phoneToken });
    await matches(db, `http://127.0.0.1:${supabase.port}`);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error)}`);
  } finally {
    turn(false);
    void supabase.stop(true);
    await rest?.stop();
    db.stop();
    Object.assign(console, quiet);
  }
}
check.report();
process.exit(0);

async function matches(db: LocalDb, api: string): Promise<void> {
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const { ratedPhones } = await import("./rated-phones");
  const phones = await ratedPhones("live-ranked-check", q, (ok, label) => (check(ok, label), ok));
  const { fns, player } = phones;
  const { ratedOfferAnswerFn } = await import("../src/lib/rated/before.functions");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { dealRankedLive } = await import("../src/lib/live/match/ranked.server");
  const client = await adminDb();
  const call = (fn: Parameters<typeof callServerFn>[0], data: unknown, user: string) => callServerFn(fn, data as never, userToken(user));
  const door = (): string => q("SELECT open || ':' || ranked || ':' || (SELECT count(*) FROM public.live_ranked_players) FROM public.live_door");
  const tool = async (words: string, typed = "joulz.uk\n") => {
    const p = Bun.spawn(["bun", "scripts/live-ranked.ts", ...words.split(" ")], {
      env: { ...process.env, LIVE_CLOUDFLARE_STANDIN: api, SUPABASE_ACCESS_TOKEN: "token-never-shown", SUPABASE_PROJECT_REF: "abcdefghijklmnopqrst" }, stdin: new Blob([typed]), stdout: "pipe", stderr: "pipe",
    });
    const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
    if (/token-never-shown|[0-9a-f]{8}-[0-9a-f]{4}-/.test(out + err)) check(false, `${words}: a key or an account was printed`);
    if (DEBUG) quiet.log(words, code, out + err);
    return { code, said: out + err };
  };
  console.log = console.warn = console.error = () => {};

  /* 2. */
  check(door() === "false:false:0", "it starts shut, with nobody on the list");
  for (const role of ["anon", "authenticated"])
    check(["SELECT * FROM public.live_ranked_players", "INSERT INTO public.live_ranked_players (user_id) VALUES (gen_random_uuid())", "DELETE FROM public.live_ranked_players", "UPDATE public.live_door SET ranked = true"].every((sql) => !db.psql(`SET ROLE ${role}; ${sql}`).ok), `${role}: a phone can neither read the list nor change it`);
  const [joe, friend, stranger, other] = [player(), player(), player(), player()] as [string, string, string, string];
  q("UPDATE auth.users SET is_anonymous = false");
  const name = (user: string) => q(`SELECT username FROM public.profiles WHERE user_id = '${user}'`);
  const [nobody, typo, twice, dry, empty] = await Promise.all([tool("let Nobody_here"), tool(`let ${name(joe)}`, "yes\n"), tool("let"), tool(`let ${name(joe)} --dry-run`, ""), tool("everyone")]);
  check([nobody, typo, twice, empty].every((t) => t.code === 1) && dry.code === 0 && door() === "false:false:0", "an unknown name, no name, another word, or anything typed but joulz.uk: nothing is changed, nor by a dry run");
  await tool(`let ${name(joe)}`);
  const second = await tool(`let ${name(friend).toUpperCase()}`);
  check(second.code === 0 && door() === "false:false:2" && second.said.includes(name(joe)) && second.said.includes(name(friend)) && /shut, for everybody/.test(second.said), "two accounts let in by username; it is still shut");
  const opened = await tool("open");
  check(opened.code === 0 && door() === "false:true:2" && /The live server's door: shut/.test(opened.said), "opened, and it says the live server's own door is still shut");
  q("UPDATE public.live_door SET open = true");
  check(/OPEN, between the accounts on the list and no others/.test((await tool("who", "")).said), "with both open, it says for whom");

  /* 4. */
  const word = (user: string, ago = 0, games = [RALLY]) => q(`UPDATE public.live_ranked_players SET games = '{${games.join()}}', seen_at = now() - interval '${ago} seconds' WHERE user_id = '${user}'`);
  const rooms = async (puzzles: PuzzleData[], users = [joe, friend]) => (await dealRankedLive(client, users, puzzles, Date.now())).map((p) => !!liveFieldOf(p));
  const three = [plain, { ...plain, type: "pinball" } as PuzzleData, { ...plain, seed: 9 } as PuzzleData];
  turn(true);
  word(joe);
  word(friend);
  check(same(await rooms(three), [true, false, true]), "both let in, both said so: the games with a live form are live, the rest as they were");
  const dealt = (await dealRankedLive(client, [joe, friend], three, Date.now()))[0]! as PuzzleData & { seed: number };
  check(dealt.type === plain.type && dealt.seed === 7 && liveFieldOf(dealt)?.rules === 1 && isPlayedToWin(dealt) && !isPlayedToWin(live), "a live game is the game that was drawn, on the seed it was drawn with, and stamped as played to a winner; a friendly room's isn't");
  const never = async (label: string, run: () => Promise<boolean[]>) => {
    const got = await run();
    check(got.every((x) => !x), `today's match: ${label}`);
    q("UPDATE public.live_door SET open = true, ranked = true");
    word(joe);
    word(friend);
  };
  await never("one player isn't on the list", () => rooms(three, [joe, stranger]));
  await never("one phone can't play live", () => (word(friend, 0, []), rooms(three)));
  await never("one phone has another game's live form only", () => (word(friend, 0, ["another@1"]), rooms(three)));
  await never("one phone last said so half a minute ago", () => (word(joe, 30), rooms(three)));
  await never("one phone never said", () => (q(`UPDATE public.live_ranked_players SET seen_at = NULL WHERE user_id = '${joe}'`), rooms(three)));
  await never("Ranked's own switch is shut", () => (q("UPDATE public.live_door SET ranked = false"), rooms(three)));
  await never("the live server's door is shut", () => (q("UPDATE public.live_door SET open = false"), rooms(three)));
  await never("more than two players", () => rooms(three, [joe, friend, other]));
  await never("the list can't be read", async () => {
    q("ALTER TABLE public.live_ranked_players RENAME TO hidden");
    const got = await rooms(three);
    q("ALTER TABLE public.hidden RENAME TO live_ranked_players");
    return got;
  });

  // Through the queue itself: what a phone is told, what it says, and the match that is found.
  const clear = () => q("DELETE FROM public.rate_limit_hits; DELETE FROM public.mm_queue");
  const says = (user: string) => q(`SELECT games::text || (seen_at > now() - interval '5 seconds') FROM public.live_ranked_players WHERE user_id = '${user}'`);
  q("UPDATE public.live_ranked_players SET games = '{}', seen_at = NULL");
  const told = await Promise.all([joe, stranger].map((u) => call(fns.ratedStatusFn, undefined, u)));
  check(told[0].live === true && !("live" in told[1]), "only an account on the list is told its phone may say what it plays");
  await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "arcade", live: [RALLY, RALLY, "made up", "another@1"] }, joe);
  await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "arcade", live: [RALLY] }, stranger);
  check(says(joe) === `{${RALLY}}true` && q("SELECT count(*) FROM public.live_ranked_players") === "2", "a search keeps the phone's word, the list's games only; a stranger's is kept nowhere");
  clear();
  /** `ring`: both phones know Accept and Decline, and this is what goes on between the offer and the last Accept. */
  const inQueue = async (a: string, b: string, live: string[] | undefined, ring?: () => Promise<unknown>): Promise<PuzzleData[]> => {
    clear();
    for (const u of [a, b]) {
      const joined = await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "arcade", ...(live ? { live } : {}), ...(ring ? { accepts: true } : {}) }, u);
      if (!joined.ok) throw new Error(joined.message);
    }
    if (ring) {
      const offer = await call(fns.ratedQueuePollFn, live ? { live } : undefined, a);
      if (offer.state !== "offer") throw new Error(`not offered: ${offer.state}`);
      await call(fns.ratedQueuePollFn, live ? { live } : undefined, b);
      await call(ratedOfferAnswerFn, { matchId: offer.match.matchId, accept: true }, a);
      await ring();
      await call(ratedOfferAnswerFn, { matchId: offer.match.matchId, accept: true }, b);
    }
    const found = await call(fns.ratedQueuePollFn, live ? { live } : undefined, a);
    if (found.state !== "found") throw new Error(`not found: ${found.state}`);
    const out = JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${found.match.roomId}'`)) as PuzzleData[];
    for (const u of [a, b]) await call(fns.ratedLeaveFn, { matchId: found.match.matchId }, u).catch(() => {});
    q(`UPDATE public.mm_matches SET status = 'abandoned', ended = 'abort' WHERE id = '${found.match.matchId}' AND status = 'playing'`);
    return out;
  };
  // The games a match has are its own draw: until one has Rally in it.
  const withRally = async (a: string, b: string, live: string[] | undefined, ring?: () => Promise<unknown>) => {
    for (let i = 0; i < 80; i++) {
      const puzzles = await inQueue(a, b, live, ring);
      if (puzzles.some((p) => p.type === "rally")) return puzzles;
    }
    throw new Error("no match had Rally in eighty");
  };
  const lives = (puzzles: PuzzleData[]) => puzzles.every((p) => !!liveFieldOf(p) === (p.type === "rally"));
  check(lives(await withRally(joe, friend, [RALLY])), "found through the queue: Rally is live and every other game is today's");
  check((await withRally(joe, stranger, [RALLY])).every((p) => !liveFieldOf(p)), "the same search against a stranger: today's match");

  // Accept and Decline (docs/rated/accept.md): the match is made, and dealt, by the last Accept.
  const aged = async () => void q("UPDATE public.live_ranked_players SET seen_at = seen_at - interval '30 seconds'");
  const saying = async () => {
    await aged();
    for (const u of [joe, friend]) await call(fns.ratedQueuePollFn, { live: [RALLY] }, u);
  };
  check(lives(await withRally(joe, friend, [RALLY], async () => {})), "both accept: Rally is live and every other game is today's");
  check(lives(await withRally(joe, friend, [RALLY], saying)), "a phone goes on saying what it can play while the ring runs, so a slow Accept is live all the same");
  check((await withRally(joe, friend, [RALLY], aged)).every((p) => !liveFieldOf(p)), "both phones went quiet before the last Accept: today's match");
  check((await withRally(joe, stranger, [RALLY], async () => {})).every((p) => !liveFieldOf(p)), "accepted against a stranger: today's match");

  /* 5. */
  turn(false);
  q("UPDATE public.live_ranked_players SET games = '{}', seen_at = NULL");
  check(!("live" in (await call(fns.ratedStatusFn, undefined, joe))), "switched off: nobody is told anything");
  check((await withRally(joe, friend, [RALLY])).every((p) => !liveFieldOf(p)) && q("SELECT count(*) FROM public.live_ranked_players WHERE seen_at IS NOT NULL") === "0", "switched off: today's match even with the doors open, and what an old phone says is not kept");
  check((await dealRankedLive(client, [joe, friend], three, Date.now())) === three, "switched off: a match's games aren't touched");

  /* 2, the way out. */
  const [out, stopped] = [await tool(`out ${name(friend)}`), await tool("stop")];
  check(out.code === 0 && stopped.code === 0 && door() === "true:false:1" && /shut, for everybody/.test(stopped.said), "stop shuts it and out takes an account off, and friendly rooms' own door is as it was");
  q(`DELETE FROM auth.users WHERE id = '${joe}'`);
  check(door() === "true:false:0", "a deleted account leaves the list");
}
