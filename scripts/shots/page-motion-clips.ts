/**
 * Page motion clips (24 Dec 2026; a tool, not a check): every change of screen in the app at 390×844, one short clip each, with a
 * filmstrip at fixed times after the tap and what moved: each animation that ran (its element, name and time), when the
 * last one ended, how long the page was see-through and any layout shift. Used for docs/page-motion/README.md.
 *
 *   bun scripts/shots/page-motion-clips.ts --group=app --origin=http://127.0.0.1:5611 --out=<dir> [only…]
 *   bun scripts/shots/page-motion-clips.ts --group=room|play|sheets --out=<dir> [only…] [--reduced] [--saver]
 *
 *  - app: the real app on a running dev server (real routes, tabs, the browser's Back). With --production, on a production
 *    build's own server, which moves only for a browser that does not say it is automated.
 *  - room, play, sheets: the real screens through scripts/safe-area-harness.tsx (no backend: the harness steps the room's phase).
 * --set=tab:180,push:200,pop:160 records with other times (the kit's --motion-* names), to compare them.
 * A flow named in the arguments runs alone. Each step writes <flow>-<step>.mp4, .jpg (the filmstrip) and .json (its figures).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Browser, BrowserContext, Page } from "playwright";

import { ONBOARDING_KEY } from "../../src/lib/onboarding";
import { boardsFixture } from "../leaderboards-fixture";
import { startSafeAreaServer } from "../safe-area-server";
import { shopFixture } from "../shop-fixture";
import { CHROMIUM_PATHS, openThemeScreen, room, type ThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const arg = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GROUP = arg("group") ?? "app";
const OUT = arg("out") ?? ".shots/page-motion";
const ORIGIN = arg("origin") ?? "http://127.0.0.1:5611";
const REDUCED = args.includes("--reduced");
const SAVER = args.includes("--saver");
const PRODUCTION = args.includes("--production");
const SET = (arg("set") ?? "")
  .split(",")
  .filter(Boolean)
  .map((pair) => pair.split(":"))
  .map(([name, ms]) => `--motion-${name}: ${ms}ms;`)
  .join(" ");
const ONLY = args.filter((a) => !a.startsWith("--"));
const VIEW = { width: 390, height: 844 };
/** The filmstrip's frames, ms after the tap (or the phase change). */
export const STRIP_MS = [0, 40, 80, 120, 160, 200, 250, 300, 400, 600];
mkdirSync(OUT, { recursive: true });

interface Step {
  id: string;
  /** From → to, in plain words. */
  label: string;
  act: (page: Page) => Promise<unknown>;
  /** Recorded this long after the act. */
  ms?: number;
  /** Not recorded: waits or taps that set the next step up. */
  before?: (page: Page) => Promise<unknown>;
}
interface Flow {
  name: string;
  open: (browser: Browser) => Promise<{ context: BrowserContext; page: Page }>;
  steps: Step[];
}

/* ------------------------------------------------------------------ the page's probe */

