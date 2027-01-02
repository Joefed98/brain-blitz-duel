/**
 * A television on the bench: the /tv route in Chromium with the show channel's socket in our hands, so a check says what the
 * live server would and looks at what is drawn.
 */
import type { Browser, Page, WebSocketRoute } from "playwright";
import type { TvView } from "../../src/lib/tv/tv";
import { DEVICE_INIT } from "../device-emulation";
import { climbOf, farOf, liveOf, picsOf, ROOM, shotView, type Shot } from "./cast";
import type { Scene } from "./scenes";

export interface Tv {
  page: Page;
  /** Everything the page complained about. */
  errors: string[];
  say(msg: object): void;
  view(view: TvView): void;
  drop(): Promise<void>;
  lines(): number;
  close(): Promise<void>;
}

export async function openTv(browser: Browser, origin: string, first: TvView, opts: { width?: number; height?: number; cards?: unknown; replay?: unknown; reduced?: boolean; /** How well this screen keeps up, as the app's own test would find (fx/lowEnd.ts). */ slow?: 1 | 2 } = {}): Promise<Tv> {
  const context = await browser.newContext({ viewport: { width: opts.width ?? 1920, height: opts.height ?? 1080 }, deviceScaleFactor: 1, reducedMotion: opts.reduced ? "reduce" : "no-preference" });
  await context.addInitScript(DEVICE_INIT);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const sockets: { ws: WebSocketRoute; said: number }[] = [];
  let last = first;
  await page.routeWebSocket(/\/live\/show\/ws/, (ws) => {
    const socket = { ws, said: 0 };
    sockets.push(socket);
    ws.onMessage((m) => {
      if (m === "p") return ws.send("q");
      if (!socket.said++) ws.send(JSON.stringify({ v: 1, m: "view", crowd: null, view: last }));
    });
  });
  await page.addInitScript(
    (v) => {
      Object.assign(window, {
        __harness: { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: { code: "ZK4P" } },
        __harnessTv: v.first, __harnessTvCards: v.cards, __harnessTvReplay: v.replay, __DUELZ_SHOW_CHANNEL__: true, __harnessTvTicket: { room: v.room, ticket: "the.ticket" }, __duelzEffects: v.slow ?? "full",
      });
    },
    { first: first as never, cards: (opts.cards ?? {}) as never, replay: (opts.replay ?? null) as never, room: ROOM, slow: opts.slow },
  );
  await page.goto(`${origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
  await page.waitForSelector("[data-tv-screen]", { timeout: 60_000 });
  const say = (msg: object) => sockets.at(-1)?.ws.send(JSON.stringify({ v: 1, ...msg }));
  for (const end = Date.now() + 20_000; Date.now() < end && !sockets.at(-1)?.said; ) await page.waitForTimeout(50);
  return {
    page, errors, say,
    view(view) {
      last = view;
      say({ m: "view", crowd: null, view });
    },
    async drop() {
      await sockets.at(-1)!.ws.close({ code: 1006 }).catch(() => sockets.at(-1)!.ws.close());
    },
    lines: () => sockets.length,
    close: () => {
      for (const t of feeds.get(page) ?? []) clearInterval(t);
      return context.close();
    },
  };
}

const feeds = new WeakMap<Page, ReturnType<typeof setInterval>[]>();
/** The runs of a round being played, a piece a second as the server lets them go. */
function play(tv: Tv, view: TvView): void {
  const from = new Map<number, number>();
  // The stored run is shorter than the round: everybody is well into it, and nobody at its end.
  const began = Date.now() - Math.min(45_000, view.serverNowMs - view.phaseStartedAtMs!);
  const say = () => tv.say({ m: "pics", r: view.round, s: picsOf(view.players.length, Math.round(((Date.now() - began) * 60) / 1000), from) });
  say();
  feeds.set(tv.page, [...(feeds.get(tv.page) ?? []), setInterval(say, 1_000)]);
}

/**
 * Nothing moving: every word and every stack where it was a quarter of a second ago, twice running. A busy machine takes longer
 * to get there. The clock and what is fading out are left out of it, and it isn't waited for over ten seconds.
 */
async function still(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const now = () =>
      [...document.querySelectorAll<HTMLElement>(".tvs-layer:not([data-tvs-leaving]) :is(.tvs-top, .tvs-name, .tvs-total, .tvs-gain, [data-tv-picture])")]
        .map((e) => {
          const r = e.getBoundingClientRect();
          return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${e.matches(".tvs-top, [data-tv-picture]") ? "" : e.textContent}`;
        })
        .join("|");
    let was = now();
    for (let same = 0, end = performance.now() + 10_000; same < 2 && performance.now() < end; ) {
      await new Promise((r) => setTimeout(r, 250));
      const is = now();
      same = is === was ? same + 1 : 0;
      was = is;
    }
  });
}

/** Everything still: the cross-fades over, the pictures there, the letters fitted. `moving`: what is on goes on moving. */
export async function settled(page: Page, ms = 900, moving = false): Promise<void> {
  await page.waitForTimeout(ms);
  if (!moving) await still(page);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)));
  });
}

/** Brings a scene on as a game would: what comes after the play is shown to a TV that was there for it. */
export async function bring(tv: Tv, scene: Scene, shot: Shot, wait = 60): Promise<void> {
  if (scene.live) {
    // From the round's start, so what the line then says is news to this TV.
    const opening = shotView({ ...shot, phase: "puzzle", leaves: undefined, at: 500, done: [] });
    tv.view(opening);
    const now = shotView(shot);
    if (scene.beat === "live" && opening.show?.pics) play(tv, now);
    await tv.page.waitForTimeout(wait);
    if (scene.live === "climb") {
      const [first, ...rest] = climbOf(shot.players);
      tv.say({ m: "live", s: first! });
      await tv.page.waitForTimeout(300);
      tv.view(shotView(shot));
      for (const s of rest) {
        tv.say({ m: "live", s });
        await tv.page.waitForTimeout(Math.max(500, wait));
      }
      await tv.page.waitForSelector("[data-tv-cut]", { state: "attached", timeout: 5_000 }).catch(() => undefined);
      return;
    }
    tv.say(scene.live === "far" ? { m: "far", s: farOf(shot.players) } : { m: "live", s: liveOf(shot.players, scene.live === "late") });
    await tv.page.waitForTimeout(wait);
  }
  if (scene.after) {
    // The room's clock is held where it is meanwhile: a machine without a graphics card takes its time over a 3D picture.
    for (let i = 0, made = false; i < 20 && !made; i++) {
      tv.view(shotView({ ...shot, ...scene.after.shot }));
      made = await tv.page.waitForSelector(scene.after.until, { state: "attached", timeout: 1_500 }).then(() => true, () => false);
    }
    if (scene.after.from !== undefined) {
      tv.view(shotView({ ...shot, at: scene.after.from }));
      await tv.page.waitForTimeout(700);
    }
  }
  tv.view(shotView(shot));
  // The pictures take a moment to be made; then the clock goes back to where the sheet has it.
  if (scene.live && feeds.has(tv.page)) {
    for (let i = 0, made = false; i < 15 && !made; i++) {
      made = await tv.page.waitForFunction((n) => [...document.querySelectorAll("[data-tv-picture] canvas")].filter((c) => Number((c as HTMLCanvasElement).dataset["tick"] ?? 0) > 0).length >= n, shot.players > 8 ? 1 : 2, { timeout: 2_000 }).then(() => true, () => false);
      tv.view(shotView(shot));
    }
  }
}
