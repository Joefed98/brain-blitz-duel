/**
 * page-motion-check: the page motion kit (src/design/motion, 24 Dec 2026; whole-page moves 26 Dec 2026).
 *
 *  1. The rules: which way each change of page arrives, and the table: a row for every route, the tabs in the bar's order.
 *  2. The CSS: transform and opacity only, every keyframes ends in place, no time over 250 ms but the sheets' own 280 ms.
 *  3. In Chromium, on a bare page with the kit's real code and CSS: the arriving column is named before it is first painted
 *     and never darker than the kit says, a loading screen hands its move on, a tap lands mid-move, and nothing moves on a
 *     game screen, under the tile's flight, with Reduce Motion, with Battery saver or in a browser under automation.
 *     The small moves are read on a page with the rail beside it, the whole-page ones on a phone's.
 *  4. Whole-page moves: the two pages go together, the page left takes no taps and is gone at the end, a finger ends the
 *     move, and a second page change during one works.
 *  5. Settling: the room footer's button and anything marked still are whole on the first frame; the rest is in place by 250 ms.
 *
 *   bun scripts/page-motion-check.ts
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";

import { chromium, type Page } from "playwright";

import { TAB_PATHS, TABS } from "../src/design/components/TabBar";
import { pageMove, placeOf } from "../src/design/motion/moves";
import { ROUTE_MOVES } from "../src/design/motion/routeMoves";

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, what: string) => {
  if (ok) passes++;
  else {
    failures.push(what);
    console.log(`  FAIL: ${what}`);
  }
};

/* ------------------------------------------------------------------ 1. the rules */
const at = (url: string, index = 0) => {
  const [pathname, search] = url.split("?");
  return placeOf({
    pathname: pathname!,
    search: search ? `?${search}` : "",
    state: { __TSR_index: index },
  });
};
const RULES: [string, number, string, number, string | null][] = [
  ["/", 0, "/practice", 1, "right"],
  ["/practice", 1, "/", 0, "left"],
  ["/shop", 1, "/profile", 1, "right"],
  ["/", 0, "/practice?page=tubes", 1, "forward"],
  ["/practice?page=tubes", 1, "/", 0, "back"],
  ["/practice", 1, "/practice?page=tubes", 2, "forward"],
  ["/practice?page=tubes", 2, "/practice", 1, "back"],
  ["/", 0, "/rooms", 1, "forward"],
  ["/rooms", 1, "/duel/ABCD", 2, "forward"],
  ["/duel/ABCD", 2, "/rooms", 1, "back"],
  ["/duel/ABCD", 2, "/", 3, "back"],
  ["/profile", 1, "/settings", 2, "up"],
  ["/settings/", 2, "/profile", 1, "down"],
  ["/practice", 1, "/practice?category=word", 1, null],
  ["/duel/ABCD", 2, "/duel/ABCD", 2, null],
  // 26 Dec 2026: by the table.
  ["/profile", 1, "/shop", 1, "left"],
  ["/profile", 1, "/", 0, "left"],
  ["/profile", 1, "/more", 1, null],
  ["/profile", 1, "/card", 2, "up"],
  ["/card", 2, "/customise", 3, "forward"],
  ["/customise", 3, "/card", 2, "back"],
  ["/settings", 2, "/terms", 3, "forward"],
  ["/terms", 3, "/settings", 2, "back"],
  ["/settings", 2, "/", 3, "down"],
  ["/friends", 2, "/friends?player=7", 3, "forward"],
  ["/friends?player=7", 3, "/friends", 2, "back"],
  ["/career?player=7", 3, "/career?player=8", 4, "forward"],
  ["/daily-board?kind=puzzle", 2, "/daily-board?kind=arcade", 2, null],
  ["/shop", 1, "/shop?part=pass", 1, null],
  ["/rated", 1, "/duel/ABCD", 1, null],
  ["/duel/ABCD", 1, "/rated?match=1", 1, null],
  ["/tournament?id=1", 2, "/duel/ABCD", 3, null],
  ["/", 0, "/practice?game=tubes", 1, null],
  ["/practice?game=tubes", 1, "/practice?page=tubes", 1, null],
  ["/", 0, "/practice?first=1", 0, null],
];
for (const [a, i, b, j, want] of RULES)
  check(
    pageMove(at(a, i), at(b, j)) === want,
    `${a} to ${b}: ${want ?? "nothing"} (${pageMove(at(a, i), at(b, j)) ?? "nothing"})`,
  );

