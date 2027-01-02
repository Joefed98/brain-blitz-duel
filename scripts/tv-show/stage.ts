/**
 * A television on the bench: the /tv route in Chromium with the show channel's socket in our hands, so a check says what the
 * live server would and looks at what is drawn.
 */
import type { Browser, Page, WebSocketRoute } from "playwright";
import type { TvView } from "../../src/lib/tv/tv";
import { DEVICE_INIT } from "../device-emulation";
import { ROOM } from "./cast";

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

export async function openTv(browser: Browser, origin: string, first: TvView, opts: { width?: number; height?: number; cards?: unknown; replay?: unknown; reduced?: boolean } = {}): Promise<Tv> {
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
        __harnessTv: v.first, __harnessTvCards: v.cards, __harnessTvReplay: v.replay, __DUELZ_SHOW_CHANNEL__: true, __harnessTvTicket: { room: v.room, ticket: "the.ticket" },
      });
    },
    { first: first as never, cards: (opts.cards ?? {}) as never, replay: (opts.replay ?? null) as never, room: ROOM },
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
    close: () => context.close(),
  };
}

/** Everything still: the cross-fades over, the pictures there, the letters fitted. */
export async function settled(page: Page, ms = 900): Promise<void> {
  await page.waitForTimeout(ms);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)));
  });
}
