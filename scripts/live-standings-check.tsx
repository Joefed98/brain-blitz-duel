/**
 * live-standings-check (stage 3 PR 5, 4 Dec 2026): the live standings a finished player sees while the others play, and chat
 * held for a player still playing. No browser.
 *
 *  1. The rules (src/lib/live/liveStandings.ts): you first with your stored score, the others finished with a tick and no
 *     score (theirs opens at the reveal), players still playing by live score; "Hidden till the end" in the hidden finish;
 *     no live score in the dark final round; players who left out; the chat lines; when a player watches and when chat is held.
 *  2. The race feed's readings for it (raceFeed.ts `liveSeatsOf`): rivals heard within STALE_MS only, none in the dark final
 *     round, hidden in the hidden finish.
 *  3. The real LiveStandings and RoomChat in happy-dom: the Locked stamp kept, rows by state, LIVE only on a live score, rows
 *     re-ordered as readings change, the chat line above the composer.
 *  4. The wiring: the room screen draws the standings only once this player's answer is stored, keeps the board under it,
 *     holds the chat dot for a player still playing, opens chat for a finished one, and the desktop panel says the same.
 *
 *   bun scripts/live-standings-check.tsx
 */
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";

import { liveSeatsOf } from "../src/lib/live/raceFeed";
import { readLiveSeats, setLiveSeats } from "../src/lib/live/liveSeats";
import {
  closesInText,
  heldChatLine,
  liveStandingRows,
  roundChatHeld,
  roundFinishedWatching,
  stillPlayingNames,
} from "../src/lib/live/liveStandings";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
  console.log(`  ${ok ? "ok" : "FAIL"} ${message}`);
}

/* ------------------------------------------------------------ 1. the rules */
const player = (slot: number, name: string, submitted: number | null, status = "active") => ({ player_slot: slot, display_name: name, status, submitted_round: submitted });
const players = [player(1, "Me", 2), player(2, "Ali", 2), player(3, "Sam", 1), player(4, "Kit", null), player(5, "Jo", 1), player(6, "Gone", null, "left")];
const seats = { readings: [{ key: "3", sc: 54 }, { key: "4", sc: 80 }, { key: "2", sc: 90 }], hidden: false };
const rows = liveStandingRows({ players, round: 2, mySlot: 1, myScore: 118, seats });
check(rows.map((r) => r.slot).join(",") === "1,2,4,3,5", `order: you, the finished, then players still playing by live score (${rows.map((r) => r.slot).join(",")})`);
check(rows[0]!.state === "you" && rows[0]!.score === 118 && !rows[0]!.live, "your row: your stored score, not live");
check(rows[1]!.state === "finished" && rows[1]!.score === null, "another finished player: a tick and no score (their stored score opens at the reveal), whatever the feed last said");
check(rows[2]!.state === "playing" && rows[2]!.score === 80 && rows[2]!.live, "a player still playing: their live score, marked live");
check(rows[4]!.state === "playing" && rows[4]!.score === null && !rows[4]!.live, "a player still playing with no live reading: no score");
check(!rows.some((r) => r.slot === 6), "a player who left is not listed");
const hidden = liveStandingRows({ players, round: 2, mySlot: 1, myScore: 118, seats: { readings: [], hidden: true } });
check(hidden.filter((r) => r.state === "playing").every((r) => r.hidden && r.score === null), "the hidden finish: players still playing show Hidden till the end, no score");
const dark = liveStandingRows({ players, round: 2, mySlot: 1, myScore: 118, seats: null });
check(dark.filter((r) => r.state === "playing").every((r) => !r.live && r.score === null && !r.hidden), "the dark final round (no readings): no rival's live score");
check(JSON.stringify(stillPlayingNames(players, 2, 1)) === JSON.stringify(["Sam", "Kit", "Jo"]), "still playing: every player in the room not finished, you and leavers excluded");
check(heldChatLine(["Sam"]) === "Sam will see these when they finish.", "chat line, one player");
check(heldChatLine(["Sam", "Kit", "Jo"]) === "Sam, Kit and Jo will see these when they finish.", "chat line, three players");
check(heldChatLine(["Sam", "Kit", "Jo", "Ali", "Rae"]) === "Sam, Kit and 3 others will see these when they finish.", "chat line, more than three");
check(heldChatLine([]) === null, "no chat line once everyone has finished");
check(closesInText(24_000) === "Round closes in 0:24" && closesInText(61_500) === "Round closes in 1:02" && closesInText(-5) === "Round closes in 0:00", "the closing time");
check(roundFinishedWatching("in_progress", "puzzle", true, "active") && !roundFinishedWatching("in_progress", "puzzle", false, "active") && !roundFinishedWatching("in_progress", "reveal", true, "active") && !roundFinishedWatching("in_progress", "puzzle", true, "left"), "a player watches only in the live round, once their answer is stored, still in the room");
check(roundChatHeld("in_progress", "puzzle", false) && !roundChatHeld("in_progress", "puzzle", true) && !roundChatHeld("in_progress", "intro", false) && !roundChatHeld("in_progress", "reveal", false), "chat is held only for a player still playing the live round");