function PROBE(): void {
  interface Seen {
    what: string;
    name: string;
    ms: number;
    delay: number;
    first: number;
    last: number;
    props: string;
  }
  const w = window as unknown as Record<string, unknown>;
  let on = false;
  let t0 = 0;
  let seen = new Map<string, Seen>();
  let dim: number[] = [];
  let shifts: { value: number; at: number }[] = [];
  let firstChange: number | null = null;
  // The button a player wants next (Continue, Play again): when it is in the page, and when it is there whole.
  const MAIN =
    "[data-continue-footer] button, [data-podium-actions] button, [data-practice-reveal-actions] button:last-child";
  let oldMain: Element | null = null;
  let mainAt: number | null = null;
  let mainWhole: number | null = null;
  const main = () => {
    if (mainWhole !== null) return;
    const el = document.querySelector(MAIN);
    if (!el || el === oldMain) return;
    let opacity = 1;
    for (let up: Element | null = el; up; up = up.parentElement)
      opacity *= Number(getComputedStyle(up).opacity);
    mainAt ??= performance.now() - t0;
    if (opacity >= 0.95) mainWhole = performance.now() - t0;
  };
  const describe = (el: Element | null, pseudo: string | null) => {
    if (!el) return pseudo ?? "?";
    const h = el as HTMLElement;
    const data = Object.keys(h.dataset ?? {})
      .filter((k) => k !== "tsdSource")
      .slice(0, 1)
      .map((k) => `[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}]`)
      .join("");
    const cls =
      typeof h.className === "string"
        ? h.className
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 1)
            .map((c) => `.${c}`)
            .join("")
        : "";
    return `${el.tagName.toLowerCase()}${data || cls}${pseudo ?? ""}`;
  };
  const start = () => {
    if (!on || t0) return;
    t0 = performance.now();
    w["__pmT0"] = Date.now();
  };
  for (const type of ["click", "popstate"]) window.addEventListener(type, start, true);
  const frame = () => {
    if (!on) return;
    if (t0) {
      const now = performance.now() - t0;
      for (const a of document.getAnimations()) {
        const e = a.effect as KeyframeEffect | null;
        const t = e?.getTiming();
        // A finished animation held at its end (fill both) is still listed: only a running one moves anything.
        if (!t || t.iterations === Infinity || a.playState !== "running") continue;
        const name =
          (a as unknown as { animationName?: string }).animationName ??
          ((a as unknown as { transitionProperty?: string }).transitionProperty
            ? `transition ${(a as unknown as { transitionProperty: string }).transitionProperty}`
            : "script");
        const what = describe(e!.target, e!.pseudoElement);
        const key = `${what}|${name}|${String(t.duration)}`;
        const had = seen.get(key);
        if (had) had.last = now;
        else {
          const props = [
            ...new Set(
              e!
                .getKeyframes()
                .flatMap((k) =>
                  Object.keys(k).filter(
                    (p) => !["offset", "computedOffset", "easing", "composite"].includes(p),
                  ),
                ),
            ),
          ].join("+");
          seen.set(key, {
            what,
            name,
            ms: Number(t.duration),
            delay: Number(t.delay),
            first: now,
            last: now,
            props,
          });
        }
      }
      main();
      const column = document.querySelector("[data-shell-column]");
      if (column) dim.push(Number(getComputedStyle(column).opacity));
    }
    requestAnimationFrame(frame);
  };
  try {
    new PerformanceObserver((list) => {
      if (on && t0)
        for (const s of list.getEntries())
          shifts.push({
            value: (s as unknown as { value: number }).value,
            at: Math.round(s.startTime - t0),
          });
    }).observe({ type: "layout-shift" });
  } catch {
    /* not in this browser */
  }
  document.addEventListener("DOMContentLoaded", () => {
    new MutationObserver((list) => {
      if (
        on &&
        t0 &&
        firstChange === null &&
        list.some((m) =>
          [...m.addedNodes].some(
            (n) => n instanceof HTMLElement && n.querySelectorAll("*").length > 3,
          ),
        )
      )
        firstChange = performance.now() - t0;
    }).observe(document.body, { childList: true, subtree: true });
  });
  w["__pm"] = {
    arm: () => {
      on = true;
      t0 = 0;
      seen = new Map();
      dim = [];
      shifts = [];
      firstChange = null;
      oldMain = document.querySelector(MAIN);
      mainAt = mainWhole = null;
      requestAnimationFrame(frame);
    },
    start,
    stop: () => {
      on = false;
      const list = [...seen.values()].sort((a, b) => a.first - b.first);
      const round = (n: number) => Math.round(n);
      return {
        t0: w["__pmT0"],
        firstChange: firstChange === null ? null : round(firstChange),
        lastEnd: list.length ? round(Math.max(...list.map((s) => s.last))) : null,
        dimFrames: dim.filter((o) => o < 0.99).length,
        shift: Number(shifts.reduce((sum, s) => sum + s.value, 0).toFixed(4)),
        mainAt: mainAt === null ? null : round(mainAt),
        mainWhole: mainWhole === null ? null : round(mainWhole),
        shiftAt: shifts.map((s) => s.at),
        anims: list.map((s) => ({
          what: s.what,
          name: s.name,
          ms: s.ms,
          delay: s.delay,
          at: round(s.first),
          props: s.props,
        })),
      };
    },
  };
}
type Pm = { __pm: { arm: () => void; start: () => void; stop: () => Record<string, unknown> } };

/* ------------------------------------------------------------------ recording */

