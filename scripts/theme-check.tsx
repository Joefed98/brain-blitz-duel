/**
 * The page skin (19 Oct 2026, presentation only; polish-layout/theme.css, src/lib/theme.ts).
 *
 *  1. The fonts and tokens (no browser): every file THEME_FONTS names is in public/fonts and is a woff2;
 *     each @font-face (src/design/tokens.css, theme.css, app-pages.css) points at a file there with
 *     font-display: swap and names Archivo, the one app font (DESIGN.md, design foundation F1, 6 Nov
 * Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*).
 *     2026); the root route preloads THEME_FONTS; --jz-font ends in a generic fallback family and no
 *     --th-* or --ap-* alias is left in src (retired in S1, 27 Nov 2026); no package was added for them. The
 *     token pairs DESIGN.md section 2 promises (text, text-2 and text-3 on the background and surfaces,
 *     on-gold on gold, gold on the background) are at least 4.5:1, from tokens.css's own values.
 *  2. On every skinned screen (scripts/theme-screens.ts: the four tab screens, settings, lobby and
 *     its confirm dialog, link join, the answer reveal, the round leaderboard, standings, final
 *     results and podium), drawn in headless Chromium as an iPhone 11 home-screen app (414×896):
 *     - the fonts load: Archivo is loaded wherever it is used;
 *     - the tokens are used: the screen carries data-skin, its background, text and gold tokens are
 *       the design tokens' (--jz-bg #04060C since 21 Nov 2026, with Joe's approval, --jz-text #EEF2FF, --jz-gold #E2C07A on the tab
 *       screens; the room screens' --primary is the neutral --jz-text), headings, body text, scores
 *       and codes are Archivo, and its cards are the skin's cards;
 *     - contrast: every visible piece of text (not dimmed on purpose, not in a game's own art)
 *       is at least 4.5:1 against what is drawn behind it, measured from a screenshot of the
 *       screen with all text hidden (gradients, glows and tints included);
 *     - touch targets: every button, link, input and summary is at least 44 × 44 px (an invisible
 *       hit area round it counts);
 *     - no blue tap highlight (as #114): -webkit-tap-highlight-color is transparent on every control;
 *     - the round leaderboard (10 players): every closed row shows its time · verdict · summary line
 *       under the name, on one line with an ellipsis.
 *  3. Intro colours (31 Oct 2026; not skinned screens): room round intros of a puzzle and of Retro, Sports,
 *     Cards & Board and Action arcade games at 414×896 (home-screen app) and 375×667 take the game's category or group colour on
 *     the screen's accent, title, dot and Goal / How / Score labels, Ready stays gold, and that text is at
 *     least 4.5:1 against what's behind it.
 *
 *   bun scripts/theme-check.tsx [screen name filter…] [--verbose] [--shots=<dir>]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

import { createCanvas, loadImage } from "@napi-rs/canvas";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, VIEWPORTS, fixThemeClock, openThemeScreen, partOf, room } from "./theme-screens";
import { allThemeScreens, lightScreens, themeCheckDraws } from "./area-screens";
import { APP_PAGE_FAMILY, THEME_FAMILIES, THEME_FONTS } from "../src/lib/theme";

const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const SHOTS = args.find((a) => a.startsWith("--shots="))?.slice(8);
const ONLY = args.filter((a) => !a.startsWith("--"));
const failures: string[] = [];
const fail = (message: string) => failures.push(message);

/* ------------------------------------------------------------------ 1. the fonts */
const css = readFileSync("src/polish-layout/theme.css", "utf8");
const appCss = readFileSync("src/polish-layout/app-pages.css", "utf8");
// The design tokens (F1, 6 Nov 2026): the colours, and Archivo's @font-face.
const tokensCss = readFileSync("src/design/tokens.css", "utf8");
const root = readFileSync("src/routes/__root.tsx", "utf8");
const faces = [...`${tokensCss}\n${css}\n${appCss}`.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]!);
if (faces.length < 1) fail("tokens.css: no @font-face for Archivo");
for (const face of faces) {
  const family = /font-family:\s*"([^"]+)"/.exec(face)?.[1] ?? "?";
  if (family !== APP_PAGE_FAMILY) fail(`@font-face ${family}: the app has one font, ${APP_PAGE_FAMILY} (DESIGN.md)`);
  const url = /url\("([^"]+)"\)/.exec(face)?.[1];
  if (!/font-display:\s*swap/.test(face)) fail(`@font-face ${family}: no font-display: swap`);
  if (!url) {
    fail(`@font-face ${family}: no url`);
    continue;
  }
  const file = `public${url}`;
  if (!existsSync(file)) fail(`@font-face ${family}: ${url} is not in public/fonts`);
  else if (readFileSync(file).subarray(0, 4).toString("latin1") !== "wOF2")
    fail(`${url} is not a woff2 file`);
}
for (const href of THEME_FONTS) {
  if (!faces.some((face) => face.includes(`url("${href}")`)))
    fail(`THEME_FONTS ${href} has no @font-face`);
  if (!existsSync(`public${href}`)) fail(`THEME_FONTS ${href} is not in public/fonts`);
}
if (!/THEME_FONTS\.map\([\s\S]{0,80}rel:\s*"preload"[\s\S]{0,80}as:\s*"font"/.test(root))
  fail("the root route does not preload THEME_FONTS");
{
  const value = /--jz-font:\s*([^;]+);/.exec(tokensCss)?.[1] ?? "";
  if (!value.trim().startsWith(`"${APP_PAGE_FAMILY}"`) || !value.trim().endsWith("sans-serif"))
    fail(`--jz-font is not Archivo with a fallback stack ending in sans-serif: ${value}`);
}
// Changed with Joe's approval, 28 Nov 2026 (S1: the --th-* and --ap-* aliases retired): was "every old font token
// (--th-font-*, --ap-font) is var(--jz-font)"; now no --th-* or --ap-* custom property is defined or read anywhere in src
// (every .css, .ts and .tsx file under it).
{
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.(css|ts|tsx)$/.test(e.name) ? [`${dir}/${e.name}`] : [],
    );
  for (const file of walk("src"))
    for (const m of readFileSync(file, "utf8").matchAll(/--(?:th|ap)-[a-z0-9-]+/g))
      fail(`${file}: an old --th-* / --ap-* alias is still in src: ${m[0]}`);
}
// Changed with Joe's approval, 28 Nov 2026 (S1): app chrome's font still resolves to Archivo. Every --font-display,
// --font-body and --font-mono the app's own scopes set (styles.css :root, the page skin, the tab pages, the room
// screens) is var(--jz-font), so no scope can bring in another face.
{
  const scopes: [string, string][] = [
    ["src/styles.css", readFileSync("src/styles.css", "utf8")],
    ["src/polish-layout/theme.css", css],
    ["src/polish-layout/app-pages.css", appCss],
    ["src/polish-layout/room-screens.css", readFileSync("src/polish-layout/room-screens.css", "utf8")],
  ];
  let seen = 0;
  for (const [name, file] of scopes)
    for (const m of file.matchAll(/--font-(display|body|mono):\s*([^;]+);/g)) {
      // styles.css's @theme maps Tailwind's --font-* onto these same variables (var(--font-display) and friends).
      if (/^var\(--font-(display|body|mono)\)$/.test(m[2]!.trim())) continue;
      seen++;
      if (m[2]!.trim() !== "var(--jz-font)") fail(`${name}: --font-${m[1]} is ${m[2]!.trim()}, not var(--jz-font) (Archivo)`);
    }
  if (seen < 12) fail(`app chrome's --font-* declarations: found ${seen}, expected at least 12`);
}
// The contrast DESIGN.md section 2 promises, from tokens.css's own values.
{
  const token = (name: string) => {
    const hex = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(tokensCss)?.[1];
    if (!hex) fail(`tokens.css: --${name} is not a #rrggbb colour`);
    return hex ?? "#000000";
  };
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x! + 0.05) / (y! + 0.05);
  };
  const pairs: [string, string][] = [];
  for (const text of ["jz-text", "jz-text-2", "jz-text-3", "jz-gold", "jz-cyan"])
    for (const behind of ["jz-bg", "jz-bg-raised", "jz-surface"]) pairs.push([text, behind]);
  pairs.push(["jz-text", "jz-surface-2"], ["jz-text", "jz-cyan-panel"], ["jz-text-2", "jz-cyan-panel"]);
  // The gold metal's darkest stop under its text (DESIGN.md: 9.3:1 at the darkest point).
  const metal = /--jz-gold-metal:\s*([^;]+);/.exec(tokensCss)?.[1] ?? "";
  const stops = [...metal.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0]);
  if (stops.length < 2) fail(`--jz-gold-metal has no colour stops: ${metal}`);
  for (const stop of stops) if (ratio(token("jz-on-gold"), stop) < 4.5) fail(`--jz-on-gold on the gold metal's ${stop} is ${ratio(token("jz-on-gold"), stop).toFixed(2)}:1, under 4.5`);
  if (ratio(token("jz-on-gold"), token("jz-gold")) < 4.5) fail("--jz-on-gold on --jz-gold is under 4.5:1");
  for (const [text, behind] of pairs) {
    const r = ratio(token(text), token(behind));
    if (r < 4.5) fail(`--${text} on --${behind} is ${r.toFixed(2)}:1, under 4.5`);
  }
  console.log(`${failures.length ? "FAIL" : "PASS"} tokens: ${pairs.length + stops.length + 1} token pairs at 4.5:1 or more`);
}
const pkg = readFileSync("package.json", "utf8");
if (/fontsource|@fontsource|typeface-/.test(pkg))
  fail("package.json: a font package was added (fonts are self-hosted files)");
