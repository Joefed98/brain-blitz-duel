/**
 * The header build (stage 2a, 30 Nov 2026; src/components/frame/FrameLabel.tsx, HeaderLine.tsx, header-line.css, PhoneShell's header).
 * No browser, ~1 s. Fails unless the chosen design (docs/design/header-line-mockups, version B at 52 px) is what the code says:
 *  1. the label (Hybrid A, Dec 2026; changed for Joe's review of #760): the name alone in 20 px bold full white on one line, too
 *     long shrinking to 10 px then taking two lines, never "…"; the game's one 28 px motif is in the clock ring, not the label;
 *     no tall stripe at the header's left edge and no category dot or word in the live header;
 *  2. the sizes: the live header 52 px, the round line 22 px with its strip filling the room beside the score, the ring 46 px, the
 *     number's line 24 px;
 *  3. the markup: the live header's left cell holds the label, the round line and the ping, the strip is drawn only in a room's arcade
 *     round, "FINAL ROUND" only in a room's final round, the player card and the old context line are not in the live header, and the
 *     intro's header (lane B's) still carries the old classes;
 *  4. the rules: a puzzle has no strip in its final round either, and one racer (yours) is a strip there.
 *
 *   bun scripts/header-line-check.tsx
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const rule = (css: string, selector: string) => css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

const css = read("src/components/frame/header-line.css");
const shell = read("src/components/duel/PhoneShell.tsx");

// 1. The label.
{
  const { FrameLabel } = await import("../src/components/frame/FrameLabel");
  const html = renderToStaticMarkup(createElement(FrameLabel, { type: "racing", title: "Apex" }));
  // Changed for Joe's review of #760 (18 Dec 2026, Hybrid A): the label is the name alone; the motif moved into the clock ring.
  check(html.includes("data-frame-name") && html.includes("Apex") && !/data-frame-cat-line|data-frame-motif/.test(html), "the label is the name alone: no category line and no second motif (the motif is in the ring)");
  check(/<GameMotif type=\{type\} size=\{28\} data-frame-motif="" \/>/.test(shell), "the header's one motif is 28 px, for the ring's centre");
  const text = rule(css, ".game-frame-label-text");
  check(/font-size:\s*20px/.test(text) && /font-weight:\s*var\(--jz-weight-bold\)/.test(text) && /color:\s*var\(--jz-text\)/.test(text) && !/text-overflow:\s*ellipsis/.test(text) && /<FitText data-frame-name="" className="game-frame-label-text">/.test(read("src/components/frame/FrameLabel.tsx")) && /\.game-frame-label-text\[data-fit-wrap\]\s*\{\s*line-height:\s*13px;/.test(css), "the name is 20 px bold in full white, one line; too long, it shrinks to 10 px, then takes two 13 px lines, never \"…\"");
  check(!/game-frame-left(\[[^\]]*\])?::before/.test(css) && !/game-frame-titles::before/.test(read("src/components/frame/score-bug.css")), "no tall stripe at the header's left edge");
}

// 2. The sizes.
check(/height:\s*52px/.test(rule(css, '.game-frame-header[data-header-layout="label"][data-header-style="mockup"]')), "the live header is 52 px");
// Changed for Joe's review of #760 (18 Dec 2026, Hybrid A): a 22 px race row filling the room beside the score, and a 46 px ring.
check(/height:\s*22px/.test(rule(css, ".game-frame-line")) && /flex:\s*1 1 auto/.test(rule(css, ".game-frame-line-slot")) && /height:\s*22px/.test(rule(css, ".game-frame-line-slot")), "the round line is 22 px tall and its strip fills the room beside the score");
check(/width:\s*46px;\s*height:\s*46px;/.test(rule(css, '.game-frame-header[data-header-style="mockup"][data-header-look="hybrid"] > .game-frame-timer')) && /width:\s*46px;\s*height:\s*46px;/.test(rule(read("src/components/frame/timer.css"), '.game-timer[data-timer-look="hybrid"]')), "the ring is 46 x 46 px in the header");
check(/line-height:\s*24px/.test(css), "the number's line is 24 px");

// 3. The markup.
check(/data-header-layout="label"/.test(shell) && /<FrameLabel type=\{type\} title=\{title\} \/>/.test(shell) && /<HeaderLine arcade=\{arcade\} room=\{room\} final=\{final\} \/>/.test(shell), "the live header is the label and the round line");
check(/<div data-header-left className="game-frame-left">[\s\S]*?\{ping\}\s*<\/div>/.test(shell), "the ping lies over the left cell (the label and line are its children, so a finish ping hides them)");
check(!/FrameMe/.test(shell) && !/<RaceStripSlot type=/.test(shell), "no player card and no own-row strip in the live header");
{
  const header = shell.slice(shell.indexOf("const header = inArena"), shell.indexOf("const nameNode") > -1 ? shell.indexOf("const nameNode") : undefined);
  check(!/contextNode|game-frame-dot|game-frame-cat|game-frame-titles/.test(header.split("const panel")[0] ?? header), "no category dot, word or context line in the live header");
}
check(/final = useFinalRoundActive\(\) && room/.test(shell), "FINAL ROUND is for a room's final round only");
{
  const { HeaderLine } = await import("../src/components/frame/HeaderLine");
  const html = (arcade: boolean, room: boolean, final: boolean) => renderToStaticMarkup(createElement(HeaderLine, { arcade, room, final }));
  check(html(false, false, false) === "" && html(true, false, false) === "" && html(false, true, false) === "", "practice, the Daily and a room puzzle have no round line");
  check(/data-header-line/.test(html(true, true, false)), "a room's arcade round has the line (the strip fills in when fed)");
  check(/data-header-line/.test(html(false, true, true)), "a room puzzle's final round may have the line (the tag alone)");
}
check(/game-frame-header/.test(read("src/components/duel/RoundIntro.tsx")) || /GameHeader|IntroHeader|data-intro-header/.test(read("src/components/duel/RoundIntro.tsx")), "the intro keeps its own header (lane B's), untouched by this build");
check(/\.game-frame-header \{[^}]*height: 60px;/.test(read("src/polish-layout/game-frame.css")), "the shared header rule stays 60 px: only the live round's header (data-header-layout) is 52");

// 4. The rules.
{
  const { RaceStripSlot, RaceStripContext } = await import("../src/components/frame/RaceStrip");
  const mine = { id: "me", colour: "#112233", progress: 0.4, me: true };
  const slot = (arcade: boolean, final: boolean, racers: unknown[]) => renderToStaticMarkup(createElement(RaceStripContext.Provider, { value: { racers, reserve: false } as never }, createElement(RaceStripSlot, { arcade, room: true, final })));
  check(slot(false, true, [mine]) === "", "a puzzle has no strip in its final round");
  check(/data-race-dot/.test(slot(true, true, [mine])), "one racer, yours, is a strip in the final round");
}

if (failures.length) {
  console.error(`FAIL header-line-check: ${failures.length} failed, ${passes} passed`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS header-line-check: ${passes} of ${passes} assertions`);
