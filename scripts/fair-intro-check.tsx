/**
 * fair-intro-check (27 Dec 2026; docs/rated/fair-play.md, finding 5): the phone's side of a match whose board is readable
 * only from the 3-2-1.
 *  1. The room hook (useDuel) over a local PostgreSQL with every migration, no realtime at all: in the intro it has the
 *     round's brief and no board; the board is in hand well inside the count; a room without the rule has its board at once.
 *  2. The intro drawn from a brief is, for every live game, the intro drawn from its puzzle (but for the picture of the board
 *     behind the count, which waits for the board).
 */
import { Window } from "happy-dom";
import { installServerFnPlugin, postgresBin, SERVICE_KEY, ANON_KEY, callServerFn as call, startLocalDb, startRestServer, userToken } from "./server-fn-harness";
import { phoneToken, ratedPhones } from "./rated-phones";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

const NAME = "fair-intro-check";
let passes = 0;
const failures: string[] = [];
const say = console.log;
const check = (ok: boolean, label: string): boolean => {
  if (ok) passes++;
  else failures.push(label), say(`  FAIL ${label}`);
  return ok;
};
if (!postgresBin()) {
  say("  NOTE no PostgreSQL binaries found: nothing was played (CI plays it)");
  process.exit(process.env["CI"] ? 1 : 0);
}
for (const k of ["log", "warn", "error"] as const) console[k] = () => {};
const db = startLocalDb(`${NAME}-`);
const rest = await startRestServer(db.socketDir);
let code = 1;
try {
  process.env["SUPABASE_URL"] = process.env["VITE_SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  await installServerFnPlugin({ phoneToken });
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const phones = await ratedPhones(NAME, q, check);

  /* ---------------------------------------------------------------- 2. every game's intro */
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { RoundIntro } = await import("../src/components/duel/RoundIntro");
  const { isLiveType } = await import("../src/lib/duel/catalogue");
  const { GAME_DISPLAY_NAMES } = await import("../src/lib/duel/gameNames");
  const { buildRoomPuzzles } = await import("../src/lib/duel/generate.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { stampFairRev } = await import("../src/lib/duel/fairRule");
  const types = (Object.keys(GAME_DISPLAY_NAMES) as PuzzleType[]).filter(isLiveType);
  const pubs = types.map((t) => splitPuzzle(stampFairRev(buildRoomPuzzles({ seed: 7, roundOrder: [t], recent: [], recentBankKeys: new Set() }).puzzles[0]!)).pub);
  const briefs = JSON.parse(q(`SELECT jsonb_agg(public.round_brief(e) ORDER BY i) FROM jsonb_array_elements($j$${JSON.stringify(pubs)}$j$::jsonb) WITH ORDINALITY x(e, i)`)) as PuzzleData[];
  const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
  const query = new QueryClient();
  const drawn = (type: PuzzleType, puzzle: PuzzleData, dealt: boolean) => {
    try {
      return renderToStaticMarkup(<QueryClientProvider client={query}><RoundIntro round={2} type={type} startedAt={1_000} now={6_000} activeCount={2} onReady={() => {}} puzzle={puzzle} dealt={dealt} /></QueryClientProvider>);
    } catch (err) {
      return `threw ${type} ${dealt}: ${String(err).slice(0, 160)}`;
    }
  };
  const wrong = types.filter((t, i) => {
    const [a, b] = [drawn(t, pubs[i]!, false), drawn(t, briefs[i]!, false)];
    return a !== b || a.startsWith("threw") || a.length < 500;
  });
  check(types.length > 90 && wrong.length === 0, `all ${types.length} games' intros are the same drawn from a brief (${wrong.join()}; ${wrong[0] ? drawn(wrong[0], briefs[types.indexOf(wrong[0])]!, false).slice(0, 200) : ""})`);

  /* ---------------------------------------------------------------- 1. the room hook */
  const win = new Window({ url: "http://localhost/", width: 390, height: 844 });
  const g = globalThis as Record<string, unknown>;
  for (const key of ["window", "document", "navigator", "localStorage", "HTMLElement", "Node", "Element", "Event", "CustomEvent", "MutationObserver"])
    Object.defineProperty(g, key, { value: key === "window" ? win : (win as unknown as Record<string, unknown>)[key], configurable: true, writable: true });
  g["IS_REACT_ACT_ENVIRONMENT"] = false;
  const { createRoot } = await import("react-dom/client");
  const { useDuel } = await import("../src/lib/duel/useDuel");
  let seen: ReturnType<typeof useDuel> | null = null;
  const Probe = ({ room }: { room: string }) => ((seen = useDuel(room)), null);
  const until = async (ok: () => boolean, ms: number) => {
    const from = Date.now();
    while (!ok() && Date.now() - from < ms) await Bun.sleep(20);
    return ok() ? Date.now() - from : null;
  };
  const board = () => (seen?.duel?.puzzles_public as PuzzleData[] | undefined)?.[0];
  const join = async (old: boolean) => {
    const [a, b] = [phones.player(), phones.player()];
    const m = await phones.pair(a, b);
    phones.setGames(m.room, ["spotdiff", "maze", "tower"], old);
    const p = await phones.until(m.room, [a, b], (x) => x.phase === "intro" && x.round === 1);
    if (p.phase !== "intro") throw new Error(`no intro (${JSON.stringify(p)})`);
    q(`UPDATE public.duels SET phase_started_at = now() WHERE id = '${m.room}'`);
    const root = createRoot((win.document as unknown as Document).createElement("div"));
    seen = null;
    root.render(React.createElement(Probe, { room: q(`SELECT room_code FROM public.duels WHERE id = '${m.room}'`) }));
    return { ...m, a, b, root };
  };
  await phones.on(phones.player(), async () => {});
  const older = await join(true);
  await phones.on(older.a, async () => {
    check((await until(() => !!board(), 8_000)) !== null && seen!.brief === null, "a match dealt before the rule has its board from the intro, and no brief");
    older.root.unmount();
  });
  const match = await join(false);
  await phones.on(match.a, async () => {
    const at = await until(() => !!seen?.brief, 8_000);
    check(at !== null && seen!.brief!.type === "spotdiff" && !board(), `the intro has its brief and no board (${seen?.brief?.type}, ${board()?.type})`);
    await Bun.sleep(1_500);
    check(!board(), "and still none while it waits for Ready");
    for (const who of [match.a, match.b]) await call(phones.duel.readyUpFn, { roomId: match.room, roundNumber: 1 }, userToken(who));
    // A phone learns the count began from the room's row (realtime, or this read when it is lost).
    await seen!.refresh();
    const took = await until(() => !!board(), 3_000);
    check(took !== null && took < 2_000, `the board is in hand inside the 3-2-1 (${took} ms after the room said so)`);
    match.root.unmount();
  });
  // Nobody ready, and no word from the server: the phone asks by itself when the count is due.
  const quiet = await join(false);
  await phones.on(quiet.a, async () => {
    q(`UPDATE public.duels SET phase_started_at = now() - interval '26 seconds' WHERE id = '${quiet.room}'`);
    await until(() => !!seen?.duel, 8_000);
    await seen!.refresh();
    const early = !!board();
    const took = await until(() => !!board(), 7_000);
    check(!early && took !== null, `with nobody ready the phone fetches its board when the count begins (${took} ms on)`);
    quiet.root.unmount();
  });
  code = failures.length ? 1 : 0;
} catch (err) {
  check(false, `threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 5).join(" | ") : String(err)}`);
} finally {
  await rest.stop();
  db.stop();
}
say(`${NAME}: ${passes} passed, ${failures.length} failed`);
say(code || failures.length ? "FAIL" : "PASS: a match's intro runs on its brief and its board lands in the 3-2-1.");
process.exit(failures.length ? 1 : code);