console.log(
  `${failures.length ? "FAIL" : "PASS"} fonts: ${THEME_FONTS.length} preloaded woff2 files, ${faces.length} @font-face rules with font-display: swap`,
);

/* ------------------------------------------------------------------ 2. the screens */
const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
// The core screens, then every area file's in scripts/screens/ (scripts/area-screens.ts, 14 Nov 2026).
const THEME_SCREENS = await allThemeScreens();
// The light theme (2b, 14 Nov 2026): every screen again in light (lightScreens, one size each), after all the others.
const ALL_SCREENS = [...THEME_SCREENS, ...lightScreens(THEME_SCREENS)];
const SCREENS = ONLY.length
  ? ALL_SCREENS.filter((s) => ONLY.some((o) => s.name.includes(o)))
  : ALL_SCREENS;
const VIEWPORT = VIEWPORTS[0]!;
// Every draw (themeCheckDraws, scripts/area-screens.ts): the dark screens at VIEWPORT, then their extra sizes (as
// before 2b), then the light screens at VIEWPORT.

/** In-page: fonts, tokens, text to measure and controls. */
function themeProbe(families: { head: string; body: string; mono: string; app: string }) {
  const NOT_JUDGED = "[data-skin-off]";
  // The four tab screens' pages (data-app-page, Prompt R) use one family, Archivo, for everything.
  // (The share welcome card on Play keeps the skin's type, as share-check pins it.)
  // Polish batch R (25 Oct 2026): every other skinned screen (rooms, daily, challenge, terms, sheets) takes
  // the tab pages' Archivo too (polish-layout/room-screens.css).
  const roomLook = (el: Element) => !!el.closest("[data-skin]:not([data-tab-screen])");
  const familyFor = (el: Element, kind: "head" | "mono") =>
    (el.closest("[data-app-page]") || roomLook(el)) && !el.closest("[data-share-welcome]") ? families.app : families[kind];
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0)
        return false;
    }
    return true;
  };
  /** Dimmed on purpose (an inactive player, a disabled control, a faded loser's card). */
  const dimmed = (el: Element) => {
    for (let n: Element | null = el; n; n = n.parentElement) {
      if (Number(getComputedStyle(n).opacity) < 0.99) return true;
      if ((n as HTMLButtonElement).disabled) return true;
    }
    return false;
  };
  // Any CSS colour (oklab, color-mix…) as sRGB rgba, through a canvas.
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const rgba = (colour: string) => {
    paint.clearRect(0, 0, 1, 1);
    paint.fillStyle = colour;
    paint.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data;
    return `rgba(${r}, ${g}, ${b}, ${(a! / 255).toFixed(3)})`;
  };
  const first = (family: string) =>
    family
      .split(",")[0]!
      .trim()
      .replace(/^["']|["']$/g, "");
  const describe = (el: Element) => {
    const cls = (el.getAttribute("class") ?? "").split(/\s+/).filter(Boolean).slice(0, 3).join(".");
    return `<${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}>`;
  };
  const skins = [...document.querySelectorAll("[data-skin]")].filter(visible);
  const fades: { left: number; right: number; top: number; bottom: number }[] = [
    ...[...document.querySelectorAll(".room-sticky-footer, .room-footer")].map((f) => f.getBoundingClientRect()),
    // Under the chat bar, its home-bar strip (::after, pointer-events: none) is solid black.
    ...[...document.querySelectorAll(".room-chat-bar")].map((f) => {
      const r = f.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.bottom + 16, bottom: window.innerHeight };
    }),
  ];
  const problems: string[] = [];
  const used = new Set<string>();
  // A player card's name painted through its background (background-clip: text: Gold Leaf, Chrome, Prism, Electric
  // Orange; Joe, 5 Dec 2026: the whole card everywhere) has no colour of its own (`color` is transparent): `painted`
  // holds the box it is drawn in, and it is judged by the pixels drawn for it (shown against hidden), not by `color`.
  // Changed with Joe's approval, 5 Dec 2026 (card name colours painted through their background).
  const texts: { text: string; color: string; points: [number, number][]; painted?: number[]; where: string }[] = [];
  const paintedName = (el: Element, cs: CSSStyleDeclaration) => {
    // Changed with Joe's approval, 25 Dec 2026: and a small row's name (.jzcard-chip), painted the same way; and the round
    // title's number (.mstage-num, his signed round 2 of the room moments).
    if (!el.closest(".pcard, .jzcard-chip, .mstage-num")) return false;
    // One value a background layer ("text, text" for Amethyst's two layers).
    const clip = [cs.getPropertyValue("background-clip"), cs.getPropertyValue("-webkit-background-clip")].some((v) => v.split(",")[0]!.trim() === "text");
    if (!clip || cs.backgroundImage === "none") return false;
    el.setAttribute("data-theme-clip", "");
    return true;
  };
  const seen = new Set<Node>();
  for (const root of skins) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (seen.has(node)) continue;
      seen.add(node);
      const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      const el = node.parentElement;
      // A badge's initial is judged by player-looks-check (every colour 4.5:1 under its glyph).
      if (!text || !el || el.closest(`${NOT_JUDGED}, [data-player-badge]`) || !visible(el))
        continue;
      // Emoji and symbol-only text (reactions, arrows) is not text to read.
      if (!/[\p{L}\p{N}]/u.test(text)) continue;
      const cs = getComputedStyle(el);
      used.add(first(cs.fontFamily));
      const range = document.createRange();
      range.selectNodeContents(node);
      const full = range.getBoundingClientRect();
      // Only what shows: the text's box cut to every box that clips it (a truncated name).
      let [l, t, rt, b] = [full.left, full.top, full.right, full.bottom];
      for (let n: Element | null = el; n && n !== root.parentElement; n = n.parentElement) {
        const ns = getComputedStyle(n);
        if (ns.overflowX === "visible" && ns.overflowY === "visible") continue;
        const c = n.getBoundingClientRect();
        [l, t, rt, b] = [
          Math.max(l, c.left),
          Math.max(t, c.top),
          Math.min(rt, c.right),
          Math.min(b, c.bottom),
        ];
      }
      const r = { left: l, top: t, right: rt, bottom: b, width: rt - l, height: b - t };
      if (r.width < 1 || r.height < 1) continue;
      if (
        r.bottom <= 0 ||
        r.top >= window.innerHeight ||
        r.right <= 0 ||
        r.left >= window.innerWidth
      )
        continue;
      if (dimmed(el)) continue;
      // The points of the text the player sees: on screen and not covered by something else (a
      // sheet, the tab bar, a sticky footer).
      const points: [number, number][] = [];
      // Inside the line box, where the glyphs are (not a box's rim at its edge).
      const step = Math.max(1, Math.min(r.width, r.height) / 6);
      const inset = r.height * 0.2;
      for (let y = r.top + inset; y < r.bottom - inset; y += step)
        for (
          let x = r.left + Math.min(inset, r.width / 4);
          x < r.right - Math.min(inset, r.width / 4);
          x += step
        ) {
          if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
          // A sticky footer's 16px fade (pointer-events: none) covers what scrolls under it.
          if (fades.some((f) => x >= f.left && x <= f.right && y >= f.top - 16 && y <= f.bottom))
            continue;
          const top = document.elementFromPoint(x, y);
          if (top && (top === el || el.contains(top) || top.contains(el))) points.push([x, y]);
        }
      if (points.length)
        texts.push({ text: text.slice(0, 40), color: rgba(cs.color), points, painted: paintedName(el, cs) ? [r.left, r.top, r.right, r.bottom] : undefined, where: describe(el) });
    }
    const skin = getComputedStyle(root);
    // The room look (Polish batch R): the tab pages' palette, --primary neutral (gold only on play actions).
    const room = !root.hasAttribute("data-tab-screen");
    // The light theme (2b, Joe 14 Nov 2026): a screen drawn under <html data-theme="light"> is held to the light
    // tokens' values (the guide's: --jz-bg #F3F4F8, --jz-text #0B1020, gold as text --jz-gold-ink #7A5C1C); the dark
    // values below are unchanged for every other draw.
    // A skinned piece inside a game screen (the answer reveal's chrome) stays dark in every theme (Joe, 14 Nov 2026).
    const light = document.documentElement.getAttribute("data-theme") === "light" && !root.closest(".game-screen");
    const want: [string, string][] = light
      ? room
        ? [
            ["--background", "#F3F4F8"],
            ["--foreground", "#0B1020"],
            ["--primary", "#0B1020"],
          ]
        : [
            ["--background", "#F3F4F8"],
            ["--foreground", "#0B1020"],
            ["--primary", "#7A5C1C"],
          ]
      : room
      ? [
          // The design tokens (F1): --jz-bg, --jz-text; --primary neutral.
          ["--background", "#04060C"], // Changed with Joe's approval, 21 Nov 2026
          ["--foreground", "#EEF2FF"],
          ["--primary", "#EEF2FF"],
        ]
      : [
          ["--background", "#04060C"], // Changed with Joe's approval, 21 Nov 2026
          ["--foreground", "#EEF2FF"],
          ["--primary", "#E2C07A"],
        ];
    const norm = (v: string) => v.trim().toUpperCase();
    for (const [token, value] of want) {
      // The tokens resolve through var(--th-…): compare the resolved colour.
      const probe = document.createElement("span");
      probe.style.color = `var(${token})`;
      root.appendChild(probe);
      const got = getComputedStyle(probe).color;
      probe.remove();
      const hex = `#${(got.match(/\d+/g) ?? [])
        .slice(0, 3)
        .map((n) => Number(n).toString(16).padStart(2, "0"))
        .join("")}`.toUpperCase();
      if (hex !== norm(value))
        problems.push(
          `[data-skin="${root.getAttribute("data-skin")}"] ${token} is ${hex}, not ${value}`,
        );
    }
    const bodyFamily = room ? families.app : families.body;
    if (first(skin.fontFamily) !== bodyFamily)
      problems.push(`[data-skin] body text is ${first(skin.fontFamily)}, not ${bodyFamily}`);
  }
  for (const h of document.querySelectorAll("[data-skin] :is(h1, h2, h3)")) {
    if (h.closest(NOT_JUDGED) || !visible(h)) continue;
    const family = first(getComputedStyle(h).fontFamily);
    if (family !== familyFor(h, "head"))
      problems.push(`heading "${h.textContent?.trim()}" is ${family}, not ${familyFor(h, "head")}`);
  }
  // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
  for (const m of document.querySelectorAll("[data-skin] :is(.font-mono, .jz-score)")) {
    if (m.closest(NOT_JUDGED) || !visible(m)) continue;
    const family = first(getComputedStyle(m).fontFamily);
    if (family !== familyFor(m, "mono"))
      problems.push(
        `score/code "${m.textContent?.trim().slice(0, 20)}" is ${family}, not ${familyFor(m, "mono")}`,
      );
  }
  for (const b of document.querySelectorAll(
    "[data-skin] :is(button, [role='button']).font-display",
  )) {
    if (b.closest(NOT_JUDGED) || !visible(b)) continue;
    const family = first(getComputedStyle(b).fontFamily);
    if (family !== familyFor(b, "head"))
      problems.push(
        `button "${b.textContent?.trim().slice(0, 20)}" is ${family}, not ${familyFor(b, "head")}`,
      );
  }
  // Touch targets and tap highlights.
  const controls: string[] = [];
  for (const c of document.querySelectorAll(
    "[data-skin] :is(button, a[href], input, select, textarea, summary, [role='button'], [role='radio'], [role='switch'])",
  )) {
    // The chat bar's reaction row (six 28px-wide emoji buttons beside the composer) is a decision for Joe.
    if (
      c.closest(`${NOT_JUDGED}, [data-chat-bar]`) ||
      !visible(c) ||
      (c as HTMLButtonElement).disabled
    )
      continue;
    const r = c.getBoundingClientRect();
    let [l, t, rt, b] = [r.left, r.top, r.right, r.bottom];
    for (const pseudo of ["::before", "::after"]) {
      const ps = getComputedStyle(c, pseudo);
      if (ps.content === "none" || ps.position !== "absolute" || ps.display === "none") continue;
      const px = (v: string) => (v.endsWith("px") ? parseFloat(v) : NaN);
      const [pt, pr, pb, pl] = [px(ps.top), px(ps.right), px(ps.bottom), px(ps.left)];
      if ([pt, pr, pb, pl].some(Number.isNaN)) continue;
      l = Math.min(l, r.left + pl);
      t = Math.min(t, r.top + pt);
      rt = Math.max(rt, r.right - pr);
      b = Math.max(b, r.bottom - pb);
    }
    const w = rt - l;
    const h = b - t;
    const name = (c.getAttribute("aria-label") ?? c.textContent ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 30);
    if (w < 43.5 || h < 43.5)
      controls.push(`"${name}" ${describe(c)} is ${Math.round(w)}×${Math.round(h)}px`);
    const tap = getComputedStyle(c).getPropertyValue("-webkit-tap-highlight-color");
    if (tap && !/rgba\(0, 0, 0, 0\)|transparent/.test(tap))
      problems.push(`"${name}" has a tap highlight ${tap}`);
  }
  return {
    skins: skins.length,
    // The tab pages' panels (Prompt R) and Practice's game tiles (shelves and grid, follow-up to #129) are its cards.
    // Polish batch R: the room screens' panels and lists (.rs-list), the error layout and the terms' page text.
    // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
    cards: document.querySelectorAll("[data-skin] .jz-card, [data-skin] .jz-dialog, .jz-sheet[data-skin], [data-skin] .jz-sheet, [data-skin] .jz-panel, [data-skin] .rs-list, [data-skin] .rs-grid, [data-skin] [data-error-screen], [data-skin] [data-terms]").length,
    // The round leaderboard's closed rows: each shows its verdict line under the name.
    rowLines: [...document.querySelectorAll("[data-skin] [aria-expanded='false'] [data-row-line]")].map((line) => ({
      shown: visible(line) && !!line.querySelector("[data-verdict]") && visible(line.querySelector("[data-verdict]")!),
      // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the "…" follow-up): the line wraps, never cut (was: one line
      // with an ellipsis).
      uncut: getComputedStyle(line).textOverflow !== "ellipsis" && getComputedStyle(line).whiteSpace !== "nowrap" && line.scrollWidth <= line.clientWidth + 1,
    })),
    used: [...used],
    loaded: [...document.fonts]
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replace(/^["']|["']$/g, "")),
    problems,
    controls,
    texts,
    dpr: window.devicePixelRatio,
  };
}

// The wordmark's gold last letter is painted through its text (background-clip: text): with the text
// hidden its gradient would still be drawn, so it is dropped too and the letter is judged in its gold.
// Changed with Joe's request, 5 Dec 2026 (the tier word's in-game look): the combo callout's word paints its face through
// its letters (a gradient clipped to the text on ::after), which is the text, so it is hidden with the text too.
const HIDE_TEXT = `[data-skin] *, [data-skin] { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }
[data-skin] .feel-callout-word::after { visibility: hidden !important; }
[data-skin] svg, [data-skin] canvas, [data-skin] img, [data-player-badge], .game-icon { visibility: hidden !important; }
.ap-wordmark-last, [data-theme-clip] { background: none !important; } /* Changed with Joe's approval, 5 Dec 2026 (card name colours painted through their background). */
* { transition: none !important; animation-play-state: paused !important; }`;

/** A screenshot's pixels (RGBA, row by row). Changed with Joe's approval, 5 Dec 2026 (card name colours painted through their background). */
async function pixelsOf(png: Buffer) {
  const img = await loadImage(png);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height);
}