/* ------------------------------------------------------------ 2. the race feed's readings */
{
  const input = { me: { key: "1", colour: "#fff" }, seats: [{ key: "1", colour: "#fff" }, { key: "2", colour: "#fff" }, { key: "3", colour: "#fff" }] };
  const heard = new Map([
    ["2", { packet: { k: "2", t: 10, sc: 70 }, at: 1_000 }],
    ["3", { packet: { k: "3", t: 10, sc: 40, pr: 300 }, at: -5_000 }],
  ]);
  const fresh = liveSeatsOf(input, heard as never, 2_000, false, false);
  check(JSON.stringify(fresh) === JSON.stringify({ readings: [{ key: "2", sc: 70 }], hidden: false }), `rivals heard within STALE_MS only (${JSON.stringify(fresh)})`);
  check(liveSeatsOf(input, heard as never, 2_000, true, false) === null, "the dark final round: no readings");
  check(JSON.stringify(liveSeatsOf(input, heard as never, 2_000, false, true)) === JSON.stringify({ readings: [], hidden: true }), "the hidden finish: hidden, no readings");
  const raceFeed = readFileSync("src/lib/live/raceFeed.ts", "utf8");
  check(/publishSeats\(liveSeatsOf\(input, heard, deps\.clock\.now\(\), dark, hushed\)\);/.test(raceFeed) && /publish\(null\);\s*publishSeats\(null\);/.test(raceFeed), "the feed publishes the readings every tick and clears them when it stops");
}

