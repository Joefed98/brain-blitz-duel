/**
 * share-check (21 Oct 2026, presentation and beta recording only): sharing a room's result from its
 * final screen (src/lib/share/, src/components/share/, supabase/migrations/20261021120000).
 *
 *  1. Text and link: "I came 2nd in a 6-round {APP_NAME} room – 612 pts. Play: <link>"; the link is
 *     always the room's own (/duel/CODE?ref=share), and where it leads is decided when it's opened:
 *     the lobby's join while a newcomer can join (lobby, not disbanded, a seat free), else a
 *     redirect to the home (/?ref=share&room=CODE) and its welcome card, never "This game has
 *     finished". In Chromium the same link opened while the room is finished (or full) reaches the
 *     home and the card; opened after Play again, the lobby's join and no card. No place
 *     ("I played …") after leaving.
 *  2. No answer content: a room whose answers, extras and puzzles carry a marker shares nothing of
 *     it — not in the share data, and not in any text the card draws (the real card drawn on
 *     @napi-rs/canvas, every fillText captured), which carries the app name, place, total, the top
 *     three, the round games and the room code.
 *  3. shareResult(): the share sheet gets the title and the text with the link (never also `url`),
 *     the PNG attached only where files can be shared; a cancel is "cancelled" (nothing copied); no
 *     share sheet, or one that refuses, copies the text and link ("copied").
 *  4. The ref recorded: an arrival from ?ref=share is sent once per device (room or home landing),
 *     its first finished room once; a plain visit sends nothing; the server's row keeps only
 *     well-formed values (shareEventRow) and a failed write never throws; the migration creates
 *     share_events with RLS on and no client grants, and isn't needed for the app to work.
 *  5. Wiring: the podium and the two-player result pass the room's Share button, the root route
 *     counts arrivals, and the share code takes the app's name only from APP_NAME.
 *  6. In headless Chromium (the real room route, scripts/safe-area-harness.tsx), podium (10 players)
 *     and final results (2 players) at 414×896 as an iPhone 11 home-screen app: Share is beside Play
 *     again, the skin's teal button, uppercase, one line, ≥ 44 px; with no share sheet a tap copies
 *     the exact text and link and shows "Copied"; with a share sheet a tap shares the text and a
 *     1080×1350 PNG; every tap is recorded with the room and place.
 *
 *   bun scripts/share-check.ts [--shots=<dir>]   (saves the podium screenshots and the card)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas } from "@napi-rs/canvas";

import { APP_NAME, APP_URL } from "../src/lib/brand";
// Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 6: the share cards replace resultCard.ts).
import { CARD_H, CARD_W, drawShareCard } from "../src/lib/share/cards";
import { roomShareData, roomShareLine, roomShareLink } from "../src/lib/share/roomShare";
import { shareResult, shareText } from "../src/lib/share/shareResult";
import {
  noteLinkArrival,
  noteShareArrival,
  noteShareFinish,
  noteShareWelcome,
  resetShareArrivalMemory,
  noteShareLobbyArrival,
  shareHomeSearch,
  shareLinkJoinable,
  shareWelcomeDue,
} from "../src/lib/share/shareRef";
import { nextPublicLabel } from "../src/lib/share/welcome";
import type { ShareEventInput } from "../src/lib/duel/share.functions";
import { recordShareEvent, shareEventRow } from "../src/lib/duel/betaRecord.server";
import type { DuelPlayerRow, DuelRow, RoundResultRow } from "../src/lib/duel/types";

const args = process.argv.slice(2);
const SHOTS = args.find((a) => a.startsWith("--shots="))?.slice(8);
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

/* ------------------------------------------------------------ a finished room */

const SECRET = "ZZSECRETANSWERZZ";
const DUEL_ID = "6f1c2a4e-0b7d-4c3e-9a51-2d8e7f0a1b23";
const ORDER = ["sudoku", "matchup", "tilegrid", "flood", "reaction", "hover"] as const;
function room(
  opts: {
    hostLeft?: boolean;
    disbanded?: boolean;
    meLeft?: boolean;
    status?: string;
    maxPlayers?: number;
  } = {},
) {
  const names = ["Ali", "Jo", "Sam", "Priya", "Kai", "Morgan"];
  const players = names.map(
    (name, i) =>
      ({
        id: `p${i + 1}`,
        duel_id: DUEL_ID,
        player_slot: i + 1,
        display_name: name,
        user_id: `u${i + 1}`,
        status: (i === 0 && opts.hostLeft) || (i === 1 && opts.meLeft) ? "left" : "active",
        ready_round: 6,
        intro_ready_round: 6,
        muted_by_host: false,
        last_reaction_at: null,
        last_seen_at: "2026-10-21T12:00:00Z",
        joined_at: "2026-10-21T11:50:00Z",
      }) as unknown as DuelPlayerRow,
  );
  // Totals over six rounds: Ali 700, Jo 612, Sam 540, Priya 420, Kai 300, Morgan 180.
  const totals = [700, 612, 540, 420, 300, 180];
  const results: RoundResultRow[] = players.flatMap((p, i) =>
    ORDER.map(
      (_, r) =>
        ({
          id: `r${i}-${r}`,
          duel_id: DUEL_ID,
          player_slot: p.player_slot,
          round_number: r + 1,
          score: r === 0 ? totals[i]! - 5 * Math.floor(totals[i]! / 6) : Math.floor(totals[i]! / 6),
          is_correct: true,
          ms_remaining: 1000,
          submitted_at: "2026-10-21T12:00:00Z",
          answer: `${SECRET}-answer`,
          reaction_avg_ms: null,
          correct_count: null,
          errors: null,
          extra: { secret: SECRET, moves: [SECRET] },
        }) as unknown as RoundResultRow,
    ),
  );
  const duel = {
    id: DUEL_ID,
    room_code: "ABCD",
    status: opts.status ?? "finished",
    phase: "result",
    host_user_id: "u1",
    max_players: opts.maxPlayers ?? 10,
    disbanded_at: opts.disbanded ? "2026-10-21T12:01:00Z" : null,
    round_count: 6,
    round_order: [...ORDER],
    puzzles_public: ORDER.map((type) => ({ type, board: SECRET, solution: SECRET })),
    tournament_history: [],
    current_round: 6,
  } as unknown as DuelRow;
  return { duel, players, results, me: players[1]! };
}

/* ------------------------------------------------------------ 1. text and link */

// Every link the app hands out is built on APP_URL (src/config/appUrl.ts), never the page's own origin.
const ORIGIN = APP_URL;
check(APP_URL === "https://joulz.uk", `APP_URL is https://joulz.uk (${APP_URL})`);
const ROOM_LINK = `${ORIGIN}/duel/ABCD?ref=share`;
// The link is always the room's: where it leads is decided when it's opened (below, and in Chromium).
const finished = roomShareData({ ...room(), origin: ORIGIN });
check(
  finished.place === 2 && finished.total === 612 && finished.rounds === 6 && finished.players === 6,
  `place/total/rounds/players ${finished.place}/${finished.total}/${finished.rounds}/${finished.players}`,
);
const expected = `I came 2nd in a 6-round ${APP_NAME} room – 612 pts. Play: ${ROOM_LINK}`;
check(
  shareText(finished.lines, finished.link) === expected,
  `finished room: "${shareText(finished.lines, finished.link)}"`,
);
const hostLeft = roomShareData({ ...room({ hostLeft: true }), origin: ORIGIN });
check(
  shareText(hostLeft.lines, hostLeft.link) ===
    `I came 1st in a 6-round ${APP_NAME} room – 612 pts. Play: ${ROOM_LINK}`,
  `host left (Jo now first): "${shareText(hostLeft.lines, hostLeft.link)}"`,
);
for (const opts of [{ disbanded: true }, { status: "in_progress" }, { status: "waiting" }])
  check(
    roomShareData({ ...room(opts), origin: ORIGIN }).link === ROOM_LINK,
    `the link depends on the room's state when shared (${JSON.stringify(opts)})`,
  );