async function recordStep(
  page: Page,
  context: BrowserContext,
  flow: string,
  step: Step,
): Promise<void> {
  if (step.before) await step.before(page);
  const cdp = await context.newCDPSession(page);
  const frames: { ts: number; data: string }[] = [];
  cdp.on(
    "Page.screencastFrame",
    (e: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
      frames.push({ ts: (e.metadata.timestamp ?? Date.now() / 1000) * 1000, data: e.data });
      void cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
    },
  );
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 82, everyNthFrame: 1 });
  await page.waitForTimeout(250);
  await page.evaluate(() => (window as unknown as Pm).__pm.arm());
  await step.act(page);
  await page.waitForTimeout(step.ms ?? 1000);
  const probe = (await page.evaluate(() => (window as unknown as Pm).__pm.stop())) as {
    t0?: number;
  } & Record<string, unknown>;
  await cdp.send("Page.stopScreencast").catch(() => {});
  await cdp.detach().catch(() => {});
  const t0 = probe.t0 ?? frames[0]!.ts;
  const name = `${flow}-${step.id}`;
  const dir = mkdtempSync(join(tmpdir(), "page-motion-"));
  try {
    const kept = frames.filter((f) => f.ts >= t0 - 300);
    const list = kept.length ? kept : frames.slice(-1);
    // The still screen before the tap opens the clip, however long ago it was drawn.
    const earlier = frames.filter((f) => f.ts < t0 - 300).at(-1);
    if (earlier) list.unshift({ ts: t0 - 300, data: earlier.data });
    const lines: string[] = [];
    list.forEach((f, i) => {
      const file = join(dir, `f${String(i).padStart(4, "0")}.jpg`);
      writeFileSync(file, Buffer.from(f.data, "base64"));
      const next = list[i + 1];
      lines.push(
        `file '${file}'`,
        `duration ${(next ? Math.max(0.001, (next.ts - f.ts) / 1000) : 0.5).toFixed(4)}`,
      );
    });
    lines.push(`file '${join(dir, `f${String(list.length - 1).padStart(4, "0")}.jpg`)}'`);
    writeFileSync(join(dir, "list.txt"), lines.join("\n"));
    const ff = (...a: string[]) =>
      execFileSync("ffmpeg", ["-hide_banner", "-nostdin", "-v", "error", "-y", ...a]);
    ff(
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      join(dir, "list.txt"),
      "-vf",
      "fps=50,scale=390:844,format=yuv420p",
      "-c:v",
      "libx264",
      "-crf",
      "27",
      "-preset",
      "veryfast",
      "-movflags",
      "+faststart",
      join(OUT, `${name}.mp4`),
    );
    const inputs = STRIP_MS.flatMap((ms) => {
      const at = [...list].reverse().find((f) => f.ts <= t0 + ms) ?? list[0]!;
      return ["-i", join(dir, `f${String(list.indexOf(at)).padStart(4, "0")}.jpg`)];
    });
    const n = STRIP_MS.length;
    ff(
      ...inputs,
      "-filter_complex",
      `${STRIP_MS.map((_, i) => `[${i}]scale=156:338,pad=162:338:3:0:gray[s${i}]`).join(";")};${STRIP_MS.map((_, i) => `[s${i}]`).join("")}hstack=inputs=${n}`,
      "-frames:v",
      "1",
      "-q:v",
      "4",
      join(OUT, `${name}.jpg`),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  delete probe.t0;
  // One small file a step, so groups recorded side by side never write over each other.
  writeFileSync(
    join(OUT, `${name}.json`),
    JSON.stringify({ name, label: step.label, frames: frames.length, ...probe }, null, 1),
  );
  const anims = probe["anims"] as { what: string; name: string; ms: number }[];
  console.log(
    `${name}: ${step.label} | new screen ${String(probe["firstChange"])} ms, last end ${String(probe["lastEnd"])} ms, dim frames ${String(probe["dimFrames"])}, shift ${String(probe["shift"])}${probe["mainAt"] === null ? "" : `, main button in at ${String(probe["mainAt"])} and whole at ${String(probe["mainWhole"])} ms`} | ${anims
      .slice(0, 6)
      .map((a) => `${a.what} ${a.name} ${a.ms}`)
      .join("; ")}${anims.length > 6 ? ` (+${anims.length - 6})` : ""}`,
  );
}

/* ------------------------------------------------------------------ the flows */

const click = (selector: string) => (page: Page) => page.locator(selector).first().click();
const button =
  (name: string, exact = true) =>
  (page: Page) =>
    page.getByRole("button", { name, exact }).first().click();
/** Through the app's own router, as the screen's own tap does (Home's cards need the server to be there to tap). */
const go = (to: object) => (page: Page) =>
  page.evaluate((o) => {
    (window as unknown as Pm).__pm.start();
    void (
      window as unknown as { __TSR_ROUTER__: { navigate: (options: object) => Promise<void> } }
    ).__TSR_ROUTER__.navigate(o);
  }, to);
const rest = (ms: number) => (page: Page) => page.waitForTimeout(ms);
const setSaver = `try { ${SAVER ? `localStorage.setItem("duelz-battery-saver:v1", "1");` : ""} } catch {}`;

/** The real app. */
const app =
  (path: string): Flow["open"] =>
  async (browser) => {
    const context = await browser.newContext({
      viewport: VIEW,
      reducedMotion: REDUCED ? "reduce" : "no-preference",
      hasTouch: true,
    });
    await context.addInitScript(PROBE);
    await context.addInitScript(setSaver);
    if (SET)
      await context.addInitScript((css) => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent = `:root:root { ${css} }`;
          document.head.append(style);
        });
      }, SET);
    await context.addInitScript((key) => {
      const w = window as unknown as Record<string, unknown>;
      w["__DUELZ_ALLOW_TRANSITIONS__"] = true;
      w["__DUELZ_ALLOW_SPLASH__"] = false;
      w["__DUELZ_SHOP_TAB__"] = true;
      try {
        localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" }));
        localStorage.setItem(key, "1");
      } catch {
        /* storage blocked */
      }
    }, ONBOARDING_KEY);
    const page = await context.newPage();
    await page.goto(ORIGIN + path, { waitUntil: "load", timeout: 120_000 });
    await page.locator("[data-shell-column]").first().waitFor({ timeout: 20_000 });
    await page.waitForFunction(
      () => {
        const el = document.querySelector("[data-shell-column] button, [data-shell-column] a");
        return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
      },
      undefined,
      { timeout: 20_000 },
    );
    // Every route's code first: this dev server compiles a route on its first visit, which would be all a clip showed.
    await page.evaluate(async () => {
      const router = (
        window as unknown as {
          __TSR_ROUTER__: { preloadRoute: (options: object) => Promise<unknown> };
        }
      ).__TSR_ROUTER__;
      const to = [
        { to: "/" },
        { to: "/practice" },
        { to: "/practice", search: { page: "tubes" } },
        { to: "/tournaments" },
        { to: "/shop" },
        { to: "/profile" },
        { to: "/rooms" },
        { to: "/settings" },
        { to: "/card" },
        { to: "/leaderboards" },
        { to: "/friends" },
        { to: "/daily" },
        { to: "/duel/$code", params: { code: "SAFE" } },
      ];
      await Promise.race([
        Promise.allSettled(to.map((o) => router.preloadRoute(o))),
        new Promise((r) => setTimeout(r, 12_000)),
      ]);
    });
    await page.waitForTimeout(2200);
    return { context, page };
  };