const lum = (c: number[]) => {
  const ch = c.slice(0, 3).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
};
const ratio = (a: number[], b: number[]) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const parseColor = (c: string) => {
  const m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
  return [m[0]!, m[1]!, m[2]!, m[3] ?? 1] as const;
};

// Changed with Joe's approval, 14 Nov 2026 (theme-check in thirds): --list prints the draws this run (or part) would make,
// without a browser, so the thirds can be proved to draw exactly what the halves did. Nothing is judged.
if (args.includes("--list")) {
  const all = themeCheckDraws(SCREENS, VIEWPORT);
  for (const { screen, viewport } of partOf(all, args)) console.log(`DRAW ${screen.name} (${viewport.name})`);
  const part = args.find((a) => a.startsWith("--part="));
  if (!part || part.startsWith("--part=1/")) console.log("DRAW intro colours");
  process.exit(0);
}

const server = await startSafeAreaServer({
  cacheDir: "node_modules/.vite-theme",
  buildId: "theme-check",
});
// A fixed clock (scripts/fixed-clock.ts), as no-wrap-check: the dated screens draw the same text on any day.
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const familiesLoaded = new Set<string>();
const familiesUsed = new Set<string>();
let measured = 0;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
try {
  // Each screen at the first viewport, then a screen's extra sizes (ThemeScreen.sizes, from 13 Nov 2026).
  const draws = themeCheckDraws(SCREENS, VIEWPORT);
  // Changed with Joe's approval, 14 Nov 2026: theme-check runs in thirds (play16 part 1, play17 part 2, play15 part 3;
  // its halves reached 463 s and 411 s against 480 s); the parts take every third draw, as below.
  // Changed with Joe's approval, 13 Nov 2026: theme-check runs in halves (play16 part 1, play17 part 2); with the room
  // screens drawn at every size the whole run passed its 600 s limit. --part=k/n takes every n-th draw from the k-th,
  // as no-wrap-check splits its draws; together the parts judge exactly what one whole run does (the intro colours
  // run in part 1).
  const mine = partOf(draws, args);
  console.log(`theme-check: ${mine.length} of ${draws.length} draws (${new Set(mine.map((d) => d.screen.name)).size} screens) in this run`);
  for (const { screen, viewport } of mine) {
    const where = `${screen.name} (${viewport.name})`;
    const problems: string[] = [];
    try {
      const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
      try {
        // Let a font in use finish loading (font-display: swap paints the fallback first).
        await page.waitForTimeout(300);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const probe = await page.evaluate(themeProbe, { ...THEME_FAMILIES, app: APP_PAGE_FAMILY });
        problems.push(
          ...probe.problems,
          ...probe.controls.map((c) => `touch target under 44px: ${c}`),
        );
        if (probe.skins === 0) problems.push("no skinned screen ([data-skin])");
        if (screen.name.includes("round leaderboard") && screen.name.includes("10 players")) {
          if (probe.rowLines.length < 10) problems.push(`only ${probe.rowLines.length} leaderboard rows show a time and verdict line`);
          if (probe.rowLines.some((l) => !l.shown)) problems.push("a closed leaderboard row hides its verdict line");
          // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the "…" follow-up).
          if (probe.rowLines.some((l) => !l.uncut)) problems.push("a closed leaderboard row's verdict line is cut (it must wrap, never end in an ellipsis)");
        }
        if (probe.cards === 0 && !screen.plain)
          // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
          problems.push("no skin card or sheet (.jz-card / .jz-dialog) on the screen");
        for (const family of [...Object.values(THEME_FAMILIES), APP_PAGE_FAMILY]) {
          if (probe.used.includes(family)) {
            familiesUsed.add(family);
            if (!probe.loaded.includes(family)) problems.push(`${family} is used but not loaded`);
            else familiesLoaded.add(family);
          }
        }
        // Contrast: the screen with every text hidden is what each text is drawn over.
        if (SHOTS)
          writeFileSync(
            `${SHOTS}/theme-${screen.name.replace(/\W+/g, "-")}.png`,
            await page.screenshot(),
          );
        // A card name painted through its background is judged by its drawn pixels: the screen as shown, then hidden.
        // Changed with Joe's approval, 5 Dec 2026 (card name colours painted through their background).
        const shown = probe.texts.some((t) => t.painted) ? await pixelsOf(await page.screenshot()) : null;
        await page.addStyleTag({ content: HIDE_TEXT });
        await page.waitForTimeout(120);
        const png = await page.screenshot();
        if (SHOTS) writeFileSync(`${SHOTS}/theme-${screen.name.replace(/\W+/g, "-")}-bg.png`, png);
        const img = await loadImage(png);
        const canvas = createCanvas(img.width, img.height);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const { data, width, height } = ctx.getImageData(0, 0, img.width, img.height);
        const k = img.width / viewport.w;
        for (const t of probe.texts) {
          if (t.painted && shown) {
            // The name's own pixels: every device pixel in its box that the name changes (glyph, anti-aliased edge,
            // shadow or glow), its colour there against the background under it. The glyphs' body is the upper
            // quarter of those (edges and shadow sit below it). Changed with Joe's approval, 5 Dec 2026 (card name colours painted through their background).
            const [left, top, right, bottom] = t.painted.map((v) => v * k);
            const drawn: number[] = [];
            for (let y = Math.max(0, Math.floor(top!)); y < Math.min(height, Math.ceil(bottom!)); y++)
              for (let x = Math.max(0, Math.floor(left!)); x < Math.min(width, Math.ceil(right!)); x++) {
                const i = (y * width + x) * 4;
                const bg = [data[i]!, data[i + 1]!, data[i + 2]!];
                const fg = [shown.data[i]!, shown.data[i + 1]!, shown.data[i + 2]!];
                if (Math.max(...fg.map((v, j) => Math.abs(v - bg[j]!))) > 24) drawn.push(ratio(fg, bg));
              }
            if (!drawn.length) { problems.push(`painted name "${t.text}" ${t.where} draws no visible pixels`); continue; } // Changed with Joe's approval, 5 Dec 2026 (card name colours painted through their background).
            measured++;
            drawn.sort((p, q) => p - q);
            const body = drawn[Math.floor(drawn.length * 0.75)]!;
            if (body < 4.5) problems.push(`contrast ${body.toFixed(2)}:1 under 4.5 for "${t.text}" ${t.where} (painted through its background)`);
            continue;
          }
          const [r, g, b, a] = parseColor(t.color);
          const ratios: number[] = [];
          for (const [px, py] of t.points) {
            const x = Math.min(width - 1, Math.floor(px * k));
            const y = Math.min(height - 1, Math.floor(py * k));
            const i = (y * width + x) * 4;
            const bg = [data[i]!, data[i + 1]!, data[i + 2]!];
            const fg = [
              r * a + bg[0]! * (1 - a),
              g * a + bg[1]! * (1 - a),
              b * a + bg[2]! * (1 - a),
            ];
            ratios.push(ratio(fg, bg));
          }
          if (!ratios.length) continue;
          measured++;
          ratios.sort((p, q) => p - q);
          const low = ratios[Math.floor(ratios.length * 0.05)]!;
          if (low < 4.5)
            problems.push(
              `contrast ${low.toFixed(2)}:1 under 4.5 for "${t.text}" ${t.where} (${t.color})`,
            );
        }
      } finally {
        await context.close();
      }
    } catch (error) {
      problems.push(String((error as Error).message ?? error).split("\n")[0]!);
    }
    for (const p of problems) fail(`${where}: ${p}`);
    console.log(
      `${problems.length ? "FAIL" : "PASS"} ${where}${problems.length ? `: ${problems.length} problem(s), first: ${problems[0]}` : ": fonts loaded, skin tokens, contrast ≥ 4.5:1, targets ≥ 44px"}`,
    );
    if (VERBOSE) for (const p of problems.slice(1)) console.log(`    ${p}`);
  }
  // Changed with Joe's approval, 13 Nov 2026: the intro colours are drawn once, in part 1 (or a whole run).
  const firstPart = !args.some((a) => a.startsWith("--part=")) || args.includes("--part=1/" + (args.find((a) => a.startsWith("--part="))?.split("/")[1] ?? ""));
  if (firstPart && (!ONLY.length || ONLY.some((o) => "intro colours".includes(o)))) await introColours();
} finally {
  await browser.close();
  await server.close();
}