const files = readdirSync("src/routes")
  .filter((f) => f.endsWith(".tsx") && !f.startsWith("__"))
  .map(
    (f) => /createFileRoute\("([^"]+)"\)/.exec(readFileSync(`src/routes/${f}`, "utf8"))?.[1] ?? f,
  );
const missing = files.filter((route) => !(route in ROUTE_MOVES));
check(
  files.length > 30 && missing.length === 0,
  `every route has a row in the table (missing: ${missing.join(", ") || "none"})`,
);
const gone = Object.keys(ROUTE_MOVES).filter((route) => !files.includes(route));
check(gone.length === 0, `every row is a route (not one: ${gone.join(", ") || "none"})`);
const places = TABS.map((t) => ROUTE_MOVES[TAB_PATHS[t.tab]].place);
check(
  places.join() === TABS.map((_, i) => i).join(),
  `the tabs' places are the tab bar's own order (${places.join(", ")})`,
);

/* ------------------------------------------------------------------ 2. the CSS */
const css = readFileSync("src/design/motion/motion.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const frames = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)];
check(frames.length === 6, `the kit's six keyframes (${frames.length})`);
for (const [, name, body] of frames) {
  const props = [...body!.matchAll(/[{;]\s*([\w-]+)\s*:/g)].map((m) => m[1]!);
  check(
    props.length > 0 && props.every((p) => p === "opacity" || p === "transform"),
    `${name}: transform and opacity only (${[...new Set(props)].join(", ")})`,
  );
  const end = /to\s*\{([^}]*)\}/.exec(body!)?.[1] ?? "";
  check(
    !/opacity:\s*0\b/.test(end) && !/translate/.test(end),
    `${name}: ends visible and in place`,
  );
}
const token = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim() ?? "";
const ms = (name: string) => Number(/^(\d+)ms$/.exec(token(name))?.[1] ?? NaN);
for (const name of [
  "--motion-fade",
  "--motion-forward",
  "--motion-back",
  "--motion-tab",
  "--motion-push",
  "--motion-pop",
])
  check(ms(name) > 0 && ms(name) <= 250, `${name}: at most 250 ms (${token(name)})`);
check(
  ms("--motion-settle") + 4 * ms("--motion-settle-step") <= 250,
  "a list has settled within 250 ms, its last row included",
);
check(
  token("--motion-rise") === "var(--jz-dur-sheet-in)" &&
    token("--motion-sink") === "var(--jz-dur-sheet-out)",
  "a dialog takes the sheets' own agreed times",
);
check(!/--jz-[\w-]+\s*:/.test(css), "no design token is defined outside tokens.css");

/* ------------------------------------------------------------------ 3, 4 and 5. in the browser */
const CHROMIUM = [
  process.env["PLAYWRIGHT_CHROMIUM"],
  "/opt/pw-browsers/chromium",
  "/usr/bin/chromium",
].find((p): p is string => Boolean(p && existsSync(p)));
const built = await Bun.build({
  entrypoints: ["src/design/motion/pageMotion.ts"],
  target: "browser",
  format: "esm",
  define: { "import.meta.env.PROD": "false", "import.meta.env": "{}" },
});
if (!built.success) check(false, `the kit bundles for the browser: ${built.logs.join(" ")}`);
const kit = built.success ? await built.outputs[0]!.text() : "";
const moments = readFileSync("src/polish-layout/moments.css", "utf8");
const tokens = readFileSync("src/design/tokens.css", "utf8");
const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>${tokens}\n${moments}\n${readFileSync("src/design/motion/motion.css", "utf8")}
body{margin:0}[data-shell-column]{height:600px}</style></head><body><div id="root"><div data-shell-column="page" data-app-page="play">Home</div></div>
<script type="module">${kit.replace(/<\/script/g, "<\\/script")}
const subs = new Set();
const history = { location: { pathname: "/", search: "", state: { __TSR_index: 0 } }, subscribe: (f) => (subs.add(f), () => subs.delete(f)) };
installPageMotion(history);
window.column = (kind, page, text) => { const d = document.createElement("div"); d.dataset.shellColumn = kind; if (page) d.dataset.appPage = page; d.dataset.pageEnter = ""; d.innerHTML = '<button style="width:200px;height:200px">' + text + "</button>"; return d; };
window.put = (d) => document.getElementById("root").replaceChildren(d);
window.go = (url, index) => { const u = new URL(url, location.href); history.location = { pathname: u.pathname, search: u.search, state: { __TSR_index: index } }; subs.forEach((f) => f()); };
// Each frame as it is painted: the column's opacity and offset.
window.watch = (n = 24) => new Promise((done) => { const out = []; const step = () => { const el = document.querySelector("[data-shell-column]"); const s = getComputedStyle(el); out.push({ o: Number(s.opacity), x: s.transform === "none" ? 0 : new DOMMatrix(s.transform).m41, move: el.dataset.motion ?? null, wide: document.documentElement.scrollWidth }); out.length < n ? requestAnimationFrame(step) : done(out); }; requestAnimationFrame(step); });
// Each frame of a whole-page move: where the arriving page and the page left are, and the size of the document.
window.both = (n = 30) => new Promise((done) => { const out = []; const at = (el) => { const t = el ? getComputedStyle(el).transform : "none"; const m = t === "none" ? null : new DOMMatrix(t); return { x: m ? m.m41 : 0, y: m ? m.m42 : 0 }; }; const step = () => { const ghosts = document.querySelectorAll("[data-motion-ghost]"); const el = document.querySelector("[data-shell-column]"); out.push({ move: el.dataset.motion ?? null, o: Number(getComputedStyle(el).opacity), page: at(el), left: ghosts[0] ? at(ghosts[0].firstElementChild) : null, ghosts: ghosts.length, scrolled: ghosts[0]?.firstElementChild.firstElementChild.scrollTop ?? null, wide: document.documentElement.scrollWidth, tall: document.documentElement.scrollHeight }); out.length < n ? requestAnimationFrame(step) : done(out); }; requestAnimationFrame(step); });
window.ready = true;
</script></body></html>`;

type Frame = { o: number; x: number; move: string | null; wide: number };
type Win = {
  column: (kind: string, page: string | null, text: string) => HTMLElement;
  put: (d: HTMLElement) => void;
  go: (url: string, index: number) => void;
  watch: (n?: number) => Promise<Frame[]>;
  both: (n?: number) => Promise<Both[]>;
};
type At = { x: number; y: number };
type Both = {
  move: string | null;
  o: number;
  page: At;
  left: At | null;
  ghosts: number;
  scrolled: number | null;
  wide: number;
  tall: number;
};

if (!CHROMIUM) check(false, "environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
else {
  const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--no-sandbox"] });
  const open = async (
    opts: { allow?: boolean; reduced?: boolean; saver?: boolean; rail?: boolean } = {},
  ): Promise<Page> => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: opts.reduced ? "reduce" : "no-preference",
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => check(false, `no page error: ${e.message}`));
    await page.addInitScript(
      ({ allow, saver }) => {
        if (allow)
          (window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"] = true;
        if (saver) localStorage.setItem("duelz-battery-saver:v1", "1");
      },
      { allow: opts.allow !== false, saver: Boolean(opts.saver) },
    );
    await page.route("http://kit.test/", (route) =>
      route.fulfill({ contentType: "text/html", body: HTML }),
    );
    await page.goto("http://kit.test/");
    await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready === true);
    if (opts.rail)
      await page.evaluate(() => document.getElementById("root")!.setAttribute("data-nav-rail", ""));
    return page;
  };
  /** Goes to `url`, puts its column in, and returns the frames painted after. */
  const visit = (
    page: Page,
    url: string,
    index: number,
    kind = "page",
    tab: string | null = null,
    vt = false,
  ) =>
    page.evaluate(
      async ({ url, index, kind, tab, vt }) => {
        const w = window as unknown as Win;
        document.documentElement.toggleAttribute("data-vt", vt);
        w.go(url, index);
        w.put(w.column(kind, tab, url));
        const out = await w.watch();
        document.documentElement.removeAttribute("data-vt");
        return out;
      },
      { url, index, kind, tab, vt },
    );
  const least = (list: Frame[]) => Math.min(...list.map((f) => f.o));
  const still = (list: Frame[]) => list.every((f) => f.x === 0 && f.move === null);

  const page = await open({ rail: true });
  const fade = await visit(page, "/shop", 1, "page", "shop");
  check(
    fade[0]!.move === "fade" && least(fade) >= 0.49 && fade.every((f) => f.x === 0),
    `tab to tab: a fade from half visible, nothing slides (least ${least(fade).toFixed(2)})`,
  );
  const forward = await visit(page, "/rooms", 2);
  check(
    forward[0]!.move === "forward" &&
      least(forward) >= 0.39 &&
      forward[0]!.x > 0 &&
      forward[0]!.x <= 16,
    `into a page: from the right (first frame ${forward[0]!.x.toFixed(1)} px, least ${least(forward).toFixed(2)})`,
  );
  check(
    forward.every((f) => f.wide <= 390),
    `into a page: the screen never grows sideways (${Math.max(...forward.map((f) => f.wide))} px)`,
  );
  const back = await visit(page, "/shop", 1, "page", "shop");
  check(
    back[0]!.move === "back" && back[0]!.x < 0 && back[0]!.x >= -16,
    `back: from the left (first frame ${back[0]!.x.toFixed(1)} px)`,
  );
  check(
    [fade, forward, back].every((l) => l.at(-1)!.move === "done"),
    "a move that is over is marked done, so nothing of it stays on the page",
  );
  check(
    [fade, forward, back].every((l) => l.at(-1)!.o === 1 && l.at(-1)!.x === 0),
    "every move ends whole and in place, and today's page fade never plays after it",
  );

  const same = await page.evaluate(async () => {
    const w = window as unknown as Win;
    const el = w.column("page", "practice", "Games");
    w.go("/practice", 1);
    w.put(el);
    await w.watch(20);
    const moves: (string | null)[] = [];
    for (let i = 0; i < 2; i++) {
      w.go("/practice?page=tubes", 2);
      delete el.dataset["appPage"];
      await w.watch(20);
      w.go("/practice", 1);
      el.dataset["appPage"] = "practice";
      const list = await w.watch(20);
      moves.push(list[0]!.o < 1 ? list[0]!.move : null);
    }
    return moves;
  });
  check(
    same.every((m) => m === "back"),
    `Games and a game's page share one column: the phone's Back moves it every time (${same.join(", ")})`,
  );

  const carried = await page.evaluate(async () => {
    const w = window as unknown as Win;
    w.go("/duel/ABCD", 3);
    w.put(w.column("page", null, "Loading"));
    await new Promise((r) => setTimeout(r, 80));
    const before = Number(getComputedStyle(document.querySelector("[data-shell-column]")!).opacity);
    w.put(w.column("page", null, "Room"));
    const after = (await w.watch(20))[0]!;
    await new Promise((r) => setTimeout(r, 400));
    w.put(w.column("page", null, "Lobby"));
    return { before, after, later: (await w.watch(4))[0]!.move };
  });
  check(
    carried.after.move === "forward" && carried.after.o >= carried.before - 0.02,
    `a loading screen hands its move on to the page (${carried.before.toFixed(2)} then ${carried.after.o.toFixed(2)})`,
  );
  check(carried.later === null, "a change long after the page arrived is not a page change");

  check(
    still(await visit(page, "/duel/WXYZ", 4, "game")),
    "a game screen's column is never touched",
  );
  check(
    still(await visit(page, "/practice", 1, "page", "practice", true)),
    "nothing beside the game tile's flight",
  );

  const tapped = await page.evaluate(async () => {
    const w = window as unknown as Win;
    w.go("/rooms", 2);
    const el = w.column("page", null, "Rooms");
    w.put(el);
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    return document.elementFromPoint(100, 100) === el.firstElementChild;
  });
  check(tapped, "a tap lands on the arriving page in its first frame");

  for (const [name, opts] of [
    ["Reduce Motion", { reduced: true }],
    ["Battery saver", { saver: true }],
    ["a browser under automation", { allow: false }],
  ] as const) {
    const calm = await open(opts);
    check(still(await visit(calm, "/rooms", 1)), `${name}: no move at all`);
    await calm.context().close();
  }

  /* 4. whole-page moves, on a phone */
  const phone = await open();
  const cross = (url: string, index: number, tab: string | null = null, tall = 600) =>
    phone.evaluate(
      async ({ url, index, tab, tall }) => {
        const w = window as unknown as Win;
        w.go(url, index);
        const el = w.column("page", tab, url);
        el.style.height = `${tall}px`;
        w.put(el);
        return w.both();
      },
      { url, index, tab, tall },
    );
  const moves: [string, Both[]][] = [];
  for (const [want, url, index, tab] of [
    ["right", "/shop", 1, "shop"],
    ["left", "/tournaments", 1, "tournaments"],
    ["forward", "/rooms", 2, null],
    ["back", "/tournaments", 1, "tournaments"],
    ["up", "/settings", 2, null],
    ["down", "/profile", 1, "profile"],
  ] as const) {
    const list = await cross(url, index, tab);
    moves.push([want, list]);
    check(
      list[0]!.move === want && list[0]!.ghosts === 1,
      `${want}: named on the page before its first frame, with the page left beside it (${list[0]!.move}, ${list[0]!.ghosts})`,
    );
    check(
      list.every((f) => f.o === 1),
      `${want}: the page is whole from its first frame`,
    );
    check(
      list.every((f) => f.wide <= 390 && f.tall <= 844),
      `${want}: the screen never grows (${Math.max(...list.map((f) => f.wide))} by ${Math.max(...list.map((f) => f.tall))} px)`,
    );
    const last = list.at(-1)!;
    check(
      last.move === "done" && last.ghosts === 0 && last.page.x === 0 && last.page.y === 0,
      `${want}: ends in place, with nothing of the page left behind`,
    );
    check(
      !(await phone.evaluate(() => document.querySelector("[data-motion-page]"))),
      `${want}: ends with no mark on the page`,
    );
  }
  const during = (want: string) => moves.find(([name]) => name === want)![1].filter((f) => f.left);
  check(
    during("right").every((f) => f.page.x >= 0 && Math.abs(f.page.x - f.left!.x - 390) <= 1),
    "right: in from the right, the page left going out to the left, edge to edge in every frame",
  );
  check(
    during("left").every((f) => f.page.x <= 0 && Math.abs(f.left!.x - f.page.x - 390) <= 1),
    "left: in from the left, the page left going out to the right, edge to edge in every frame",
  );
  check(
    during("forward").every((f) => f.page.x >= 0 && f.left!.x <= 0 && f.left!.x >= -110),
    "forward: slides over from the right, the page under it giving way",
  );
  check(
    during("back").every((f) => f.left!.x >= 0 && f.page.x <= 0 && f.page.x >= -110),
    "back: the page left goes out to the right, the page under it coming back",
  );
  check(
    during("up").some((f) => f.page.y > 0) &&
      during("up").every((f) => f.page.y >= 0 && f.left!.y === 0),
    "up: rises over a page that stays still",
  );
  check(
    during("down").some((f) => f.left!.y > 0) &&
      during("down").every((f) => f.left!.y >= 0 && f.page.y === 0),
    "down: sinks off a page that stays still",
  );

  await cross("/shop", 1, "shop", 3000);
  await phone.evaluate(() => window.scrollTo(0, 500));
  const far = await cross("/profile", 1, "profile");
  check(
    far[0]!.scrolled === 500,
    `the page left stays where it was scrolled to (${far[0]!.scrolled} px)`,
  );

  const finger = await phone.evaluate(async () => {
    const w = window as unknown as Win;
    w.go("/rooms", 2);
    const el = w.column("page", null, "Rooms");
    w.put(el);
    const [first] = await w.both(1);
    const inert = document
      .querySelector("[data-motion-ghost]")!
      .matches("[inert][aria-hidden='true']");
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    const [then] = await w.both(1);
    return {
      moving: first!.page.x,
      then: then!.page.x,
      ghosts: then!.ghosts,
      inert,
      lands: document.elementFromPoint(100, 100) === el.firstElementChild,
    };
  });
  check(finger.inert, "the page left takes no taps, no focus and is not read out");
  check(
    finger.moving > 0 && finger.then === 0 && finger.ghosts === 0 && finger.lands,
    `a finger during a move ends it, and lands on the page in its place (${finger.moving.toFixed(0)} then ${finger.then} px)`,
  );

  const twice = await phone.evaluate(async () => {
    const w = window as unknown as Win;
    w.go("/shop", 1);
    w.put(w.column("page", "shop", "Shop"));
    await w.both(3);
    w.go("/", 0);
    w.put(w.column("page", "play", "Home"));
    const list = await w.both();
    return {
      first: list[0]!,
      last: list.at(-1)!,
      text: document.querySelector("[data-shell-column]")!.textContent,
    };
  });
  check(
    twice.first.move === "left" &&
      twice.first.ghosts === 1 &&
      twice.last.move === "done" &&
      twice.last.ghosts === 0 &&
      twice.text === "Home",
    `a second page change during a move plays its own, from one page left (${twice.first.move}, ${twice.first.ghosts})`,
  );

  const shared = await phone.evaluate(async () => {
    const w = window as unknown as Win;
    const el = w.column("page", "practice", "Games");
    w.go("/practice", 1);
    w.put(el);
    await w.both();
    w.go("/practice?page=tubes", 2);
    delete el.dataset["appPage"];
    el.innerHTML = "<p>Tubes</p>";
    const [open] = await w.both(1);
    const copy = document.querySelector("[data-motion-ghost]")?.textContent;
    await w.both();
    w.go("/practice", 1);
    el.dataset["appPage"] = "practice";
    const [shut] = await w.both(1);
    await w.both();
    return { open: open!.move, copy, shut: shut!.move };
  });
  check(
    shared.open === "forward" && shared.copy === "Games" && shared.shut === "back",
    `a page opened inside its own route moves too, over a copy of the page before (${shared.open}, ${shared.copy}, ${shared.shut})`,
  );

  const round = await phone.evaluate(async () => {
    const w = window as unknown as Win;
    w.go("/duel/ABCD", 2);
    w.put(w.column("game", null, "Round"));
    await w.both(2);
    w.go("/", 0);
    w.put(w.column("page", "play", "Home"));
    return (await w.both(1))[0]!;
  });
  check(
    round.move === "back" && round.ghosts === 0,
    `out of a round: the small move, and the round is not drawn again (${round.move}, ${round.ghosts})`,
  );

  const weak = await phone.evaluate(async () => {
    const w = window as unknown as Win;
    document.documentElement.setAttribute("data-reduced-effects", "1");
    w.go("/practice", 1);
    w.put(w.column("page", "practice", "Games"));
    const [frame] = await w.both(1);
    document.documentElement.removeAttribute("data-reduced-effects");
    return frame!;
  });
  check(
    weak.move === "fade" && weak.ghosts === 0,
    `a phone already found too slow for the full effects makes the small move (${weak.move}, ${weak.ghosts})`,
  );

  /* 5. settling */
  const settle = async (p: Page) =>
    p.evaluate(async () => {
      const w = window as unknown as Win;
      const el = document.createElement("div");
      el.dataset["shellColumn"] = "page";
      el.innerHTML = `<div data-motion-settle data-moment-enter="rise">${"<section>row</section>".repeat(9)}<div data-room-footer><button>Continue</button></div><div data-motion-still>still</div></div>`;
      w.put(el);
      const root = el.firstElementChild!;
      const read = () => [...root.children].map((c) => Number(getComputedStyle(c).opacity));
      const from = performance.now();
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const first = read();
      while (performance.now() - from < 270)
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      return { first, last: read(), root: Number(getComputedStyle(root).opacity) };
    });
  const settled = await settle(page);
  check(
    settled.root === 1 && settled.first[9] === 1 && settled.first[10] === 1,
    `settling: the footer's button and a still child are whole on the first frame (${settled.first.slice(9).join(", ")})`,
  );
  check(settled.first[8]! < 0.5, "settling: the rows are the ones that arrive");
  check(
    settled.last.every((o) => o === 1),
    `settling: everything is in place by 250 ms (${settled.last.join(", ")})`,
  );
  const calm = await open({ reduced: true });
  check(
    (await settle(calm)).first.every((o) => o === 1),
    "settling, Reduce Motion: every row is there at once",
  );
  await browser.close();
}

if (failures.length) {
  console.log(`page-motion-check: FAIL (${failures.length} of ${passes + failures.length})`);
  process.exit(1);
}
console.log(
  `PASS page-motion-check: ${passes} checks: the way each page arrives, the CSS, and the kit in Chromium`,
);
process.exit(0);