const tab = (id: string) => click(`[data-app-tabbar] [data-tab='${id}']`);

const back = (page: Page) => page.evaluate(() => history.back());

const APP: Flow[] = [
  {
    name: "tabs-left",
    open: app("/profile"),
    steps: [
      { id: "you-shop", label: "You to Shop", act: tab("shop") },
      { id: "shop-compete", label: "Shop to Compete", act: tab("tournaments"), before: rest(1200) },
      { id: "compete-games", label: "Compete to Games", act: tab("practice"), before: rest(1200) },
      { id: "games-home", label: "Games to Home", act: tab("play"), before: rest(1500) },
    ],
  },
  {
    name: "twice",
    open: app("/"),
    steps: [
      {
        id: "two-taps",
        label: "Home to Games, and a second tap on Compete during the move",
        // The second tap from inside the page, or it would arrive after the move has ended.
        act: async (p) => {
          await p.evaluate(() => {
            const press = (id: string) => {
              const el = document.querySelector(`[data-app-tabbar] [data-tab='${id}']`)!;
              el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
              (el as HTMLElement).click();
            };
            const wait = () =>
              document.querySelector("[data-motion-ghost]")
                ? setTimeout(() => press("tournaments"), 90)
                : requestAnimationFrame(wait);
            requestAnimationFrame(wait);
            press("practice");
          });
        },
        before: rest(800),
      },
    ],
  },
  {
    name: "game-push",
    open: app("/practice"),
    steps: [
      {
        id: "open",
        label: "Games to a game's page as a push (for comparison: a tile flies today)",
        // The tile the flight's clip taps, so the two can be compared.
        act: async (p) => {
          const page = await p
            .locator("[data-practice-game]")
            .first()
            .getAttribute("data-practice-game");
          await go({ to: "/practice", search: { page } })(p);
        },
      },
      {
        id: "back",
        label: "That page back to Games (the phone's own Back)",
        act: back,
        before: rest(1200),
      },
    ],
  },
  {
    name: "profile",
    open: app("/friends"),
    steps: [
      {
        id: "open",
        label: "Friends to a player's profile",
        act: go({ to: "/career", search: { player: "00000000-0000-4000-8000-000000000001" } }),
      },
      { id: "back", label: "The profile back to Friends", act: back, before: rest(1200) },
    ],
  },
  {
    name: "inside",
    open: app("/practice"),
    steps: [
      {
        id: "sub-tab",
        label: "Games: Puzzles to Arcade",
        act: (p) =>
          p
            .getByText(/^Arcade · /)
            .first()
            .click(),
      },
    ],
  },
  {
    name: "tabs",
    open: app("/"),
    steps: [
      { id: "home-games", label: "Home to Games", act: tab("practice") },
      {
        id: "games-compete",
        label: "Games to Compete",
        act: tab("tournaments"),
        before: rest(1500),
      },
      { id: "compete-shop", label: "Compete to Shop", act: tab("shop"), before: rest(1200) },
      { id: "shop-you", label: "Shop to You", act: tab("you"), before: rest(1200) },
      { id: "you-home", label: "You to Home", act: tab("play"), before: rest(1200) },
    ],
  },
  {
    name: "game-page",
    open: app("/practice"),
    steps: [
      {
        id: "open",
        label: "Games to a game's page (tap a tile)",
        act: click("[data-practice-game] button"),
      },
      {
        id: "back",
        label: "A game's page back to Games (Back button)",
        act: click("[data-game-page-back]"),
        before: rest(1000),
      },
      {
        id: "browser-back",
        label: "A game's page back to Games (the phone's own Back)",
        act: (p) => p.evaluate(() => history.back()),
        before: async (p) => {
          await click("[data-practice-game] button")(p);
          await p.waitForTimeout(1500);
        },
      },
    ],
  },
  {
    name: "pushed",
    open: app("/"),
    steps: [
      {
        id: "home-game-page",
        label: "Home to a game's page (Featured)",
        act: go({ to: "/practice", search: { page: "tubes" } }),
        ms: 1400,
      },
      {
        id: "game-page-home",
        label: "That page back to Home (the phone's own Back)",
        act: (p) => p.evaluate(() => history.back()),
        before: rest(1000),
      },
      {
        id: "home-rooms",
        label: "Home to Rooms (Create)",
        act: (p) =>
          p
            .getByRole("button", { name: /^Create/ })
            .first()
            .click(),
        before: rest(1200),
      },
      {
        id: "rooms-home",
        label: "Rooms back to Home (Back button)",
        act: button("Back"),
        before: rest(1000),
      },
      {
        id: "home-daily",
        label: "Home to the Daily",
        act: go({ to: "/daily", search: { kind: "puzzle" } }),
        before: rest(1200),
        ms: 1600,
      },
      {
        id: "daily-home",
        label: "The Daily back to Home (the phone's own Back)",
        act: (p) => p.evaluate(() => history.back()),
        before: rest(1500),
      },
    ],
  },
  {
    name: "you",
    open: app("/profile"),
    steps: [
      { id: "settings", label: "You to Settings", act: button("Settings") },
      {
        id: "settings-back",
        label: "Settings back to You (Back button)",
        act: button("Back"),
        before: rest(1000),
      },
      {
        id: "save-sheet",
        label: "You: the save-your-progress sheet opens (a guest taps Customise)",
        act: button("Customise card"),
        before: rest(1200),
      },
    ],
  },
  {
    name: "sheet-boards",
    open: app("/leaderboards"),
    steps: [
      {
        id: "open",
        label: "Leaderboards: the Boards sheet opens",
        act: (p) =>
          p
            .getByRole("button", { name: /^Board/ })
            .first()
            .click(),
      },
      {
        id: "close",
        label: "The Boards sheet closes (✕)",
        act: button("Close boards"),
        before: rest(600),
      },
    ],
  },
  {
    name: "join",
    open: app("/rooms"),
    steps: [
      {
        id: "into-room",
        label: "Rooms into a room (its loading screen)",
        act: go({ to: "/duel/$code", params: { code: "SAFE" } }),
        ms: 1600,
      },
    ],
  },
];

