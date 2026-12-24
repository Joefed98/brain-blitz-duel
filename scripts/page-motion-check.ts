/**
 * page-motion-check: the page motion kit (src/design/motion, 24 Dec 2026).
 *
 *  1. The rules: which way each change of page arrives.
 *  2. The CSS: transform and opacity only, every keyframes ends in place, no time over 250 ms but the sheets' own 280 ms.
 *  3. In Chromium, on a bare page with the kit's real code and CSS: the arriving column is named before it is first painted
 *     and never darker than the kit says, a loading screen hands its move on, a tap lands mid-move, and nothing moves on a
 *     game screen, under the tile's flight, with Reduce Motion, with Battery saver or in a browser under automation.
 *  4. Settling: the room footer's button and anything marked still are whole on the first frame; the rest is in place by 250 ms.
 *
 *   bun scripts/page-motion-check.ts
 */
import { existsSync, readFileSync } from "node:fs";

import { chromium, type Page } from "playwright";

import { pageMove, placeOf } from "../src/design/motion/moves";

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
  ["/", 0, "/practice", 1, "fade"],
  ["/practice", 1, "/", 0, "fade"],
  ["/shop", 1, "/profile", 1, "fade"],
  ["/", 0, "/practice?page=tubes", 1, "forward"],
  ["/practice?page=tubes", 1, "/", 0, "back"],
  ["/practice", 1, "/practice?page=tubes", 2, "forward"],
  ["/practice?page=tubes", 2, "/practice", 1, "back"],
  ["/", 0, "/rooms", 1, "forward"],
  ["/rooms", 1, "/duel/ABCD", 2, "forward"],
  ["/duel/ABCD", 2, "/rooms", 1, "back"],
  ["/duel/ABCD", 2, "/", 3, "back"],
  ["/profile", 1, "/settings", 2, "forward"],
  ["/settings/", 2, "/profile", 1, "back"],
  ["/practice", 1, "/practice?category=word", 1, null],
  ["/duel/ABCD", 2, "/duel/ABCD", 2, null],
];
for (const [a, i, b, j, want] of RULES)
  check(
    pageMove(at(a, i), at(b, j)) === want,
    `${a} to ${b}: ${want ?? "nothing"} (${pageMove(at(a, i), at(b, j)) ?? "nothing"})`,
  );

/* ------------------------------------------------------------------ 2. the CSS */
const css = readFileSync("src/design/motion/motion.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const frames = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)];
check(frames.length === 5, `the kit's five keyframes (${frames.length})`);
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
for (const name of ["--motion-fade", "--motion-forward", "--motion-back"])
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

/* ------------------------------------------------------------------ 3 and 4. in the browser */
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
window.ready = true;
</script></body></html>`;

type Frame = { o: number; x: number; move: string | null; wide: number };
type Win = {
  column: (kind: string, page: string | null, text: string) => HTMLElement;
  put: (d: HTMLElement) => void;
  go: (url: string, index: number) => void;
  watch: (n?: number) => Promise<Frame[]>;
};

if (!CHROMIUM) check(false, "environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
else {
  const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--no-sandbox"] });
  const open = async (
    opts: { allow?: boolean; reduced?: boolean; saver?: boolean } = {},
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

  const page = await open();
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

  /* 4. settling */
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