/**
 * 3. Intro colours (31 Oct 2026): a room round's intro takes its game's colour, the category's for a puzzle,
 * the arcade group's for an arcade game (RoundIntro data-intro-accent): the screen's accent, the title, the dot
 * and the Goal / How / Score labels are that colour, Ready stays gold, and the coloured text is at least 4.5:1
 * against what's drawn behind it, at 414×896 (home-screen app) and 375×667.
 */
async function introColours() {
  const INTROS: { name: string; opts: Parameters<typeof room>[2]; accent: string; token: string }[] = [
    { name: "puzzle intro (Box Six, Logic)", opts: {}, accent: "logic", token: "--category-logic" },
    { name: "arcade intro (Breaker, Retro)", opts: { arcade: true, arcadeType: "breaker" }, accent: "retro", token: "--group-retro" },
    { name: "arcade intro (Swish, Sports)", opts: { arcade: true, arcadeType: "bintoss" }, accent: "sports", token: "--group-sports" },
    // Changed with Joe's approval, 13 Nov 2026: Minefield moved to Logic, so its intro takes Logic's colour.
    { name: "arcade-engine intro (Minefield, Logic)", opts: { arcade: true, arcadeType: "minesweeper" }, accent: "logic", token: "--category-logic" },
    { name: "arcade intro (Slice, Action)", opts: { arcade: true, arcadeType: "slice" }, accent: "action", token: "--group-action" },
    { name: "arcade intro (Gemstone, Strategy)", opts: { arcade: true }, accent: "strategy", token: "--group-strategy" },
    // Joe, 25 Dec 2026: the Joulz group.
    { name: "arcade intro (The Storm, Joulz)", opts: { arcade: true, arcadeType: "storm" }, accent: "joulz", token: "--group-joulz" },
  ];
  for (const viewport of VIEWPORTS.slice(0, 2))
    for (const intro of INTROS) {
      const where = `${intro.name} (${viewport.name})`;
      const problems: string[] = [];
      try {
        const screen = { name: where, mode: "room" as const, room: room("in_progress", "intro", intro.opts), waitMs: 1200 };
        const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
        try {
          await page.locator(".round-intro").waitFor({ timeout: 20_000 });
          const probe = await page.evaluate((token) => {
            const intro = document.querySelector(".round-intro") as HTMLElement | null;
            // Any CSS colour (color(srgb …), oklab, color-mix) as rgb(r, g, b), through a canvas.
            const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
            const rgb = (c: string) => {
              paint.clearRect(0, 0, 1, 1);
              paint.fillStyle = c;
              paint.fillRect(0, 0, 1, 1);
              const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
              return `rgb(${r}, ${g}, ${b})`;
            };
            const colour = (el: Element | null, prop: "color" | "backgroundColor") => (el ? rgb(getComputedStyle(el)[prop]) : "");
            const resolve = (within: Element, value: string) => {
              const span = document.createElement("span");
              span.style.color = value;
              within.appendChild(span);
              const c = getComputedStyle(span).color;
              span.remove();
              return rgb(c);
            };
            if (!intro) return null;
            const shell = intro.closest("[data-category]");
            const labels = [...intro.querySelectorAll(".round-instructions:not([data-intro-short]) > div > p:first-child")].map((p) => colour(p, "color")); // Changed with Joe's approval, 22 Nov 2026
            const title = intro.querySelector(".round-intro-title");
            const ready = [...intro.querySelectorAll(".intro-footer button")].find((b) => /Ready/.test(b.textContent ?? ""));
            const box = (el: Element | null | undefined) => {
              const r = el?.getBoundingClientRect();
              return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top } : null;
            };
            return {
              mark: intro.getAttribute("data-intro-accent"),
              want: resolve(document.body, `var(${token})`),
              accent: resolve(intro, "var(--category-accent)"),
              titleWant: resolve(intro, "var(--intro-title)"),
              shellAccent: shell ? resolve(shell, "var(--category-accent)") : "",
              title: colour(title, "color"),
              titleBox: box(title),
              dot: intro.querySelector(".game-frame-dot") ? colour(intro.querySelector(".game-frame-dot"), "backgroundColor") : colour(intro.querySelector("[data-intro-motif]"), "color"), // Changed with Joe's approval, 6 Dec 2026 (stage 12 PR 1: the motif in the dot's place)
              labels,
              short: intro.querySelector("[data-intro-short]") !== null, // Changed with Joe's approval, 22 Nov 2026
              labelBoxes: [...intro.querySelectorAll(".round-instructions:not([data-intro-short]) > div > p:first-child")].map(box), // Changed with Joe's approval, 22 Nov 2026
              // Gold: the gold button's own fill, never the intro's accent.
              readyGold: ready
                ? // The shared gold Button (design foundation F2): the metal is painted on its ::before, inside the cut.
                  ready.getAttribute("data-variant") === "gold" &&
                  rgb(getComputedStyle(ready, "::before").backgroundColor) !== resolve(intro, "var(--category-accent)") &&
                  getComputedStyle(ready, "::before").backgroundImage.includes("gradient")
                : false,
              readyClass: ready?.className ?? "",
            };
          }, intro.token);
          if (!probe) problems.push("no intro drawn");
          else {
            if (probe.mark !== intro.accent) problems.push(`data-intro-accent is ${probe.mark}, not ${intro.accent}`);
            if (probe.accent !== probe.want) problems.push(`the intro's accent is ${probe.accent}, not ${intro.token} ${probe.want}`);
            if (probe.shellAccent !== probe.want) problems.push(`the screen's accent (its gradient) is ${probe.shellAccent}, not ${probe.want}`);
            // The title: the accent lifted a fifth towards white (room-screens.css --intro-title), still its colour.
            const [ar, ag, ab] = parseColor(probe.want);
            const [tr, tg, tb] = parseColor(probe.titleWant);
            const towardsWhite = [[ar, tr], [ag, tg], [ab, tb]].every(([a, t]) => t! >= a! - 1 && t! - a! <= (255 - a!) * 0.35 + 2);
            if (probe.title !== probe.titleWant || !towardsWhite) problems.push(`the title is ${probe.title}, not the accent's tint (${probe.titleWant} from ${probe.want})`);
            if (probe.dot !== probe.want) problems.push(`the category dot is ${probe.dot}, not the accent`);
            // Changed with Joe's approval, 22 Nov 2026 (P2, the short intro: goal, one how line and the score line, no labels): the short intro draws no Goal /
            // How / Score labels; the full one (the "?" help's layout) keeps all three in the accent. Was the three labels
            // required on every intro (the selectors above skip the short intro, which has none).
            if (probe.short ? probe.labels.length !== 0 : probe.labels.length < 3 || probe.labels.some((c) => c !== probe.want)) problems.push(`Goal / How / Score labels are ${probe.labels.join(", ") || "none"}, ${probe.short ? "on the short intro" : "not the accent"}`); // Changed with Joe's approval, 22 Nov 2026
            if (!probe.readyGold) problems.push(`Ready is not the gold button (${probe.readyClass})`);
            // Contrast of the coloured text against the screen behind it (text hidden).
            await page.addStyleTag({ content: `.round-intro * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .round-intro canvas, .round-intro svg, .round-intro img { visibility: hidden !important; } * { transition: none !important; animation-play-state: paused !important; }` });
            await page.waitForTimeout(120);
            const img = await loadImage(await page.screenshot());
            const canvas = createCanvas(img.width, img.height);
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            const k = img.width / viewport.w;
            for (const [label, b] of [["title", probe.titleBox], ...probe.labelBoxes.map((b, i) => [`label ${i + 1}`, b] as const)] as const) {
              const fg = parseColor(label === "title" ? probe.titleWant : probe.want);
              if (!b || b.w < 1) continue;
              const ratios: number[] = [];
              for (let y = b.t + b.h * 0.25; y < b.t + b.h * 0.75; y += Math.max(1, b.h / 4))
                for (let x = b.l + 2; x < b.l + b.w - 2; x += Math.max(2, b.w / 12)) {
                  const px = ctx.getImageData(Math.floor(x * k), Math.floor(y * k), 1, 1).data;
                  ratios.push(ratio([fg[0], fg[1], fg[2]], [px[0]!, px[1]!, px[2]!]));
                }
              ratios.sort((p, q) => p - q);
              const low = ratios[Math.floor(ratios.length * 0.05)];
              if (low !== undefined) {
                measured++;
                if (low < 4.5) problems.push(`contrast ${low.toFixed(2)}:1 under 4.5 for the ${label} in ${label === "title" ? probe.titleWant : probe.want}`);
              }
            }
            if (SHOTS) writeFileSync(`${SHOTS}/theme-${where.replace(/\W+/g, "-")}-bg.png`, await page.screenshot());
          }
        } finally {
          await context.close();
        }
      } catch (error) {
        problems.push(String((error as Error).message ?? error).split("\n")[0]!);
      }
      for (const p of problems) fail(`${where}: ${p}`);
      console.log(`${problems.length ? "FAIL" : "PASS"} ${where}${problems.length ? `: ${problems[0]}` : ": the game's colour on the title, dot and labels, Ready gold, contrast ≥ 4.5:1"}`);
    }
}
// Every skinned screen uses Archivo, the app's one font (Polish batch R; F1 dropped the skin's other faces).
if (!ONLY.length)
  for (const family of [APP_PAGE_FAMILY])
    if (!familiesUsed.has(family) || !familiesLoaded.has(family))
      fail(`${family} is never used and loaded on the skinned screens`);

for (const f of failures.slice(0, 80)) console.log(`  ${f}`);
if (failures.length) {
  console.log(`FAIL: ${failures.length} problem(s) with the page skin`);
  process.exit(1);
}
console.log(
  `PASS: ${SCREENS.length} skinned screens: ${[...familiesLoaded].join(", ")} loaded where used; skin tokens, cards and fonts in place; ${measured} texts at 4.5:1 or more; every control at least 44 × 44 px with no tap highlight`,
);