const lobby = roomShareData({ ...room({ status: "waiting" }), origin: ORIGIN });
// When it's opened: the lobby with a seat free → the lobby; anything else → the home and its card.
const preview = (state: string, playerCount = 3, maxPlayers = 10) =>
  ({ found: true, roomCode: "ABCD", state, playerCount, maxPlayers }) as const;
check(shareLinkJoinable(preview("lobby")), "an open lobby's link doesn't lead to the lobby");
check(
  !shareLinkJoinable(preview("finished")),
  'a finished room\'s link leads to the room ("This game has finished")',
);
check(!shareLinkJoinable(preview("playing")), "a started game's link leads to the room");
check(!shareLinkJoinable(preview("disbanded")), "a disbanded room's link leads to the room");
check(!shareLinkJoinable(preview("lobby", 10, 10)), "a full lobby's link leads to the room");
check(!shareLinkJoinable({ found: false }), "a missing room's link leads to the room");
check(
  JSON.stringify(shareHomeSearch("abcd")) === JSON.stringify({ ref: "share", room: "ABCD" }),
  `redirect query ${JSON.stringify(shareHomeSearch("abcd"))}`,
);
check(
  roomShareLink(`${ORIGIN}/`, "WXYZ") === `${ORIGIN}/duel/WXYZ?ref=share`,
  "a trailing slash on the origin doubles the slash",
);
check(
  roomShareLine(null, 7, 90) === `I played a 7-round ${APP_NAME} room – 90 pts.`,
  `no place: "${roomShareLine(null, 7, 90)}"`,
);
check(roomShareLine(11, 6, 1) === `I came 11th in a 6-round ${APP_NAME} room – 1 pts.`, "11th");
const meLeft = roomShareData({ ...room({ meLeft: true }), origin: ORIGIN });
check(
  meLeft.place === null && meLeft.lines[0]!.startsWith("I played"),
  `left before the end: "${meLeft.lines[0]}"`,
);
check(
  finished.top.map((t) => `${t.place}:${t.name}:${t.total}`).join(",") ===
    "1:Ali:700,2:Jo:612,3:Sam:540",
  `top three ${JSON.stringify(finished.top)}`,
);
check(finished.games.join(",") === ORDER.join(","), "card games are not the round order");

/* ------------------------------------------------------------ 2. no answer content */

check(
  ![finished, lobby].some((d) => JSON.stringify(d).includes(SECRET)),
  "the share data carries answer or puzzle content",
);
const drawn: string[] = [];
const canvas = createCanvas(CARD_W, CARD_H);
const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
const realFill = ctx.fillText.bind(ctx);
ctx.fillText = ((text: string, x: number, y: number) => {
  drawn.push(String(text));
  realFill(text, x, y);
}) as typeof ctx.fillText;
let drawError = "";
try {
  drawShareCard(ctx, finished.card);
} catch (error) {
  drawError = String(error);
}
check(!drawError, `the card fails to draw: ${drawError}`);
const all = drawn.join(" | ");
check(!all.includes(SECRET), "the card draws answer or puzzle content");
check(
  all.includes(APP_NAME.toUpperCase()),
  `the card lacks the app name: ${all}`,
);
// Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 6: the room card's bragging line, place and total, and its foot).
check(drawn.includes("Beat Sam by 72"), `the card lacks the bragging line (who the sharer beat next): ${all}`);
check(drawn.includes("2nd of 6 · 612"), `the card lacks the place and total: ${all}`);
check(
  ["Ali", "Jo", "Sam"].every((n) => drawn.includes(n)) && !drawn.includes("Priya"),
  `the card's top three: ${all}`,
);
// Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 6: the room line and the foot's challenge and link).
check(drawn.includes("Room ABCD · 6 rounds") && drawn.includes("Can you beat 612? joulz.uk/duel/ABCD"), `the card lacks the room code or its link: ${all}`);
const png = canvas.toBuffer("image/png");
check(png.length > 10_000, "the card is blank");
if (SHOTS) {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(join(SHOTS, "card-node-canvas.png"), png);
}

/* ------------------------------------------------------------ 3. shareResult */

const file = new File([new Uint8Array([1, 2, 3])], "card.png", { type: "image/png" });
{
  const shared: ShareData[] = [];
  const outcome = await shareResult(
    { title: "T", lines: ["Line one"], link: "https://x.test/?ref=share", image: file },
    {
      share: async (d: ShareData) => void shared.push(d),
      canShare: () => true,
      clipboard: undefined as never,
    },
  );
  check(outcome === "shared", `share sheet outcome ${outcome}`);
  check(
    shared[0]?.text === "Line one Play: https://x.test/?ref=share" && shared[0]?.title === "T",
    `share sheet text ${JSON.stringify(shared[0])}`,
  );
  check(
    !("url" in (shared[0] ?? {})),
    "the link is also sent as url (some targets would show it twice)",
  );
  check(shared[0]?.files?.[0] === file, "the image is not attached where files can be shared");
}
{
  const shared: ShareData[] = [];
  await shareResult(
    { title: "T", lines: ["L"], link: "https://x.test", image: file },
    {
      share: async (d: ShareData) => void shared.push(d),
      canShare: () => false,
      clipboard: undefined as never,
    },
  );
  check(
    shared.length === 1 && !shared[0]!.files,
    "the image is attached where files can't be shared",
  );
}
{
  let copied = "";
  const outcome = await shareResult(
    { title: "T", lines: ["L"], link: "https://x.test" },
    {
      share: async () => Promise.reject(Object.assign(new Error("x"), { name: "AbortError" })),
      clipboard: { writeText: async (t: string) => void (copied = t) } as never,
    },
  );
  check(outcome === "cancelled" && copied === "", `cancel: ${outcome}, copied "${copied}"`);
}
for (const nav of ["none", "refused"] as const) {
  let copied = "";
  const outcome = await shareResult(
    { title: "T", lines: ["I came 2nd."], link: "https://x.test/duel/ABCD?ref=share" },
    {
      ...(nav === "refused"
        ? {
            share: async () =>
              Promise.reject(Object.assign(new Error("x"), { name: "NotAllowedError" })),
          }
        : {}),
      clipboard: { writeText: async (t: string) => void (copied = t) } as never,
    },
  );
  check(
    outcome === "copied" && copied === "I came 2nd. Play: https://x.test/duel/ABCD?ref=share",
    `clipboard fallback (${nav}): ${outcome}, "${copied}"`,
  );
}

/* ------------------------------------------------------------ 4. the ref recorded */

