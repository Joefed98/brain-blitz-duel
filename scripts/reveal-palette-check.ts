/**
 * reveal-palette-check (3 Nov 2026): the answer reveal is its own screen in the game's own colours.
 *
 *  1. src/lib/duel/revealPalette.data.ts is what `bun scripts/reveal-palette.ts` makes from the colour rules (one hue a game)
 *     (re-run it after re-exporting a tile).
 *  2. Every active game has a gradient, and white text reads at least REVEAL_MIN_CONTRAST:1 on every stop
 *     (so on the whole gradient), as on the fallback.
 *  3. Pinball's is purple (the brief's example): its top stop's hue is violet.
 *  3d. The reveal arc's five colours (--jz-arc-1…5, answer reveal redesign, 4 Dec 2026) each read at least 3:1 on every
 *     stop of every game's gradient and the fallback, before the dark edge drawn under the arc.
 *  4. Every reveal screen asks for it (PhoneShell `reveal` on the room, practice, daily and challenge reveals),
 *     PhoneShell marks it and sets the stops, the CSS paints them, and the arcade reveal draws no frozen world.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { ACTIVE_PUZZLE_TYPES, puzzleDef } from "../src/lib/duel/registry";
import { REVEAL_PALETTE } from "../src/lib/duel/revealPalette.data";
import { REVEAL_FALLBACK, REVEAL_MIN_CONTRAST, hexToRgb, revealPaletteFor, revealPaletteStyle, whiteContrast } from "../src/lib/duel/revealPalette";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

// 1. In step with the tiles.
const run = spawnSync("bun", ["scripts/reveal-palette.ts", "--check"], { encoding: "utf8" });
check(run.status === 0, `revealPalette.data.ts is out of date with the colour rules: ${(run.stdout + run.stderr).trim()}`);

// 2. Every active game, legible.
for (const type of ACTIVE_PUZZLE_TYPES) {
  check(type in REVEAL_PALETTE, `${type}: no reveal gradient (re-run bun scripts/reveal-palette.ts)`);
  const stops = revealPaletteFor(type);
  for (const hex of stops) {
    check(/^#[0-9A-F]{6}$/.test(hex), `${type}: ${hex} is not a hex colour`);
    const c = whiteContrast(hexToRgb(hex));
    check(c >= REVEAL_MIN_CONTRAST, `${type}: white on ${hex} is ${c.toFixed(2)}:1, under ${REVEAL_MIN_CONTRAST}:1`);
  }
}
for (const hex of REVEAL_FALLBACK) check(whiteContrast(hexToRgb(hex)) >= REVEAL_MIN_CONTRAST, `fallback ${hex} too light`);
check(revealPaletteFor("no-such-game") === REVEAL_FALLBACK, "a game without a tile gets the fallback");
const style = revealPaletteStyle("pinball");
check(style["--reveal-top"] === REVEAL_PALETTE["pinball"]?.[0] && "--reveal-mid" in style && "--reveal-bottom" in style, "PhoneShell's variables carry the stops");

// 3. Pinball is purple.
{
  const [r, g, b] = hexToRgb(revealPaletteFor("pinball")[0]);
  check(b > g && r > g && b >= r, `Pinball's reveal is purple (${revealPaletteFor("pinball")[0]})`);
}

// 3b. The snake chart draws straight on the gradient (3 Nov 2026, no panel): its quiet labels (#F3F1EC at the chart's
//     label opacity) read at least 4.5:1 on every stop of every game's gradient, the lightest and darkest included; the
//     track is a translucent white and every line and dot has a dark edge.
{
  const chart = readFileSync("src/components/duel/ArcadeScoreChart.tsx", "utf8");
  const opacity = Number(/const LABEL_OPACITY = ([\d.]+);/.exec(chart)?.[1] ?? "0");
  const label = hexToRgb("#F3F1EC");
  let worst = { c: Infinity, type: "", hex: "" };
  for (const type of ACTIVE_PUZZLE_TYPES)
    for (const hex of revealPaletteFor(type)) {
      const bg = hexToRgb(hex);
      const mixed = label.map((v, i) => v * opacity + bg[i]! * (1 - opacity));
      // WCAG contrast from each colour's relative luminance (whiteContrast = 1.05 / (L + 0.05)).
      const l1 = 1.05 / whiteContrast(mixed);
      const l2 = 1.05 / whiteContrast(bg);
      const ratio = Math.max(l1, l2) / Math.min(l1, l2);
      if (ratio < worst.c) worst = { c: ratio, type, hex };
    }
  check(worst.c >= 4.5, `the chart's labels read ${worst.c.toFixed(2)}:1 on ${worst.type}'s ${worst.hex}, under 4.5:1`);
  console.log(`chart labels: worst ${worst.c.toFixed(2)}:1 (${worst.type} ${worst.hex})`);
  check(/CHART_TRACK_COLOUR = "rgba\(255, 255, 255, 0\.\d+\)"/.test(chart), "the snake's track is a translucent white");
  check(/stroke=\{CHART_OUTLINE\}/.test(chart) && /fill=\{CHART_OUTLINE\}/.test(chart), "every line and dot has a dark edge");
  const css = readFileSync("src/polish-layout/reveal-screen.css", "utf8");
  check(/\[data-chart-panel\] \{\s*background: none;\s*box-shadow: none;\s*border: 0;/.test(css) && !/data-chart-panel[^>]*bg-\[/.test(readFileSync("src/components/duel/ArcadeReveal.tsx", "utf8")), "the chart sits on the gradient with no panel behind it");
}

// 3c. A puzzle reveal's own lines (data-skin-off, 7 Nov 2026, accessibility audit #1): grey and red take the reveal's
//     secondary text and red / warn text a light red (30 % red), each at least 4.5:1 on every stop of every game's gradient and the
//     fallback (the legacy #9797A1 / #FF4D4D read 2.8 / 2.4:1 on the brightest stops); the board tray has a dark base.
{
  const css = readFileSync("src/polish-layout/reveal-screen.css", "utf8");
  const rule = /\[data-reveal-screen\] \[data-skin-off\] \{([^}]*)\}/.exec(css)?.[1] ?? "";
  check(/--muted-foreground: var\(--reveal-text-2\);/.test(rule), "reveal skin-off grey is --reveal-text-2");
  const red = "color-mix(in srgb, var(--jz-red) 30%, var(--jz-text))";
  check(rule.includes(`--reveal-text-red: ${red};`) && /\[data-reveal-screen\] \[data-skin-off\] :is\(\[class\*="text-destructive"\], \[class\*="text-warn"\]\) \{\s*color: var\(--reveal-text-red\);\s*\}/.test(css), "reveal skin-off red and warn text are a light red (30 % red)");
  check(/--reveal-text-2: color-mix\(in srgb, var\(--jz-text\) 75%, var\(--jz-text-2\)\);/.test(css), "--reveal-text-2 is the 75 % mix");
  const tokens = readFileSync("src/design/tokens.css", "utf8");
  const token = (name: string) => hexToRgb(new RegExp(`--${name}: (#[0-9A-Fa-f]{6});`).exec(tokens)![1]!.toUpperCase());
  const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v * t + b[i]! * (1 - t));
  const colours = { grey: mix(token("jz-text"), token("jz-text-2"), 0.75), red: mix(token("jz-red"), token("jz-text"), 0.3) };
  const lum = (c: number[]) => 1.05 / whiteContrast(c) - 0.05;
  for (const [name, colour] of Object.entries(colours)) {
    let worst = { c: Infinity, where: "" };
    for (const [where, stops] of [...ACTIVE_PUZZLE_TYPES.map((t) => [t, revealPaletteFor(t)] as const), ["fallback", REVEAL_FALLBACK] as const])
      for (const hex of stops) {
        const c = (lum(colour) + 0.05) / (lum(hexToRgb(hex)) + 0.05);
        if (c < worst.c) worst = { c, where: `${where} ${hex}` };
      }
    check(worst.c >= 4.5, `reveal ${name} text reads ${worst.c.toFixed(2)}:1 on ${worst.where}, under 4.5:1`);
    console.log(`reveal ${name} text: worst ${worst.c.toFixed(2)}:1 (${worst.where})`);
  }
  check(/\.reveal-tray \{[^}]*background-color: color-mix\(in srgb, var\(--jz-bg\) 72%, transparent\);/.test(readFileSync("src/polish-layout/room-screens.css", "utf8")), "the reveal's board tray has a 72 % dark base");
}

// 3d. The reveal arc's colours (answer reveal redesign, Joe, 4 Dec 2026): each step's colour stands out at least 3:1
//     (the graphics minimum) on every stop of every game's gradient and the fallback, before the dark edge under the arc.
{
  const tokens = readFileSync("src/design/tokens.css", "utf8");
  const root = tokens.slice(tokens.indexOf(":root {"), tokens.indexOf(':root[data-theme="light"] {'));
  const hexOf = (name: string): string | null => {
    const v = new RegExp(`--${name}: ([^;]+);`).exec(root)?.[1]?.trim();
    if (!v) return null;
    const ref = /^var\(--([\w-]+)\)$/.exec(v);
    return ref ? hexOf(ref[1]!) : /^#[0-9A-Fa-f]{6}$/.test(v) ? v.toUpperCase() : null;
  };
  const lum = (c: number[]) => 1.05 / whiteContrast(c) - 0.05;
  for (const step of [1, 2, 3, 4, 5]) {
    const hex = hexOf(`jz-arc-${step}`);
    check(hex !== null, `--jz-arc-${step} is a colour in tokens.css`);
    if (!hex) continue;
    const colour = hexToRgb(hex);
    let worst = { c: Infinity, where: "" };
    for (const [where, stops] of [...ACTIVE_PUZZLE_TYPES.map((t) => [t, revealPaletteFor(t)] as const), ["fallback", REVEAL_FALLBACK] as const])
      for (const stop of stops) {
        const a = lum(colour), b = lum(hexToRgb(stop));
        const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (c < worst.c) worst = { c, where: `${where} ${stop}` };
      }
    check(worst.c >= 3, `--jz-arc-${step} (${hex}) reads ${worst.c.toFixed(2)}:1 on ${worst.where}, under 3:1`);
    console.log(`arc colour ${step} ${hex}: worst ${worst.c.toFixed(2)}:1 (${worst.where})`);
  }
  check(hexOf("jz-arc-5") === hexOf("jz-gold"), "the gold step is --jz-gold");
}

// 4. Wiring.
const read = (p: string) => readFileSync(p, "utf8");
for (const [file, pattern] of [
  ["src/routes/duel.$code.tsx", /<PhoneShell constrained gameScreen reveal gameType=\{puzzle\?\.type\}>\s*<AnswerReveal/],
  ["src/routes/practice.tsx", /<PhoneShell constrained gameScreen reveal gameType=\{type\}>\s*<AnswerReveal/],
  ["src/components/async/AsyncRun.tsx", /<PhoneShell constrained gameScreen reveal gameType=\{step\.puzzle\.type\}>\s*<AnswerReveal/],
  ["src/components/async/AsyncResults.tsx", /<PhoneShell constrained gameScreen reveal gameType=\{shown\.puzzle\.type\}>\s*<AnswerReveal/],
] as const)
  check(pattern.test(read(file)), `${file}: its answer reveal is a reveal screen`);
const shell = read("src/components/duel/PhoneShell.tsx");
check(/data-reveal-screen=\{reveal && gameScreen \? "" : undefined\}/.test(shell) && /revealPaletteStyle\(gameType\)/.test(shell), "PhoneShell marks the reveal screen and sets its stops");
check(/!\(reveal && gameScreen\)/.test(shell), "the reveal screen has no app top bar");
const css = read("src/polish-layout/reveal-screen.css");
check(/\[data-reveal-screen\] > \.screen-background \{[\s\S]*var\(--reveal-top\)[\s\S]*var\(--reveal-mid\)[\s\S]*var\(--reveal-bottom\)/.test(css), "the CSS paints the gradient");
check(/var\(--screen-edge\) env\(safe-area-inset-top/.test(css) && /linear-gradient\(to top, var\(--screen-edge\)/.test(css), "the notch and home-bar strips stay --screen-edge");
check(/@import "\.\/polish-layout\/reveal-screen\.css";/.test(read("src/styles.css")), "styles.css imports it");
const arcade = read("src/components/duel/ArcadeReveal.tsx");
check(!/function Backdrop|<Backdrop|drawFinal|data-reveal-scrim/.test(arcade), "the arcade reveal draws no frozen world behind it");
check(/data-reveal-head/.test(read("src/components/duel/AnswerReveal.tsx")) && /<MuteToggle variant="speaker" \/>/.test(read("src/components/duel/AnswerReveal.tsx")), "the reveal's header row carries one speaker button (3 Nov 2026: no music or ▾ controls)");

// 5. One hue a game (3 Nov 2026): every puzzle in a category shares its category's gradient; an arcade game's three
//    stops share one hue (no two-hue blends), each darker than the one above.
{
  const hueOf = ([r, g, b]: number[]) => {
    const max = Math.max(r!, g!, b!), min = Math.min(r!, g!, b!), d = max - min;
    if (d === 0) return 0;
    const h = max === r ? ((g! - b!) / d) % 6 : max === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4;
    return (h * 60 + 360) % 360;
  };
  const byCategory = new Map<string, string>();
  for (const type of ACTIVE_PUZZLE_TYPES) {
    const stops = revealPaletteFor(type);
    const category = puzzleDef(type).category;
    if (category !== "arcade") {
      const key = stops.join();
      const seen = byCategory.get(category);
      if (seen === undefined) byCategory.set(category, key);
      else check(seen === key, `${type}: its reveal gradient is its category's (${category})`);
    }
    const hues = stops.map((hex) => hueOf(hexToRgb(hex)));
    const gap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    check(gap(hues[0]!, hues[1]!) <= 6 && gap(hues[0]!, hues[2]!) <= 8, `${type}: one hue top to bottom (${stops.join(" → ")})`);
    const lum = stops.map((hex) => whiteContrast(hexToRgb(hex)));
    check(lum[0]! <= lum[1]! && lum[1]! <= lum[2]!, `${type}: deep at the top, fading to near-black (${stops.join(" → ")})`);
  }
  check(byCategory.size === 6, `six puzzle categories, each one gradient (${byCategory.size})`);
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`FAIL ${f}`);
  console.log(`FAIL reveal-palette-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS reveal-palette-check: ${passes} checks (${ACTIVE_PUZZLE_TYPES.length} active games, white text at ${REVEAL_MIN_CONTRAST}:1 or more)`);