type RoomRow = ReturnType<ReturnType<typeof room>>;
/** Moves the harness's room to a phase that began `agoMs` ago, as the server's change arrives on a phone. */
const phase =
  (
    status: "waiting" | "in_progress" | "finished",
    name: string,
    opts: Parameters<typeof room>[2] = {},
    agoMs = 0,
  ) =>
  async (page: Page) => {
    const next = room(status, name, { players: 4, rounds: 2, ...opts })() as RoomRow;
    await page.evaluate(
      ({ next: n, ago }) => {
        const at = new Date(Date.now() - ago).toISOString();
        const seen = new Date(Date.now() + 600_000).toISOString();
        n.duel.phase_started_at = at;
        n.duel.round_started_at = at;
        for (const p of n.players) p.last_seen_at = seen;
        (window as unknown as Pm).__pm.start();
        (
          window as unknown as { __harness: { update: (f: (r: unknown) => void) => void } }
        ).__harness.update((r) => Object.assign(r as object, n));
      },
      { next, ago: agoMs },
    );
  };
const harness: { origin: string } = { origin: "" };
const screen =
  (s: ThemeScreen): Flow["open"] =>
  (browser) =>
    openThemeScreen(
      browser,
      harness.origin,
      s,
      {
        name: "phone",
        ...{ w: VIEW.width, h: VIEW.height },
        scale: 1,
        ...(REDUCED ? { reducedMotion: true } : {}),
      } as never,
      async (context) => {
        await context.addInitScript(PROBE);
        await context.addInitScript(setSaver);
        await context.addInitScript(() => {
          (window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"] = true;
        });
      },
    );
const seen = (r: () => RoomRow) => () => {
  const made = r();
  for (const p of made.players) p.last_seen_at = new Date(Date.now() + 600_000).toISOString();
  return made;
};
const lobby: ThemeScreen = {
  name: "lobby",
  mode: "room",
  room: seen(room("waiting", "starting", { players: 4 })),
};
const reveal = { revealParts: true } as const;

const ROOM: Flow[] = [
  {
    name: "room-start",
    open: screen(lobby),
    steps: [
      {
        id: "lobby-starting",
        label: "Lobby to Prepare to Duel",
        act: phase("in_progress", "starting"),
      },
      {
        id: "starting-title",
        label: "Prepare to Duel to the round's title",
        act: phase("in_progress", "round_title"),
        before: rest(2500),
      },
      {
        id: "title-intro",
        label: "Round title to the round intro",
        act: phase("in_progress", "intro"),
        before: rest(100),
      },
      // The intro is 30 s of waiting, then 3-2-1: 200 ms before it.
      {
        id: "intro-countdown",
        label: "Round intro to the 3-2-1",
        act: phase("in_progress", "intro", {}, 29_800),
        before: rest(1000),
        ms: 1500,
      },
      {
        id: "countdown-play",
        label: "GO to the live round",
        act: phase("in_progress", "puzzle"),
        before: rest(1700),
        ms: 1500,
      },
    ],
  },
  {
    name: "room-end",
    open: screen({
      name: "play",
      mode: "room",
      room: seen(room("in_progress", "puzzle", { players: 4, rounds: 2 })),
    }),
    steps: [
      {
        id: "play-reveal",
        label: "The live round to the answer reveal",
        act: phase("in_progress", "reveal", reveal),
        before: rest(1200),
        ms: 1600,
      },
      {
        id: "reveal-result",
        label: "Answer reveal to the round's results",
        act: phase("in_progress", "result"),
        before: rest(2500),
        ms: 1600,
      },
      {
        id: "result-standings",
        label: "Round results to the standings",
        act: phase("in_progress", "standings"),
        before: rest(2000),
        ms: 1600,
      },
      {
        id: "standings-title",
        label: "Standings to the next round's title",
        act: phase("in_progress", "round_title", { rounds: 3 }),
        before: rest(2500),
        ms: 1200,
      },
    ],
  },
  {
    name: "room-final",
    open: screen({
      name: "last result",
      mode: "room",
      room: seen(room("in_progress", "result", { players: 4, rounds: 2, finalRound: true })),
    }),
    steps: [
      {
        id: "result-winner",
        label: "The last round to the winner reveal",
        act: phase("in_progress", "winner_reveal", { finalRound: true }),
        before: rest(1500),
        ms: 1600,
      },
      {
        id: "winner-podium",
        label: "Winner reveal to the podium",
        act: phase("finished", "winner_reveal"),
        before: rest(4000),
        ms: 1600,
      },
    ],
  },
  {
    // Two players: their own screens (RoundResult, DuelOverall, FinalResult).
    name: "room-duel",
    open: screen({
      name: "duel reveal",
      mode: "room",
      room: seen(
        room("in_progress", "reveal", { players: 2, rounds: 2, revealParts: true } as never),
      ),
    }),
    steps: [
      {
        id: "reveal-result",
        label: "Two players: answer reveal to the round's results",
        act: phase("in_progress", "result", { players: 2 } as never),
        before: rest(2000),
      },
      {
        id: "result-overall",
        label: "Two players: round results to the score so far",
        act: phase("in_progress", "standings", { players: 2 } as never),
        before: rest(1500),
      },
      {
        id: "winner-final",
        label: "Two players: the end of the match",
        act: phase("finished", "winner_reveal", { players: 2, finalRound: true } as never),
        before: rest(1500),
      },
    ],
  },
];

const PLAY: Flow[] = [
  {
    name: "play",
    open: screen({ name: "practice", mode: "practice", room: undefined as never }),
    steps: [
      {
        id: "page-intro",
        label: "A game's page to its round intro (Play)",
        act: click("[data-game-page-play]"),
        before: async (p) => {
          // The harness deals Box Six only: in the list of every puzzle.
          await p
            .getByRole("button", { name: /^All \d+/ })
            .first()
            .click();
          await p.locator("[data-practice-game] button", { hasText: "Box Six" }).first().click();
          await p.locator("[data-game-page-play]").first().waitFor({ timeout: 30_000 });
          await p.waitForTimeout(1200);
        },
        ms: 1200,
      },
      {
        id: "countdown-play",
        label: "The 3-2-1 to the live round",
        act: async (p) => {
          await p.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
        },
        before: async (p) => {
          await p.waitForFunction(
            () => {
              const n = document.querySelector(".intro-countdown-number");
              return n?.textContent?.trim() === "1";
            },
            undefined,
            { timeout: 30_000, polling: 30 },
          );
          await p.evaluate(() => {
            const o = new MutationObserver(() => {
              if (document.querySelector("[data-game-stage]")) {
                o.disconnect();
                (window as unknown as Pm).__pm.start();
              }
            });
            o.observe(document.body, { childList: true, subtree: true });
          });
        },
        ms: 1000,
      },
      {
        id: "menu-open",
        label: "The game menu sheet opens",
        act: click("[data-game-menu-button]"),
        before: rest(800),
      },
      {
        id: "menu-close",
        label: "The game menu sheet closes (✕)",
        act: button("Close game menu"),
        before: rest(600),
      },
      {
        id: "help-open",
        label: "The in-game help opens (How to play)",
        act: (p) =>
          p
            .getByRole("button", { name: /How to play/ })
            .first()
            .click(),
        before: async (p) => {
          await p.waitForTimeout(400);
          await click("[data-game-menu-button]")(p);
          await p.waitForTimeout(700);
        },
      },
      {
        id: "help-close",
        label: "The in-game help closes",
        act: click("[data-help-close]"),
        before: rest(500),
      },
    ],
  },
];

const SHEETS: Flow[] = [
  {
    name: "shop-item",
    open: screen({
      name: "shop",
      mode: "shop",
      plain: true,
      globals: { __DUELZ_SHOP_TAB__: true, __harnessShop: shopFixture() },
      search: { part: "shop" },
      waitMs: 800,
    }),
    steps: [
      {
        id: "open",
        label: "Shop: an item opens",
        act: click("[data-shop-item-buy='name-colour.sapphire']"),
        before: rest(800),
      },
      {
        id: "close",
        label: "The item closes (✕)",
        act: click("[data-jz='sheet'] [aria-label^='Close']"),
        before: rest(800),
      },
    ],
  },
  {
    name: "card-sheet",
    open: screen({
      name: "boards",
      mode: "leaderboards",
      plain: true,
      globals: { __harnessBoards: boardsFixture() },
      waitMs: 800,
    }),
    steps: [
      {
        id: "open",
        label: "Leaderboards: a player's card sheet opens",
        act: click("[data-board-list] [data-open-card]"),
        ms: 1400,
      },
      {
        id: "close",
        label: "The card sheet closes (✕)",
        act: button("Close card"),
        before: rest(600),
      },
    ],
  },
  {
    name: "lobby-settings",
    open: screen(lobby),
    steps: [
      {
        id: "open",
        label: "Lobby: the room settings sheet opens",
        act: click("[data-room-settings]"),
        before: rest(600),
      },
      {
        id: "close",
        label: "The room settings sheet closes (✕)",
        act: (p) => p.locator("[data-jz='sheet'] [aria-label^='Close']").first().click(),
        before: rest(700),
      },
      {
        id: "report-open",
        label: "Lobby: a player's … dialog opens",
        act: (p) => p.locator("button", { hasText: "Sam" }).first().click(),
        before: rest(700),
      },
      {
        id: "report-close",
        label: "That dialog closes (tap outside)",
        act: (p) => p.mouse.click(195, 60),
        before: rest(700),
      },
      {
        id: "menu-open",
        label: "Lobby: the room menu opens (⋮)",
        act: click("[data-room-menu]"),
        before: rest(700),
      },
      {
        id: "confirm-open",
        label: "Lobby: the Disband room question opens",
        act: (p) => p.getByRole("menuitem", { name: "Disband room" }).click(),
        before: rest(500),
      },
      {
        id: "confirm-close",
        label: "That question closes (Cancel)",
        act: (p) =>
          p.locator("[role='alertdialog']").getByRole("button", { name: "Cancel" }).click(),
        before: rest(700),
      },
    ],
  },
  {
    name: "chat",
    open: screen(lobby),
    steps: [
      {
        id: "open",
        label: "Lobby: the chat sheet opens",
        act: (p) =>
          p.evaluate(() => {
            const w = window as unknown as Pm & {
              __harnessChatOpen: boolean;
              __harness: { update: (f: () => void) => void };
            };
            w.__pm.start();
            w.__harnessChatOpen = true;
            w.__harness.update(() => undefined);
          }),
        before: rest(600),
      },
      {
        id: "close",
        label: "The chat sheet closes",
        act: (p) =>
          p.evaluate(() => {
            const w = window as unknown as Pm & {
              __harnessChatOpen: boolean;
              __harness: { update: (f: () => void) => void };
            };
            w.__pm.start();
            w.__harnessChatOpen = false;
            w.__harness.update(() => undefined);
          }),
        before: rest(700),
      },
    ],
  },
];

/* ------------------------------------------------------------------ run */

const GROUPS: Record<string, Flow[]> = { app: APP, room: ROOM, play: PLAY, sheets: SHEETS };
const flows = GROUPS[GROUP];
if (!flows) throw new Error(`--group is one of ${Object.keys(GROUPS).join(", ")}`);
const server =
  GROUP === "app"
    ? null
    : await startSafeAreaServer({
        cacheDir: `node_modules/.vite-page-motion-${GROUP}`,
        buildId: "page-motion",
      });
harness.origin = server?.origin ?? "";
const { chromium } = await import("playwright");
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)))!,
  args: PRODUCTION ? ["--disable-blink-features=AutomationControlled"] : [],
});
let failed = 0;
try {
  if (server) {
    // The cold dev server compiles the app on its first load: once, unrecorded.
    const warm = await screen(GROUP === "play" ? { name: "warm", mode: "practice" } : lobby)(
      browser,
    );
    await warm.context.close();
  }
  for (const flow of flows.filter((f) => !ONLY.length || ONLY.includes(f.name))) {
    const { context, page } = await flow.open(browser);
    page.setDefaultTimeout(6_000);
    page.on("pageerror", (e) =>
      console.log(`  page error (${flow.name}): ${e.message.split("\n")[0]}`),
    );
    for (const step of flow.steps) {
      try {
        await recordStep(page, context, flow.name, step);
      } catch (error) {
        failed++;
        await page
          .screenshot({ path: join(OUT, `missed-${flow.name}-${step.id}.png`) })
          .catch(() => {});
        console.log(
          `  MISSED ${flow.name}-${step.id}: ${(error as Error).message.split("\n").slice(0, 14).join(" / ")}`,
        );
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server?.close();
}
console.log(failed ? `${failed} step(s) missed` : "all steps recorded");
process.exit(failed ? 1 : 0);