{
  const sent: ShareEventInput[] = [];
  const record = (e: ShareEventInput) => void sent.push(e);
  resetShareArrivalMemory();
  check(
    !noteShareArrival({ search: "", pathname: "/" }, record) && sent.length === 0,
    "a plain visit was recorded",
  );
  check(
    !noteShareFinish(finished, record) && sent.length === 0,
    "a finish without a shared-link arrival was recorded",
  );
  check(
    !noteShareArrival({ search: "?ref=share", pathname: "/duel/abcd" }, record) &&
      sent.length === 0,
    "a room link's arrival was counted before the room decided where it leads",
  );
  check(
    noteShareLobbyArrival("abcd", record),
    "an arrival from a shared room link opened in its lobby was not recorded",
  );
  check(
    sent[0]?.event === "arrival" && sent[0].landing === "room" && sent[0].roomCode === "ABCD",
    `arrival ${JSON.stringify(sent[0])}`,
  );
  check(
    !noteShareArrival({ search: "?ref=share", pathname: "/" }, record) && sent.length === 1,
    "a second arrival on the same device was recorded",
  );
  check(
    noteShareFinish(finished, record) &&
      sent[1]?.event === "arrival_finished" &&
      sent[1].duelId === DUEL_ID &&
      sent[1].place === 2,
    `finish ${JSON.stringify(sent[1])}`,
  );
  check(!noteShareFinish(finished, record) && sent.length === 2, "a second finish was recorded");
  resetShareArrivalMemory();
  // Memory only here (no window): forgetting it is a fresh device.
  const home: ShareEventInput[] = [];
  noteShareArrival({ search: "?ref=share&room=abcd", pathname: "/" }, (e) => void home.push(e));
  check(
    home[0]?.landing === "home" && home[0].roomCode === "ABCD",
    `redirected home arrival ${JSON.stringify(home[0])}`,
  );
  resetShareArrivalMemory();
  const bare: ShareEventInput[] = [];
  noteShareArrival({ search: "?ref=share&room=x'", pathname: "/" }, (e) => void bare.push(e));
  check(bare[0]?.roomCode === null, `a malformed room code kept: ${JSON.stringify(bare[0])}`);
  check(sent[0]?.source === "room" && home[0]?.source === "room", "a room link's arrival doesn't say its source is a room");

  // A daily's or challenge's link (22 Oct 2026): an arrival with its source, once per device, no welcome card.
  resetShareArrivalMemory();
  const links: ShareEventInput[] = [];
  check(noteLinkArrival({ source: "challenge", challengeCode: "K7QM2X" }, (e) => void links.push(e)), "a challenge link's arrival was not recorded");
  check(
    links[0]?.event === "arrival" && links[0].source === "challenge" && links[0].challengeCode === "K7QM2X",
    `challenge arrival ${JSON.stringify(links[0])}`,
  );
  check(!noteLinkArrival({ source: "daily", dailyKind: "puzzle" }, (e) => void links.push(e)) && links.length === 1, "a second arrival (a daily link after a challenge link) was recorded");
  check(!noteShareArrival({ search: "?ref=share", pathname: "/" }, (e) => void links.push(e)) && links.length === 1, "a room link after a challenge link made a second arrival");
  check(!shareWelcomeDue({ search: "", pathname: "/" }, (e) => void links.push(e)), "a challenge arrival was shown the home's welcome card");
  resetShareArrivalMemory();
  const dailyLinks: ShareEventInput[] = [];
  noteLinkArrival({ source: "daily", dailyKind: "arcade" }, (e) => void dailyLinks.push(e));
  check(dailyLinks[0]?.source === "daily" && dailyLinks[0].dailyKind === "arcade", `daily arrival ${JSON.stringify(dailyLinks[0])}`);
  resetShareArrivalMemory();
}

