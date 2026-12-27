/**
 * live-show-tv-check (docs/live/server-plan.md section 13): the real /tv page on the show channel, in headless Chromium. The
 * live server is Playwright's stand-in for the page's own WebSocket; the app's answers are the safe-area harness's.
 *
 *  1. Switched off, as it is, the page opens no connection and asks every two seconds.
 *  2. On, it says its ticket, shows what it is told and stops asking. Live scores are drawn from it.
 *  3. The line drops: it asks again at once, and stops again when the line is back.
 *  4. Sound on: a moment told again, told late, corrected, or heard both ways is sounded once.
 *  5. A closed room takes it back to the code screen with the usual words.
 *
 *   bun scripts/live-show-tv-check.ts
 */
import { statSync } from "node:fs";
import { chromium, type Page, type WebSocketRoute } from "playwright";
import { TV_POLL_MS, tvRefusalLine } from "../src/lib/tv/tv";
import { buildTvView } from "../src/lib/tv/tv.server";
import { chromiumPath, puzzleFor } from "./arcade-viewport-lib";
import { DEVICE_INIT } from "./device-emulation";
import { checker } from "./live-field-prove";
import { startSafeAreaServer } from "./safe-area-server";

const check = checker("live-show-tv-check");
const NOW = Date.now();
const ROOM = "d0000000-0000-4000-8000-000000000001";
const iso = (ms: number) => new Date(ms).toISOString();
const types = ["breaker", "hover", "rally"];
const players = ["Asha", "Ben"].map((name, i) => ({
  id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: 0, intro_ready_round: 0, muted_by_host: false,
  last_reaction_at: null, last_seen_at: iso(NOW), status: "active", joined_at: iso(NOW - 60_000), colour: i * 3, icon: null, submitted_round: 0,
}));
const view = (over: object) =>
  buildTvView({ id: ROOM, room_code: "ZK4P", status: "waiting", current_round: 0, phase: "starting", phase_started_at: iso(Date.now()), round_count: 3, disbanded_at: null, round_order: types, puzzles_public: types.map((t) => puzzleFor(t)), selected_categories: [], ...over } as never, players as never, [] as never, Date.now());
const playing = { status: "in_progress", current_round: 1, phase: "puzzle" };

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-live-show-tv", buildId: "live-show-tv" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
const asks = (page: Page) => page.evaluate(() => (window as unknown as { __harnessTvAsks?: number }).__harnessTvAsks ?? 0);
/** Every sound file started, by its size, and every named cue, as the page plays them. */
const LISTEN = `(() => {
  const heard = (window.__heard = { files: [], cues: [] });
  const size = new WeakMap();
  const decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (data, ...rest) {
    const n = data.byteLength;
    return decode.call(this, data, ...rest).then((buffer) => (size.set(buffer, n), buffer));
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    heard.files.push(size.get(this.buffer) ?? 0);
    return start.apply(this, args);
  };
  window.addEventListener("duelz-sound", (e) => heard.cues.push(e.detail.cue));
})()`;
const heard = (page: Page) => page.evaluate(() => (window as unknown as { __heard: { files: number[]; cues: string[] } }).__heard);
const TIMES_UP = statSync("public/sounds/voice.timesUp.mp3").size;

