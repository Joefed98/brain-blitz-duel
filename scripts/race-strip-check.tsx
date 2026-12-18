/**
 * The race strip (stage 2a PR 4, 29 Nov 2026; src/lib/gameFrame/raceStrip.ts, src/components/frame/RaceStrip.tsx). No browser, ~1 s. Fails unless:
 *  1. the rules hold: only Apex (`racing`, an active game) has a strip; progress is clamped 0–1; racers order furthest first with a fixed
 *     tie-break; places share on a tie; the one accessible line names place and field, never colours or names;
 *  2. the strip draws what it should: nothing with fewer than two racers (an empty, hidden, same-height box only when reserved), else one
 *     dot a racer with its progress and colour, yours marked and on top, the finish flag, and a single role="img" label;
 *  3. players see nothing yet: the slot draws nothing for any game by default, nothing for a game without a strip even when fed, and
 *     nothing in the app provides racers (stage 3 does), so the strip's only filled uses are /dev-design and this check;
 *  4. the look keeps the rules: transform-only motion, no colour written in the CSS, a reduced-motion rule, a non-interactive strip, one
 *     mount in GameLayout, and /dev-design shows it.
 *
 *   bun scripts/race-strip-check.tsx
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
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

const rules = await import("../src/lib/gameFrame/raceStrip");
const { RaceStrip, RaceStripSlot, RaceStripContext } = await import("../src/components/frame/RaceStrip");
const { ACTIVE_PUZZLE_TYPES } = await import("../src/lib/duel/registry");

// 1. Rules.
// Changed with Joe's approval, 30 Nov 2026 (the header build): every arcade game in a room has a strip (stage 3 feeds it), no
// puzzle, Practice or Daily round does (it was Apex alone).
check(rules.hasRaceStrip(true, true) && !rules.hasRaceStrip(false, true) && !rules.hasRaceStrip(true, false) && !rules.hasRaceStrip(false, false), "a strip belongs to an arcade game in a room, never a puzzle, Practice or the Daily");
void ACTIVE_PUZZLE_TYPES;
check(rules.raceProgress(50, 200) === 0.25 && rules.raceProgress(-5, 200) === 0 && rules.raceProgress(900, 200) === 1 && rules.raceProgress(5, 0) === 0 && rules.raceProgress(Number.NaN, 10) === 0, "raceProgress is distance over total, clamped to 0–1, and 0 for nonsense");
const mk = (id: string, progress: number, extra: object = {}) => ({ id, colour: "#112233", progress, ...extra });
check(rules.raceOrder([mk("b", 0.5), mk("a", 0.5), mk("c", 0.9)]).map((r) => r.id).join("") === "cab", "racers order furthest first, ties by id");
const field = [mk("a", 0.9), mk("b", 0.5, { me: true }), mk("c", 0.5), mk("d", 0.1)];
check(rules.racePlaceOf(field, "a") === 1 && rules.racePlaceOf(field, "b") === 2 && rules.racePlaceOf(field, "c") === 2 && rules.racePlaceOf(field, "d") === 4 && rules.racePlaceOf(field, "zz") === null, "places share on a tie (1, 2, 2, 4)");
check([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 112].map(rules.ordinal).join(" ") === "1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 101st 112th", "ordinals");
check(rules.raceStripLabel(field) === "You are 2nd of 4 in the race", `the label names place and field (${rules.raceStripLabel(field)})`);
check(rules.raceStripLabel([mk("a", 1, { me: true, finished: true }), mk("b", 0.4)]) === "You finished 1st of 2 in the race", "a finished racer's label says so");
check(!/#|rgb|red|blue|green/i.test(rules.raceStripLabel(field)), "the label carries no colour or name");
check(!rules.raceStripShows([]) && !rules.raceStripShows([mk("a", 0.2, { me: true })]) && rules.raceStripShows(field), "a strip shows from two racers");

// 2. The strip.
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);
check(html(createElement(RaceStrip, { racers: [] })) === "" && html(createElement(RaceStrip, { racers: [mk("a", 0.3, { me: true })] })) === "", "fewer than two racers draws nothing");
const reserved = html(createElement(RaceStrip, { racers: [], reserve: true }));
check(/data-race-empty/.test(reserved) && /aria-hidden="true"/.test(reserved) && !/role=/.test(reserved) && !/data-race-dot/.test(reserved), "a reserved empty strip is a hidden box with no dots and no role");
const drawn = html(createElement(RaceStrip, { racers: field }));
check((drawn.match(/data-race-dot/g) ?? []).length === 4 && (drawn.match(/data-me/g) ?? []).length === 1, "one dot a racer, one of them yours");
check((drawn.match(/role="img"/g) ?? []).length === 1 && /aria-label="You are 2nd of 4 in the race"/.test(drawn), "one accessible label for the whole strip");
check(/data-race-flag/.test(drawn), "the finish flag is drawn");
check(/--racer-at:0\.9/.test(drawn) && /--racer-colour:#112233/.test(drawn), "each dot carries its progress and colour");
const zOf = (id: number) => Number(/z-index:(\d+)/.exec(drawn.split("data-race-dot")[id]!)?.[1]);
const meZ = Math.max(...[1, 2, 3, 4].map(zOf));
check(drawn.split("data-race-dot").findIndex((chunk) => /data-me/.test(chunk)) > 0 && [1, 2, 3, 4].filter((i) => /data-me/.test(drawn.split("data-race-dot")[i]!)).every((i) => zOf(i) === meZ) && new Set([1, 2, 3, 4].map(zOf)).size === 4, "your dot is on top and no two dots share a layer");
const fin = html(createElement(RaceStrip, { racers: [mk("a", 1, { finished: true }), mk("b", 0.4, { me: true })] }));
check(/data-finished/.test(fin), "a finished racer is marked");

// 3. Players see nothing yet.
// Changed with Joe's approval, 30 Nov 2026 (the header build).
const slot = (arcade: boolean, inRoom: boolean, value?: { racers: unknown[]; reserve: boolean }) =>
  html(value ? createElement(RaceStripContext.Provider, { value: value as never }, createElement(RaceStripSlot, { arcade, room: inRoom })) : createElement(RaceStripSlot, { arcade, room: inRoom }));
check(slot(true, true) === "" && slot(false, true) === "" && slot(true, false) === "", "by default the slot draws nothing for any round");
check(slot(false, true, { racers: field, reserve: true }) === "" && slot(true, false, { racers: field, reserve: true }) === "", "a puzzle, Practice or the Daily draws nothing even when fed");
check(/data-race-strip/.test(slot(true, true, { racers: field, reserve: false })), "fed racers, an arcade room's slot draws the strip");
check(/data-race-empty/.test(slot(true, true, { racers: [], reserve: true })), "reserved with nobody, an arcade room's slot keeps its footprint");
{
  // The final round (the header build): only your own dot, and one racer is enough to draw it.
  const finalSlot = (racers: unknown[]) => html(createElement(RaceStripContext.Provider, { value: { racers, reserve: false } as never }, createElement(RaceStripSlot, { arcade: true, room: true, final: true })));
  const own = finalSlot(field);
  check((own.match(/data-race-dot/g) ?? []).length === 1 && /data-me/.test(own), "in the final round the strip shows your own dot only, whoever else is fed");
  check(!/in the race/.test(own) && /Your position on the track/.test(own), "the final round's label names no places");
  check(finalSlot([mk("a", 0.3, { me: true })]).includes("data-race-dot"), "one racer is enough for the final round's strip");
  check(finalSlot([mk("a", 0.3), mk("b", 0.5)]) === "", "no dot of yours, nothing to draw");
  check(html(createElement(RaceStripSlot, { arcade: false, room: true, final: true })) === "", "a puzzle has no strip even in its final round");
}
{
  // The feed store (raceStripFeed.ts): stage 3's way in. Server rendering reads nothing from it (so hydration agrees); the slot reads it
  // on the phone and it wins over a provider.
  const { setRaceStripFeed, raceStripFeed, subscribeRaceStripFeed } = await import("../src/lib/gameFrame/raceStripFeed");
  let heard = 0;
  const off = subscribeRaceStripFeed(() => heard++);
  const f = { racers: field };
  setRaceStripFeed(f);
  setRaceStripFeed(f);
  check(raceStripFeed() === f && heard === 1, "the store holds what is set and tells listeners once for a change, never a repeat");
  setRaceStripFeed(null);
  check(raceStripFeed() === null && heard === 2, "cleared, it holds nothing");
  off();
  const slotSrc = read("src/components/frame/RaceStrip.tsx");
  check(/useRaceStripFeed\(\)/.test(slotSrc) && /fed \? \{ racers: fed\.racers/.test(slotSrc), "the slot reads the store first, then a provider");
  check(slot(true, true) === "", "server-rendered, the slot draws nothing from the store");
}
function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
  return out;
}
const providers = walk(join(ROOT, "src")).filter((p) => /RaceStripContext\.Provider/.test(readFileSync(p, "utf8")));
check(providers.length === 0, `nothing in the app provides racers yet (stage 3 does): ${providers.join(", ")}`);
const feeders = walk(join(ROOT, "src/components/frame")).filter((p) => /raceGhosts|useRaceGhosts/.test(readFileSync(p, "utf8")));
check(feeders.length === 0, "the strip's own files do not read the room's ghosts (that is stage 3)");

// 4. The look and the mount.
const css = read("src/components/frame/race-strip.css");
const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
check(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(code), "the strip's CSS writes no colour of its own");
check(/translateX\(calc\(var\(--racer-at\) \* 100cqw\)\)/.test(code) && /transition: transform 150ms linear/.test(code) && !/@keyframes/.test(code), "dots move by transform only, with no keyframes");
check(/prefers-reduced-motion: reduce\)\s*\{\s*\.race-strip-dot\s*\{\s*transition: none/.test(code), "reduced motion makes the dots jump");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/height: 22px/.test(code), "the strip is 22 px tall in the Cabinet panel (its own row)");
const lineCss = read("src/components/frame/header-line.css").replace(/\/\*[\s\S]*?\*\//g, "");
// Changed for Joe's review of #760 (18 Dec 2026, Hybrid A): the race row under the name is 22 px (the signed mockup).
check(/\.game-frame-line \.race-strip \{[^}]*height: 22px/.test(lineCss), "in the header's round line the strip is 22 px tall and takes no row of its own");
check(!/<button|onClick|tabIndex/.test(read("src/components/frame/RaceStrip.tsx")), "the strip is not interactive");
const shell = read("src/components/duel/PhoneShell.tsx");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check((shell.match(/<RaceStripSlot\b/g) ?? []).length === 1 && /<HeaderLine\b/.test(shell), "GameLayout draws the strip in the header's round line (HeaderLine) and once more in the Cabinet panel, never as its own row");
check(!/<RaceStripSlot type=/.test(shell), "no strip row after the header any more");
const dev = read("src/routes/dev-design.tsx");
check(/<RaceStripShowcase \/>/.test(dev), "/dev-design shows the strip");
const show = read("src/design/RaceStripShowcase.tsx");
check(/data-race-case="five"/.test(show) && /data-race-case="sixteen"/.test(show) && /data-race-case="alone"/.test(show), "the showcase has the five, sixteen and alone cases");

if (failures.length) {
  console.error(`FAIL race-strip-check: ${failures.length} failed, ${passes} passed`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS race-strip-check: ${passes} of ${passes} assertions`);