/* ------------------------------------------------------------ 4c. every Share tap with its source */
{
  const room = readFileSync("src/components/share/ShareResultButton.tsx", "utf8");
  const challenge = readFileSync("src/components/challenge/ChallengeShare.tsx", "utf8");
  const daily = readFileSync("src/components/daily/DailyShareButton.tsx", "utf8");
  check(/event: "share_tap",\s*source: "room"/.test(room), "a room's Share tap doesn't record source room");
  check(/event: "share_tap",\s*source: "challenge",\s*challengeCode: code/.test(challenge), "a challenge's Share tap doesn't record source challenge and its code");
  check(/event: "share_tap", source: "daily", dailyKind: kind/.test(daily), "a daily's Share tap doesn't record source daily and which daily");
  check(/origin: APP_URL,/.test(room), "a room's share link isn't built on APP_URL");
  check(/challengeLink\(APP_URL, code\)/.test(challenge), "a challenge's share link isn't built on APP_URL");
  check(/dailyShareLink\(APP_URL, kind\)/.test(daily), "a daily's share link isn't built on APP_URL");
  check(/roomInvite\(roomCode, APP_URL\)/.test(readFileSync("src/routes/duel.$code.tsx", "utf8")), "the lobby's invite link isn't built on APP_URL");
  check(/calendarFile\(game, APP_URL\)/.test(readFileSync("src/lib/publicSchedule.ts", "utf8")), "the calendar file's link isn't built on APP_URL");
  for (const [file, text] of [["room", room], ["challenge", challenge], ["daily", daily]] as const)
    check(!/location\.origin/.test(text), `the ${file} share reads the page's origin`);
  check(/noteLinkArrival\(\{ source: "daily"/.test(readFileSync("src/routes/daily.tsx", "utf8")) && /noteLinkArrival\(\{ source: "challenge"/.test(readFileSync("src/routes/challenge.tsx", "utf8")), "the daily and challenge pages don't record their links' arrivals");
}
{
  const tap = shareEventRow("user-1", {
    event: "share_tap",
    duelId: DUEL_ID,
    gameIndex: 0,
    roomCode: "ABCD",
    place: 2,
    players: 6,
    rounds: 6,
    method: "copy",
  });
  check(
    JSON.stringify(tap) ===
      JSON.stringify({
        user_id: "user-1",
        event: "share_tap",
        source: "room",
        duel_id: DUEL_ID,
        game_index: 0,
        room_code: "ABCD",
        place: 2,
        players: 6,
        rounds: 6,
        method: "copy",
        landing: null,
        welcome: null,
        challenge_code: null,
        daily_kind: null,
      }),
    `tap row ${JSON.stringify(tap)}`,
  );
  const bad = shareEventRow("user-1", {
    event: "share_tap",
    duelId: "not-a-uuid",
    place: 99,
    players: 0,
    roomCode: "abcd'; drop",
    method: "sms",
  });
  check(
    !!bad &&
      bad.duel_id === null &&
      bad.place === null &&
      bad.players === null &&
      bad.room_code === null &&
      bad.method === null,
    `malformed values kept: ${JSON.stringify(bad)}`,
  );
  check(shareEventRow("user-1", { event: "answer" }) === null, "an unknown event made a row");
  const arrival = shareEventRow("user-1", {
    event: "arrival",
    landing: "room",
    roomCode: "ABCD",
    place: 1,
    duelId: DUEL_ID,
  });
  check(
    arrival?.landing === "room" && arrival.place === null && arrival.duel_id === null,
    `arrival row ${JSON.stringify(arrival)}`,
  );
  // Sources (22 Oct 2026): daily and challenge taps and arrivals; anything else is a room's.
  const daily = shareEventRow("user-1", { event: "share_tap", source: "daily", dailyKind: "arcade", method: "native", duelId: DUEL_ID, roomCode: "ABCD", place: 2 });
  check(
    daily?.source === "daily" && daily.daily_kind === "arcade" && daily.method === "native" && daily.duel_id === null && daily.room_code === null && daily.place === null && daily.challenge_code === null,
    `daily tap row ${JSON.stringify(daily)}`,
  );
  const challenge = shareEventRow("user-1", { event: "share_tap", source: "challenge", challengeCode: "K7QM2X", place: 14, players: 20, rounds: 10, method: "copy", dailyKind: "puzzle" });
  check(
    challenge?.source === "challenge" && challenge.challenge_code === "K7QM2X" && challenge.place === 14 && challenge.players === 20 && challenge.rounds === 10 && challenge.daily_kind === null && challenge.duel_id === null,
    `challenge tap row ${JSON.stringify(challenge)}`,
  );
  const badCode = shareEventRow("user-1", { event: "share_tap", source: "challenge", challengeCode: "I0O1L'", players: 21 });
  check(badCode?.challenge_code === null && badCode.players === null, `a malformed challenge code or count kept: ${JSON.stringify(badCode)}`);
  check(shareEventRow("user-1", { event: "share_tap", source: "sms", players: 17 })?.source === "room" && shareEventRow("user-1", { event: "share_tap", source: "sms", players: 17 })?.players === null, "an unknown source is not stored as a room's (with a room's limits)");
  check(shareEventRow("user-1", { event: "share_tap", players: 6 })?.source === "room", "a tap without a source (a phone from before this change) is not a room's");
  const linkArrival = shareEventRow("user-1", { event: "arrival", source: "challenge", challengeCode: "K7QM2X", landing: "home", roomCode: "ABCD" });
  check(
    linkArrival?.source === "challenge" && linkArrival.challenge_code === "K7QM2X" && linkArrival.landing === null && linkArrival.room_code === null,
    `challenge arrival row ${JSON.stringify(linkArrival)}`,
  );
  check(shareEventRow("user-1", { event: "arrival_finished", source: "daily", duelId: DUEL_ID, place: 2 })?.source === "room", "a finished room is always the room loop's");
  const inserted: { table: string; row: unknown }[] = [];
  await recordShareEvent(
    {
      from: (table: string) => ({
        insert: async (row: unknown) => (inserted.push({ table, row }), { error: null }),
      }),
    },
    tap!,
  );
  check(
    inserted[0]?.table === "share_events" && inserted[0].row === tap,
    "the row is not written to share_events",
  );
  const warn = console.warn;
  console.warn = () => undefined;
  let threw = false;
  try {
    await recordShareEvent(
      {
        from: () => ({
          insert: async () => ({
            error: { code: "42P01", message: 'relation "share_events" does not exist' },
          }),
        }),
      },
      tap!,
    );
    await recordShareEvent(
      {
        from: () => {
          throw new Error("down");
        },
      },
      tap!,
    );
  } catch {
    threw = true;
  }
  console.warn = warn;
  check(!threw, "a failed write (migration not applied) throws");
}
{
  const sql = readFileSync("supabase/migrations/20261021120000_beta_share_events.sql", "utf8");
  check(
    /CREATE TABLE IF NOT EXISTS public\.share_events/.test(sql),
    "the migration doesn't create share_events",
  );
  check(
    /ENABLE ROW LEVEL SECURITY/.test(sql) &&
      /REVOKE ALL ON public\.share_events FROM PUBLIC, anon, authenticated/.test(sql) &&
      !/CREATE POLICY/i.test(sql),
    "share_events is readable or writable by clients",
  );
  for (const column of [
    "user_id",
    "event",
    "duel_id",
    "game_index",
    "room_code",
    "place",
    "players",
    "rounds",
    "method",
    "landing",
    "welcome",
  ])
    check(new RegExp(`\\n  ${column} `).test(sql), `the migration lacks the ${column} column`);
  check(
    /share_events_welcome_once[\s\S]*\(user_id, welcome\) WHERE event = 'arrival_welcome'/.test(
      sql,
    ) && /'arrival_welcome'\)\)/.test(sql),
    "arrival_welcome is not in the migration as one row per device and value",
  );
  check(
    /share_events_arrival_once[\s\S]*WHERE event = 'arrival'/.test(sql),
    "an arrival is not one row per device",
  );
  const later = readFileSync("supabase/migrations/20261022120000_friend_challenges.sql", "utf8");
  check(
    /ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'room'/.test(later) &&
      /CHECK \(source IN \('room', 'daily', 'challenge'\)\)/.test(later) &&
      /ADD COLUMN IF NOT EXISTS challenge_code text/.test(later) &&
      /ADD COLUMN IF NOT EXISTS daily_kind text/.test(later) &&
      /players BETWEEN 1 AND 20/.test(later),
    "the friend-challenge migration doesn't add share_events.source (room by default), challenge_code, daily_kind and 20-player counts",
  );
  // The generated types (src/integrations/supabase/types.ts) are Lovable's, regenerated only after it
  // applies a migration (21 Oct 2026: share_events and the async tables). Either state is fine: no
  // share_events yet, or share_events as Lovable generated it from the applied migrations: the
  // 20261021120000 columns, and the 20261022120000 ones (source, challenge_code, daily_kind) only once
  // that migration is applied too. Never hand-edited: no column that no migration creates.
  const types = readFileSync("src/integrations/supabase/types.ts", "utf8");
  const block = /\n      share_events: \{\n        Row: \{\n([\s\S]*?)\n        \}/.exec(types);
  const BASE = ["created_at", "duel_id", "event", "game_index", "id", "landing", "method", "place", "players", "room_code", "rounds", "user_id", "welcome"];
  const LATER = ["challenge_code", "daily_kind", "source"];
  if (!types.includes("share_events")) check(true, "");
  else {
    const columns = block ? [...block[1]!.matchAll(/^\s+(\w+)\??:/gm)].map((m) => m[1]!).sort() : [];
    const later = LATER.filter((c) => columns.includes(c));
    check(
      !!block &&
        BASE.every((c) => columns.includes(c)) &&
        columns.every((c) => BASE.includes(c) || LATER.includes(c)) &&
        (later.length === 0 || later.length === LATER.length),
      `generated types name share_events with columns no applied migration makes, or only part of the 22 Oct ones (${columns.join(", ")})`,
    );
  }
  // The typed data layer (architecture audit B2, approved retarget): share_events, the async tables and the
  // challenge tables are read and written only through src/lib/data/*.server.ts, typed on the generated types;
  // the generated types must define every one of them, so a regeneration that dropped one fails the CI typecheck
  // in that one place instead of breaking a write silently. Before B2 the same writes went through an untyped
  // client (`client: any`) in the four duel modules below.
  const TABLES = /(share_events|challenges|challenge_events|async_\w+)/.source;
  const inDataLayer = (path: string) => /(^|\/)src\/lib\/data\/[^/]+\.server\.ts$/.test(path);
  const typedUse: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(entry.name) && !path.endsWith("integrations/supabase/types.ts")) {
        const text = readFileSync(path, "utf8");
        const typedName =
          new RegExp(`(Tables|TablesInsert|TablesUpdate)<\\s*["']${TABLES}["']`).test(text) ||
          new RegExp(`Database\\[["']public["']\\]\\[["']Tables["']\\]\\[["']${TABLES}["']\\]`).test(text);
        const query = new RegExp(`\\.from\\(["']${TABLES}["']\\)`).test(text);
        // No phone (non-server) module ever queries these tables, as before.
        if (!/\.server\.ts$/.test(path) && query) typedUse.push(path);
        // On the server, their typed names and queries live in the data layer only.
        else if (!inDataLayer(path) && (typedName || query)) typedUse.push(path);
      }
    }
  };
  walk("src");
  check(typedUse.length === 0, `code relies on the generated types for share_events, the async or the challenge tables outside src/lib/data (${typedUse.join(", ")})`);
  const typesSrc = readFileSync("src/integrations/supabase/types.ts", "utf8");
  const missingTables = ["share_events", "challenges", "challenge_events", "async_rooms", "async_room_secrets", "async_attempts", "async_results", "async_events"]
    .filter((t) => !new RegExp(`\\n      ${t}: \\{\\n        Row: \\{`).test(typesSrc));
  check(missingTables.length === 0, `the generated types don't define ${missingTables.join(", ")} (the data layer is typed on them)`);

  // Each duel module takes the typed client and writes through the data layer, in the same order as before.
  const dataSrc = (f: string) => readFileSync(`src/lib/data/${f}`, "utf8");
  /** A function's text, from its declaration to the next top-level declaration. */
  const fnBody = (text: string, name: string) => {
    const at = text.search(new RegExp(`(export )?(async )?function ${name}\\(`));
    if (at < 0) return "";
    const rest = text.slice(at + 1);
    const end = rest.search(/\n(export |async function |function |const |\/\*\* )/);
    return text.slice(at, end < 0 ? undefined : at + 1 + end);
  };
  /** The data function exists and writes the named table with the named call. */
  const writes = (file: string, name: string, table: string, call: string) =>
    new RegExp(`\\.from\\("${table}"\\)[\\s\\S]*?\\.${call}\\(`).test(fnBody(dataSrc(file), name));
  const typed = (file: string) => {
    const text = readFileSync(file, "utf8");
    return !/client: any/.test(text) && /client: Db\b/.test(text);
  };
  {
    const file = "src/lib/duel/betaRecord.server.ts";
    const text = readFileSync(file, "utf8");
    const through = (fn: string, data: string) => /bestEffort\(/.test(fnBody(text, fn)) && new RegExp(`\\b${data}\\(client,`).test(fnBody(text, fn));
    check(
      typed(file) &&
        through("recordShareEvent", "insertShareEvent") && writes("beta.server.ts", "insertShareEvent", "share_events", "insert") &&
        through("recordChallengeEvent", "insertChallengeEvent") && writes("beta.server.ts", "insertChallengeEvent", "challenge_events", "insert") &&
        through("recordAsyncEvent", "insertAsyncEvent") && writes("beta.server.ts", "insertAsyncEvent", "async_events", "insert") &&
        through("recordRoundRecordsFor", "writeAsyncRoundRecords") && writes("beta.server.ts", "writeAsyncRoundRecords", "async_room_secrets", "update"),
      `${file} doesn't take the typed client and record share, challenge and async events and round records through the data layer, best effort`,
    );
  }
  {
    const file = "src/lib/duel/challenge.server.ts";
    const text = readFileSync(file, "utf8");
    const store = fnBody(text, "storeChallenge");
    const roomAt = store.indexOf("createAsyncRoom(client,");
    const rowAt = store.indexOf("insertChallenge(client,");
    check(
      typed(file) &&
        roomAt > 0 && rowAt > roomAt && writes("challenges.server.ts", "insertChallenge", "challenges", "insert") &&
        /probeChallenges\(client\)/.test(fnBody(text, "challengesAvailable")) &&
        /\.from\("challenges"\)/.test(fnBody(dataSrc("challenges.server.ts"), "probeChallenges")),
      `${file} doesn't take the typed client and write a challenge's row after its async room through the data layer`,
    );
  }
  {
    const file = "src/lib/duel/asyncRoom.server.ts";
    const text = readFileSync(file, "utf8");
    const create = fnBody(text, "createAsyncRoom");
    const order = ["insertAsyncRoom(client,", "insertAsyncRoomSecrets(", "recordRoundRecordsFor("].map((c) => create.indexOf(c));
    const submit = fnBody(text, "submitAsyncAnswer");
    const storeAt = submit.indexOf("updateOpenAsyncResult(client, attempt.id, input.round, values)");
    const eventAt = submit.indexOf("recordAsyncEvent(client,", storeAt);
    check(
      typed(file) &&
        order[0]! > 0 && order[1]! > order[0]! && order[2]! > order[1]! &&
        writes("async.server.ts", "insertAsyncRoom", "async_rooms", "insert") &&
        writes("async.server.ts", "insertAsyncRoomSecrets", "async_room_secrets", "insert") &&
        storeAt > 0 && eventAt > storeAt &&
        /\.eq\("answered", false\)\s*\.eq\("missed", false\)/.test(fnBody(dataSrc("async.server.ts"), "updateOpenAsyncResult")),
      `${file} doesn't take the typed client, store a room then its secrets then its records, and an answer only while its round is open, through the data layer`,
    );
  }
  {
    const file = "src/lib/duel/daily.server.ts";
    const text = readFileSync(file, "utf8");
    check(
      typed(file) &&
        /const probe = await probeAsyncRoomKey\(client, dailyRoomKey\("puzzle", day\)\);\s*if \(probe\?\.error\)/.test(text) &&
        /\.from\("async_rooms"\)/.test(fnBody(dataSrc("async.server.ts"), "probeAsyncRoomKey")),
      `${file} doesn't take the typed client and hide the daily when the data layer's async_rooms probe errors`,
    );
  }
  for (const file of ["src/lib/duel/share.functions.ts", "src/lib/duel/challenge.functions.ts", "src/lib/duel/daily.functions.ts", "src/lib/duel/asyncRoom.functions.ts"])
    check(!/supabaseAdmin\.from\(/.test(readFileSync(file, "utf8")), `${file} queries through the typed admin client`);
}

/* ------------------------------------------------------------ 4b. the welcome card's rule */

{
  const sent: ShareEventInput[] = [];
  const record = (e: ShareEventInput) => void sent.push(e);
  // A finished room's share links the home: that arrival is due the card, once.
  resetShareArrivalMemory();
  check(
    shareWelcomeDue({ search: "?ref=share", pathname: "/" }, record),
    "a home arrival is not shown the welcome",
  );
  check(
    sent.length === 1 && sent[0]?.event === "arrival",
    `the welcome didn't count the arrival first: ${JSON.stringify(sent)}`,
  );
  check(
    noteShareWelcome("shown", record) && !noteShareWelcome("shown", record),
    "the card's showing is not counted once",
  );
  check(
    shareWelcomeDue({ search: "?ref=share", pathname: "/" }, record),
    "the card is gone before it was closed on the arrival's visit",
  );
  check(
    noteShareWelcome("practice", record) && !noteShareWelcome("dismissed", record),
    "the card's close is not counted once",
  );
  check(
    !shareWelcomeDue({ search: "?ref=share", pathname: "/" }, record),
    "the card shows again after it was closed",
  );
  check(
    JSON.stringify(sent.slice(1)) ===
      JSON.stringify([
        { event: "arrival_welcome", welcome: "shown" },
        { event: "arrival_welcome", welcome: "practice" },
      ]),
    `welcome events ${JSON.stringify(sent.slice(1))}`,
  );
  // A later page load (the arrival already stored) never shows it again: the browser part reloads.
  // An open lobby's share lands a newcomer in the room: no card (the lobby is the welcome).
  resetShareArrivalMemory();
  const lobbyEvents: ShareEventInput[] = [];
  noteShareLobbyArrival("ABCD", (e) => void lobbyEvents.push(e));
  check(
    !shareWelcomeDue({ search: "?ref=share", pathname: "/" }, (e) => void lobbyEvents.push(e)),
    "a room-lobby arrival is due the welcome card when it goes home",
  );
  check(
    lobbyEvents.length === 1 && lobbyEvents[0]?.landing === "room",
    `room arrival ${JSON.stringify(lobbyEvents)}`,
  );
  resetShareArrivalMemory();
  check(
    !shareWelcomeDue({ search: "", pathname: "/" }, () => undefined),
    "a plain visit is due the welcome card",
  );
  resetShareArrivalMemory();
  const game = {
    startsAt: Date.UTC(2026, 9, 24, 18, 0),
    lobbyAt: 0,
    date: "2026-10-24",
    time: "19:00",
    lobbyOpens: "18:45",
    rounds: 6,
    roomCode: "PLAY",
  };
  const label = nextPublicLabel(game as never, Date.UTC(2026, 9, 21, 12));
  check(/^Next public game, Sat 24 Oct, 7:00 pm$/.test(label), `public game button "${label}"`);
  const row = shareEventRow("user-1", {
    event: "arrival_welcome",
    welcome: "public",
    duelId: DUEL_ID,
    roomCode: "ABCD",
    place: 1,
  });
  check(
    row?.welcome === "public" &&
      row.duel_id === null &&
      row.room_code === null &&
      row.place === null,
    `welcome row ${JSON.stringify(row)}`,
  );
  check(
    shareEventRow("user-1", { event: "arrival_welcome", welcome: "clicked" }) === null,
    "a malformed welcome made a row",
  );
  check(
    shareEventRow("user-1", { event: "share_tap", welcome: "shown" })?.welcome === null,
    "a tap row kept a welcome",
  );
}

/* ------------------------------------------------------------ 5. wiring */

{
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(
    (
      route.match(
        /share=\{<RoomShareButton duel=\{duel\} players=\{players\} results=\{results\} me=\{me\} \/>\}/g,
      ) ?? []
    ).length === 2,
    "the podium and the two-player result don't both pass the Share button",
  );
  const root = readFileSync("src/routes/__root.tsx", "utf8");
  check(/noteShareArrival\(window\.location\)/.test(root), "the root route doesn't count arrivals");
  const home = readFileSync("src/routes/index.tsx", "utf8");
  // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Home and Play pages, phase 2 step 3): Home's first section is the Daily hero.
  check(
    home.indexOf("<ShareWelcomeCard") > 0 &&
      home.indexOf("<ShareWelcomeCard") < home.indexOf("<DailyHero"),
    "the Play tab doesn't show the welcome card at its top",
  );
  check(
    !/ShareWelcomeCard/.test(route),
    "the room route shows the welcome card (the lobby is the welcome)",
  );
  check(
    /isShareRef\(window\.location\.search\)\) markOnboardingSeen\(\)/.test(home),
    "a shared-link arrival still gets the first-time intro over the welcome card",
  );
  for (const f of ["src/components/duel/Podium.tsx", "src/components/duel/FinalResult.tsx"])
    check(/\{share\}/.test(readFileSync(f, "utf8")), `${f} doesn't draw the Share button`);
  for (const f of [
    "src/lib/share/shareResult.ts",
    "src/lib/share/roomShare.ts",
    // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 6: the share cards replace resultCard.ts).
    "src/lib/share/brag.ts",
    "src/lib/share/cards/frame.ts",
    "src/lib/share/cards/index.ts",
    "src/components/share/ShareSheet.tsx",
    "src/lib/share/shareRef.ts",
    "src/components/share/ShareResultButton.tsx",
    "src/components/share/ShareWelcomeCard.tsx",
    "src/lib/share/welcome.ts",
  ])
    check(
      !readFileSync(f, "utf8").includes(`"${APP_NAME}"`) &&
        !/["'`]Duelz["'`\s]/.test(
          readFileSync(f, "utf8").replace(/duelz-share-arrival|"Duelz Mono"/g, ""),
        ),
      `${f} spells the app's name instead of APP_NAME`,
    );
}

/* ------------------------------------------------------------ 6. the real screens in Chromium */

const CHROMIUM = [
  process.env.PLAYWRIGHT_CHROMIUM,
  "/opt/pw-browsers/chromium",
  "/usr/bin/chromium",
].find((p): p is string => !!p && existsSync(p));
if (!CHROMIUM) failures.push("environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
else {
  const { startSafeAreaServer } = await import("./safe-area-server");
  const { IPHONE11_APP } = await import("./device-emulation");
  const { THEME_SCREENS, openThemeScreen } = await import("./theme-screens");
  const server = await startSafeAreaServer({
    cacheDir: "node_modules/.vite-share",
    buildId: "share-check",
  });
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const viewport = {
    name: "414x896 home-screen app",
    w: IPHONE11_APP.w,
    h: IPHONE11_APP.h,
    app: true,
  };
  try {
    for (const [name, label] of [
      ["podium, 10 players", "podium"],
      ["final results, 2 players", "final"],
    ] as const) {
      const screen = THEME_SCREENS.find((s) => s.name === name)!;
      for (const mode of ["copy", "native"] as const) {
        const where = `${label} (${mode})`;
        const { context, page } = await openThemeScreen(
          browser,
          server.origin,
          screen,
          viewport,
          async (ctx) => {
            await ctx.addInitScript((m) => {
              const w = window as unknown as { __copied: string[]; __shared: unknown[] };
              w.__copied = [];
              w.__shared = [];
              Object.defineProperty(navigator, "clipboard", {
                configurable: true,
                value: { writeText: async (t: string) => void w.__copied.push(t) },
              });
              if (m === "copy") {
                Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
                Object.defineProperty(navigator, "canShare", {
                  configurable: true,
                  value: undefined,
                });
              } else {
                Object.defineProperty(navigator, "canShare", {
                  configurable: true,
                  value: (d: ShareData) => !!d,
                });
                Object.defineProperty(navigator, "share", {
                  configurable: true,
                  value: async (d: ShareData) => {
                    const files = await Promise.all(
                      [...(d.files ?? [])].map(
                        (f) =>
                          new Promise<{ name: string; type: string; url: string }>((resolve) => {
                            const r = new FileReader();
                            r.onload = () =>
                              resolve({ name: f.name, type: f.type, url: String(r.result) });
                            r.readAsDataURL(f);
                          }),
                      ),
                    );
                    w.__shared.push({ title: d.title, text: d.text, url: d.url, files });
                  },
                });
              }
            }, mode);
          },
        );
        try {
          const button = page.locator("[data-share-button]");
          check((await button.count()) === 1, `${where}: no Share button`);
          if ((await button.count()) !== 1) continue;
          const geo = await page.evaluate(() => {
            const b = document.querySelector("[data-share-button]") as HTMLElement;
            // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 10: the two-player final's Rematch).
            const again = [...document.querySelectorAll("button")].find((x) =>
              /play again|rematch/i.test(x.textContent ?? ""),
            );
            const r = b.getBoundingClientRect();
            const a = again?.getBoundingClientRect();
            const cs = getComputedStyle(b);
            const label = b.querySelector("span")!;
            const range = document.createRange();
            range.selectNodeContents(label);
            const lines = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
            return {
              h: r.height,
              w: r.width,
              top: r.top,
              bottom: r.bottom,
              againTop: a?.top ?? null,
              againRight: a?.right ?? null,
              left: r.left,
              cls: b.className,
              variant: b.getAttribute("data-variant"),
              transform: cs.textTransform,
              lines,
              text: b.textContent,
              vh: window.innerHeight,
              overflow: label.scrollWidth > label.clientWidth + 0.5,
            };
          });
          check(geo.h >= 44 && geo.w >= 44, `${where}: Share is ${geo.w}×${geo.h} px`);
          check(
            geo.againTop !== null &&
              Math.abs(geo.againTop - geo.top) < 1 &&
              geo.left >= (geo.againRight ?? 0),
            `${where}: Share is not beside Play again (${geo.againTop} vs ${geo.top})`,
          );
          // Polish batch R: Share is a secondary button in sentence case (since design foundation F2 the shared
          // Button, variant secondary).
          check(
            geo.variant === "secondary" && geo.transform === "none",
            `${where}: Share is not the room look's sentence-case secondary button`,
          );
          check(
            geo.lines === 1 && !geo.overflow && geo.text === "Share",
            `${where}: Share label "${geo.text}" wraps or overflows`,
          );
          check(
            geo.bottom <= geo.vh,
            `${where}: Share is below the screen (${geo.bottom} > ${geo.vh})`,
          );
          if (SHOTS && mode === "copy")
            await page.screenshot({ path: join(SHOTS, `${label}-414x896.png`) });
          if (mode === "native")
            await page
              .waitForSelector("[data-share-image=ready]", { timeout: 20_000 })
              .catch(() => undefined);
          await button.click();
          // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 6: Share opens the share sheet; its own Share sends the card).
          const sheetShare = page.locator("[data-share-sheet-share=card]");
          await sheetShare.waitFor({ timeout: 20_000 });
          await sheetShare.click();
          await page.waitForTimeout(400);
          const out = await page.evaluate(() => {
            const w = window as unknown as {
              __copied: string[];
              __shared: {
                text: string;
                url?: string;
                files: { name: string; type: string; url: string }[];
              }[];
              __harness: { shareEvents?: Record<string, unknown>[] };
            };
            return {
              copied: w.__copied,
              shared: w.__shared,
              events: w.__harness.shareEvents ?? [],
              label: document.querySelector("[data-share-sheet-share]")?.textContent,
            };
          });
          // The harness's device is slot 1, the host and top scorer.
          const text = `I came 1st in a 6-round ${APP_NAME} room – `;
          // Always the room's own link; where it leads is decided when it's opened.
          const link = `${APP_URL}/duel/SAFE?ref=share`;
          if (mode === "copy") {
            check(
              out.copied.length === 1 &&
                out.copied[0]!.startsWith(text) &&
                out.copied[0]!.endsWith(` pts. Play: ${link}`),
              `${where}: copied ${JSON.stringify(out.copied)}`,
            );
            check(
              out.label === "Copied",
              `${where}: the button shows "${out.label}" after copying`,
            );
            if (SHOTS) await page.screenshot({ path: join(SHOTS, `${label}-414x896-copied.png`) });
          } else {
            const s = out.shared[0];
            check(
              out.shared.length === 1 &&
                !!s &&
                s.text.startsWith(text) &&
                s.text.endsWith(` pts. Play: ${link}`) &&
                s.url === undefined,
              `${where}: shared ${JSON.stringify(s?.text)}`,
            );
            check(out.copied.length === 0, `${where}: copied as well as shared`);
            const card = s?.files?.[0];
            check(
              !!card && card.type === "image/png" && card.name.endsWith(".png"),
              `${where}: no PNG attached`,
            );
            if (card) {
              const bytes = Buffer.from(card.url.split(",")[1]!, "base64");
              const w = bytes.readUInt32BE(16);
              const h = bytes.readUInt32BE(20);
              check(w === CARD_W && h === CARD_H, `${where}: card is ${w}×${h}`);
              if (SHOTS) writeFileSync(join(SHOTS, `card-${label}.png`), bytes);
            }
          }
          const tap = out.events.find((e) => e["event"] === "share_tap");
          check(
            !!tap &&
              tap["duelId"] === "duel-theme" &&
              tap["roomCode"] === "SAFE" &&
              tap["place"] === 1 &&
              tap["method"] === mode,
            `${where}: share tap recorded as ${JSON.stringify(out.events)}`,
          );
        } finally {
          await context.close();
        }
      }
    }

    // The welcome card: a finished room's share links the home, so its newcomer lands there.
    type Ev = Record<string, unknown>;
    const events = (page: import("playwright").Page) =>
      page.evaluate(
        () =>
          (window as unknown as { __harness: { shareEvents?: Ev[] } }).__harness.shareEvents ?? [],
      );
    const welcomeEvents = (list: Ev[]) =>
      list.filter((e) => e["event"] === "arrival_welcome").map((e) => e["welcome"]);
    const probeCard = (page: import("playwright").Page) =>
      page.evaluate(() => {
        const card = document.querySelector("[data-share-welcome]") as HTMLElement | null;
        if (!card) return null;
        // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Home and Play pages, phase 2 step 3): Home's
        // first section is the Daily hero (the "Play live with friends" heading went with Quick play to the Rooms page).
        const h1 = document.querySelector("[data-daily-card]");
        const lines = (el: Element) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set(
            [...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top)),
          ).size;
        };
        const items = [...card.querySelectorAll("h2, p, p > span, button")].map((el) => {
          const r = el.getBoundingClientRect();
          const h = el as HTMLElement;
          return {
            text: h.innerText.trim(),
            label: h.getAttribute("aria-label"),
            tag: el.tagName,
            // The shared Button's variant (design foundation F2) rides along with its classes.
            cls: `${h.className} data-variant="${h.getAttribute("data-variant") ?? ""}"`,
            w: r.width,
            h: r.height,
            lines: lines(el),
            overflow: h.scrollWidth > h.clientWidth + 0.5,
            right: r.right,
          };
        });
        return {
          cls: card.className,
          top: card.getBoundingClientRect().top,
          h1Top: h1?.getBoundingClientRect().top ?? -1,
          items,
          vw: window.innerWidth,
          onboarding: !!document.querySelector("[data-onboarding]"),
        };
      });
    const judgeCard = (
      where: string,
      probe: Awaited<ReturnType<typeof probeCard>>,
      publicGame: boolean,
    ) => {
      check(!!probe, `${where}: no welcome card for a home arrival from a shared link`);
      if (!probe) return;
      check(
        probe.top < probe.h1Top,
        `${where}: the welcome card is not at the top of the Play tab`,
      );
      const heading = probe.items.find((i) => i.tag === "H2");
      check(
        heading?.text === `YOUR FRIEND PLAYED ${APP_NAME.toUpperCase()}`,
        `${where}: heading "${heading?.text}"`,
      );
      const line = probe.items.find((i) => i.tag === "P");
      check(
        line?.text.replace(/\s+/g, " ") ===
          "Quick multiplayer puzzle and arcade games. No sign-up.",
        `${where}: line "${line?.text}"`,
      );
      const buttons = probe.items.filter((i) => i.tag === "BUTTON");
      const practice = buttons.find((b) => b.text === "Try a practice game");
      const pub = buttons.find((b) => b.text.startsWith("Next public game, "));
      check(
        !!practice && /\bdata-variant="gold"/.test(practice.cls),
        `${where}: no gold TRY A PRACTICE GAME button`,
      );
      check(
        publicGame ? !!pub && /\bdata-variant="secondary"/.test(pub.cls) : !pub,
        `${where}: public game button ${pub?.text ?? "missing"} (scheduled: ${publicGame})`,
      );
      check(!!buttons.find((b) => b.label === "Dismiss"), `${where}: no dismiss button`);
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      check(/\bjz-card\b/.test(probe.cls), `${where}: not a jz-card`);
      for (const i of probe.items) {
        if (i.tag === "BUTTON")
          check(
            i.w >= 44 && i.h >= 44,
            `${where}: "${i.text || i.label}" is ${Math.round(i.w)}×${Math.round(i.h)} px`,
          );
        if (i.tag === "P")
          check(
            i.lines === 2 && !i.overflow && i.right <= probe.vw,
            `${where}: the line is not its two set lines`,
          );
        else if (i.text)
          check(
            i.lines === 1 && !i.overflow && i.right <= probe.vw,
            `${where}: "${i.text}" wraps or is cut off`,
          );
      }
      check(!probe.onboarding, `${where}: the first-time intro covers the welcome`);
    };
    const welcomeScreen = (query: string) => ({
      name: "welcome",
      mode: "home" as const,
      query,
      waitMs: 1200,
    });
    {
      // 414×896 home-screen app, a public game scheduled: shown, dismissed, never again after a reload.
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        welcomeScreen("ref=share"),
        viewport,
      );
      try {
        judgeCard("welcome (414x896 app)", await probeCard(page), true);
        if (SHOTS) await page.screenshot({ path: join(SHOTS, "welcome-414x896.png") });
        const first = await events(page);
        check(
          first.some((e) => e["event"] === "arrival" && e["landing"] === "home"),
          `welcome: arrival not recorded as home: ${JSON.stringify(first)}`,
        );
        check(
          JSON.stringify(welcomeEvents(first)) === JSON.stringify(["shown"]),
          `welcome: shown events ${JSON.stringify(welcomeEvents(first))}`,
        );
        await page.locator("[data-share-welcome-dismiss]").click();
        await page.waitForTimeout(200);
        check(
          (await page.locator("[data-share-welcome]").count()) === 0,
          "welcome: the card stays after Dismiss",
        );
        check(
          JSON.stringify(welcomeEvents(await events(page))) ===
            JSON.stringify(["shown", "dismissed"]),
          `welcome: dismiss not recorded: ${JSON.stringify(await events(page))}`,
        );
        await page.reload();
        await page.waitForSelector("#root *", { timeout: 60_000 });
        await page.waitForTimeout(1200);
        check(
          (await page.locator("[data-share-welcome]").count()) === 0,
          "welcome: the card shows again on a later visit",
        );
        const again = await events(page);
        check(
          !again.some((e) => e["event"] === "arrival" || e["event"] === "arrival_welcome"),
          `welcome: a later visit recorded ${JSON.stringify(again)}`,
        );
      } finally {
        await context.close();
      }
    }
    {
      // 375×667, a public game scheduled: its button goes to Tournaments and is recorded.
      const small = { name: "375x667", w: 375, h: 667 };
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        welcomeScreen("ref=share"),
        small,
      );
      try {
        judgeCard("welcome (375x667)", await probeCard(page), true);
        await page.locator("[data-share-welcome-public]").click();
        await page.waitForTimeout(200);
        check(
          JSON.stringify(welcomeEvents(await events(page))) === JSON.stringify(["shown", "public"]),
          `welcome (375x667): public tap not recorded: ${JSON.stringify(await events(page))}`,
        );
      } finally {
        await context.close();
      }
    }
    {
      // No public game scheduled: only the practice button, and its tap is recorded.
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        welcomeScreen("ref=share"),
        viewport,
        async (ctx) => {
          await ctx.addInitScript(() => {
            (window as unknown as { __DUELZ_PUBLIC_GAMES__: unknown[] }).__DUELZ_PUBLIC_GAMES__ =
              [];
          });
        },
      );
      try {
        judgeCard("welcome, no public game", await probeCard(page), false);
        if (SHOTS)
          await page.screenshot({ path: join(SHOTS, "welcome-414x896-no-public-game.png") });
        await page.locator("[data-share-welcome-practice]").click();
        await page.waitForTimeout(200);
        check(
          JSON.stringify(welcomeEvents(await events(page))) ===
            JSON.stringify(["shown", "practice"]),
          `welcome, no public game: practice tap not recorded: ${JSON.stringify(await events(page))}`,
        );
      } finally {
        await context.close();
      }
    }
    {
      // A plain visit: no card.
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        welcomeScreen(""),
        viewport,
      );
      try {
        check(
          (await page.locator("[data-share-welcome]").count()) === 0,
          "a plain visit shows the welcome card",
        );
      } finally {
        await context.close();
      }
    }
    // The same shared room link, decided when it's opened.
    const linkScreen = {
      ...THEME_SCREENS.find((x) => x.name === "link join")!,
      query: "ref=share",
    };
    const withPreview = (preview: unknown) => async (ctx: import("playwright").BrowserContext) => {
      await ctx.addInitScript((p) => {
        (window as unknown as { __harnessPreview: unknown }).__harnessPreview = p;
      }, preview);
    };
    const navigations = (page: import("playwright").Page) =>
      page.evaluate(
        () =>
          (window as unknown as { __harness: { navigations?: unknown[] } }).__harness.navigations ??
          [],
      );
    for (const [label, preview] of [
      [
        "finished",
        { found: true, roomCode: "SAFE", state: "finished", playerCount: 2, maxPlayers: 10 },
      ],
      [
        "full lobby",
        { found: true, roomCode: "SAFE", state: "lobby", playerCount: 10, maxPlayers: 10 },
      ],
    ] as const) {
      // Opened while the room is finished (or full): sent to the home with ?ref=share, then the card.
      const where = `link opened, ${label}`;
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        linkScreen,
        viewport,
        withPreview(preview),
      );
      try {
        const went = await navigations(page);
        check(
          JSON.stringify(went) ===
            JSON.stringify([{ to: "/", search: { ref: "share", room: "SAFE" }, replace: true }]),
          `${where}: not sent to the home: ${JSON.stringify(went)}`,
        );
        check(
          (await page.locator("text=/has finished|already started|Join room/i").count()) === 0,
          `${where}: the room's own message showed`,
        );
        check(
          !(await events(page)).some((e) => e["event"] === "arrival"),
          `${where}: counted as an arrival before reaching the home`,
        );
        // The redirect's destination, on the same device.
        await page.goto(`${server.origin}/safe-area.html?mode=home&ref=share&room=SAFE`);
        await page
          .waitForSelector("[data-share-welcome]", { timeout: 60_000 })
          .catch(() => undefined);
        judgeCard(`${where} → home`, await probeCard(page), true);
        if (SHOTS && label === "finished")
          await page.screenshot({ path: join(SHOTS, "welcome-414x896.png") });
        const arrival = (await events(page)).find((e) => e["event"] === "arrival");
        check(
          arrival?.["landing"] === "home" && arrival["roomCode"] === "SAFE",
          `${where}: arrival recorded as ${JSON.stringify(arrival)}`,
        );
      } finally {
        await context.close();
      }
    }
    {
      // The same link opened after the host pressed Play again (the lobby, a seat free): the lobby's join, no card.
      const where = "link opened after Play again";
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        linkScreen,
        viewport,
        withPreview({
          found: true,
          roomCode: "SAFE",
          state: "lobby",
          playerCount: 3,
          maxPlayers: 10,
        }),
      );
      try {
        check(
          (await navigations(page)).length === 0,
          `${where}: redirected ${JSON.stringify(await navigations(page))}`,
        );
        check(
          (await page.locator("#link-name").count()) === 1,
          `${where}: the lobby's join isn't shown`,
        );
        check(
          (await page.locator("[data-share-welcome]").count()) === 0,
          `${where}: the welcome card shows`,
        );
        const arrival = (await events(page)).find((e) => e["event"] === "arrival");
        check(
          arrival?.["landing"] === "room" && arrival["roomCode"] === "SAFE",
          `${where}: arrival recorded as ${JSON.stringify(arrival)}`,
        );
        if (SHOTS)
          await page.screenshot({ path: join(SHOTS, "link-after-play-again-414x896.png") });
        // Going home afterwards on that visit: still no card (the lobby was the welcome).
        await page.goto(`${server.origin}/safe-area.html?mode=home&ref=share`);
        await page.waitForTimeout(1500);
        check(
          (await page.locator("[data-share-welcome]").count()) === 0,
          `${where}: the card shows on the home afterwards`,
        );
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(
  `PASS: ${passes} checks (the room link always shared, its destination decided when opened (finished or full: home and card; after Play again: the lobby), no answer content in the data or card, share sheet and clipboard fallback, arrival and finish recorded once, server rows and migration, wiring, Share on the podium and two-player result in Chromium)`,
);
process.exit(0);