async function open(on: boolean) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await context.addInitScript(DEVICE_INIT);
  await context.addInitScript(LISTEN);
  const page = await context.newPage();
  const sockets: { ws: WebSocketRoute; url: string; said: string[] }[] = [];
  await page.routeWebSocket(/\/live\/show\/ws/, (ws) => {
    const socket = { ws, url: ws.url(), said: [] as string[] };
    sockets.push(socket);
    ws.onMessage((m) => {
      socket.said.push(String(m));
      if (m === "p") ws.send("q");
    });
  });
  await page.addInitScript(({ on: enabled, lobby, room }) => {
    Object.assign(window, {
      __harness: { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: { code: "K7MQ3X" } },
      __harnessTv: lobby, __harnessNow: lobby.serverNowMs,
      ...(enabled ? { __DUELZ_SHOW_CHANNEL__: true, __harnessTvTicket: { room, ticket: "the.ticket" } } : {}),
    });
  }, { on, lobby: view({}) as never as { serverNowMs: number }, room: ROOM });
  await page.goto(`${server.origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
  await page.waitForSelector("[data-tv-screen]", { timeout: 60_000 });
  return { page, sockets, close: () => context.close() };
}
const phase = (page: Page, name: string, ms = 3_000) => page.waitForSelector(`[data-tv-screen="${name}"]`, { timeout: ms }).then(() => true, () => false);
const until = async (ok: () => boolean, ms: number) => {
  for (const end = Date.now() + ms; Date.now() < end && !ok(); ) await new Promise((r) => setTimeout(r, 50));
  return ok();
};

try {
  /* 1. Off */
  const off = await open(false);
  const from = await asks(off.page);
  await off.page.waitForTimeout(3 * TV_POLL_MS + 500);
  check((await asks(off.page)) - from >= 3 && off.sockets.length === 0, `off: it asks every ${TV_POLL_MS} ms and opens no connection (${(await asks(off.page)) - from} asks, ${off.sockets.length} connections)`);
  await off.close();

  /* 2. On */
  const { page, sockets, close } = await open(true);
  check(await until(() => sockets.length === 1 && sockets[0]!.said.length >= 1, 10_000), "on: it opens one connection");
  check(sockets[0]!.url === `wss://joulz.uk/live/show/ws?room=${ROOM}` && sockets[0]!.said[0] === JSON.stringify({ v: 1, m: "hello", ticket: "the.ticket", sound: false }), `to the room's show, with its ticket (${sockets[0]!.url} ${sockets[0]!.said[0]})`);
  const say = (msg: object) => sockets.at(-1)!.ws.send(JSON.stringify({ v: 1, ...msg }));
  say({ m: "view", crowd: null, view: view({ ...playing, phase: "intro" }) });
  check(await phase(page, "intro"), "it shows what it is told, with no ask");
  const quiet = await asks(page);
  await page.waitForTimeout(3 * TV_POLL_MS);
  check((await asks(page)) === quiet && (await phase(page, "intro", 100)), `and has stopped asking (${(await asks(page)) - quiet} asks in ${(3 * TV_POLL_MS) / 1000} s)`);
  say({ m: "view", crowd: null, view: view(playing) });
  check(await phase(page, "puzzle"), "the round begins");
  say({ m: "live", s: [[1, 137], [2, 84]] });
  check(await page.waitForFunction(() => /137/.test(document.body.innerText) && /84/.test(document.body.innerText), undefined, { timeout: 3_000 }).then(() => true, () => false), "and the live scores are on the screen");

  /* 3. A drop */
  await page.evaluate((v) => void Object.assign(window, { __harnessTv: v }), view({ ...playing, phase: "reveal" }) as never);
  const before = await asks(page);
  await sockets[0]!.ws.close({ code: 1006 }).catch(() => sockets[0]!.ws.close());
  check(await phase(page, "reveal", 1_500), "the line drops: it asks at once, and the show goes on");
  check((await asks(page)) > before && (await until(() => sockets.length === 2 && sockets[1]!.said.length >= 1, 4_000)), "and tries the line again");
  const waiting = await asks(page);
  await page.waitForTimeout(2 * TV_POLL_MS);
  check((await asks(page)) > waiting, "still asking while the new line has said nothing");
  say({ m: "view", crowd: null, view: view({ ...playing, phase: "result" }) });
  check(await phase(page, "result"), "the line is back, with the whole room");
  await page.waitForTimeout(300);
  const again = await asks(page);
  await page.waitForTimeout(2 * TV_POLL_MS);
  check((await asks(page)) === again, "and it stops asking again");

  /* 4. Sounds */
  const button = page.locator("[data-tv-sound] button").first();
  await button.click();
  check(await until(() => sockets.at(-1)!.said.some((m) => m === JSON.stringify({ v: 1, m: "sound", on: true })), 2_000), "Sound on is said on the line");
  await page.waitForTimeout(1_500);
  const title = (started: number, now = started) => ({ ...view({ ...playing, current_round: 2, phase: "round_title", phase_started_at: iso(started) }), serverNowMs: now });
  const began = Date.now();
  const cues = async (name: string) => (await heard(page)).cues.filter((c) => c === name).length;
  say({ m: "view", crowd: null, view: title(began) });
  await page.waitForTimeout(400);
  say({ m: "view", crowd: null, view: title(began + 60, began + 400) });
  await page.waitForTimeout(400);
  check((await cues("room.round.2")) === 1, `a round's title whose start is corrected sounds once (${await cues("room.round.2")})`);
  const play = Date.now();
  const puzzle2 = { ...view({ ...playing, current_round: 2, phase_started_at: iso(play) }), serverNowMs: play };
  const reveal = (now: number, shift = 0) => ({ ...view({ ...playing, current_round: 2, phase: "reveal", phase_started_at: iso(play + 1_000 + shift) }), serverNowMs: now });
  const ups = async () => (await heard(page)).files.filter((n) => n === TIMES_UP).length;
  say({ m: "view", crowd: null, view: puzzle2 });
  await page.waitForTimeout(1_000);
  say({ m: "view", crowd: null, view: reveal(play + 1_000) });
  await page.waitForTimeout(500);
  check((await ups()) === 1, `time's up is called (${await ups()})`);
  // Told again; an old view, late, and the moment again; the start put right; then the line drops and the app says it too.
  say({ m: "view", crowd: null, view: reveal(play + 1_500) });
  say({ m: "view", crowd: null, view: puzzle2 });
  await page.waitForTimeout(200);
  check(await phase(page, "reveal", 50), "a view that arrives late doesn't take the screen back");
  say({ m: "view", crowd: null, view: { ...puzzle2, serverNowMs: play + 1_700 } });
  await page.waitForTimeout(150);
  say({ m: "view", crowd: null, view: reveal(play + 1_900, 150) });
  await page.waitForTimeout(300);
  await page.evaluate((v) => void Object.assign(window, { __harnessTv: v }), reveal(play + 2_400, 200) as never);
  await sockets.at(-1)!.ws.close({ code: 1006 }).catch(() => undefined);
  const lines = sockets.length;
  await until(() => sockets.length > lines && sockets.at(-1)!.said.length >= 1, 4_000);
  say({ m: "view", crowd: null, view: reveal(play + 2_500, 250) });
  await page.waitForTimeout(700);
  check((await ups()) === 1, `and only once, though it was told seven times over, by both ways (${await ups()})`);

  /* 5. The end */
  say({ m: "end", reason: "ended" });
  check(await page.waitForFunction((line) => document.querySelector("[data-tv-refusal]")?.textContent?.trim() === line, tvRefusalLine("ended"), { timeout: 3_000 }).then(() => true, () => false), "a closed room takes it back to the code, with the usual words");
  await close();
} catch (error) {
  check(false, String(error));
} finally {
  await browser.close();
  await server.close();
}
check.report();
process.exit(0);
