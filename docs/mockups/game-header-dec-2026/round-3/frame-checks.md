# Header, score and playable area

[Implementation plan](PLAN.md) · [Check index](CHECKS.md)

Read the live 52 px override separately from the generic 60 px rule. Several checks inspect literal source or selectors even when rendered geometry is unchanged.

## scripts/header-line-check.tsx · 546142874

**Conflict.** Pin the category line, motif size and order, label treatment and long-name fallback. Keep full text.

[L30–51](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-line-check.tsx#L30-L51)

````tsx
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
````

**Conflict.** Protect the 52 px row while checking the old width formula, strip, timer and score metrics.

[L53–58](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-line-check.tsx#L53-L58)

````tsx
// 2. The sizes.
check(/height:\s*52px/.test(rule(css, '.game-frame-header[data-header-layout="label"][data-header-style="mockup"]')), "the live header is 52 px");
check(/--hl-free:\s*max\(120px,\s*calc\(100cqw - 139px\)\)/.test(css), "the strip's width is 100cqw - 139px (204 px at 375, 219 px at 390)");
check(/width:\s*var\(--hl-free\)/.test(rule(css, ".game-frame-line")) && /height:\s*18px/.test(rule(css, ".game-frame-line")), "the round line is one width and 18 px tall");
check(/width:\s*28px/.test(css) && /width:\s*44px;\s*height:\s*8px/.test(css), "the ring is 28 px and the chip 44 x 8 px in the header");
check(/line-height:\s*24px/.test(css), "the number's line is 24 px");
````

Review exact component signatures, ping placement, room-only tag and separation from the intro.

[L60–77](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-line-check.tsx#L60-L77)

````tsx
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
````

Preserve puzzle exclusion and single-player visibility in a private final.

[L79–86](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-line-check.tsx#L79-L86)

````tsx
// 4. The rules.
{
  const { RaceStripSlot, RaceStripContext } = await import("../src/components/frame/RaceStrip");
  const mine = { id: "me", colour: "#112233", progress: 0.4, me: true };
  const slot = (arcade: boolean, final: boolean, racers: unknown[]) => renderToStaticMarkup(createElement(RaceStripContext.Provider, { value: { racers, reserve: false } as never }, createElement(RaceStripSlot, { arcade, room: true, final })));
  check(slot(false, true, [mine]) === "", "a puzzle has no strip in its final round");
  check(/data-race-dot/.test(slot(true, true, [mine])), "one racer, yours, is a strip in the final round");
}
````

## scripts/game-motifs-check.tsx · 546142874

Keep coverage for the active catalogue and reject unrelated keys.

[L53–69](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-motifs-check.tsx#L53-L69)

````tsx
// 2. One motif for every active game, none for a retired or unknown one.
const keys = Object.keys(MOTIF_PARTS);
const active = [...ACTIVE_PUZZLE_TYPES];
for (const type of active) {
  check(hasMotif(type), `${type}: an active game has no motif`);
  const family = motifFamily(type);
  check(family !== null && MOTIF_FAMILIES.includes(family), `${type}: no motif family (${family})`);
}
for (const key of keys) {
  check((PUZZLE_TYPES as string[]).includes(key), `${key}: a motif for an id the catalogue lacks`);
  check(!(PUZZLE_TYPES as string[]).includes(key) || !isRetired(key as never), `${key}: a motif for a retired game`);
}
check(keys.length === active.length, `${keys.length} motifs for ${active.length} active games`);
check(!keys.includes("stroop"), "Mixed Signals (retired) has no motif");
const perFamily = new Map<string, number>();
for (const type of active) perFamily.set(motifFamily(type)!, (perFamily.get(motifFamily(type)!) ?? 0) + 1);
for (const family of MOTIF_FAMILIES) check((perFamily.get(family) ?? 0) > 0, `the ${family} family has a game`);
````

Keep the small-size silhouette distinct, even though the header motif is enlarged.

[L121–146](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-motifs-check.tsx#L121-L146)

````tsx
// At 16 px too (Joe, 4 Dec 2026: none may look like another at 16 px; Double Take and Matchmaker overlapped 88 % there):
// each motif's anti-aliased 16 px coverage shares under 75 % with every other's.
function soft16(key: string): Float32Array {
  const cv = createCanvas(16, 16);
  const c = cv.getContext("2d");
  c.scale(16 / 24, 16 / 24);
  c.fillStyle = "#fff";
  for (const [d, evenOdd] of MOTIF_PARTS[key as keyof typeof MOTIF_PARTS]) c.fill(new NapiPath2D(d), evenOdd ? "evenodd" : "nonzero");
  const data = c.getImageData(0, 0, 16, 16).data;
  const out = new Float32Array(256);
  for (let i = 0; i < 256; i++) out[i] = data[i * 4 + 3]! / 255;
  return out;
}
const soft = new Map(keys.map((key) => [key, soft16(key)] as const));
for (let i = 0; i < keys.length; i++)
  for (let j = i + 1; j < keys.length; j++) {
    const a = soft.get(keys[i]!)!;
    const b = soft.get(keys[j]!)!;
    let low = 0;
    let high = 0;
    for (let k = 0; k < 256; k++) {
      low += Math.min(a[k]!, b[k]!);
      high += Math.max(a[k]!, b[k]!);
    }
    check(low / high < 0.75, `${keys[i]} and ${keys[j]}: alike at 16 px (${Math.round((100 * low) / high)} % shared)`);
  }
````

Preserve family-token contrast on game screens and in both page themes.

[L148–179](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-motifs-check.tsx#L148-L179)

````tsx
// 4. The colours (tokens.css).
const tokens = readFileSync("src/design/tokens.css", "utf8");
function lum(hex: string): number {
  const v = hex.replace("#", "");
  const ch = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => p - q);
  return (y! + 0.05) / (x! + 0.05);
};
const rootBlock = tokens.slice(0, tokens.indexOf(':root[data-theme="light"] {'));
const lightBlock = /:root\[data-theme="light"\] \{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? "";
// Changed with Joe's approval, 6 Dec 2026 (batch: #617's feel callouts take the game screens' light tokens too).
const gameBlock = /:root\[data-theme="light"\] :is\(\.game-screen, \[data-skin-off\], \.pcard(?:, \.feel-callout-host)?\) \{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? "";
const valueOf = (block: string, name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1]?.trim() ?? null;
const darkBg = valueOf(rootBlock, "--jz-bg") ?? "#04060C";
for (const family of MOTIF_FAMILIES) {
  const source = ["retro", "action", "sports", "cards", "strategy"].includes(family) ? `--group-${family}` : `--category-${family}`;
  check(valueOf(rootBlock, `--jz-motif-${family}`) === `var(${source})`, `--jz-motif-${family} is ${source} on dark`);
  check(valueOf(gameBlock, `--jz-motif-${family}`) === `var(${source})`, `--jz-motif-${family} is ${source} again on light-theme game screens`);
  let bright = valueOf(rootBlock, source);
  if (bright?.startsWith("var(")) bright = valueOf(rootBlock, bright.slice(4, -1));
  check(Boolean(bright) && contrast(bright!, darkBg) >= 3, `${family}: the bright colour ${bright} is at least 3 : 1 on ${darkBg}`);
  const ink = valueOf(lightBlock, `--jz-motif-${family}`);
  check(Boolean(ink && /^#[0-9A-F]{6}$/i.test(ink)), `--jz-motif-${family} has a light-page ink`);
  if (ink) {
    check(contrast(ink, "#F3F4F8") >= 3, `${family}: the light ink ${ink} is ${contrast(ink, "#F3F4F8").toFixed(2)} : 1 on #F3F4F8 (3 : 1 at least)`);
    check(contrast(ink, "#FFFFFF") >= 3, `${family}: the light ink ${ink} is ${contrast(ink, "#FFFFFF").toFixed(2)} : 1 on white (3 : 1 at least)`);
  }
}
check(valueOf(lightBlock, "--jz-bg") === "#F3F4F8", "the light page is #F3F4F8 (the contrast this check holds is measured on it)");
````

Preserve family colour, requested dimensions, fallback and stable SVG markup.

[L181–195](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-motifs-check.tsx#L181-L195)

````tsx
// 5. The component.
for (const type of ["sudoku", "breaker", "pool"]) {
  const html = renderToStaticMarkup(<GameMotif type={type} size={16} />);
  check(/aria-hidden="true"/.test(html), `GameMotif ${type}: decorative`);
  check(html.includes(`data-game-motif="${type}"`), `GameMotif ${type}: marked`);
  check(html.includes(`var(--jz-motif-${motifFamily(type)})`), `GameMotif ${type}: its family colour`);
  check(/width:16px;height:16px/.test(html), `GameMotif ${type}: the size asked for`);
  check(!/stroke/.test(html), `GameMotif ${type}: fills only`);
}
check(renderToStaticMarkup(<GameMotif type="sudoku" tone="inherit" />).includes("color") === false, "tone inherit takes the text colour");
check(renderToStaticMarkup(<GameMotif type="stroop" />) === "", "a game without a motif draws nothing");
check(renderToStaticMarkup(<GameMotif type={undefined} />) === "", "no game draws nothing");
const a = GameMotif({ type: "tilt" }) as { props: { dangerouslySetInnerHTML: object } };
const b = GameMotif({ type: "tilt" }) as { props: { dangerouslySetInnerHTML: object } };
check(a.props.dangerouslySetInnerHTML === b.props.dangerouslySetInnerHTML, "one {__html} object per motif (no rewrite on each render)");
````

**Conflict.** FrameLabel must contain the motif and the placement loop caps literal sizes at 20 px. Moving it or setting 28 px needs review.

[L197–215](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/game-motifs-check.tsx#L197-L215)

````tsx
// 6. The nine placements (the share card keeps each game's tile picture).
const PLACEMENTS: [string, string, RegExp][] = [
  ["score bug", "src/components/frame/FrameLabel.tsx", /<GameMotif[^>]*data-frame-motif/],
  ["round title", "src/components/duel/RoundTitle.tsx", /<GameMotif[^>]*data-round-title-motif/],
  ["intro", "src/components/duel/RoundIntro.tsx", /<GameMotif[^>]*data-intro-motif/],
  ["reveal header", "src/components/duel/AnswerReveal.tsx", /<GameMotif[^>]*data-reveal-motif/],
  ["standings", "src/components/duel/Standings.tsx", /<GameMotif[^>]*data-standings-motif/],
  ["round results (table)", "src/components/duel/RoundResultsTable.tsx", /<GameMotif[^>]*data-round-motif/],
  ["round results (two players)", "src/components/duel/RoundResult.tsx", /<GameMotif[^>]*data-round-motif/],
  ["game page", "src/components/games/GamePage.tsx", /<GameMotif[^>]*data-game-page-motif/],
  ["the Daily strip", "src/components/async/AsyncResults.tsx", /<GameMotif[^>]*data-daily-motif/],
  ["Home's featured game", "src/components/home/PlayerBanner.tsx", /<GameMotif[^>]*data-hp-motif/],
];
for (const [name, file, pattern] of PLACEMENTS) check(pattern.test(readFileSync(file, "utf8")), `${name} draws the motif (${file})`);
check(/gameType=\{puzzle\?\.type\}/.test(readFileSync("src/routes/duel.$code.tsx", "utf8")), "the room passes the round's game to the results table");
// Each placement sits inside its line: none grows a box (sizes 12–20 here, the line heights they sit in are larger).
for (const [, file] of PLACEMENTS) {
  for (const m of readFileSync(file, "utf8").matchAll(/<GameMotif[^>]*size=\{(\d+)\}/g)) check(Number(m[1]) <= 20, `${file}: a ${m[1]} px motif stays within its line`);
}
````

## scripts/score-bug-check.tsx · 546142874

Preserve score eligibility and the live-score publishers across the catalogue.

[L28–94](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L28-L94)

````tsx
import { ScoreBug, ScoreFrameContext, ScorePlaceContext } from "../src/components/frame/ScoreBug";
import { FrameScore } from "../src/components/duel/GameFrame";
import { PUZZLE_REGISTRY } from "../src/lib/duel/registry";
// Changed with Joe's approval, 30 Nov 2026 (the header build).
import { HUD_SHOWS_SCORE, LIVE_SCORE_GAMES, contextLine, overchargeLine, scoreFace, scoreModeOf, scoreShare, showsLiveScore } from "../src/lib/gameFrame/scoreBug";
import { SCORE_CEILING } from "../src/lib/duel/roundMax";
import type { PuzzleType } from "../src/lib/duel/types";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const walk = (dir: string, match: RegExp, out: string[] = []): string[] => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, match, out);
    else if (match.test(name)) out.push(p);
  }
  return out;
};
const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>) => a.size === b.size && [...a].every((x) => b.has(x));

// 1. The HUD list, proved against the renderers.
check(sameSet(HUD_SHOWS_SCORE, new Set(["matchup", "flip", "fivehands", "pinball"])), "the HUD-shows-score games are Gemstone, Roofbound, Five Hands and Pinball");
const matchup = read("src/lib/arcade/matchup.renderer.ts");
check(/drawHudPill\(ctx, 8, SIX_HUD_Y, "Score", String\(matchupStdScore\(state\)\)\)/.test(matchup), "Gemstone's HUD draws its Score pill");
check(/left:\s*\[\{\s*label:\s*"SCORE",\s*value:\s*String\(flipGame\.score\(state\)\)/.test(read("src/lib/arcade/flipArt.renderer.ts")), "Roofbound's HUD draws SCORE");
check(/drawChip\(ctx, 10, 9, "POINTS"/.test(read("src/lib/arcade/cards/fiveHands.renderer.ts")), "Five Hands' HUD draws POINTS");
check(/retroHud\(ctx, PIN_WORLD_W, \{ text: state\.points\./.test(read("src/lib/arcade/pinball.renderer.ts")), "Pinball's HUD draws its points as the main count");
const allowedScoreHud = new Set([
  "matchup.renderer.ts",
  "flipArt.renderer.ts",
  "cards/fiveHands.renderer.ts",
  "cards/pokerSquares.renderer.ts", // retired to practice
  "cards/muggins.renderer.ts", // retired to practice
]);
const scoreLabel = /(drawHudPill|drawChip|drawHudPillRow|sportsChip)\s*\([^)\n]*["'`](SCORE|Score|POINTS|Points|PTS|Pts)["'`]|label:\s*["'`](SCORE|Score|POINTS|Points)["'`]/;
const found = walk(join(ROOT, "src/lib/arcade"), /\.renderer\.ts$/)
  .filter((p) => scoreLabel.test(readFileSync(p, "utf8")))
  .map((p) => relative(join(ROOT, "src/lib/arcade"), p));
check(found.every((f) => allowedScoreHud.has(f)) && [...allowedScoreHud].every((f) => found.includes(f)), `the renderers with a score-like HUD label are the known ones (found: ${found.join(", ")})`);

// 2. The games that publish a live score.
const stageFiles = walk(join(ROOT, "src/puzzles"), /\.tsx$/).filter((p) => /import[^;]*ArcadeCanvasStage|<ArcadeCanvasStage|useLiveScorePublisher\(/.test(readFileSync(p, "utf8")));
const stageTypes = new Set<string>();
for (const f of stageFiles) {
  const m = /\btype:\s*"([a-z0-9]+)"/.exec(readFileSync(f, "utf8"));
  if (m) stageTypes.add(m[1]!);
}
check(sameSet(LIVE_SCORE_GAMES, stageTypes), `the live-score games are the ArcadeCanvasStage and useLiveScorePublisher stages (extra: ${[...LIVE_SCORE_GAMES].filter((t) => !stageTypes.has(t)).join(",")}; missing: ${[...stageTypes].filter((t) => !LIVE_SCORE_GAMES.has(t as PuzzleType)).join(",")})`);
for (const type of LIVE_SCORE_GAMES) check(type in PUZZLE_REGISTRY, `${type} is a registered game`);
for (const type of HUD_SHOWS_SCORE) {
  check(type in PUZZLE_REGISTRY, `${type} is a registered game`);
  check(!showsLiveScore(type, true), `${type}: the bug never repeats the HUD's score`);
}
check(showsLiveScore("tilt", true) && showsLiveScore("homerun", true) && showsLiveScore("orbit", true), "a publishing arcade stage whose HUD has no score shows the live score");
check(showsLiveScore("breaker", true) && showsLiveScore("snake", true) && showsLiveScore("hover", true) && showsLiveScore("cross", true), "a stage that runs its own loop and publishes shows the live score");
check(!showsLiveScore("pinball", true) && !showsLiveScore("matchup", true), "Pinball and Gemstone publish, but their HUD already shows the score, so the bug shows the context");
// Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2).
check(!showsLiveScore("snip", true) && !showsLiveScore("bintoss", true), "an arcade-screen game whose stage publishes nothing shows the context, never a permanent 0");
check(showsLiveScore("whack", true) && showsLiveScore("tendrop", true) && showsLiveScore("clayshoot", true), "Bonk, Tenfall and Pull! publish and their HUDs don't show the score, so the bug shows the live score");
check(!showsLiveScore("equation", false) && !showsLiveScore("flood", false) && !showsLiveScore("tilt", false), "a puzzle (or a frame that is not arcade) never shows a live score");
check(!showsLiveScore(undefined, true), "no game, no live score");
````

Keep practice bests, room places, live values, empty states, score track and panel context distinct. Review removal of the header track.

[L96–151](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L96-L151)

````tsx
// 3. The face.
check(scoreModeOf("Practice") === "practice" && scoreModeOf("Daily") === "daily" && scoreModeOf("Round 2 of 6") === "room" && scoreModeOf(undefined) === "room", "the mode comes from the frame's context label");
const live = (type: PuzzleType, arcade: boolean) => scoreFace({ type, arcade, mode: "room" }).live;
// Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2).
check(live("tilt", true) && live("homerun", true) && live("breaker", true) && !live("flip", true) && !live("pinball", true) && !live("equation", false) && !live("tilt", false) && !live("snip", true), "the live face is a publishing arcade game whose HUD doesn't show the score");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
const ctx = (label: string, value: number | null, note?: string, arcade = false) => contextLine(scoreModeOf(label), value, note, arcade);
check(JSON.stringify(ctx("Practice", 132)) === JSON.stringify({ source: "best", text: "Best 132" }) && JSON.stringify(ctx("Practice", 132, undefined, true)) === JSON.stringify({ source: "best", text: "Best 132" }), "Practice's context is Best n");
check(ctx("Practice", null) === null, "Practice with no best yet has nothing to show");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(JSON.stringify(ctx("Round 2 of 6", 412, "2nd of 6")) === JSON.stringify({ source: "place", text: "2nd of 6" }), "a room puzzle's context is its place");
check(ctx("Round 2 of 6", 412, "2nd of 6", true) === null && ctx("Round 2 of 6", 412) === null, "a room's arcade round says nothing here (its strip carries the place), and a room with no place no longer falls back to its total");
check(ctx("Daily", 233, "4th of 20") === null && ctx("Daily", 233) === null && ctx("Daily", 233, undefined, true) === null, "the Daily has no context under the score");
check(overchargeLine(6000) === "Double points · 6s" && overchargeLine(5100) === "Double points · 6s" && overchargeLine(100) === "Double points · 1s" && overchargeLine(8000) === "Double points · 8s", "Overcharge's sub-line counts whole seconds down, the second it is in");
check(scoreShare(100, 200) === 0.5 && scoreShare(0, 200) === 0 && scoreShare(200, 200) === 1 && scoreShare(300, 200) === 1 && scoreShare(-5, 200) === 0 && scoreShare(Number.NaN, 200) === 0 && scoreShare(5, 0) === 0, "the line's fill is the score's share of the ceiling, held to 0 to 1");
check(SCORE_CEILING === 200, "the ceiling is 200");

const text = (html: string) => html.replace(/<[^>]*>/g, "|").replace(/\|+/g, "|");
const draw = (frame: { type: PuzzleType; arcade: boolean; label: string } | null, props: { label?: string; value: number | null; note?: string }, place: "header" | "panel" = "header") =>
  renderToStaticMarkup(
    <ScoreFrameContext.Provider value={frame ? { type: frame.type, arcade: frame.arcade, mode: scoreModeOf(frame.label) } : null}>
      <ScorePlaceContext.Provider value={place}>
        <FrameScore {...props} />
      </ScorePlaceContext.Provider>
    </ScoreFrameContext.Provider>,
  );
const tiltRoom = draw({ type: "tilt", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
check(/data-score-source="run"/.test(tiltRoom) && /\|Score\|0\|/.test(text(tiltRoom)) && /game-frame-score-line-fill/.test(tiltRoom) && /scaleX\(0\)/.test(tiltRoom) && !/412|2nd of 6/.test(tiltRoom), "markup: a live game shows its score (0 before the first reading) and the line at that share, not the total or the place");
const tiltPractice = draw({ type: "tilt", arcade: true, label: "Practice" }, { label: "Best", value: 132 });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/data-score-source="run"/.test(tiltPractice) && /data-score-best/.test(tiltPractice) && /left:66%/.test(tiltPractice) && /<span class="sr-only">Best 132<\/span>/.test(tiltPractice), "markup: a live game in Practice shows its score and your best as a tick at 66 % of the line (for screen readers \"Best 132\"), not as text");
check(!/data-score-best/.test(draw({ type: "tilt", arcade: true, label: "Practice" }, { label: "Best", value: null })) && !/data-score-best/.test(tiltRoom), "markup: no tick before a first best, and none in a room");
const flipRoom = draw({ type: "flip", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/data-score-empty/.test(flipRoom) && !/2nd of 6|game-frame-score-line|game-frame-score-value/.test(flipRoom), "markup: a game whose HUD shows the score shows nothing in a room (the strip carries the place), no number and no line");
const flipPractice = draw({ type: "flip", arcade: true, label: "Practice" }, { label: "Best", value: 132 });
check(/data-score-source="best"/.test(flipPractice) && /\|Best 132\|/.test(text(flipPractice)) && !/game-frame-score-line|game-frame-score-value/.test(flipPractice), "markup: a game whose HUD shows the score shows Best 132 in quiet text, no line");
const puzzleRoom = draw({ type: "equation", arcade: false, label: "Round 2 of 6" }, { value: 233, note: "1st of 2" });
check(/data-score-source="place"/.test(puzzleRoom) && /\|1st of 2\|/.test(text(puzzleRoom)) && !/game-frame-score-line/.test(puzzleRoom), "markup: a puzzle in a room shows the place in quiet text");
const puzzleDaily = draw({ type: "equation", arcade: false, label: "Daily" }, { value: 233, note: "4th of 20" });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/data-score-empty/.test(puzzleDaily) && !/4th of 20/.test(puzzleDaily) && /data-score-empty/.test(draw({ type: "equation", arcade: false, label: "Daily" }, { value: 233 })), "markup: a puzzle in the Daily shows nothing under the score");
const silent = draw({ type: "snip", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
// Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2): the game that publishes nothing is now Scrumper.
check(/data-score-empty/.test(silent) && !/game-frame-score-line|\|0\|/.test(silent), "markup: an arcade-screen game that publishes nothing shows nothing in a room, never a 0");
const nothing = draw({ type: "equation", arcade: false, label: "Practice" }, { label: "Best", value: null });
check(/data-score-empty/.test(nothing) && text(nothing).replace(/\|/g, "") === "" && /data-frame-score/.test(nothing), "markup: no best yet draws nothing at all (the block stays in the markup, empty)");
const legacy = draw(null, { value: 123, note: "x" });
check(/\|x\|/.test(text(legacy)) && /data-score-source="legacy"/.test(legacy), "markup: with no round context it draws the note it is handed");
for (const html of [tiltRoom, flipRoom, puzzleRoom, legacy]) {
  check(/data-frame-score/.test(html) && /class="game-frame-score"/.test(html), "markup: the hooks the checks and CSS read are kept");
}
check(/data-score-place="panel"/.test(draw({ type: "tilt", arcade: true, label: "Practice" }, { value: 1 }, "panel")) && /data-score-place="header"/.test(tiltRoom), "markup: the place says header or panel");
check(!/<svg|bolt/i.test(tiltRoom + flipRoom + puzzleRoom), "no bolt or icon in the block");
check(renderToStaticMarkup(<ScoreBug value={5} />).includes("Score 5"), "markup: ScoreBug draws with no provider at all");
````

Preserve the shared context and avoid a second panel score.

[L153–160](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L153-L160)

````tsx
// 4. The wiring.
const shell = read("src/components/duel/PhoneShell.tsx");
check(/<ScoreFrameContext\.Provider value=\{scoreFrame\}>/.test(shell) && /scoreModeOf\(label\)/.test(shell), "GameLayout provides the round's game and mode");
const panel = read("src/components/duel/ArenaGamePanel.tsx");
check(/<ScorePlaceContext\.Provider value="panel">\{score\}/.test(panel), "the arena's panel draws the bug in its panel size");
check(!/LiveRunScore/.test(panel) && !/cab-run-score/.test(read("src/polish-layout/game-fx.css")), "the old Cabinet run score is gone");
check(/export function FrameScore\(/.test(read("src/components/duel/GameFrame.tsx")) && /<ScoreBug \{\.\.\.props\} \/>/.test(read("src/components/duel/GameFrame.tsx")), "FrameScore stays the export every route imports and is the bug");
for (const route of ["src/routes/duel.$code.tsx", "src/routes/practice.tsx", "src/components/async/AsyncRun.tsx"]) check(/FrameScore/.test(read(route)), `${route} still uses FrameScore, unchanged`);
````

**Review.** Protect read-only scores. The track, best tick, Overcharge glow and sub-line wiring constrain the new header even if the panel stays unchanged.

[L162–179](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L162-L179)

````tsx
// 5. Read only, and the stale timer text.
const bug = read("src/components/frame/ScoreBug.tsx");
check(/readLiveScore/.test(bug) && !/publishLiveScore/.test(bug), "the bug only reads the live score");
const cssRaw = read("src/components/frame/score-bug.css");
const cssRules = cssRaw.replace(/\/\*[\s\S]*?\*\//g, "");
const headerRules = cssRules.slice(0, cssRules.indexOf("/* The arena's panel"));
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(!/background\s*:|border\s*:|box-shadow|padding/.test(cssRules.replace(/\.game-frame-score\[data-overcharge\] \.game-frame-score-line-fill\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score\[data-overcharge\] \.game-frame-score-line\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-track\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-line\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-tick\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-line-fill\s*\{[\s\S]*?\}/, "")), "no plate: the score has no background, border, shadow or padding of its own (the 2 px line's track and fill aside)");
check(/\.game-frame-score-track\s*\{[^}]*width:\s*58px/.test(cssRules) && /\.game-frame-score-line\s*\{[^}]*height:\s*2px;[^}]*background:\s*var\(--jz-line\)/.test(cssRules), "the line is 2 px tall and 58 px wide on the --jz-line track");
check(/\.game-frame-score-tick\s*\{[^}]*background:\s*var\(--jz-cyan\)/.test(cssRules), "the best tick is --jz-cyan, the app's accent for your best");
check(/\.game-frame-score\[data-overcharge\] \.game-frame-score-line\s*\{[^}]*box-shadow/.test(cssRules) && /\.game-frame-score-sub\s*\{[^}]*color:\s*var\(--jz-gold-ink\)/.test(cssRules), "Overcharge: the line glows and the sub-line is gold");
{
  const src = readFileSync(join(ROOT, "src/components/frame/ScoreBug.tsx"), "utf8");
  check(/useOvercharge\(\)/.test(src) && /overchargeLine\(overcharge\.msLeft\)/.test(src) && /data-overcharge=\{ocAttr\}/.test(src) && /className="game-frame-score-sub"/.test(src), "the bug reads lane C's useOvercharge (read only) for the sub-line and the glow");
  check(!/overcharge[^;\n]*2×|pill/i.test(src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "nothing beside the number and no pill for Overcharge");
}
check(/\.game-frame-score-line-fill\s*\{[^}]*background:\s*var\(--jz-gold-ink\)/.test(cssRules) && /\.game-frame-score\[data-score-bug\] \.game-frame-score-value\s*\{[^}]*color:\s*var\(--jz-gold-ink\)/.test(cssRules), "the number and the line fill are --jz-gold-ink");
check(/\.game-frame-score-context\s*\{[^}]*color:\s*var\(--jz-text-2\)/.test(cssRules) && !/gold/.test(/\.game-frame-score-context\s*\{[^}]*\}/.exec(cssRules)?.[0] ?? "gold"), "the context is quiet text, no gold");
````

Review category line and typography. Retain reduced-motion score ticks, tokens and the ban on stale showcase copy.

[L180–194](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/score-bug-check.tsx#L180-L194)

````tsx
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(!/game-frame-titles::before/.test(cssRules) && !/height:\s*26px/.test(cssRules), "the tall left-edge category stripe is gone from the score bug's css");
{
  const hl = read("src/components/frame/header-line.css");
  const rule = hl.match(/\.game-frame-cat-line\s*\{([^}]*)\}/)?.[1] ?? "";
  check(/width:\s*2px/.test(rule) && /height:\s*14px/.test(rule) && /background:\s*var\(--category-accent\)/.test(rule) && /margin-right:\s*-2px/.test(rule), "the category colour is a 2 x 14 px line in --category-accent, 4 px before the motif (6 px flex gap less 2)");
  check(!/game-frame-left(\[[^\]]*\])?::before/.test(hl), "no tall stripe at the header's left edge");
}
check(/jz-score-m/.test(bug) && /var\(--jz-size-title\)/.test(cssRules) && /var\(--jz-width-score\)/.test(cssRules), "the number is on the Title score role");
check(/@keyframes frame-score-tick\s*\{\s*from\s*\{\s*transform:[^}]*\}\s*to\s*\{\s*transform:\s*scale\(1\);/.test(cssRules) && !/(width|height|margin|padding|top|left)\s*:/.test(/@keyframes frame-score-tick[\s\S]*?\n\}\n/.exec(cssRules)?.[0] ?? ""), "the tick is a transform that settles to scale 1 and moves no layout");
check(/prefers-reduced-motion: reduce\)\s*\{\s*\.game-frame-score-value\[data-score-tick\]\s*\{\s*animation:\s*none/.test(cssRules) && /\[data-calm\]\s*\{\s*transition:\s*none/.test(cssRules), "reduced motion: no tick, and the line steps");
check(/data-score-tick=\{ticks > 0 && !reduced \? ""/.test(bug), "the tick runs on a change, not on the first paint, and not under reduced motion");
const css = read("src/components/frame/score-bug.css");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "score-bug.css holds no raw colour");
check(!/gold (bar|ring)|the seconds on a navy chip/.test(read("src/design/HeaderStylesShowcase.tsx") + read("src/config/gameFrameConfig.ts")), "the showcase and config no longer describe the timer as gold or with seconds");
````

## scripts/live-standings-check.tsx · 546142874

Preserve live and stored values and both room score paths.

[L152–183](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/live-standings-check.tsx#L152-L183)

````tsx
  const { ScoreBug, ScoreFrameContext } = await import("../src/components/frame/ScoreBug");
  const { publishLiveScore } = await import("../src/lib/rated/liveScore");
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  const bugValue = async (stored: number | null) => {
    await act(async () => {
      root.render(React.createElement(ScoreFrameContext.Provider, { value: { type: "breaker", arcade: true, mode: "room" } }, React.createElement(ScoreBug, { value: 104, stored })));
    });
    await act(async () => {
      publishLiveScore(0);
      await new Promise((r) => setTimeout(r, 600));
    });
    return host.querySelector(".game-frame-score-value")?.textContent ?? "none";
  };
  check((await bugValue(null)) === "0", "before finishing the header shows the stage's live reading");
  const after = await bugValue(118);
  check(after === "118", `after finishing the header shows the stored score (${after})`);
  root.unmount();
}

/* ------------------------------------------------------------ 4. the wiring */
{
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/const finishedWatching = roundFinishedWatching\(duel\?\.status, phase, !!myResult, me\?\.status\);/.test(route) && /const chatHeld = roundChatHeld\(duel\?\.status, phase, !!myResult\);/.test(route), "the room screen works out watching and the chat hold from its own state");
  check(/\{myResult && !boardHeld && \(finishedWatching \? \(/.test(route) && /<LiveStandings\s/.test(route), "the standings only once this player's answer is stored, after the arcade end card");
  check(/<div className="absolute inset-0 z-10">\s*<LiveStandings/.test(route) && /<SteadyOrPlain[\s\S]*locked=\{!!myResult\}/.test(route), "drawn over the locked board, which keeps its place and size");
  check(/showRoundChatDot\(chat\.unread, chatAvailable\) && !chatHeld \?/.test(route), "no chat dot for a player still playing");
  check(/const chatAvailable = \(chatActive && !countdownBegun\) \|\| finishedWatching;/.test(route), "chat opens for a finished player");
  check((route.match(/stored=\{myResult \? myResult\.score : null\}/g) ?? []).length === 2, "both room score blocks hand the header the stored score once it is in");
  check(/heldNote=\{heldChatLine\(stillPlayingNames\(players, round, mySlot\)\)\}/.test(route) && /chatHeldNote=\{finishedWatching/.test(route), "the phone's composer and the computer's panel both say who sees it later");
  const chatFns = readFileSync("src/lib/duel/chat.functions.ts", "utf8");
````

## scripts/rated-screens-check.tsx · 546142874

Keep the rated score box, opponent visibility cutoff and own score independent of the countdown.

[L486–496](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/rated-screens-check.tsx#L486-L496)

````tsx
    React.createElement(RatedFrameScore, { me: { look: LOOK }, them: { name: "Sam", look: SAM.look }, myScore: 148, theirScore: 131, leftMs: left, limitMs: 60_000 }),
  );
  const box = $("[data-frame-score]");
  check(box?.getAttribute("data-rated-score") === want, `header at ${left / 1000} s of 60: Sam's score ${want}`);
  check(box?.classList.contains("game-frame-score") ?? false, "the header score sits in the existing score box (no layout change)");
  check(want === "hidden" ? text("[data-hidden-score]") === "?" && !/131/.test(box?.textContent ?? "") : /131/.test(box?.textContent ?? ""), `at ${left / 1000} s: Sam's figure ${want === "hidden" ? "hidden" : "shown"}`);
  check(/148/.test(text("[data-score-row='me']")), `at ${left / 1000} s: yours stays`);
  root.unmount();
}

/* ------------------------------------------------------------------ the result, placement, the reveal */
````

[L788–800](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/rated-screens-check.tsx#L788-L800)

````tsx
  root = await render(React.createElement(RatedRoomScore, { matchId: "m1", round: 2, storedScore: 151, leftMs: 30_000, limitMs: 60_000, active: false }));
  await settle(80);
  check($("[data-frame-score]")?.getAttribute("data-rated-score") === "hidden" && /151/.test(text("[data-score-row='me']")), "the room header: the server's hidden flag, your stored score");
  root.unmount();
  standIn.opponentScore = async () => ({ round: 2, score: 140, hidden: false, finished: false });
  root = await render(React.createElement(RatedRoomScore, { matchId: "m1", round: 2, storedScore: null, leftMs: 30_000, limitMs: 60_000, active: false }));
  await settle(80);
  check(/140/.test(text("[data-score-row='them']")) && /Sam/.test(text("[data-score-row='them']")), "the room header: the opponent's live score and name");
  root.unmount();

  const room = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(room.includes("const ratedMatchId = useRatedRoom(roomCode, duel?.id ?? null);") && /ratedMatchId && !isMulti \? \(\s*\/\/[^\n]*\n\s*<RatedRoomScore/.test(room), "the room route: the rated header only for a rated match");
  check(/if \(duel\.status === "finished" && ratedMatchId\) \{\s*return <RatedRoomHandOff/.test(room), "the room route: a finished rated room hands over to the result");
````

## scripts/room-practice-parity-check.tsx · 546142874

Preserve shared layout in every mode, one header, timer and score hooks, sound controls, goal and stage geometry.

[L27–37](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/room-practice-parity-check.tsx#L27-L37)

````tsx
const FINISHED_CHAT = /\{finishedWatching \? \(\s*<RoomChat[\s\S]*?\/>\s*\) : null\}/g;
assert.ok((room.match(FINISHED_CHAT)?.length ?? 0) <= 1, "room: at most one RoomChat, guarded by finishedWatching");
assert.equal(roundFinishedWatching("in_progress", "puzzle", false, "active"), false, "no finished chat while still playing");
for (const source of [room.replace(FINISHED_CHAT, ""), practice]) {
  assert.match(source, /<GameLayout/);
  assert.doesNotMatch(source, /<RoomChat|pb-|bottom-|100vh/);
}
const window = new Window();
const active = Object.entries(PUZZLE_REGISTRY).filter(([, d]) => !d.retired);
let comparisons = 0;
let controls = 0;
````

[L111–183](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/room-practice-parity-check.tsx#L111-L183)

````tsx
    for (const mode of ["practice", "room", "multi"] as const) {
      // The game frame (Polish 2, 24 Oct 2026): every mode has the same 60px header; only its score block
      // and context line differ (practice: Best; rooms: the total with the place or the opponent's total).
      const arcade = isArcadeScreenType(type);
      const score = mode === "practice" ? <FrameScore label="Best" value={null} />
        : mode === "multi" ? <FrameScore value={149} note="10th of 10" />
        : <FrameScore value={123} note={<span className="text-opponent">Another long player name 149</span>} />;
      const root = window.document.createElement("div");
      root.innerHTML = renderToStaticMarkup(
        <PhoneShell constrained gameScreen play gameType={type}>
          <GameLayout label={mode === "practice" ? "Practice" : "Round 6 of 6"} title={definition.name}
            help={<PuzzleHelpButton onClick={() => {}} />}
            score={score}
            progress={mode === "practice" ? undefined : <RoundPips currentRound={6} outcomes={[]} />}
            timer={puzzleShowsTimer(puzzle) ? <TimerBar msRemaining={30_000} totalMs={60_000} active={false} /> : undefined}
            beforeGame={type === "balance" ? <div className="h-3 w-full shrink-0" /> : undefined}>
            <div data-stage-fixture dangerouslySetInnerHTML={{ __html: stage }} />
          </GameLayout>
        </PhoneShell>,
      );
      const region = root.querySelector("[data-game-region]");
      assert.ok(region);
      // Every game subtree and every ancestor class is mode-independent.
      const ancestors: string[] = [];
      let node = region;
      while (node && node !== root) {
        ancestors.push(node.getAttribute("class") ?? "");
        node = node.parentElement;
      }
      const signature = JSON.stringify([ancestors, region.innerHTML]);
      if (mode === "practice") {
        baseline = signature;
        controls += region.querySelectorAll("button, [role='button']").length;
      } else {
        assert.equal(signature, baseline, `${key} ${width}×${height} ${mode}: stage ancestry differs`);
        comparisons++;
      }
      const heading = root.querySelector("[data-round-heading]");
      const top = root.querySelector(".pad-game-safe")?.firstElementChild;
      // One 60px frame header for every game (Polish 2): no separate top bar, the timer in its centre
      // column, sound in the header; the old arcade row (h-11) and puzzle heading (h-7 under an h-9 bar) are gone.
      assert.match(heading?.getAttribute("class") ?? "", /^game-frame-header$/, `${key}: the frame header`);
      assert.ok(heading?.querySelector("[data-sound-controls]"), `${key}: sound controls in the header`);
      assert.ok(top?.hasAttribute("data-round-layout"), `${key}: no separate top bar`);
      assert.ok(!root.querySelector("[data-round-label]"), `${key} ${mode}: no RoundLabel (the context line says the round)`);
      if (puzzleShowsTimer(puzzle)) assert.ok(heading?.querySelector("[data-frame-timer] [role='timer']"), `${key}: the timer in the header's centre`);
      assert.ok(heading?.querySelector("[data-header-right] [data-frame-score]"), `${key} ${mode}: the score block on the right`);
      if (arcade) {
        assert.ok(heading?.hasAttribute("data-arcade-header"), `${key}: arcade header`);
        assert.ok(root.querySelector("[data-arcade-play]"), `${key}: arcade play screen`);
        assert.ok(!root.querySelector("[data-goal-line]"), `${key}: no goal line on an arcade play screen`);
        arcadeHeaders++;
      } else {
        assert.ok(!heading?.hasAttribute("data-arcade-header"), `${key}: not the arcade header`);
        assert.ok(!root.querySelector("[data-arcade-play]"), `${key}: not an arcade play screen`);
        assert.ok(root.querySelector("[data-puzzle-play] [data-goal-line]"), `${key}: the goal line`);
      }
      assert.equal(root.querySelectorAll(".pad-game-safe").length, 1);
      // Single safe-area owner; equal available height for any inset value.
      for (const bottomInset of [0, 34]) {
        const budget = height - (bottomInset + 16) - 60 - 30 - (type === "balance" ? 20 : 0);
        assert.ok(budget > 0);
      }
    }
  }
}
// Junction (practice only since Tuning C) is not an active type; every active arcade game is.
assert.equal(arenas, ACTIVE_ARCADE_GAMES.length, "every active arcade game has its arena slot");
console.log(`PASS ${active.length} active games, ${comparisons} room/multi versus practice DOM comparisons at 390×700, 375×667, 390×844, 430×932 and 1280×800; ${controls} control nodes covered.`);
console.log(`PASS ${arenas} arcade stages: one arena slot each with the game's world size (no per-game fill), one world-aspect arena inside, controls below it.`);
console.log("PASS puzzles: the frame's 60px header and goal line, no separate top bar, identical stage ancestry; calculated room/practice height delta 0px, including 34px bottom inset.");
console.log(`PASS arcade play screens: ${arcadeHeaders} renders with the frame's 60px header (name and context, centred timer, score, "?" and sound) and no separate top bar, in practice, duel and multi alike.`);
console.log("No source-level game differences. Actual control positions within 4px, font rendering, 44px target fit and no-scroll visibility remain UNMEASURED: no browser tests ran.");
````

## scripts/presentation-geometry-check.tsx · 546142874

Preserve the generic frame, inset handling, arcade hooks and finished-ping parent. A global change to the centre grid would conflict.

[L279–299](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/presentation-geometry-check.tsx#L279-L299)

````tsx
// (polish-layout/game-frame.css): three columns, the timer's 48px column exactly centred, and the arena
// directly under it. It replaced the 44px arcade row (4px under the top, 4px to the arena: 52px) and the
// room's RoundLabel beside the timer (the frame's context line says "Round n of N").
const frameCss = readFileSync("src/polish-layout/game-frame.css", "utf8");
assert.match(frameCss, /\.game-frame-header \{[^}]*grid-template-columns: minmax\(0, 1fr\) 48px minmax\(0, 1fr\);[^}]*height: 60px;/, "one 60px header, the timer in the centre column");
assert.match(frameCss, /\.game-screen:is\(\[data-puzzle-play\], \[data-arcade-play\]\) > \[data-game-column\] \{\s*padding-top: env\(safe-area-inset-top, 0px\);\s*\}/, "the header starts just under the notch, or at the top");
assert.match(shell, /<div data-round-layout data-frame=\{arcade \? "arcade" : "puzzle"\} className="flex min-h-0 flex-1 flex-col animate-round-in">\s*\{header\}/, "no gap from the header to the arena");
assert.match(shell, /data-arcade-header=\{arcade \? "" : undefined\}/, "arcade play screens keep the header's data-arcade-header");
// Prompt R (23 Oct 2026): the four tab screens (never a game screen) draw AppHeader instead; every other screen
// keeps the old top bar, which gives way on every live round (the frame's header replaces it) and, since the reveal
// became its own screen (3 Nov 2026, #251), on a game's answer-reveal screen too.
// Changed with Joe's approval, 14 Nov 2026 (the components step: AppHeader takes the page's title and action).
assert.match(shell, /\{tabs && !gameScreen \? <AppHeader title=\{title\} action=\{headerAction\} \/> : !bare && !framePlay && !\(reveal && gameScreen\) && /, "the shell's own top bar gives way on live rounds and the reveal screen");
// The live "finished" ping (17 Oct 2026) is laid over the header's left half (relative, the ping absolute), never in its flow.
assert.match(shell, /<div data-header-left className="game-frame-left">[\s\S]*?\{ping\}\s*<\/div>/, "the ping lies over the left half");
assert.match(frameCss, /\.game-frame-left \{\s*position: relative;/, "the left half holds the ping");
assert.match(shell, /useStandaloneShortfall\(arcadePlay && constrained\);/, "the play screen measures an iOS home-screen app's shortfall");
assert.match(shell, /\(navigator as Navigator & \{ standalone\?: boolean \}\)\.standalone !== true\) return null;/, "only in an iOS home-screen app");
assert.match(shell, /shortfall\.px = geometry && shortfall\.screen > 0 \? Math\.round\(geometry\.inset\) : 0;/, "the growth is the top inset, capped by the screen's height (18 Oct 2026)");
assert.match(shell, /setRootVar\("--standalone-screen", want \? `\$\{shortfall\.screen\}px` : ""\);/, "the screen's height caps the grown play screen");
// No feedback (16 Oct 2026): measured once per geometry with the root's growth taken off first, written only on a change.
````

## scripts/safe-area-screens-check.tsx · 546142874

Collect label, menu, timer, score and play-area boxes for the phone assertions.

[L412–476](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/safe-area-screens-check.tsx#L412-L476)

````tsx
/** In-page: the header's items, the label and every box that must not move. */
function headerGeometry() {
  const box = (el: Element | null) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: +r.left.toFixed(1), y: +r.top.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
  };
  const header = document.querySelector("[data-arcade-header]") ?? document.querySelector("[data-round-heading]");
  // The computer layout (31 Oct 2026, 1024 px and up with a mouse): the play space is between the 76 px rail and the
  // room's 380 px panel, so the timer is centred there; on every other layout, on the screen.
  const rail = document.querySelector("[data-app-rail]")?.getBoundingClientRect();
  const panel = document.querySelector("[data-room-panel-body]")?.getBoundingClientRect();
  const playCentre = document.querySelector("[data-layout='desktop']") ? ((rail?.right ?? 0) + (panel?.left ?? window.innerWidth)) / 2 : null;
  const label = document.querySelector<HTMLElement>("[data-round-label]");
  const shown = label?.firstElementChild as HTMLElement | null | undefined;
  const lines = shown
    ? (shown.matches(".flex-col") ? Array.from(shown.children) : [shown]).map((el) => {
        const e = el as HTMLElement;
        const cs = getComputedStyle(e);
        const lineH = parseFloat(cs.fontSize) * (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) || 1);
        const parts = e.children.length ? Array.from(e.children, (c) => c.textContent ?? "") : [e.textContent ?? ""];
        return { text: parts.join(" ").replace(/\s+/g, " ").trim(), h: e.getBoundingClientRect().height, lineH, truncated: e.scrollWidth > e.clientWidth + 0.5, fontSize: parseFloat(cs.fontSize) };
      })
    : [];
  const controls = Array.from(document.querySelectorAll("[data-game-stage] button, [data-game-stage] [role='button']")).map((el) => ({
    label: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 24),
    ...box(el)!,
  }));
  const headerItems = header
    ? Array.from(header.querySelectorAll("button, [role='timer'], [aria-label='Round progress'], [data-sound-controls]"))
        .filter((el) => !el.closest("[data-sound-controls]") || el.matches("[data-sound-controls]"))
        .map((el) => ({ what: el.getAttribute("role") === "timer" ? "timer" : (el.getAttribute("aria-label") ?? el.getAttribute("data-sound-controls") ?? el.tagName).slice(0, 24) || "sound", ...box(el)! }))
    : [];
  const left = header?.querySelector("[data-header-left] > div");
  const scoreContent = left ? Array.from(left.querySelectorAll("*")).map(box).filter(Boolean) : [];
  const scoreRight = scoreContent.length ? Math.max(...scoreContent.map((b) => b!.x + b!.w)) : null;
  const nameEl = header?.querySelector<HTMLElement>("[data-frame-name]") ?? null;
  const contextEl = header?.querySelector<HTMLElement>(".game-frame-context-text") ?? null;
  const frame = {
    left: box(header?.querySelector("[data-header-left]") ?? null),
    right: Array.from(header?.querySelectorAll("[data-header-right] > *") ?? []).map((el) => ({ what: (el.getAttribute("aria-label") ?? el.getAttribute("data-sound-controls") ?? el.className).toString().slice(0, 24), ...box(el)! })),
    name: nameEl ? { text: nameEl.textContent ?? "", cut: nameEl.scrollWidth > nameEl.clientWidth + 0.5 || nameEl.scrollHeight > nameEl.clientHeight + 1, lines: Math.round(nameEl.getBoundingClientRect().height / parseFloat(getComputedStyle(nameEl).lineHeight)), size: parseFloat(getComputedStyle(nameEl).fontSize) } : null,
    context: contextEl ? { text: (contextEl.textContent ?? "").replace(/\s+/g, " ").trim(), cut: contextEl.scrollWidth > contextEl.clientWidth + 0.5 } : null,
    goal: box(document.querySelector("[data-goal-line]")),
    // Changed with Joe's approval, 30 Nov 2026: whether the final round's gold tag is in the header (the check above judges it).
    finalTag: Boolean(header?.querySelector("[data-final-round-tag]")),
  };
  return {
    playCentre,
    width: window.innerWidth,
    frame,
    header: box(header),
    arcade: Boolean(document.querySelector("[data-arcade-header]")),
    timer: box(header?.querySelector("[role='timer']") ?? null),
    pips: box(header?.querySelector("[aria-label='Round progress']") ?? null),
    label: label ? { form: label.dataset["roundLabel"], room: Number(label.style.maxWidth.replace("px", "")), ...box(shown ?? label)!, lines } : null,
    headerItems,
    scoreRight,
    region: box(document.querySelector("[data-game-region]")),
    slot: box(document.querySelector("[data-arena-slot]")),
    world: box(document.querySelector("[data-arena-slot] [data-game-arena]") ?? document.querySelector("[data-arena-slot] canvas")),
    stage: box(document.querySelector("[data-game-stage]")),
    controls,
  };
}
````

In arena mode keep one timer in the panel and omit the phone header.

[L516–539](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/safe-area-screens-check.tsx#L516-L539)

````tsx
          const a = await page.evaluate(() => {
            const panel = document.querySelector("[data-arena-game]");
            const cut = (el: Element | null) => (el ? (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 1 : false);
            const name = panel?.querySelector<HTMLElement>("[data-frame-name]") ?? null;
            const ctx = panel?.querySelector<HTMLElement>(".game-frame-context-text") ?? null;
            const lines = name ? Math.round(name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight || "20")) : 0;
            return {
              header: Boolean(document.querySelector("[data-game-frame-header]")),
              timers: document.querySelectorAll("[role='timer']").length,
              panelTimer: Boolean(panel?.querySelector("[role='timer']")),
              name: name?.textContent?.trim() ?? null,
              nameCut: cut(name) || lines > 2,
              context: ctx?.textContent?.trim() ?? null,
              contextCut: cut(ctx),
            };
          });
          const name = c.as ?? gameName(c.type);
          // Changed with Joe's approval, 30 Nov 2026: the final round's context is the gold "FINAL ROUND" tag (lane B PR 4), still judged whole and uncut.
          const want = c.round >= c.rounds ? "FINAL ROUND" : `Round ${c.round} of ${c.rounds}`;
          if (a.header) fails.push("the arena still draws the header");
          if (!a.panelTimer || a.timers !== 1) fails.push(`the arena's timer: ${a.timers} on screen, in the panel ${a.panelTimer} (want exactly one, in the panel)`);
          if (a.name !== name || a.nameCut) fails.push(`the panel's name reads "${a.name}"${a.nameCut ? " (cut)" : ""}: want "${name}"`);
          if (!a.context || !a.context.endsWith(want) || a.contextCut) fails.push(`the panel's context reads "${a.context}"${a.contextCut ? " (cut)" : ""}: want it to end "${want}"`);
          if (errors.length) fails.push(`page errors: ${[...new Set(errors)].slice(0, 2).join(" | ")}`);
````

**Conflict.** The timer must currently be centred with the left cell before it. Preserve height, insets, uncut names, right-side clearance, privacy tag and the board origin.

[L545–577](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/safe-area-screens-check.tsx#L545-L577)

````tsx
        const near = (a: number, b: number, tol = 0.6) => Math.abs(a - b) <= tol;
        const top = size.top;
        const F = g.frame;
        // Changed with Joe's approval, 30 Nov 2026: the live round's header is 52px (the header build, stage 2a; was 60px).
        if (!g.header || !near(g.header.h, 52) || !near(g.header.y, top)) fails.push(`header ${JSON.stringify(g.header)}: want 52px at y ${top}`);
        const centre = g.playCentre ?? g.width / 2;
        if (!g.timer || !near(g.timer.x + g.timer.w / 2, centre)) fails.push(`timer centre ${g.timer ? g.timer.x + g.timer.w / 2 : "?"}: want ${centre}${g.playCentre !== null ? " (the play space between the rail and the room panel)" : ""}`);
        if (g.label) fails.push("a RoundLabel drawn in the frame header");
        const name = c.as ?? gameName(c.type);
        if (!F.name || F.name.text !== name) fails.push(`name reads "${F.name?.text}": want "${name}"`);
        else if (F.name.cut || F.name.lines > 2) fails.push(`name "${F.name.text}" cut (${F.name.lines} line(s), ${F.name.size}px)`);
        // Changed with Joe's approval, 30 Nov 2026: the final round's context is the gold "FINAL ROUND" tag (lane B PR 4), still judged whole and uncut.
        const want = c.round >= c.rounds ? "FINAL ROUND" : `Round ${c.round} of ${c.rounds}`;
        // Changed with Joe's approval, 30 Nov 2026: the live header has no "Round n of N" context line any more (the header build drops it);
        // the final round's gold "FINAL ROUND" tag stands in the round line, and only there.
        if (F.context) fails.push(`context line "${F.context.text}" drawn in the live header: the header build drops it`);
        if (c.round >= c.rounds !== F.finalTag) fails.push(`the "FINAL ROUND" tag is ${F.finalTag ? "drawn" : "missing"} in round ${c.round} of ${c.rounds}`);
        if (F.left && g.timer && F.left.x + F.left.w > g.timer.x - 8 + 0.5) fails.push(`left half ${(g.timer.x - F.left.x - F.left.w).toFixed(1)}px from the timer (want ≥ 8)`);
        const rightStart = Math.min(...F.right.map((r) => r.x));
        if (g.timer && F.right.length && rightStart < g.timer.x + g.timer.w + 8 - 0.5) fails.push(`right items ${(rightStart - g.timer.x - g.timer.w).toFixed(1)}px from the timer (want ≥ 8)`);
        for (const r of F.right) if (r.x < -0.5 || r.x + r.w > g.width + 0.5) fails.push(`${r.what} off screen`);
        if (c.long) {
          if (!g.arcade) fails.push("an arcade screen without data-arcade-header");
          // Changed with Joe's approval, 30 Nov 2026 (the 52px header): the arena starts 52px down.
          if (!g.slot || !near(g.slot.y, top + 52)) fails.push(`arena slot at y ${g.slot?.y}: want ${top + 52} (directly under the 52px header)`);
        } else {
          if (g.arcade) fails.push("a puzzle screen drew the arcade header");
          // Changed with Joe's approval, 30 Nov 2026 (the 52px header): the goal line is directly under it.
          if (!F.goal || !g.header || !near(F.goal.y, g.header.y + 52)) fails.push(`goal line at ${F.goal?.y}: want directly under the header`);
        }
        rows.push(`| ${c.name} | ${size.name} | ${F.name?.text} (${F.name?.size}px, ${F.name?.lines} line) | ${F.context?.text} | ${F.left?.w.toFixed(0)}px |`);
        if (errors.length) fails.push(`page errors: ${[...new Set(errors)].slice(0, 2).join(" | ")}`);
        }
````

## scripts/arcade-play-check.ts · 546142874

Define the header and font budgets and measure the role, score label and other text.

[L480–484](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L480-L484)

````tsx
const HEADER_TOP_PX = 0;
const HEADER_ROW_PX = 52; // Changed with Joe's approval, 1 Dec 2026 (52 px header)
/** The header's smallest text: 12 px, as before the frame. */
const HEADER_MIN_TEXT_PX = 12;
/** The one exception: the score block's "Score" / "Best" label, 11 px by the frame's spec (game-frame.css). */
````

[L560–567](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L560-L567)

````tsx
  const header = document.querySelector("[data-arcade-header]");
  // The arena (15 Nov 2026, lib/gameFrame/arena.ts): no header; the one timer is in the side panel.
  const arenaPanelEl = document.querySelector("[data-arena-panel], .dk-room-panel");
  const timer = (header ?? arenaPanelEl)?.querySelector("[role='timer']") ?? null;
  const texts = header ? [...header.querySelectorAll("*")].filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim())) : [];
  // The score block's label ("Score" / "Best") is the only header text allowed under 12 px (Polish 2: 11 px).
  const scoreLabels = texts.filter((el) => el.matches(".game-frame-score-label"));
  const otherTexts = texts.filter((el) => !el.matches(".game-frame-score-label"));
````

[L585–589](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L585-L589)

````tsx
    cut, // Changed with Joe's approval, 29 Nov 2026
    arenaPanel: arenaBox ? { x: arenaBox.x, y: arenaBox.y, w: arenaBox.width, h: arenaBox.height } : null,
    timers: document.querySelectorAll("[role='timer']").length,
    turned,
    hudBottom,
````

[L613–614](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L613-L614)

````tsx
    header: box(header), timer: box(timer), smallestText: Math.min(...otherTexts.map((el) => Number.parseFloat(getComputedStyle(el).fontSize))),
    scoreLabel: scoreLabels.length ? Math.min(...scoreLabels.map((el) => Number.parseFloat(getComputedStyle(el).fontSize))) : null,
````

**Conflict.** Phone play assumes a centred timer. Keep one panel timer, header height, text floors, arena origin and notch clearance.

[L676–696](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L676-L696)

````tsx
    // Changed with Joe's approval, 15 Nov 2026 (sideways tablets get the arena): the 1280×800 touch laptop is the arena
    // (lib/gameFrame/arena.ts): no header, the one timer in the side panel, the box from the top and left of the panel.
    const inArena = Boolean(m.arenaPanel) && w >= 1024 && w > h;
    if (inArena) {
      if (m.header) problems.push(`${at}: a header in the arena (the panel carries it)`);
      if (!m.timer || m.timers !== 1 || m.timer.x < m.arenaPanel!.x - 0.5) problems.push(`${at}: the arena's timer is not the one timer, in the panel`);
    } else {
    if (!m.header || Math.abs(m.header.y - HEADER_TOP_PX) > 0.5 || Math.abs(m.header.h - HEADER_ROW_PX) > 0.5) problems.push(`${at}: header ${m.header ? `${m.header.h.toFixed(1)} px tall at ${m.header.y.toFixed(1)}` : "missing"}, want one ${HEADER_ROW_PX} px row ${HEADER_TOP_PX} px down`);
    if (!m.timer || Math.abs(m.timer.x + m.timer.w / 2 - w / 2) > 1) problems.push(`${at}: header timer not centred`);
    }
    if (!(m.smallestText >= HEADER_MIN_TEXT_PX)) problems.push(`${at}: header text ${m.smallestText} px, want ${HEADER_MIN_TEXT_PX} px or more`);
    if (m.scoreLabel !== null && !(m.scoreLabel >= SCORE_LABEL_MIN_PX)) problems.push(`${at}: the score label ${m.scoreLabel} px, want ${SCORE_LABEL_MIN_PX} px or more`);
    // Changed with Joe's approval, 15 Nov 2026 (turned worlds judged turned): a turned world's box starts under its
    // upright score strip (and the column's gap); it is centred in its box rather than top-anchored, its shape held to arena-world-check's
    // 2.5 px (the rotor's whole-pixel rounding) and its black fill measured on the turned box. Upright worlds as before.
    const boxTop = m.turned && m.hudBottom !== null ? m.hudBottom : (inArena ? 0 : HEADER_TOP_PX + HEADER_ROW_PX) + (inArena && STRIP_IN_PANEL.has(game) ? 0 : (ABOVE_PX[game] ?? 0)); // Changed with Joe's approval, 29 Nov 2026 (Ball Tracker's strip in the arena's panel)
    if (Math.abs(slot.y - boxTop) > 0.5) problems.push(`${at}: box starts at ${slot.y.toFixed(1)} px, want ${boxTop.toFixed(1)} (${m.turned ? "under the turned world's score strip" : inArena ? "the top, no header in the arena" : "4 px under the header"}${!m.turned && ABOVE_PX[game] ? " and the game's HUD" : ""})`);
    if (inArena) {
      if (slot.x < -0.5 || slot.x + slot.w > m.arenaPanel!.x + 0.5) problems.push(`${at}: box ${slot.x.toFixed(1)}..${(slot.x + slot.w).toFixed(1)} px runs under the arena panel (from ${m.arenaPanel!.x.toFixed(1)})`);
    } else if (Math.abs(slot.x) > 0.5 || Math.abs(slot.w - w) > 0.5) problems.push(`${at}: box ${slot.x.toFixed(1)}..${(slot.x + slot.w).toFixed(1)} px, want the full ${w} px width`);
    if (engine && m.touch.some((t) => t !== "none")) problems.push(`${at}: arena canvas / play area touch-action ${m.touch.join(" / ")}, want none`);
````

[L754–756](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L754-L756)

````tsx
    if (!notch.header || Math.abs(notch.header.y - 47) > 0.5) problems.push(`layout 390x844 with a 47 px notch: header at ${notch.header?.y.toFixed(1)} px, want just under the inset (47)`);
    const notchTop = 47 + HEADER_ROW_PX + (ABOVE_PX[game] ?? 0);
    if (!notch.slot || Math.abs(notch.slot.y - notchTop) > 0.5) problems.push(`layout 390x844 with a 47 px notch: box at ${notch.slot?.y.toFixed(1)} px, want ${notchTop.toFixed(1)} (directly under the header)`);
````

Parse the accessible seconds, reject an unreadable clock and verify elapsed play drains the HUD. The label suffix is significant.

[L1048–1051](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L1048-L1051)

````tsx
  const timerOf = async () => {
    const label = await page.locator('[aria-label$="seconds remaining"]').first().getAttribute("aria-label", { timeout: 1500 }).catch(() => null);
    return label ? Number.parseInt(label, 10) : Number.NaN;
  };
````

[L1093–1102](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L1093-L1102)

````tsx
        const t = await timerOf();
        const stillLive = !(await lastFrame())?.over;
        if (stillLive) {
          if (!Number.isFinite(t)) problems.push(`HUD timer unreadable while the run is live (segment ${segment + 1}, ${((Date.now() - startAt) / 1000).toFixed(1)} s in)`);
          else {
            seg.timer.push(t);
            seg.timerAt.push(Date.now());
          }
        }
        if (liveTotal + (Date.now() - startAt) >= PLAY_MS) break;
````

[L1189–1192](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L1189-L1192)

````tsx
    const [t0, t1] = [seg.timer[0], seg.timer[seg.timer.length - 1]];
    if (Number.isFinite(t0) && Number.isFinite(t1)) timerDrop += t0! - t1!;
    if (index === 0) result.timer = [t0 ?? Number.NaN, t1 ?? Number.NaN];
    else result.timer[1] = t1 ?? result.timer[1];
````

[L1210–1223](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-play-check.ts#L1210-L1223)

````tsx
  // The HUD counts down with live play: every run live for 3 s or more shows it dropping, and in
  // total by at least half a second per live second beyond each run's first two (its read cadence).
  let required = 0;
  segments.forEach((seg, index) => {
    const liveS = seg.liveMs / 1000;
    const drop = (seg.timer[0] ?? Number.NaN) - (seg.timer[seg.timer.length - 1] ?? Number.NaN);
    // Judged over the span the HUD was sampled (from the first read to the last while live), not the run's
    // frame span: a run that ends soon after sampling began has shown nothing, and a frozen HUD still fails.
    const sampledS = seg.timerAt.length ? (seg.timerAt[seg.timerAt.length - 1]! - seg.timerAt[0]!) / 1000 : 0;
    if (sampledS >= 3 && !(drop >= 1)) problems.push(`run ${index + 1}: HUD timer did not count down (${seg.timer[0]} → ${seg.timer[seg.timer.length - 1]}) over ${sampledS.toFixed(1)} s sampled (${liveS.toFixed(1)} s live)`);
    required += Math.max(0, Math.floor(liveS) - 2);
  });
  if (timerDrop < Math.floor(required / 2))
    problems.push(`HUD timer counted down only ${timerDrop} s over ${(liveTotal / 1000).toFixed(1)} s of live play`);
````

## scripts/desktop-geometry-check.tsx · 546142874

Distinguish the phone header, panel, timer look, label and seconds. Inspect the selectors relative to the timer element before interpreting failures.

[L210–214](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-geometry-check.tsx#L210-L214)

````tsx
  const header = document.querySelector("[data-arcade-header]");
  // The arena (15 Nov 2026): the timer is in the side panel, the header not drawn.
  // Changed with Joe's approval, 22 Nov 2026 (K18, the Cabinet): the timer may be in the Cabinet's left panel.
  const arenaPanel = document.querySelector("[data-arena-panel-left]") ?? document.querySelector("[data-arena-panel], [data-arena-mount]");
  const timer = (arenaPanel ?? header)?.querySelector("[role='timer']") ?? null;
````

[L230–239](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-geometry-check.tsx#L230-L239)

````tsx
    header: box(header),
    arenaPanel: box(document.querySelector("[data-arena-panel]") ?? document.querySelector(".dk-room-panel")),
    // Changed with Joe's approval, 22 Nov 2026 (K18): the Cabinet's left panel, where there is one.
    arenaPanelLeft: box(document.querySelector("[data-arena-panel-left]")),
    timer: box(timer),
    ring: box(timer?.querySelector("svg") ?? null),
    seconds: timer?.querySelector("span") ? parseFloat(getComputedStyle(timer.querySelector("span")!).fontSize) : 0,
    timerLook: timer?.querySelector("[data-timer-look]")?.getAttribute("data-timer-look") ?? null,
    timerLabel: timer?.querySelector("[role='timer']")?.getAttribute("aria-label") ?? null,
    timerBar: box(timer?.querySelector(".game-timer-bar") ?? null),
````

Keep one timer in the correct panel. The non-Bar path expects a seconds span even outside the final ten.

[L297–315](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-geometry-check.tsx#L297-L315)

````tsx
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the game frame restyle): in the arena the header is
  // not drawn; the one timer is in the side panel (its seconds at least the phone's 15 px), never beside a header copy.
  if (m.header) problems.push("a header drawn in the arena (the panel carries it; no doubled timer)");
  // Changed with Joe's approval, 22 Nov 2026 (K18): an arcade round outside a room has the Cabinet's left panel once it is on.
  // Changed with Joe's approval, 22 Nov 2026 (K18): the Cabinet wherever it draws the world no smaller, and never where it would.
  const roomForLeft = m.worldW > 0 && m.innerW - RAIL_COMPACT - ARENA_PANEL - 280 >= Math.min(arcadeMaxW(type, mode), m.innerW - RAIL_COMPACT - ARENA_PANEL, (m.innerH * m.worldW) / m.worldH);
  if (arcade && ARENA_CABINET_LEFT && mode !== "rotate" && roomForLeft && !m.arenaPanelLeft) problems.push("no Cabinet left panel on an arcade round outside a room");
  if (arcade && m.arenaPanelLeft && !roomForLeft) problems.push("the Cabinet's left panel where it would draw the world smaller");
  // Changed with Joe's approval, 22 Nov 2026 (K18): the timer is in the Cabinet's left panel where there is one, else the arena panel.
  const timerPanel = m.arenaPanelLeft ?? m.arenaPanel;
  if (!m.timer || !timerPanel || m.timer.x < timerPanel.x - 0.5 || m.timer.r > timerPanel.r + 0.5) problems.push(`the timer is not in the ${m.arenaPanelLeft ? "Cabinet's left" : "arena"} panel (${fmt(m.timer)})`);
  // Changed with Joe's approval, 15 Nov 2026 (timer bar only by default): the default bar shows its seconds only in the
  // last 10 s, so it may instead show the bar with its accessible label ("N seconds remaining"); the ring and chip keep
  // their seconds (at least 15 px). Exactly one timer still.
  if (m.timerLook === "bar") {
    if (!m.timerLabel || !/\d+ seconds? remaining/.test(m.timerLabel)) problems.push(`the timer bar has no accessible label (${m.timerLabel})`);
    if (!m.timerBar || m.timerBar.w < 100 || m.timerBar.h < 4) problems.push(`the timer bar is not drawn (${fmt(m.timerBar)})`);
  } else if (m.seconds < 15 - 0.5) problems.push(`timer seconds ${m.seconds}px (at least 15)`);
  if (!m.slot || !m.arena || !m.worldW) return void problems.push("no arena slot / world");
````

[L516–519](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-geometry-check.tsx#L516-L519)

````tsx
      if (!m.column || (m.arenaPanel && m.column.r > m.arenaPanel.x + 0.5)) problems.push(`the column ${fmt(m.column)} runs under the arena panel`);
      if (m.header) problems.push("the sideways tablet's round still draws the header");
      if (!m.timer || !m.arenaPanel || m.timer.x < m.arenaPanel.x - 0.5) problems.push("the sideways tablet's timer is not in the arena panel");
      await page.keyboard.press("ArrowRight");
````

## scripts/desktop-layout-check.ts · 546142874

Keep the sideways tablet on the arena layout without a duplicate header.

[L184–184](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-layout-check.ts#L184-L184)

````tsx
    frameHeader: !!document.querySelector("[data-game-frame-header]"),
````

[L371–376](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-layout-check.ts#L371-L376)

````tsx
        if (screen.mode === "room") {
          if (m.rail) problems.push("a rail on the sideways tablet's round");
          if (!m.panel || !near(m.panel.r, m.innerW) || !near(m.panel.w, PANEL)) problems.push(`the sideways tablet's round lacks the ${PANEL}px room panel down the right edge`);
          if (!m.arenaGame) problems.push("the sideways tablet's room panel lacks the game's block (timer and score)");
          if (m.frameHeader) problems.push("the sideways tablet's round still draws the header (the panel carries it)");
          if (m.mode !== DESKTOP_MODES.racing.mode) problems.push(`mode ${m.mode}, want ${DESKTOP_MODES.racing.mode}`);
````

## scripts/room-viewport-check.tsx · 546142874

Keep the ordinary app bar out of the live play shell.

[L20–36](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/room-viewport-check.tsx#L20-L36)

````tsx
    // As the room, practice and async rounds draw it: a play shell (the game frame's header, no app top bar).
    const markup = renderToStaticMarkup(
      <PhoneShell constrained gameScreen play gameType={type as keyof typeof PUZZLE_REGISTRY}>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden" />
      </PhoneShell>,
    );
    // Play shells are the dynamic viewport (.game-viewport: 100dvh, never vh) and the column fills them.
    assert.equal((markup.match(new RegExp(LOCKED_SHELL, "g")) ?? []).length, 2, `${type}: outer and column locked`);
    assert.match(markup, /no-overscroll game-viewport overflow-hidden/, `${type}: shell is the dynamic viewport`);
    assert.match(markup, /no-overscroll h-full overflow-hidden/, `${type}: column fills the shell`);
    assert.doesNotMatch(markup, /100vh|min-h-\[100dvh\]/);
    assert.equal((markup.match(/pad-game-safe/g) ?? []).length, 1, `${type}: one safe-area owner`);
    assert.match(markup, /game-screen/);
    assert.doesNotMatch(markup, /data-game-topbar/, `${type}: no app top bar on a play screen (the game frame draws the header)`);
    assert.doesNotMatch(markup, /Say something|RoomChat/);
  }
  console.log(`PASS ${width}x${height}: ${active.length} active room play shells, no chat reservation, one shared safe-area owner`);
````

## scripts/arcade-device-bottom-check.ts · 546142874

Keep the device inset above the header and the world on screen.

[L233–233](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-device-bottom-check.ts#L233-L233)

````tsx
    header: box(shell?.querySelector("[data-arcade-header]") ?? null),
````

[L769–787](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-device-bottom-check.ts#L769-L787)

````tsx
          if (g.scrolled) failures.push(`${where}: page scrolled by ${g.scrolled}px`);
          if (!g.shell || !g.slot || !g.world || !g.header || g.columnEnd == null) {
            failures.push(`${where}: no arcade play screen, arena box or world`);
            continue;
          }
          const columnGap = Math.round((config.screenH - g.columnEnd) * 10) / 10;
          const lowest = g.lowestControl ?? g.slot.bottom;
          const bottomGap = Math.round((config.screenH - lowest) * 10) / 10;
          const above = Math.round((g.world.top - g.slot.top) * 10) / 10;
          const below = Math.round((g.slot.bottom - g.world.bottom) * 10) / 10;
          rows.push({ game, config: config.key, box: fmt(g.slot), world: fmt(g.world), bottomGap, columnGap, above, below });
          if (Math.abs(columnGap - BOTTOM_PX) > 0.5) failures.push(`${where}: play column ends ${columnGap}px above the bottom of the screen (want ${BOTTOM_PX})`);
          if (Math.abs(bottomGap - BOTTOM_PX) > 0.5)
            failures.push(`${where}: ${g.lowestControl != null ? "lowest control" : "arena box"} ends ${bottomGap}px above the bottom of the screen (want ${BOTTOM_PX})`);
          // The game frame's header (Polish 2, 24 Oct 2026) starts at the top inset, or 0 (4px down before).
          const headerTop = config.top;
          if (Math.abs(g.header.top - headerTop) > 0.5) failures.push(`${where}: header starts ${g.header.top}px down (want ${headerTop})`);
          if (game === "tilt" && Math.abs(above - below) > 1) failures.push(`${where}: Tilt's world is not centred in its box (${above}px above, ${below}px below)`);
          for (const c of g.clips)
````

## scripts/arcade-fill-check.ts · 546142874

Exclude real header content from backdrop measurements and preserve the visible world perimeter.

[L106–117](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-fill-check.ts#L106-L117)

````tsx
    return true;
  };
  for (const el of shell?.querySelectorAll("[data-arcade-header] *, [data-game-stage] :is(button, [role='button'], [data-game-controls], p, span), .fx-layer > *") ?? []) {
    if (slot?.contains(el) && !el.closest("[data-game-controls]")) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1 || !shown(el)) continue;
    covered.push({ left: b.left - 4, top: b.top - 4, right: b.right + 4, bottom: b.bottom + 4 });
  }
  const shellBox = shell?.getBoundingClientRect();
  return {
    W: shellBox?.width ?? window.innerWidth,
    H: shellBox?.bottom ?? window.innerHeight,
````

[L357–381](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/arcade-fill-check.ts#L357-L381)

````tsx
          }
          const w = m.world;
          // Below the world, to the screen's bottom.
          const below = blackLines(pixels, { left: 0, top: w.bottom + 1, right: m.W, bottom: m.H }, m.covered, false);
          if (below.length) mine.push(`${where}: black strip below the world: ${below.length} row(s) mostly #070709, first at y ${below[0]}`);
          // Above a centred world (between the header and the world).
          if (m.centred && w.top - m.slot.top > 2) {
            const above = blackLines(pixels, { left: 0, top: m.slot.top, right: m.W, bottom: w.top - 1 }, m.covered, false);
            if (above.length) mine.push(`${where}: black strip above the centred world: ${above.length} row(s), first at y ${above[0]}`);
          }
          if (ARENA_FILL_SIDES.includes(game as never)) {
            const cols = [
              ...blackLines(pixels, { left: 0, top: w.top, right: w.left - 1, bottom: w.bottom }, m.covered, true),
              ...blackLines(pixels, { left: w.right + 1, top: w.top, right: m.W, bottom: w.bottom }, m.covered, true),
            ];
            if (cols.length) mine.push(`${where}: black strip beside the world: ${cols.length} column(s) mostly #070709, first at x ${cols[0]}`);
          }
          const border = BORDER_KEPT.has(game);
          if (m.H - w.bottom > 3) for (const p of edgeProblems(pixels, w, "bottom", m.covered, border)) mine.push(`${where}: ${p}`);
          if (m.centred && w.top - m.slot.top > 3) for (const p of edgeProblems(pixels, w, "top", m.covered, border)) mine.push(`${where}: ${p}`);
          if (w.left > 3) for (const p of edgeProblems(pixels, w, "left", m.covered, border)) mine.push(`${where}: ${p}`);
          const wall = WALL_KEPT[game];
          const wallAt = (side: string) => (wall && wall.side === side ? (wall.inset * (w.right - w.left)) / wall.worldW : undefined);
          if (m.W - w.right > 3) for (const p of edgeProblems(pixels, w, "right", m.covered, border, wallAt("right"))) mine.push(`${where}: ${p}`);
          if (VERBOSE) console.log(`  ${where}: world ${w.left},${w.top}–${w.right},${w.bottom} on ${m.W}x${m.H}`);
````

## scripts/bottom-clearance-check.ts · 546142874

Protect the controls, viewport and screen-edge seams under the fixed header.

[L365–383](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/bottom-clearance-check.ts#L365-L383)

````tsx
async function homeScreenApp(page: Page, game: string, failures: string[], notes: string[]) {
  const where = `${game} stage ${IPHONE11_APP.label}`;
  try {
    await emulateDevice(page, IPHONE11_APP);
    const m = await page.evaluate(appMeasure, IPHONE11_APP.screenH);
    if (m.insetTop !== IPHONE11_APP.top || m.insetBottom !== IPHONE11_APP.bottom) failures.push(`${where}: inset emulation not applied (${m.insetTop}/${m.insetBottom})`);
    if (m.innerHeight !== IPHONE11_APP.h) failures.push(`${where}: viewport ${m.innerHeight}px tall (want ${IPHONE11_APP.h})`);
    if (!m.standalone || m.displayMode !== "standalone") failures.push(`${where}: home-screen app emulation not applied (standalone ${m.standalone}, display-mode ${m.displayMode})`);
    if (m.scrolled) failures.push(`${where}: page scrolled by ${m.scrolled}px`);
    if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
      failures.push(`${where}: arcade play column ends ${m.columnGap}px above the bottom of the screen (want ${ARCADE_BOTTOM_PX})`);
    if (m.lowestGap == null || Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
      failures.push(`${where}: ${m.lowestIs} ends ${m.lowestGap}px above the bottom of the screen (want exactly ${ARCADE_BOTTOM_PX})`);
    for (const c of m.clips)
      if (c.clip.bottom < c.bottom - 0.5)
        failures.push(`${where}: ${c.what} (ends ${c.bottom.toFixed(1)}px down) is cut ${(c.bottom - c.clip.bottom).toFixed(1)}px short by ${c.clip.by} (ends ${c.clip.bottom.toFixed(1)}px down)`);
    for (const c of m.controls) {
      const into = c.bottom - (IPHONE11_APP.screenH - IPHONE11_APP.bottom);
      if (into > 0) notes.push(`${where}: "${c.label}" ends ${into}px into the ${IPHONE11_APP.bottom}px home-bar zone (${IPHONE11_APP.screenH - c.bottom}px above the bottom)`);
````

[L401–411](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/bottom-clearance-check.ts#L401-L411)

````tsx
      const where = `${game} stage ${w}x${h} with a ${INSETS.bottom}px home bar`;
      if (m.inset !== INSETS.bottom) failures.push(`${where}: inset emulation not applied (${m.inset})`);
      if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
        failures.push(`${where}: arcade play column ends ${m.columnGap}px above the bottom (want ${ARCADE_BOTTOM_PX})`);
      if (m.lowestGap != null && Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
        failures.push(`${where}: lowest control ends ${m.lowestGap}px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
      for (const b of m.bad)
        failures.push(`${where}: "${b.label}" bottom ${b.bottom}px${b.clipped ? ", clipped by the game region" : ", below the play column"}`);
      // In the home-bar zone: the control's bottom under the top of the 34 px inset.
      for (const c of m.all)
        if (c.clearance < 0)
````

[L636–668](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/bottom-clearance-check.ts#L636-L668)

````tsx
        failures.push(`${where}: no arcade play screen ([data-arcade-play])`);
        continue;
      }
      for (const [name, colour] of [["html", probe.html], ["body", probe.body], ["screen", probe.shell]] as const) {
        const rgb = rgbOf(colour);
        if (!rgb || step(rgb, SCREEN_EDGE) > SEAM_TOLERANCE) failures.push(`${where}: seam: ${name} behind the play screen is ${colour}, not ${hex(SCREEN_EDGE)}`);
      }
      const img = await loadImage(await page.screenshot());
      const canvas = createCanvas(img.width, img.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const { data, width, height } = ctx.getImageData(0, 0, img.width, img.height);
      const covered = new Uint8Array(width * height);
      for (const [x0, y0, x1, y1] of probe.rects)
        for (let y = Math.max(0, Math.floor(y0)); y < Math.min(height, Math.ceil(y1)); y++)
          covered.fill(1, y * width + Math.max(0, Math.floor(x0)), y * width + Math.min(width, Math.ceil(x1)));
      let off = 0;
      let first: [number, number, number[]] | null = null;
      let tested = 0;
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const i = y * width + x;
          if (covered[i]) continue;
          tested++;
          const px = [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!];
          if (step(px, SCREEN_EDGE) > SEAM_TOLERANCE) {
            off++;
            first ??= [x, y, px];
          }
        }
      if (off) failures.push(`${where}: seam: ${off} gap pixel(s) not ${hex(SCREEN_EDGE)}, first ${hex(first![2])} at (${first![0]}, ${first![1]})`);
      if (VERBOSE) console.log(`  ${where}: ${tested} gap pixels tested, ${off} off the screen edge's black`);
    }
````

## scripts/no-wrap-check.tsx · 546142874

Guard fitted text and settings labels beside switches on the screens this suite visits.

[L80–158](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/no-wrap-check.tsx#L80-L158)

````tsx
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (seen.has(node)) continue;
      seen.add(node);
      const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      const el = node.parentElement;
      if (!text || !el || el.closest(NOT_JUDGED)) continue;
      const owner = el.closest(SINGLE);
      if (!owner || !root.contains(owner) || !visible(el)) continue;
      judged++;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
      const tops: number[] = [];
      for (const r of rects) if (!tops.some((t) => Math.abs(t - r.top) < 4)) tops.push(r.top);
      // Changed with Joe's approval, 7 Dec 2026 (the no-"…" rule, first part): a name or title in FitText (.jz-fit) shrinks to
      // 10 px, then may take two lines.
      const fit = el.closest(".jz-fit");
      if (tops.length > (fit ? 2 : 1))
        problems.push(`"${text}" wraps onto ${tops.length} lines in ${describe(el)}`);
      if (fit && parseFloat(getComputedStyle(fit).fontSize) < 10)
        problems.push(`"${text}" shrinks below 10px in ${describe(fit)}`);
      // Clipped: the text's own box, up to its single-line element, cuts it.
      let clipped: Element | null = null;
      for (let n: Element | null = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.overflowX !== "visible" && n.scrollWidth > n.clientWidth + 1) {
          clipped = n;
          break;
        }
        if (n === owner) break;
      }
      // Player names (and a line listing them, [data-names]) truncate with an ellipsis.
      if (
        clipped &&
        // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
        !clipped.closest(".jz-name, [data-names], [data-ellipsis]") &&
        !clipped.querySelector?.(".jz-name")
      )
        problems.push(
          `"${text}" is cut off by ${describe(clipped)} (${clipped.scrollWidth}px of text in ${clipped.clientWidth}px)`,
        );
      const right = Math.max(...rects.map((r) => r.right));
      const left = Math.min(...rects.map((r) => r.left));
      // A horizontally scrolling row ([data-scroll-x]: Practice's category chips, Prompt R) holds
      // whole one-line items past the screen's edge that scroll into view; wrapping and clipping
      // inside each item are still judged above.
      if (rects.length && !clipped && !el.closest("[data-scroll-x]") && (right > window.innerWidth + 0.5 || left < -0.5))
        problems.push(
          `"${text}" runs off the screen (${Math.round(left)}–${Math.round(right)}px of ${window.innerWidth}px)`,
        );
    }
  }
  // Switch rows: no text under the switch, none cut off (the description may wrap, in the space left of the switch).
  for (const sw of document.querySelectorAll("[data-skin] .jz-switch")) {
    if (!visible(sw)) continue;
    const row = sw.closest(".jz-row") ?? sw.parentElement;
    if (!row) continue;
    const s = sw.getBoundingClientRect();
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
      const el = node.parentElement;
      if (!text || !el || sw.contains(el) || !visible(el)) continue;
      judged++;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5)) {
        const besideVertically = r.bottom > s.top + 0.5 && r.top < s.bottom - 0.5;
        if (besideVertically && r.right > s.left - 8 + 0.5)
          problems.push(`"${text}" runs under its switch (text to ${Math.round(r.right)}px, switch from ${Math.round(s.left)}px) in ${describe(el)}`);
      }
      for (let n: Element | null = el; n && n !== row.parentElement; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if ((cs.overflowX !== "visible" && n.scrollWidth > n.clientWidth + 1) || (cs.overflowY !== "visible" && n.scrollHeight > n.clientHeight + 1)) {
          problems.push(`"${text}" beside a switch is cut off by ${describe(n)}`);
          break;
        }
      }
    }
````

## scripts/intro-category-line-check.ts · 546142874

Keep shared frame CSS from clipping the separate intro name, mark and category line.

[L141–194](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/intro-category-line-check.ts#L141-L194)

````tsx
          const m = await page.evaluate((brokenSource) => {
            const brokenWords = new Function(`return (${brokenSource})`)() as (selectors: string[]) => string[];
            const el = document.querySelector<HTMLElement>(".round-intro .game-frame-context-text")!;
            const name = document.querySelector<HTMLElement>(".round-intro .game-frame-name, .round-intro .round-intro-title")!;
            const cs = getComputedStyle(el);
            const range = document.createRange();
            range.selectNodeContents(el);
            const tr = range.getBoundingClientRect();
            const er = el.getBoundingClientRect();
            const nr = name?.getBoundingClientRect();
            const left = document.querySelector(".round-intro .game-frame-left")!.getBoundingClientRect();
            const right = document.querySelector(".round-intro .intro-header-right")?.getBoundingClientRect();
            const mark = document.querySelector(".round-intro .intro-level-mark")?.getBoundingClientRect();
            return {
              text: el.textContent ?? "",
              size: parseFloat(cs.fontSize),
              scrollW: el.scrollWidth,
              clientW: el.clientWidth,
              ellipsis: cs.textOverflow === "ellipsis" && cs.overflow !== "visible",
              tl: tr.left,
              tr: tr.right,
              tb: tr.bottom,
              boxR: er.right,
              w: window.innerWidth,
              nameBottom: nr ? nr.bottom : 0,
              lineTop: tr.top,
              broken: brokenWords([".round-intro .game-frame-context-text", ".round-intro .round-intro-title", ".round-intro .intro-level-mark"]),
              // The level badge stays inside its half, clear of the line (beside it or under it) and of the right-hand group.
              // Nothing cut by the half that holds it: a name squeezed shorter than its own text (the half was a fixed 44 px, so
              // the name shrank to 9 px and showed its lower half) or drawn outside it.
              nameClipped: !!name && (name.scrollHeight > name.clientHeight + 1 || (!!nr && (nr.top < left.top - 1 || nr.bottom > left.bottom + 1))),
              markClipped: !!mark && (mark.bottom > left.bottom + 1 || mark.top < left.top - 1),
              markOutside: !!mark && mark.right > left.right + 1,
              markOnLine: !!mark && mark.left < tr.right - 1 && mark.right > tr.left + 1 && mark.top < tr.bottom - 1 && mark.bottom > tr.top + 1,
              leftOverRight: !!right && left.right > right.left + 1,
              headerBottom: document.querySelector(".round-intro [data-intro-header]")!.getBoundingClientRect().bottom,
              markBottom: mark ? mark.bottom : 0,
            };
          }, BROKEN_WORDS.toString());
          if (process.argv.includes("--verbose")) console.log(label, m.size, m.broken, `mark bottom ${m.markBottom}, header bottom ${m.headerBottom}`);
          drawn++;
          if (m.ellipsis && m.scrollW > m.clientW + 0.5) failures.push(`${label}: the category line is cut with an ellipsis: "${m.text}"`);
          if (m.scrollW > m.clientW + 1) failures.push(`${label}: the category line is wider than its box (${m.scrollW} against ${m.clientW}): "${m.text}"`);
          if (m.tr > m.w + 0.5 || m.tl < -0.5) failures.push(`${label}: the category line runs past the screen's edge`);
          for (const w of m.broken) failures.push(`${label}: a word is broken across lines, ${w}`);
          if (m.size < 10) failures.push(`${label}: the category line is ${m.size}px, under 10 px`);
          if (m.lineTop < m.nameBottom - 1) failures.push(`${label}: the category line is drawn over the game's name`);
          if (m.nameClipped) failures.push(`${label}: the game's name sticks out of its half of the header (clipped)`);
          if (m.markClipped) failures.push(`${label}: the level badge sticks out of its half of the header (clipped)`);
          if (m.markOutside) failures.push(`${label}: the level badge is drawn past its half of the header`);
          if (m.markOnLine) failures.push(`${label}: the level badge is drawn over the category line`);
          if (m.leftOverRight) failures.push(`${label}: the name's half runs into the best and the menu`);
          if (m.markBottom > m.headerBottom + 1) failures.push(`${label}: the level badge is drawn below the header (${m.markBottom})`);
          if (shots) await page.screenshot({ path: `${shots}/intro-${c.type}-${viewport.name}${variant ? "-" + variant.replace(/\W+/g, "-").toLowerCase() : ""}.png`, clip: { x: 0, y: 0, width: viewport.w, height: 90 } });
````