/* ------------------------------------------------------------ 3. the real components */
const win = new Window({ url: "https://joulz.uk/duel/ABCD" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "localStorage", "sessionStorage", "location", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "CustomEvent"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: typeof value === "function" && !["HTMLElement", "Element", "Node", "Event", "MutationObserver", "CustomEvent"].includes(key) ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { LiveStandings } = await import("../src/components/live/LiveStandings");
const { RoomChat } = await import("../src/components/duel/RoomChat");
const { resolvePlayerLooks } = await import("../src/lib/duel/playerLook");
{
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  const rowsOf = () => [...host.querySelectorAll("[data-live-row]")].map((li) => ({ state: li.getAttribute("data-live-row"), text: li.textContent ?? "" }));
  const draw = async (msLeft: number | null = 24_000) => {
    await act(async () => {
      root.render(React.createElement(LiveStandings, { players: players as never, round: 2, mySlot: 1, myScore: 118, msLeft, looks: new Map(), chatButton: React.createElement("button", { "data-test-chat": "" }, "Chat") }));
    });
    await act(async () => new Promise((r) => setTimeout(r, 30)));
  };
  setLiveSeats(seats);
  await draw();
  const spans = [...host.querySelectorAll("span")].map((s) => s.textContent);
  check(spans.includes("Locked"), "the Locked stamp is kept");
  check(host.querySelector("[data-live-finished]")?.textContent === "You finished on 118", "You finished on your stored score");
  check(host.querySelector("[data-live-closes]")?.textContent === "Round closes in 0:24", "when the round closes");
  const r = rowsOf();
  check(r.map((x) => x.state).join(",") === "you,finished,playing,playing,playing", `rows by state (${r.map((x) => x.state).join(",")})`);
  check(/Finished/.test(r[1]!.text) && !/\d/.test(r[1]!.text.replace(/Ali/, "")), "a finished rival's row: Finished and a tick, no number");
  check(/Live/.test(r[2]!.text) && /80/.test(r[2]!.text) && /Kit/.test(r[2]!.text), "a live score carries the LIVE tag");
  check(!/Live/.test(r[4]!.text) && /Playing/.test(r[4]!.text), "no LIVE tag without a live score");
  check(host.querySelectorAll("[data-jz='live-tag']").length === 2, "LIVE only on the two live scores");
  check(/won’t see chat until they finish/.test(host.querySelector("[data-live-note]")?.textContent ?? "") && !!host.querySelector("[data-test-chat]"), "the chat line and the chat button");
  setLiveSeats({ readings: [{ key: "3", sc: 120 }, { key: "4", sc: 80 }], hidden: false });
  await draw();
  const moved = rowsOf();
  check(/Sam/.test(moved[2]!.text) && /120/.test(moved[2]!.text), "rows re-ordered as live scores move");
  setLiveSeats({ readings: [], hidden: true });
  await draw();
  check(rowsOf().filter((x) => x.state === "playing").every((x) => /Hidden till the end/.test(x.text)), "Hidden till the end in the hidden finish");
  setLiveSeats(null);
  const allDone = players.map((p) => ({ ...p, submitted_round: p.status === "left" ? null : 2 }));
  await act(async () => {
    root.render(React.createElement(LiveStandings, { players: allDone as never, round: 2, mySlot: 1, myScore: 118, msLeft: 24_000, looks: new Map() }));
  });
  check(!host.querySelector("[data-live-note]") && !host.querySelector("[data-live-closes]"), "everyone finished: no chat line and no closing time");
  check(readLiveSeats() === null, "the store is cleared");
  root.unmount();

  const chatHost = document.createElement("div");
  document.body.appendChild(chatHost);
  const chatRoot = createRoot(chatHost as unknown as HTMLElement);
  const roster = [
    { id: "p1", duel_id: "room", player_slot: 1, display_name: "Me", user_id: "me", status: "active", colour: 0, icon: null },
    { id: "p2", duel_id: "room", player_slot: 2, display_name: "Sam", user_id: "u2", status: "active", colour: 6, icon: null },
  ] as never;
  const chat = { messages: [], reactions: [], unread: 0, incoming: null, sheetOpen: true, setSheetOpen: () => {}, sending: false, error: null, notice: null, send: async () => {}, react: async () => {}, report: async () => {}, mutedUserIds: [], toggleLocalMute: () => {} };
  await act(async () => {
    chatRoot.render(React.createElement(RoomChat, { chat: chat as never, myUserId: "me", players: roster, looks: resolvePlayerLooks(roster), available: true, screenLabel: "This round", bar: false, heldNote: "Sam will see these when they finish." }));
  });
  await act(async () => new Promise((r) => setTimeout(r, 30)));
  const note = document.querySelector("[data-chat-held-note]");
  check(note?.textContent === "Sam will see these when they finish.", `the composer says so once (${note?.textContent ?? "none"})`);
  chatRoot.unmount();
}

/* ------------------------------------------- 3b. the header after finishing */
// A room's arcade round: once this player's result is stored the header shows that score, never the stage's reading (0 when
// the stage holds no finished run, as after a reload).
{
  const { ScoreBug, ScoreFrameContext } = await import("../src/components/frame/ScoreBug");
  const { publishLiveScore } = await import("../src/lib/rated/liveScore");
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  const bugValue = async (stored: number | null) => {
    await act(async () => {
      root.render(React.createElement(ScoreFrameContext.Provider, { value: { type: "breaker", arcade: true, mode: "room" } }, React.createElement(ScoreBug, { value: 104, stored })));
    });
    await act(async () => {
      publishLiveScore(0);
      await new Promise((r) => setTimeout(r, 600));
    });
    return host.querySelector(".game-frame-score-value")?.textContent ?? "none";
  };
  check((await bugValue(null)) === "0", "before finishing the header shows the stage's live reading");
  const after = await bugValue(118);
  check(after === "118", `after finishing the header shows the stored score (${after})`);
  root.unmount();
}

/* ------------------------------------------------------------ 4. the wiring */
{
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/const finishedWatching = roundFinishedWatching\(duel\?\.status, settling \? "puzzle" : phase, !!myResult, me\?\.status\);/.test(route) && /const chatHeld = roundChatHeld\(duel\?\.status, phase, !!myResult\);/.test(route), "the room screen works out watching and the chat hold from its own state");
  check(/\{myResult && !boardHeld && \(finishedWatching \? \(/.test(route) && /<LiveStandings\s/.test(route), "the standings only once this player's answer is stored, after the arcade end card");
  check(/<div className="absolute inset-0 z-10">\s*<LiveStandings/.test(route) && /<SteadyOrPlain[\s\S]*locked=\{!!myResult\}/.test(route), "drawn over the locked board, which keeps its place and size");
  check(/showRoundChatDot\(chat\.unread, chatAvailable\) && !chatHeld \?/.test(route), "no chat dot for a player still playing");
  check(/const chatAvailable = \(chatActive && !countdownBegun\) \|\| finishedWatching;/.test(route), "chat opens for a finished player");
  check((route.match(/stored=\{myResult \? myResult\.score : null\}/g) ?? []).length === 2, "both room score blocks hand the header the stored score once it is in");
  check(/heldNote=\{heldChatLine\(stillPlayingNames\(players, round, mySlot\)\)\}/.test(route) && /chatHeldNote=\{finishedWatching/.test(route), "the phone's composer and the computer's panel both say who sees it later");
  const chatFns = readFileSync("src/lib/duel/chat.functions.ts", "utf8");
  check(!/phase/.test(chatFns.slice(chatFns.indexOf("sendRoomMessageFn"), chatFns.indexOf("sendRoomMessageFn") + 4000)), "the server's chat rules are unchanged (no phase rule)");
  const css = readFileSync("src/polish-layout/live-standings.css", "utf8");
  check(!/infinite/.test(css) && !/#[0-9a-fA-F]{3,8}\b/.test(css), "the panel's styles: tokens only, no endless animation");
}

console.log(`live-standings-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`FAIL: ${failures.join("; ")}`);
  process.exit(1);
}
console.log("PASS: the finished player's live standings (rows, live scores, hidden finish, dark final round) and chat held for players still playing");
