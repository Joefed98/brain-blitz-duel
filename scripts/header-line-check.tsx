/**
 * The header build (stage 2a, 30 Nov 2026; src/components/frame/FrameLabel.tsx, HeaderLine.tsx, header-line.css, PhoneShell's header).
 * No browser, ~1 s. Fails unless the chosen design (docs/design/header-line-mockups, version B at 52 px) is what the code says:
 *  1. the label: a short category-colour line (2 x 14 px, --category-accent) 4 px before a 14 px motif, then the name in 13 px regular
 *     muted text on one line, too long shrinking to 10 px then taking two lines with the round line under it, never "…"; no tall stripe at the header's left edge and no category dot or word in the live header;
 *  2. the sizes: the live header 52 px, the strip one width (`100cqw - 139px`: 204 px at 375, 219 px at 390), the ring 28 px, the chip
 *     44 x 8 px, the menu 36 x 44, the number's line 24 px (Overcharge's sub-line clears the bar);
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
  const at = (needle: string) => html.indexOf(needle);
  check(at("data-frame-cat-line") > -1 && at("data-frame-cat-line") < at("data-frame-motif") && at("data-frame-motif") < at("data-frame-name"), "the category line stands before the motif, the motif before the name");
  check(/aria-hidden="true"/.test(html.slice(at("data-frame-cat-line") - 10, at("data-frame-motif"))), "the category line is decoration (no label)");
  // Changed with Joe's approval, 4 Dec 2026 (stage 12 PR 1: motifs): GameMotif is drawn at 16 x 16 with a -1 px margin,
  // so it occupies the header's 14 px slot (16 - 2).
  check(/width="16"[^>]*height="16"|height="16"[^>]*width="16"/.test(html) && /game-frame-motif-svg/.test(html), "the motif is drawn at 16 x 16");
  check(/margin:\s*-1px/.test(rule(css, ".game-frame-motif-svg")), "the motif's -1 px margin keeps it to the 14 px slot");
  const line = rule(css, ".game-frame-cat-line");
  check(/width:\s*2px/.test(line) && /height:\s*14px/.test(line) && /background:\s*var\(--category-accent\)/.test(line) && /margin-right:\s*-2px/.test(line), "the category line is 2 x 14 px in --category-accent, 4 px from the motif (the 6 px gap less 2)");
  check(/gap:\s*6px/.test(rule(css, ".game-frame-label")), "the label's flex gap is 6 px");
  const text = rule(css, ".game-frame-label-text");
  // Changed with Joe's approval, 5 Dec 2026 (the no-"…" rule): the name fits (FitText) or takes two lines, never an ellipsis.
  check(/font-size:\s*13px/.test(text) && /font-weight:\s*var\(--jz-weight-regular\)/.test(text) && /color:\s*var\(--jz-text-3\)/.test(text) && !/text-overflow:\s*ellipsis/.test(text) && /<FitText data-frame-name="" className="game-frame-label-text">/.test(read("src/components/frame/FrameLabel.tsx")) && /\.game-frame-header:has\(\.game-frame-label-text\[data-fit-wrap\]\) \.game-frame-line\s*\{\s*top:\s*29px;/.test(css), "the name is 13 px regular, muted, one line; too long, it shrinks to 10 px, then takes two lines with the round line under it, never \"…\"");
  check(!/game-frame-left(\[[^\]]*\])?::before/.test(css) && !/game-frame-titles::before/.test(read("src/components/frame/score-bug.css")), "no tall stripe at the header's left edge");
}

// 2. The sizes.
check(/height:\s*52px/.test(rule(css, '.game-frame-header[data-header-layout="label"][data-header-style="mockup"]')), "the live header is 52 px");
check(/--hl-free:\s*max\(120px,\s*calc\(100cqw - 139px\)\)/.test(css), "the strip's width is 100cqw - 139px (204 px at 375, 219 px at 390)");
check(/width:\s*var\(--hl-free\)/.test(rule(css, ".game-frame-line")) && /height:\s*18px/.test(rule(css, ".game-frame-line")), "the round line is one width and 18 px tall");
check(/width:\s*28px/.test(css) && /width:\s*44px;\s*height:\s*8px/.test(css), "the ring is 28 px and the chip 44 x 8 px in the header");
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
