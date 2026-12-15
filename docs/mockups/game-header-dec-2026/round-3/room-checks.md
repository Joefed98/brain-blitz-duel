# Race, privacy and Overcharge

[Implementation plan](PLAN.md) · [Check index](CHECKS.md)

A tied group may change the displayed spacing only. These assertions cover rank, visibility, accessibility, protected game areas and the existing Overcharge contract.

## scripts/race-strip-check.tsx · 546142874

Preserve deterministic ordering, shared places and eligibility.

[L28–46](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L28-L46)

````tsx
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
````

Keep one dot per racer, your marker on top, one accessible label and the flag.

[L48–62](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L48-L62)

````tsx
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
````

Retain empty and reserved cases. In finals expose only the local dot with no place.

[L64–81](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L64-L81)

````tsx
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
````

Preserve feed subscriptions, precedence and cleanup.

[L82–110](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L82-L110)

````tsx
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
````

**Review.** The existing transform uses true progress directly and the live strip is pinned to 18 px. Keep tokens, reduced motion, non-interactivity and panel separation.

[L112–130](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/race-strip-check.tsx#L112-L130)

````tsx
// 4. The look and the mount.
const css = read("src/components/frame/race-strip.css");
const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
check(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(code), "the strip's CSS writes no colour of its own");
check(/translateX\(calc\(var\(--racer-at\) \* 100cqw\)\)/.test(code) && /transition: transform 150ms linear/.test(code) && !/@keyframes/.test(code), "dots move by transform only, with no keyframes");
check(/prefers-reduced-motion: reduce\)\s*\{\s*\.race-strip-dot\s*\{\s*transition: none/.test(code), "reduced motion makes the dots jump");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/height: 22px/.test(code), "the strip is 22 px tall in the Cabinet panel (its own row)");
const lineCss = read("src/components/frame/header-line.css").replace(/\/\*[\s\S]*?\*\//g, "");
check(/\.game-frame-line \.race-strip \{[^}]*height: 18px/.test(lineCss), "in the header's round line the strip is 18 px tall and takes no row of its own");
check(!/<button|onClick|tabIndex/.test(read("src/components/frame/RaceStrip.tsx")), "the strip is not interactive");
const shell = read("src/components/duel/PhoneShell.tsx");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check((shell.match(/<RaceStripSlot\b/g) ?? []).length === 1 && /<HeaderLine\b/.test(shell), "GameLayout draws the strip in the header's round line (HeaderLine) and once more in the Cabinet panel, never as its own row");
check(!/<RaceStripSlot type=/.test(shell), "no strip row after the header any more");
const dev = read("src/routes/dev-design.tsx");
check(/<RaceStripShowcase \/>/.test(dev), "/dev-design shows the strip");
const show = read("src/design/RaceStripShowcase.tsx");
check(/data-race-case="five"/.test(show) && /data-race-case="sixteen"/.test(show) && /data-race-case="alone"/.test(show), "the showcase has the five, sixteen and alone cases");
````

## scripts/live-feed-check.ts · 546142874

Keep progress, freshness, ordering and reader cleanup independent of drawing offsets.

[L30–57](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/live-feed-check.ts#L30-L57)

````tsx
/* ------------------------------------------------------------------ 1. the dark rule */
{
  const { liveDark } = await import("../src/lib/live/finalRound");
  const { isFinalRound } = await import("../src/components/moments/lastRoundSignal");
  const cases: [number, number][] = [[1, 6], [5, 6], [6, 6], [7, 6], [1, 1], [12, 12], [11, 12], [0, 6]];
  check(cases.every(([r, n]) => liveDark(r, n) === isFinalRound(r, n)), "liveDark is Lane B's isFinalRound, case for case");
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/&& !liveDark\(round, duel\.round_count \?\? TOTAL_ROUNDS\) \? round : null;/.test(route), "Apex's ghosts are off in the final round");
}

/* ------------------------------------------------------------------ 2. the racers */
{
  const { raceRacers } = await import("../src/lib/live/raceFeed");
  const { STALE_MS } = await import("../src/lib/live/budget");
  const input = { me: { key: "1", colour: "gold" }, seats: [{ key: "1", colour: "gold" }, { key: "2", colour: "blue" }, { key: "3", colour: "red" }], scoreMax: 200 };
  const heard = new Map([
    ["2", { packet: { k: "2", t: 1, sc: 100 }, at: 10_000 }],
    ["3", { packet: { k: "3", t: 1, sc: 50, pr: 800 }, at: 10_000 - STALE_MS }],
  ]);
  const r = raceRacers(input, 50, heard, 10_000, false);
  check(r[0]!.me === true && r[0]!.progress === 0.25 && r[0]!.colour === "gold", "your dot: your live score over the game's maximum, ringed");
  check(r.find((x) => x.id === "2")?.progress === 0.5, "a rival's dot from its packet's score");
  check(!r.some((x) => x.id === "3"), "a rival not heard from for 2.5 s leaves the strip");
  const fresh = new Map([["3", { packet: { k: "3", t: 1, sc: 50, pr: 800 }, at: 10_000 }]]);
  check(raceRacers(input, 50, fresh, 10_000, false).find((x) => x.id === "3")?.progress === 0.8, "progress along a course wins over score when sent");
  check(raceRacers(input, 50, heard, 10_000, true).length === 1, "dark: your own dot alone");
  check(raceRacers(input, null, new Map(), 0, false)[0]!.progress === 0 && raceRacers(input, 999, new Map(), 0, false)[0]!.progress === 1, "your dot before a reading sits at the start, and never past the flag");
}
````

[L159–177](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/live-feed-check.ts#L159-L177)

````tsx
    const stop = startRaceFeed(input(4), w.deps);
    check(w.opened.length === 1 && w.opened[0]!.topic === `room-live-${ROOM}:2` && JSON.stringify(w.opened[0]!.options) === JSON.stringify({ private: true, self: false }), "a private channel on the round's live topic");
    check(w.wanted() === 1, "it asks the stage for its live score");
    await w.advance(10_000);
    const sent = w.opened[0]!.sent;
    check(sent.length >= 10 && sent.length <= 11 && sent.every((p) => p.k === "1" && p.sc === 40), `4 players: 1 send a second (${sent.length} in 10 s), this seat's score`);
    w.opened[0]!.deliver!({ payload: { k: "2", t: 1_005_000, sc: 100 } });
    w.opened[0]!.deliver!({ payload: { k: "1", t: 1_005_000, sc: 200 } }); // own seat
    w.opened[0]!.deliver!({ payload: { k: "9", t: 1_005_000, sc: 10 } }); // not in the room
    w.opened[0]!.deliver!({ payload: { k: "3", t: 1_005_000, sc: 201 } }); // above the game's maximum
    w.opened[0]!.deliver!({ payload: { k: "2", t: 1_004_000, sc: 10 } }); // older than seat 2's last
    await w.advance(300);
    const last = w.strips[w.strips.length - 1]!;
    check(last.length === 2 && last.find((r) => r.id === "2")?.progress === 0.5 && last.find((r) => r.me)?.progress === 0.2, "a rival appears from its packet; your own, unknown, out-of-range and older packets never reach the strip");
    await w.advance(3_000);
    check(w.strips[w.strips.length - 1]!.length === 1, "a rival gone quiet for 2.5 s leaves the strip");
    stop();
    check(w.strips[w.strips.length - 1] === null && w.opened[0]!.closed && w.wanted() === 0 && w.timers() === 0, "stop: the strip cleared, the channel closed, the score released, no timer left");
  }
````

Preserve the final and hidden-finish restrictions, offline fallback and game coverage.

[L189–218](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/live-feed-check.ts#L189-L218)

````tsx
    const w = world();
    const stop = startRaceFeed(input(4, { round: 6, roundCount: 6 }), w.deps);
    await w.advance(5_000);
    check(w.opened.length === 0, "the final round opens no channel: nothing is sent or received");
    check(w.strips.length > 0 && w.strips.every((s) => s === null || (s.length === 1 && s[0]!.me === true)), "the final round's strip: your own dot alone");
    stop();
  }
  // A rated game's hidden final 20 %.
  {
    const w = world();
    const stop = startRaceFeed(input(2, { quietFromMs: 1_000_000 + 4_000 }), w.deps);
    w.opened[0]!.deliver!({ payload: { k: "2", t: 1_000_500, sc: 60 } });
    await w.advance(1_000);
    check(w.strips[w.strips.length - 1]!.length === 2, "before the hidden finish the rival shows");
    await w.advance(4_000);
    check(w.opened[0]!.closed && w.strips[w.strips.length - 1]!.length === 1, "from the hidden finish: the channel is closed and the rival cleared");
    const atClose = w.opened[0]!.sent.length;
    w.opened[0]!.deliver?.({ payload: { k: "2", t: 1_009_000, sc: 90 } });
    await w.advance(5_000);
    check(w.opened[0]!.sent.length === atClose && w.opened.length === 1 && w.strips[w.strips.length - 1]!.length === 1, "after it nothing is sent, a late packet is ignored, and no channel reopens");
    stop();
  }
  // No opener (automation): your dot is still fed.
  {
    const w = world();
    const stop = startRaceFeed(input(4), { ...w.deps, opener: null });
    await w.advance(1_000);
    check(w.opened.length === 0 && w.strips[w.strips.length - 1]!.length === 1, "without a channel your own dot is still fed");
    stop();
  }
````

[L221–238](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/live-feed-check.ts#L221-L238)

````tsx
/* ------------------------------------------------------------------ 4. wiring */
{
  // The strip is fed only for a game whose stage publishes its live score: Lane A's LIVE_SCORE_GAMES, which score-bug-check
  // proves against the stages. An arcade screen outside it would draw no strip (no stuck dots). Since Bonk, Tenfall and Pull!
  // publish (Joe's approval, 1 Dec 2026), there are none.
  const { ACTIVE_PUZZLE_TYPES, puzzleDef } = await import("../src/lib/duel/registry");
  const { LIVE_SCORE_GAMES } = await import("../src/lib/gameFrame/scoreBug");
  const outside = (ACTIVE_PUZZLE_TYPES as string[]).filter((t) => {
    const d = puzzleDef(t as never) as { category: string; arcadeRun?: unknown };
    return (d.arcadeRun || d.category === "arcade") && !LIVE_SCORE_GAMES.has(t as never);
  });
  check(outside.length === 0, `every arcade screen publishes a live score, so every one draws the strip (${outside.join(", ") || "none without"})`);
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/duel\?\.status === "in_progress" && me && me\.status !== "left" && phase === "puzzle" && puzzle && isArcadeScreenType\(puzzle\.type\) && LIVE_SCORE_GAMES\.has\(puzzle\.type\) && phaseStart !== null/.test(route), "the route feeds the strip only in a room's live arcade round of a game that publishes its score, for a player still in it");
  check(/scoreMax: liveScoreMax\(puzzle\.type\)/.test(route) && /quietFromMs: ratedMatchId \? ghostQuietFrom\(phaseStart, puzzleTimeLimitMs\(puzzle\)\) : null/.test(route), "each game's own maximum, and a rated game's hidden final 20 %");
  const feed = readFileSync("src/lib/live/raceFeed.ts", "utf8");
  check(/setRaceStripFeed\(racers \? \{ racers \} : null\)/.test(feed) && !/document\.|querySelector|className|style/.test(feed), "the feed writes only Lane A's store: no markup, class or style of its own");
}
````

## scripts/header-overcharge-check.tsx · 546142874

**Conflict.** The existing line, score glow, hidden strip and return styles specify the old bonus presentation.

[L32–55](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L32-L55)

````tsx
/* ------------------------------------------------------------------ 1. the look */
{
  const line = read("src/components/frame/header-line.css");
  const strip = read("src/components/frame/race-strip.css");
  const oc = rule(line, ".game-frame-line-oc");
  check(/color:\s*var\(--jz-gold-ink\)/.test(oc), "the line's text is Overcharge's gold (--jz-gold-ink)");
  check(/position:\s*absolute/.test(oc) && /line-height:\s*24px/.test(oc) && /height:\s*24px/.test(oc) && /top:\s*-3px/.test(oc), "the text is laid over the slot, 24 px centred on the 18 px line (no width or height of its own)");
  check(/text-align:\s*center/.test(oc) && /left:\s*0/.test(oc) && /right:\s*0/.test(oc), "the text is centred in the strip's slot");
  check(/font-size:\s*min\(var\(--jz-size-heading\),\s*[\d.]+cqw\)/.test(oc) && /font-weight:\s*var\(--jz-weight-bold\)/.test(oc), "the text is at the score's size (--jz-size-heading, Archivo 800), fitted down to the slot");
  check(/container:\s*frame-line-slot \/ inline-size/.test(rule(line, ".game-frame-line-slot")), "the slot is the text's container (its width fits the text)");
  // Changed with Joe's approval, 5 Dec 2026 (the no-"…" rule): the text fits (FitText) or takes two lines, never an ellipsis.
  check(!/text-overflow:\s*ellipsis/.test(oc) && /<FitText data-line-overcharge="" className="game-frame-line-oc">/.test(read("src/components/frame/HeaderLine.tsx")) && /line-height:\s*12px/.test(rule(line, ".game-frame-line-oc[data-fit-wrap]")), "the text is one line; too wide, it shrinks to 10 px, then takes two 12 px lines, never \"…\"");
  const slot = rule(line, ".game-frame-line-slot");
  check(/height:\s*18px/.test(slot) && /flex:\s*1 1 auto/.test(slot) && /min-width:\s*0/.test(slot), "the slot is the strip's place: 18 px, filling the line");
  check(/height:\s*52px/.test(rule(line, '.game-frame-header[data-header-layout="label"][data-header-style="mockup"]')), "the header is still 52 px");
  const held = rule(strip, ".race-strip[data-race-held]");
  check(/visibility:\s*hidden/.test(held) && !/display\s*:/.test(held), "the held strip is hidden by visibility (it keeps its width)");
  const ret = rule(strip, ".race-strip[data-race-return] .race-strip-dot");
  check(/transition:\s*transform 600ms/.test(ret), "the return glides 600 ms, transforms only");
  check(/\.race-strip\[data-race-calm\] \.race-strip-dot\s*\{\s*transition:\s*none/.test(strip), "with reduced motion the dots jump (the return included)");
  check(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.race-strip\[data-race-return\] \.race-strip-dot\s*\{\s*transition:\s*none/.test(strip), "the system's reduced motion stops the return's glide too");
  const { RACE_RETURN_MS } = await import("../src/components/frame/RaceStrip");
  check(RACE_RETURN_MS === 600, "RACE_RETURN_MS is the CSS's 600 ms");
}
````

Current render setup, slot selectors, bonus driver and dot readers used to check that behaviour.

[L57–119](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L57-L119)

````tsx
/* ------------------------------------------------------------------ 2–4. in happy-dom */
{
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "https://joulz.uk/duel/ABCD", width: 390, height: 844 });
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent"] as const) {
    const value = (win as unknown as Record<string, unknown>)[key];
    const bind = typeof value === "function" && !/^[A-Z]/.test(key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
  }
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  let reduced = false;
  const media = (query: string) => ({ matches: reduced && /reduce/.test(query), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  Object.defineProperty(globalThis, "matchMedia", { configurable: true, writable: true, value: media });
  (win as unknown as { matchMedia: unknown }).matchMedia = media;

  const React = await import("react");
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { HeaderLine } = await import("../src/components/frame/HeaderLine");
  const { RaceStripContext, RACE_RETURN_MS } = await import("../src/components/frame/RaceStrip");
  const { ScoreBug, ScorePlaceContext } = await import("../src/components/frame/ScoreBug");
  const oc = await import("../src/lib/feel/overcharge");
  type Racer = import("../src/lib/gameFrame/raceStrip").RaceStripRacer;

  const settle = async (ms = 20) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
  const WINDOW = { from: 900, to: 1380 };
  const at = async (tick: number) => act(async () => oc.overchargeFrame("breaker", { tick, oc: WINDOW }, false));

  const racersAt = (p: number[]): Racer[] => p.map((progress, i) => ({ id: String(i + 1), colour: `var(--jz-player-${i})`, progress, me: i === 0 }));
  const dotsOf = (root: ParentNode) => [...root.querySelectorAll("[data-race-dot]")].map((d) => (d as HTMLElement).style.getPropertyValue("--racer-at"));

  async function scene(o: { arcade: boolean; room: boolean; final: boolean; racers: Racer[] }) {
    const host = document.createElement("div");
    host.setAttribute("data-game-stage", "");
    document.body.appendChild(host);
    const root = createRoot(host as unknown as Element);
    let racers = o.racers;
    const draw = () =>
      root.render(
        React.createElement(
          RaceStripContext.Provider,
          { value: { racers, reserve: false } },
          React.createElement(HeaderLine, { arcade: o.arcade, room: o.room, final: o.final }),
          React.createElement(ScorePlaceContext.Provider, { value: "header" }, React.createElement("div", { "data-header-bug": "" }, React.createElement(ScoreBug, { value: null }))),
          React.createElement(ScorePlaceContext.Provider, { value: "panel" }, React.createElement("div", { "data-panel-bug": "" }, React.createElement(ScoreBug, { value: null }))),
        ),
      );
    await act(async () => draw());
    return {
      host,
      move: async (next: Racer[]) => {
        racers = next;
        await act(async () => draw());
      },
      close: async () => {
        await act(async () => root.unmount());
        host.remove();
      },
    };
  }

  const text = (host: Element) => host.querySelector("[data-line-overcharge]")?.textContent ?? "";
  const strip = (host: Element) => host.querySelector("[data-race-strip]") as HTMLElement | null;
````

**Conflict.** Two- and sixteen-player rooms expect hidden, stationary racers, text and a score attribute followed by a return glide.

[L121–148](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L121-L148)

````tsx
  for (const players of [2, 16]) {
    const tag = `room, ${players} players`;
    reduced = false;
    oc.resetOverchargeForTest();
    const before = racersAt(Array.from({ length: players }, (_, i) => 0.2 + (i * 0.6) / players));
    const after = racersAt(Array.from({ length: players }, (_, i) => 0.8 - (i * 0.6) / players));
    const s = await scene({ arcade: true, room: true, final: false, racers: before });
    check(!!strip(s.host) && !strip(s.host)!.hasAttribute("data-race-held") && text(s.host) === "", `${tag}: before the window the strip shows and the line has no text`);
    check(dotsOf(s.host).length === players, `${tag}: before the window every player's dot is drawn (${dotsOf(s.host).length})`);
    const shown = dotsOf(s.host).join();

    await at(1000);
    check(/^Double points · \d+s$/.test(text(s.host)), `${tag}: during the window "Double points · Ns" stands on the line (${text(s.host)})`);
    check(!!strip(s.host) && strip(s.host)!.hasAttribute("data-race-held") && strip(s.host)!.getAttribute("aria-hidden") === "true", `${tag}: during the window the strip is held: still in the markup, hidden and aria-hidden`);
    await s.move(after);
    check(dotsOf(s.host).join() === shown, `${tag}: during the window the dots stay where they were as the racers move`);
    check(!s.host.querySelector("[data-header-bug] [data-score-overcharge]"), `${tag}: the header's score bug draws no sub-line`);
    check(!!s.host.querySelector("[data-panel-bug] [data-score-overcharge]"), `${tag}: the computer's panel keeps its sub-line`);
    check(!!s.host.querySelector('[data-header-bug] [data-overcharge=""]'), `${tag}: the score's fine line still glows in the header`);

    await at(1400);
    check(text(s.host) === "" && !strip(s.host)!.hasAttribute("data-race-held"), `${tag}: after the window the text is gone and the strip is back`);
    check(dotsOf(s.host).join() !== shown && dotsOf(s.host).length === players, `${tag}: after the window the dots are at their new places`);
    check(strip(s.host)!.hasAttribute("data-race-return"), `${tag}: after the window the dots glide to their new places`);
    await settle(RACE_RETURN_MS + 60);
    check(!strip(s.host)!.hasAttribute("data-race-return"), `${tag}: the glide ends after ${RACE_RETURN_MS} ms`);
    await s.close();
  }
````

Preserve reduced motion. The old return state is unnecessary when the strip never hides.

[L150–163](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L150-L163)

````tsx
  // Reduced motion: the dots appear in place.
  {
    reduced = true;
    oc.resetOverchargeForTest();
    const s = await scene({ arcade: true, room: true, final: false, racers: racersAt([0.3, 0.5]) });
    await settle();
    await at(1000);
    await s.move(racersAt([0.6, 0.4]));
    await at(1400);
    await settle();
    check(!strip(s.host)!.hasAttribute("data-race-return") && strip(s.host)!.hasAttribute("data-race-calm"), "reduced motion: after the window the dots appear in place (no glide)");
    await s.close();
    reduced = false;
  }
````

**Conflict.** Keep the private dot but review the expected order, hold and bonus text.

[L165–175](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L165-L175)

````tsx
  // 3. The final round.
  {
    oc.resetOverchargeForTest();
    const s = await scene({ arcade: true, room: true, final: true, racers: racersAt([0.3, 0.5, 0.7]) });
    await at(1000);
    const line = s.host.querySelector("[data-header-line]");
    const order = [...(line?.querySelectorAll("[data-final-round-tag], .final-round-tag, [data-race-strip], [data-line-overcharge]") ?? [])].map((e) => (e.hasAttribute("data-race-strip") ? "strip" : e.hasAttribute("data-line-overcharge") ? "text" : "tag"));
    check(order.join() === "tag,strip,text", `final round: FINAL ROUND, then the held strip, then the text (${order.join()})`);
    check(dotsOf(s.host).length === 1 && strip(s.host)!.hasAttribute("data-race-held"), "final round: your own dot only, held");
    await s.close();
  }
````

**Conflict.** Practice and Daily currently gain a temporary line for bonus text.

[L177–191](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/header-overcharge-check.tsx#L177-L191)

````tsx
  // 4. Practice and the Daily: no strip.
  for (const room of [false]) {
    for (const tag of ["Practice", "the Daily"]) {
      oc.resetOverchargeForTest();
      const s = await scene({ arcade: true, room, final: false, racers: [] });
      check(!s.host.querySelector("[data-header-line]"), `${tag}: no line before the window`);
      await at(1000);
      check(/^Double points · \d+s$/.test(text(s.host)) && !strip(s.host), `${tag}: during the window the text alone sits on the line`);
      await at(1400);
      check(!s.host.querySelector("[data-header-line]"), `${tag}: no line after the window`);
      await s.close();
    }
  }
  oc.resetOverchargeForTest();
}
````

## scripts/strip-fit-check.ts · 546142874

**Conflict.** The harness reads Double points from the header and Final round from its text. Retain the world bounds, fed/unfed parity and privacy assertions.

[L107–129](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L107-L129)

````tsx
    const mod = (await import(/* @vite-ignore */ "/src/lib/gameFrame/raceStripFeed.ts")) as { setRaceStripFeed: (f: unknown) => void };
    mod.setRaceStripFeed(r ? { racers: r } : null);
  }, racers);
  await page.waitForTimeout(120);
};
const dots = (page: Page) => page.evaluate(() => document.querySelectorAll("[data-game-frame-header] [data-race-dot], [data-race-strip] [data-race-dot]").length);
const overcharge = async (page: Page, on: boolean) => {
  await page.evaluate(async (go) => {
    const win = window as unknown as { __ocTimer?: number };
    if (win.__ocTimer) clearInterval(win.__ocTimer);
    const mod = (await import(/* @vite-ignore */ "/src/lib/feel/overcharge.ts")) as { overchargeFrame: (g: string, s: object, over: boolean) => void; resetOverchargeForTest: () => void };
    if (!go) {
      mod.resetOverchargeForTest();
      return;
    }
    const type = document.querySelector("[data-game-stage]")?.closest("[data-game-type]")?.getAttribute("data-game-type") ?? "breaker";
    const frame = () => mod.overchargeFrame(type, { tick: 1000, oc: { from: 900, to: 1380 } }, false);
    frame();
    win.__ocTimer = window.setInterval(frame, 200) as unknown as number;
  }, on);
  await page.waitForTimeout(250);
};
const headerText = (page: Page) => page.evaluate(() => document.querySelector("[data-game-frame-header]")?.textContent ?? "");
````

[L145–186](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/strip-fit-check.ts#L145-L186)

````tsx
        const [type, w, h] = job;
        const tag = `${type} ${w}×${h}`;
        try {
          const page = await open(browser, server.origin, type, w, h, 2);
          await feed(page, null);
          const base = await world(page);
          if (!base) {
            failures.push(`${tag}: no world box`);
            await page.context().close();
            continue;
          }
          await feed(page, RACERS);
          const fedDots = await dots(page);
          const fed = await world(page);
          await overcharge(page, true);
          const ocShown = /Double points/.test(await headerText(page));
          const ocFed = await world(page);
          await feed(page, null);
          const ocBare = await world(page);
          await overcharge(page, false);
          await page.context().close();
          measured += 4;
          if (fedDots < 2) failures.push(`${tag}: the fed strip drew ${fedDots} dots`);
          if (!same(fed, base)) failures.push(`${tag}, normal round: the world changed with the strip fed (${show(base)} → ${show(fed)})`);
          if (!ocShown) failures.push(`${tag}: Overcharge's "Double points" line didn't show`);
          if (!same(ocFed, base)) failures.push(`${tag}, Overcharge, strip fed: the world changed (${show(base)} → ${show(ocFed)})`);
          if (!same(ocBare, base)) failures.push(`${tag}, Overcharge, strip unfed: the world changed (${show(base)} → ${show(ocBare)})`);

          const last = await open(browser, server.origin, type, w, h, ROUNDS);
          await feed(last, null);
          const finalBare = await world(last);
          await feed(last, RACERS);
          const finalDots = await dots(last);
          const finalFed = await world(last);
          const finalShown = /final round/i.test(await headerText(last));
          await last.context().close();
          measured += 2;
          if (finalDots > 1) failures.push(`${tag}, final round: ${finalDots} dots drawn (only your own may show)`);
          if (!finalShown) failures.push(`${tag}, final round: the header doesn't say it is the final round`);
          if (!same(finalBare, base)) failures.push(`${tag}, final round, strip unfed: the world changed (${show(base)} → ${show(finalBare)})`);
          if (!same(finalFed, base)) failures.push(`${tag}, final round, strip fed: the world changed (${show(base)} → ${show(finalFed)})`);
          console.log(`  ${tag}: ${show(base)}, the same in all six states`);
````

## scripts/moments-final-check.tsx · 546142874

Preserve final-round signals, tag wording and the header rule. The short visible Final label needs review.

[L108–124](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/moments-final-check.tsx#L108-L124)

````tsx
check(/isFinalRound\(round, duel\.round_count \?\? TOTAL_ROUNDS\) &&\s*\(phase === "round_title" \|\| phase === "intro" \|\| phase === "puzzle" \|\| phase === "reveal"\)/.test(route) && /setFinalRoundActive\(finalNow\);\s*return \(\) => setFinalRoundActive\(false\);/.test(route), "the room route sets the signal from the final round's title through its reveal and clears it on leaving");
check(/duel\?\.status === "in_progress"/.test(route.slice(route.indexOf("const finalNow"), route.indexOf("const finalNow") + 200)), "never outside a room in progress (the lobby, the finish)");
check(/label=\{`Round \$\{round\} of \$\{duel\.round_count \?\? TOTAL_ROUNDS\}`\}\s*\{\.\.\.finalLabel\}/.test(route) && /const finalLabel: \{ label\?: React\.ReactNode \} = richMoments && isFinalRound\(round, duel\.round_count \?\? TOTAL_ROUNDS\) \? \{ label: <FinalRoundTag \/> \} : \{\};/.test(route), "the in-round header's label stays \"Round n of N\" (room-rounds-check's line) and the gold tag overrides it on the final round (the rich moments)");
// 6. One source of truth.
const run = read("src/components/async/AsyncRun.tsx");
check(/import \{ setFinalRound \} from "@\/lib\/feel\/finalRound";/.test(route) && /setFinalRound\(finalNow && phase === "puzzle" \? \{ mode: "room"/.test(route) && /return \(\) => setFinalRound\(null\);/.test(route), "the room route calls lane C's setFinalRound (room mode) while the final round is live, and clears it");
check(/useFinalRoundSound\(finalNow\);/.test(route) && !/useFinalRoundSound\([^)]*round_count/.test(route) && (route.match(/useFinalRoundSound\(/g) ?? []).length === 1, "the room route feeds lane D's useFinalRoundSound with the signal, once, not its own round >= round_count");
check(/isFinalRound\(stepRound, roundCount\)/.test(run) && /setFinalRoundActive\(finalNow\);/.test(run) && /setFinalRound\(finalNow && step\.kind === "puzzle" \? \{ mode: "daily"/.test(run) && /return \(\) => setFinalRound\(null\);/.test(run), "the Daily's run extends the signal to its last round and calls setFinalRound (daily mode) while it is live");
// Changed with Joe's approval, 6 Dec 2026 (Lane D crowd removal: the Daily's crowd bed is gone, so only the hook is asserted).
check(/useFinalRoundSound\(finalNow\);/.test(run) && (run.match(/useFinalRoundSound\(/g) ?? []).length === 1, "the Daily's run feeds lane D's hook from its one value");
check(!/(score|result|standing)/i.test(run.slice(run.indexOf("const finalNow"), run.indexOf("const finalNow") + 420)), "the signal reads no score, result or standing");

const tagHtml = renderToStaticMarkup(<FinalRoundTag />);
check(/>FINAL ROUND</.test(tagHtml) && tagHtml.length < 120, "the tag reads FINAL ROUND");
const tagCss = strip(read("src/components/moments/roundStrip.css"));
check(/\.final-round-tag \{[^}]*--jz-gold-ink[^}]*\}/.test(tagCss), "FINAL ROUND is gold");
check(/html\[data-final-round\] \[data-game-frame-header\][^{]*\{[^}]*box-shadow:\s*0 1px 0 /.test(tagCss), "a fine gold line under the header for the whole round: a box-shadow, so no layout moves");
````

## scripts/app-moments-check.tsx · 546142874

Keep status figures and finished pings clear of the header. The timer-bar exclusion and sibling hiding assume the old layout.

[L196–207](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/app-moments-check.tsx#L196-L207)

````tsx
/* 5. Phone panel and the finished strip. */
{
  const gfx = read("src/polish-layout/game-fx.css");
  check(/\[data-round-layout\]\[data-phone-status\] \.game-goal-text,\s*\[data-round-layout\]\[data-phone-status\] \[data-goal-progress\],\s*\[data-round-layout\]\[data-phone-status\] \[data-game-stage\] \[data-hud-pills\]\[data-phone-mirrored\] \{\s*visibility: hidden;/.test(gfx), "the board's own figures are hidden only while the phone panel shows them (pills under the board stay)");
  const panel = read("src/components/duel/ArenaGamePanel.tsx");
  check(/export const PHONE_STATUS_MIN_PX = 72;/.test(panel) && /const shown = room >= PHONE_STATUS_MIN_PX;/.test(panel), "the panel shows only where there is room");
  check(/plate\.closest\("\[data-arena\]"\)/.test(panel), "never in the arena (the side panel has it)");
  check(/\[data-frame="puzzle"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*inset: auto 12px auto 12px;\s*top: calc\(100% \+ 2px\);/.test(gfx), "a puzzle's finished strip sits under the header (below the timer bar)");
  check(/\[data-frame="arcade"\] > \.game-frame-header \[data-header-left\] > \[data-finished-ping\] \{\s*bottom: 10px;/.test(gfx), "an arcade's strip ends above the bar");
  check(/\[data-frame="arcade"\] > \.game-frame-header \[data-header-left\]:has\(> \[data-finished-ping\]\) > :not\(\[data-finished-ping\]\) \{\s*visibility: hidden;/.test(gfx), "the lines under an arcade's strip are hidden while it shows");
  check(/keep\.push\(box\(el, "timer bar"\)\)/.test(read("scripts/room-extras-check.ts")), "room-extras-check keeps the strip off the timer bar");
}
````

## scripts/finished-pings-check.ts · 546142874

Preserve anonymous, non-interactive finish notices and their room route mount.

[L132–141](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/finished-pings-check.ts#L132-L141)

````tsx
  })) as unknown as DuelPlayerRow[];
  const pings = finishedThisRound(leaky, 2, 1);
  check(pings.length === 2, "two others finished");
  for (const p of pings) check(JSON.stringify(Object.keys(p).sort()) === '["name","slot"]', `a ping holds only slot and name (${Object.keys(p)})`);
  const html = renderToStaticMarkup(createElement(FinishedPingStrip, { pings, looks: resolvePlayerLooks(leaky) }));
  check(!/137|SECRET|4321|correct|points|score/i.test(html), `the strip shows no result data: ${html}`);
  check(html.includes("Ali and Jo finished") && html.includes("✓"), `the strip reads "Ali and Jo finished ✓": ${html}`);
  check(/data-player-badge/.test(html), "the strip shows each player's badge (colour and icon)");
  check(/role="status"/.test(html) && /pointer-events-none absolute/.test(html), "the strip is a status line laid over its header area");
  check(renderToStaticMarkup(createElement(FinishedPingStrip, { pings: [], looks: new Map() })) === "", "no pings, no strip");
````

[L211–216](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/finished-pings-check.ts#L211-L216)

````tsx
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/useFinishedPings\(players, round, mySlot, duel\?\.status === "in_progress" && phase === "puzzle", stateKey\)/.test(route), "the room pings only in its live puzzle phase");
  // The game frame (Polish 2, 24 Oct 2026): every live round lays the ping over the header's left half (name and context).
  check(/ping=\{pingStrip\}/.test(route), "live rounds lay the ping over the frame header's name and context");
  for (const file of ["src/routes/practice.tsx", "src/routes/replay-lab.tsx"])
    check(!/FinishedPing|finishedPings/.test(readFileSync(file, "utf8")), `${file} never shows pings`);
````

## scripts/room-extras-check.ts · 546142874

Keep finished notices off the timer, controls, notch and game area. A missing bar makes the bar-specific selector vacuous.

[L139–158](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/room-extras-check.ts#L139-L158)

````tsx
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, what };
  };
  const ping = document.querySelector("[data-finished-ping]");
  const keep: Box[] = [];
  const region = document.querySelector("[data-game-region]");
  if (region) keep.push(box(region, "play area"));
  for (const el of document.querySelectorAll("[role='timer'], [data-arcade-timer]")) keep.push(box(el, "timer"));
  // The timer bar (Joe, 15 Nov 2026: the strip never over it) runs along the header's foot, outside the timer's own box.
  for (const el of document.querySelectorAll(".game-timer-bar")) keep.push(box(el, "timer bar"));
  for (const el of document.querySelectorAll("button, [role='button'], [data-sound-controls]"))
    if (!ping?.contains(el)) keep.push(box(el, (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim().slice(0, 20) || "control"));
  const stage = document.querySelector("[data-game-stage]");
  return {
    ping: ping ? { ...box(ping, "ping"), text: ping.textContent ?? "" } : null,
    keep: keep.filter((b) => b.w > 0 && b.h > 0),
    stage: stage ? box(stage, "stage") : null,
  };
}
const overlap = (a: Box, b: Box) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
````

[L190–219](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/room-extras-check.ts#L190-L219)

````tsx
          await page.waitForTimeout(1200);
          const before = await page.evaluate(geometry);
          if (before.ping) fails.push("a ping showed before anyone finished this round");
          // Others finish (one in a 2-player room, two together in a 4-player room).
          await page.evaluate((n) => {
            const H = (window as unknown as { __harness: { update: (f: (r: { players: { player_slot: number; submitted_round: number }[] }) => void) => void } }).__harness;
            H.update((r) => {
              r.players = r.players.map((p) => (p.player_slot >= 2 && p.player_slot <= 1 + n ? { ...p, submitted_round: 2 } : p));
            });
          }, players === 2 ? 1 : 2);
          await page.waitForSelector("[data-finished-ping]", { timeout: 5_000 });
          await page.waitForTimeout(350);
          const shown = await page.evaluate(geometry);
          const want = players === 2 ? "Ali finished" : "Ali and Jo finished";
          if (!shown.ping) fails.push("no ping");
          else {
            if (!shown.ping.text.includes(want)) fails.push(`ping reads "${shown.ping.text}", want "${want}"`);
            if (/\d/.test(shown.ping.text)) fails.push(`ping shows a number: "${shown.ping.text}"`);
            if (shown.ping.y < device.top - 0.5) fails.push(`ping under the notch (y ${shown.ping.y})`);
            for (const k of shown.keep) if (overlap(shown.ping, k)) fails.push(`ping overlaps ${k.what} (${JSON.stringify(k)})`);
          }
          if (!same(before.stage, shown.stage)) fails.push(`the play area moved when the ping appeared (${JSON.stringify(before.stage)} → ${JSON.stringify(shown.stage)})`);
          if (SHOTS) await page.screenshot({ path: `${SHOTS}/ping-${c.type}-${players}p-${device.key}.png`, clip: { x: 0, y: 0, width: device.w, height: 200 } });
          await page.waitForTimeout(3600);
          const after = await page.evaluate(geometry);
          if (after.ping) fails.push("the ping did not clear");
          if (!same(before.stage, after.stage)) fails.push("the play area moved when the ping cleared");
          if (errors.length) fails.push(`page errors: ${[...new Set(errors)].slice(0, 2).join(" | ")}`);
        } catch (error) {
          fails.push(String((error as Error).message ?? error).split("\n")[0]!);
````

## scripts/overcharge-check.tsx · 546142874

Preserve the underlying bonus state, cues and shutdown. A separate event announcement must not retrigger these effects.

[L116–217](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/overcharge-check.tsx#L116-L217)

````tsx
// Lane A's header reads Overcharge through useOvercharge() (Joe, 29 Nov 2026: no in-game pill); a probe renders it.
const seen: { active: boolean; build: boolean; msLeft: number }[] = [];
function Probe() {
  const v = useOvercharge();
  seen.push(v);
  return React.createElement("i", { id: "oc-probe", "data-active": String(v.active), "data-build": String(v.build), "data-ms": String(v.msLeft) });
}
void layerRef;
await act(async () => root.render(React.createElement(React.Fragment, null, React.createElement(ScreenEdge), React.createElement(Probe))));
const probe = () => document.getElementById("oc-probe")!.dataset;
const idleView = () => probe()["active"] === "false" && probe()["build"] === "false" && probe()["ms"] === "0";
const holds: string[] = [];
const offHold = E.onEdgeHold((e) => holds.push(`${e.tone}:${e.mode}`));
// Changed with Joe's approval, 1 Dec 2026 (merging main e295fed3: main plays Overcharge's sounds through playCueSlot, which announces no "duelz-sound" event, so #525's soundCue assertions are dropped for main's lines).
const cues: string[] = [];
const playCue = sound.playCueSlot;
void playCue;

async function run(game: string, ticks: number[], oc: { from: number; to: number } | undefined, overAt = Infinity) {
  const observe = arcadeFeedback({ game });
  // Paced as play is: the haptics keep 150 ms between moments (lib/haptics.ts HAPTIC_GAP_MS).
  for (const t of ticks) {
    await act(async () => observe({ tick: t, oc, lives: 3 }, t >= overAt));
    await new Promise((r) => setTimeout(r, H.HAPTIC_GAP_MS + 20));
  }
}
const beat = (name: "charge" | "powerDown") => [...(H.HAPTIC_PATTERNS[name] as readonly number[])];
const count = (p: number[]) => vibrations.filter((v) => JSON.stringify(v) === JSON.stringify(p)).length;
const fresh = () => {
  vibrations.length = 0;
  holds.length = 0;
  played.length = 0;
  H.resetHapticsForTest();
  F.resetOverchargeForTest();
};

forceFeelLive(true);
fresh();
await run("breaker", [800, 950], w);
check(count(beat("charge")) === 1 && holds.join() === "gold:build", "the warning: the charge haptic, the gold edge building");
// Pill assertions removed with Joe's approval, 30 Nov 2026 (the 2× now lives in lane A's header)
const pill = () => document.querySelector(".feel-oc, .feel-oc-pill");
check(probe()["build"] === "true" && probe()["active"] === "false" && probe()["ms"] === String(Math.ceil(((w.from - 950) * 1000) / 60 / 100) * 100), `useOvercharge in the build-up: build, the time until it opens (${probe()["ms"]} ms)`);
check(!pill(), "no in-game pill (Joe, 29 Nov 2026)");
await run("breaker", [1001, 1240], w);
check(holds.join() === "gold:build,gold:on", "the window: the steady gold edge");
check(document.querySelector<HTMLElement>(".feel-edge-hold")?.dataset["mode"] === "on", "…held on the shared edge");
check(probe()["active"] === "true" && probe()["build"] === "false" && probe()["ms"] === "4000", `useOvercharge in the window: active, the time left in it (${probe()["ms"]} ms, half the window)`);
check(seen.every((v) => v.msLeft % 100 === 0), "msLeft moves in tenths of a second (ten renders a second at most)");
{
  const before = seen.length;
  await run("breaker", [1240], w);
  check(seen.length === before, "the same frame again: no new render (the same view object)");
}
check(!pill(), "…and still no pill");
void P;
played.length = 0;
await run("breaker", [1391], w);
const ending = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-hold"));
const peaks = ending?.frames.filter((k) => k.opacity === 0.9).length ?? 0;
check(holds.at(-1) === "gold:ending" && peaks === 3 && ending?.frames.at(-1)?.opacity === 0 && ending.options.duration === F.OC_END_TICKS * (1000 / 60), `the last ${F.OC_END_TICKS / 60} s: three slow bright–dim pulses, then off (${peaks} peaks)`);
await run("breaker", [1481], w);
check(count(beat("powerDown")) === 1 && holds.at(-1) === "gold:off" && idleView(), "the end: the power-down haptic, the edge off, useOvercharge idle");

fresh();
reduced = true;
await run("matchup", [800, 950, 1001, 1391], w);
const calm = played.filter((p) => (p.el as HTMLElement).classList.contains("feel-edge-hold")).at(-1);
check(!!calm && calm.frames.length === 4 && calm.options.easing === "steps(1, end)" && calm.frames.every((k, i, a) => i === 0 || (k.opacity as number) < (a[i - 1]!.opacity as number)), "reduced motion: three gentle steps down, no flashes");
reduced = false;
await run("matchup", [1481], w);

fresh();
await run("skyline", [800, 950, 1001, 1100], w, 1100);
check(count(beat("powerDown")) === 1 && holds.at(-1) === "gold:off" && idleView(), "a run ending inside the window ends it (useOvercharge idle)");
fresh();
await run("skyline", [1001, 1100], w);
check(probe()["active"] === "true", "mid-window…");
await act(async () => new Promise((r) => setTimeout(r, F.OVERCHARGE_STALE_MS + 100)));
check(idleView(), "…the stage gone (no frame for a second): useOvercharge idle");

/* 4. nothing where it shouldn't be */
fresh();
await run("breaker", [800, 950, 1001, 1391, 1481], undefined);
check(vibrations.length === 0 && holds.length === 0 && idleView(), "a round without a window (an older stamp): nothing, useOvercharge idle");
fresh();
forceFeelLive(false);
await run("breaker", [800, 950, 1001], w);
check(vibrations.length === 0 && !holds.some((h) => h !== "gold:off") && idleView(), "off a live board (a demo, a replay, a reveal): no haptic, no glow, useOvercharge idle");
{
  const fx = (await import("node:fs")).readFileSync(new URL("../src/components/duel/FxLayer.tsx", import.meta.url), "utf8");
  const css = (await import("node:fs")).readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
  check(!/OverchargePill/.test(fx) && !/\.feel-oc\b/.test(css), "nothing in the play area: no pill component mounted, no pill styles");
}
forceFeelLive(true);
fresh();
sound.hushForDemo(true);
E.edgeHold("gold", "on");
sound.hushForDemo(false);
check(holds.length === 0, "an intro demo: the edge holds nothing");
check(sound.playCueSlot("shared.overchargeStart") === false && sound.playCueSlot("shared.overchargeEnd") === false, "the sound slots are asked for and silent until lane D's files");
void cues;
````

## scripts/feel-final-check.tsx · 546142874

Keep the final ambience away from the header and protected game objects.

[L55–60](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-final-check.tsx#L55-L60)

````tsx
// The page: a header, a stage with its play area (an arcade world) and Gemstone-like scoreboard rows inside it.
const BOXES: Record<string, { x: number; y: number; w: number; h: number }> = {
  header: { x: 0, y: 0, w: 375, h: 60 },
  stage: { x: 0, y: 60, w: 375, h: 607 },
  arena: { x: 20, y: 64, w: 335, h: 560 },
};
````

[L118–118](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-final-check.tsx#L118-L118)

````tsx
document.body.innerHTML = `<div data-game-frame-header data-box="header"></div><div id="mount"></div><div data-game-stage data-box="stage"><div data-arena-slot><div data-game-arena data-box="arena"></div></div></div>`;
````

[L140–147](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-final-check.tsx#L140-L147)

````tsx
  const cuts = fills.filter((c) => c.comp === "destination-out").map((c) => (c.args as number[]).join(","));
  const a = BOXES["arena"]!;
  const h = BOXES["header"]!;
  check(darks.length >= 2 && dark!.alpha === FEEL_TIMINGS.finalRound.spotlightSurround && dark!.alpha >= 0.5 && darks[1]!.alpha === FEEL_TIMINGS.finalRound.spotlightDark && darks[1]!.alpha > dark!.alpha, `clearly visible (Joe, 30 Nov 2026): the surround falls away (${dark?.alpha} of the scrim), deepening to the corners (${darks[1]?.alpha})`);
  check(cuts.includes([a.x, a.y, a.w, a.h].join(",")), "the play area is cut out whole: no play element is darkened");
  check(cuts.includes([a.x - 20000, a.y, a.w, a.h].join(",")), "…its edge softened outwards only (the feather lies outside it)");
  check(cuts.includes([h.x, h.y, h.w, h.h].join(",")), "the header is cut out too");
}
````

[L165–168](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-final-check.tsx#L165-L168)

````tsx
  check(at(0.02)!.alpha < at(0.2)!.alpha && at(0.95)!.alpha < at(0.5)!.alpha && at(0.999)!.alpha < 0.05 && F.emberAt(e, e.life, 667) === null, "each fades in, then gently out to nothing");
  check(at(0)!.y >= 667 && at(0.5)!.y < at(0.1)!.y && list.every((x) => x.rise <= 667 * T.emberRise[1]), "rising from the bottom edge, never past its share of the screen");
  check(F.inClear(10, 10, [BOXES["header"]!]) && !F.inClear(100, 400, [BOXES["header"]!]), "the kept-clear test");
  // A board that fills the screen (Gemstone, pilot.ts embersIn "margins"): the side margins and the strip under it only.
````

[L194–199](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-final-check.tsx#L194-L199)

````tsx
  const foot = { x: a.x, y: a.y + a.h * 0.86, w: a.w, h: a.h * 0.14 }; // Gemstone's goals rows (pilot.ts hudBottom 0.14)
  const inBox = (x: number, y: number, b: { x: number; y: number; w: number; h: number }) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  check(cores.length > 0, `embers drawn (${cores.length / 2} ember frames)`);
  check(cores.every(([x, y]) => !inBox(x!, y!, BOXES["header"]!)), "never over the header");
  check(cores.every(([x, y]) => !inBox(x!, y!, foot)), "never over the game's own scoreboard rows");
  const perFrame = calls.reduce<number[]>((acc, c) => (c.op === "clearRect" ? [...acc, 0] : c.op === "arc" && acc.length ? [...acc.slice(0, -1), acc.at(-1)! + 0.5] : acc), []);
````

## scripts/ui-sounds-check.tsx · 546142874

Preserve the tap sound for header controls.

[L98–102](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/ui-sounds-check.tsx#L98-L102)

````tsx
    <div data-game-arena><button id="art">Cell</button></div>
    <div class="game-screen"><div class="board"><button id="play-area">Tile</button></div>
      <div data-game-frame-header><button id="frame-help">?</button></div></div>
    <div id="text">just text</div>
  </main>`;
````

[L119–121](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/ui-sounds-check.tsx#L119-L121)

````tsx
check((await sounds("link")) === "tap", "a link taps");
check((await sounds("tab")) === "tap", "a tab taps");
check((await sounds("frame-help")) === "tap", "a game screen's header chrome taps");
````

## scripts/help-scroll-check.tsx · 546142874

Preserve the live layout fixture and modal coverage, scroll isolation and usable close action.

[L78–96](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/help-scroll-check.tsx#L78-L96)

````tsx
    <PhoneShell constrained gameScreen gameType={type}>
      <GameLayout
        label="PRACTICE"
        title={puzzleDef(type).name}
        help={<PuzzleHelpButton onClick={() => undefined} />}
        timer={<TimerBar msRemaining={30_000} totalMs={60_000} active />}
        overlay={<PuzzleHelp type={type} open onClose={() => undefined} />}
      >
        <div data-stage-column="2" className="flex min-h-0 flex-1 flex-col gap-2">
          <div
            data-play-area=""
            data-game-arena="board"
            className="puzzle-board flex-1 bg-card"
            style={{ touchAction: "none" }}
          />
          <div data-game-controls="actions" className="h-12 shrink-0" />
        </div>
      </GameLayout>
    </PhoneShell>,
````

[L177–187](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/help-scroll-check.tsx#L177-L187)

````tsx
      document.querySelector("[data-help-scroll]")!.appendChild(filler);
    });
  const before = await measure();
  checked++;
  if (!before.scroller) return fail(`${tag}: no help sheet body`);
  if (!onScreen(before.close))
    return fail(`${tag}: close button not fully on screen (${JSON.stringify(before.close)})`);
  if (!before.covered) fail(`${tag}: the game behind the sheet still takes taps`);
  const s = before.scroller;
  if (s.y + s.h > HEIGHT + 0.5)
    fail(`${tag}: sheet runs off the bottom (${Math.round(s.y + s.h)} px)`);
````

[L213–222](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/help-scroll-check.tsx#L213-L222)

````tsx
  if (!after.scroller || after.scroller.scrollTop <= 0)
    fail(
      `${tag}: overflowing sheet did not scroll by touch (${s.scrollHeight}/${s.clientHeight} px)`,
    );
  if (!onScreen(after.close)) fail(`${tag}: close button left the screen after scrolling`);
  if (after.pageScroll !== 0) fail(`${tag}: the page scrolled behind the sheet`);
  if (after.arenaTop !== before.arenaTop)
    fail(
      `${tag}: the game behind the sheet moved (${before.arenaTop} → ${after.arenaTop}; page ${after.pageScroll})`,
    );
````

## scripts/feel-edge-check.tsx · 546142874

Keep the live edge response within its bounds and respect calm modes when the ring changes.

[L90–95](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-edge-check.tsx#L90-L95)

````tsx
  check(deepest <= X.TOP_INWARD_MAX + X.TOP_BRANCH_MAX + 6, `top-edge strikes stay within ${Math.round(deepest)} px of the top (the header reads through)`);
}

/* 2. the API, through the real layer */
document.body.innerHTML = `<div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-frame-header data-box="header"></div><div data-game-stage data-box="stage"></div>`;
const root = createRoot(document.getElementById("mount")!);
````

[L196–229](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-edge-check.tsx#L196-L229)

````tsx
  const lines: number[] = [];
  for (const sec of [9, 5, 1]) {
    played.length = 0;
    await act(async () => E.edgeFlash("red", "beat", undefined, S.surgeBeatStrength(sec)));
    const el = document.querySelector<HTMLElement>(".feel-edge-beat");
    const a = played.find((p) => p.el === el);
    peaks.push(a?.frames[1]?.opacity as number);
    lines.push(parseFloat(el?.style.getPropertyValue("--edge-line") ?? "0"));
    if (a?.frames[1]?.offset !== E.EDGE_BEAT_PEAK || (a.options.duration as number) !== E.EDGE_BEAT_MS) check(false, `${sec} s: the beat keeps time (peaks ${E.EDGE_BEAT_PEAK * 100} % in, ${E.EDGE_BEAT_MS} ms)`);
  }
  check(peaks[0] === T.surgeBeat.opacity[0] && peaks[2] === T.surgeBeat.opacity[1] && peaks[0]! < peaks[1]! && peaks[1]! < peaks[2]!, `…opacity faint to strongest (${peaks.join(" → ")})`);
  check(lines[0] === T.surgeBeat.linePx[0] && lines[2] === T.surgeBeat.linePx[1] && lines[0]! < lines[1]! && lines[1]! < lines[2]!, `…and wider (${lines.join(" → ")} px line)`);
  // Overcharge: a stronger gold edge, a slow deep pulse for the whole window.
  played.length = 0;
  await act(async () => E.edgeHold("gold", "on"));
  const hold = document.querySelector<HTMLElement>(".feel-edge-hold");
  const pulse = played.find((p) => p.el === hold);
  check(hold?.style.getPropertyValue("--edge-line") === `${T.overcharge.linePx}px` && T.overcharge.linePx > 2, `Overcharge: a stronger gold edge (${T.overcharge.linePx} px line, ${T.overcharge.glowPx} + ${T.overcharge.spreadPx} px glow)`);
  check(pulse?.options.iterations === Infinity && pulse.options.duration === T.overcharge.pulseMs && T.overcharge.pulseMs >= 1500 && pulse.frames[0]?.opacity === T.overcharge.pulseHigh && pulse.frames[1]?.opacity === T.overcharge.pulseLow && T.overcharge.pulseLow >= 0.5, `…a slow deep pulse through the window (${T.overcharge.pulseMs} ms, ${T.overcharge.pulseHigh} → ${T.overcharge.pulseLow})`);
  await act(async () => E.edgeHold("gold", "off"));
  // Reduced motion and Battery saver: the calm edge exactly as it was.
  for (const [label, on, off] of [
    ["reduced motion", () => (reduced = true), () => (reduced = false)],
    ["Battery saver", () => battery.setBatterySaver(true), () => battery.setBatterySaver(false)],
  ] as const) {
    on();
    played.length = 0;
    await act(async () => E.edgeFlash("green", "go"));
    await act(async () => E.edgeFlash("red", "beat", undefined, 1));
    await act(async () => E.edgeHold("gold", "on"));
    const beatPeak = played.find((p) => (p.el as HTMLElement).classList.contains("feel-edge-beat"))?.frames[1]?.opacity;
    const calm = layer()?.dataset["emph"] === undefined && !document.querySelector(".feel-edge-beat[data-strength]") && document.querySelector<HTMLElement>(".feel-edge-hold")?.style.getPropertyValue("--edge-line") === "" && !played.some((p) => p.options.iterations === Infinity);
    check(calm && (label === "reduced motion" ? beatPeak === undefined : beatPeak === 0.7), `${label}: the calm edge as it was (no stronger look, no pulse${label === "Battery saver" ? ", the plain 0.7 beat" : ""})`);
    await act(async () => E.edgeHold("gold", "off"));
````

## scripts/feel-combo-check.tsx · 546142874

Preserve the play-area clip, non-blocking callouts and reduced effects alongside the event strip.

[L236–236](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-combo-check.tsx#L236-L236)

````tsx
document.body.innerHTML = `<div id="shell"><div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-frame-header data-box="header"></div><div data-game-stage><div data-game-arena data-box="arena"></div></div></div>`;
````

[L308–335](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-combo-check.tsx#L308-L335)

````tsx
{
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/lib/feel/feel.css", import.meta.url), "utf8");
  const frameRule = /\.feel-frame \{[^}]*\}/.exec(css)?.[0] ?? "";
  check(/overflow:\s*hidden/.test(frameRule), "the frame clips its arcs to the play area (never over the header or the thumb row)");
  check(/pointer-events:\s*none/.test(frameRule) && /\.feel-callout \{[^}]*pointer-events:\s*none/.test(css), "pointer-events none on the frame and the callout");
}

reduced = true;
played.length = 0;
C.resetComboForTest();
await act(async () => C.setCombo("skyline", 12));
const calm = callouts()[0];
check(!!calm && calm.frames.every((f) => f.transform === undefined), "reduced motion: the callout is a plain fade");
check(!!calm && calm.options.duration === C2.CALLOUT_MS && calm.frames.filter((f) => (f.opacity as number) >= 0.8).length >= 2 && calm.frames.at(-1)?.opacity === 0, "reduced motion: as long as the full callout, fade in, held, fade out");
// A new milestone while one shows replaces it: the one callout element, its running burst cancelled, the new word shown.
{
  C.resetComboForTest();
  await act(async () => C.setCombo("skyline", 3));
  await act(async () => C.setCombo("skyline", 5));
  check(mount.querySelectorAll(".feel-callout").length === 1 && mount.querySelector(".feel-callout-word")?.textContent === "SUPERCHARGED", "a new milestone while one shows replaces it");
  await act(async () => C.setCombo("skyline", 12));
}
check(document.querySelectorAll(".feel-crackle").length === 0 && frameEl()?.dataset["level"] === "4", "reduced motion: the glow steps to its level, no crackle");
played.length = 0;
await act(async () => C.setCombo("skyline", 0));
const calmDrain = played.find((p) => p.el === frameEl());
check(!!calmDrain && calmDrain.frames.length === 2 && calmDrain.options.duration === C2.DRAIN_MS, "reduced motion: the drain is a plain fade, as long as the full drain");
````

## scripts/feel-callout-levels-check.tsx · 546142874

Keep decorative strokes away from the central play area and callout copy.

[L91–91](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-callout-levels-check.tsx#L91-L91)

````tsx
document.body.innerHTML = `<div data-box="layer" id="layer"></div><div id="mount"></div><div data-game-frame-header data-box="header"></div><div data-game-stage><div data-game-arena data-box="arena"></div></div>`;
````

[L210–241](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/feel-callout-levels-check.tsx#L210-L241)

````tsx
  check(forks / 60 >= 3 && subForks > 0, `branching two levels: ${(forks / 60).toFixed(1)} forks a strike, sub-forks on ${subForks} of 60`);
  const a = JSON.stringify(X.crackleStrike(42, 375, 667, 2));
  check(a === JSON.stringify(X.crackleStrike(42, 375, 667, 2)), "the same seed, the same strike");
  check(/\.feel-strike-core \{[^}]*--jz-white/.test(css) && /\.feel-strike-glow \{[^}]*stroke-width: 4;/.test(css), "a near-white core in a tight glow");
  let deepest = 0;
  for (let seed = 1; seed <= 200; seed++) for (const line of X.crackleStrike(seed * 31, 375, 667, 0, X.CRACKLE_STEPS.lightning).lines) for (const p of line) deepest = Math.max(deepest, p.y);
  check(deepest <= X.TOP_INWARD_MAX + X.TOP_BRANCH_MAX, `the top edge still keeps to the very edge (${Math.round(deepest)} px)`);
  // The screen-edge crackle keeps to a narrow band at its edge (Joe, 30 Nov 2026): every bolt, fork and sub-fork at most
  // EDGE_BAND (16 px) in from the screen's edge, on every side, both steps, at both phone sizes, so it never covers play.
  {
    let deepest = 0;
    let lines = 0;
    let strikes = 0;
    for (const [w, h] of [[375, 667], [390, 844]] as const)
      for (const step of [X.CRACKLE_STEPS.overload, X.CRACKLE_STEPS.lightning])
        for (let side = 0; side < 4; side++)
          for (let seed = 1; seed <= 150; seed++) {
            const st = X.crackleStrike(seed * 104729 + side, w, h, side, step);
            strikes++;
            lines += st.lines.length;
            for (const line of st.lines)
              for (const p of line) deepest = Math.max(deepest, side === 0 ? p.y : side === 1 ? w - p.x : side === 2 ? h - p.y : p.x);
          }
    check(X.EDGE_BAND === 16 && deepest <= X.EDGE_BAND, `the edge crackle stays in a ${X.EDGE_BAND} px band at the screen's edge, forks and sub-forks too (deepest ${deepest.toFixed(1)} px over ${strikes} strikes)`);
    check(lines / strikes >= 3, `…still branching inside it (${(lines / strikes).toFixed(1)} lines a strike)`);
  }
  const sparks = X.crackleSparks(7, 200, 40, 4, [12, 20]);
  const starts = sparks.filter((l, i, all) => i === 0 || !all.slice(0, i).some((o) => o.some((p) => p.x === l[0]!.x && p.y === l[0]!.y)));
  check(starts.every((l) => l[0]!.y === 0 || l[0]!.y === 40 || l[0]!.x === 0 || l[0]!.x === 200), "level 4's bolts start on the word's outline");
  check(sparks.some((l) => l.some((p) => p.y < -6 || p.y > 46)), "…and leave it outward");
  const tops = Array.from({ length: 40 }, (_, k) => X.crackleSparks(100 + k, 200, 40, 4, [12, 20])).flat().filter((l) => l[0]!.y === 0 && l.length > 2);
  check(tops.length > 0 && tops.every((l) => l[0]!.x < 200 * 0.31 || l[0]!.x > 200 * 0.69), `…never from the top's middle third, where the multiplier sits (${tops.length} top bolts)`);
````

## scripts/beat-hold-check.tsx · 546142874

Keep finish holds independent of the zero display. Never defer a lock, dim or submission for the countdown.

[L148–168](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/beat-hold-check.tsx#L148-L168)

````tsx
// The shared frame: a held locked board keeps full brightness and takes no taps; then it dims.
const board = (locked: boolean, held: boolean) => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <GameLayout label="R" title="T" help={null} locked={locked} held={held}>
      <div />
    </GameLayout>,
  );
  return host.querySelector("[data-game-stage]")!.getAttribute("class") ?? "";
};
ok(!/opacity-30/.test(board(true, true)) && /pointer-events-none/.test(board(true, true)), "held: undimmed, no taps");
ok(/opacity-30/.test(board(true, false)) && /pointer-events-none/.test(board(true, false)), "after the hold: dimmed as before");
ok(!/opacity-30|pointer-events-none/.test(board(false, false)), "unlocked board unchanged");

// Rooms: wired through the hold; the answer still leaves at the solve moment.
const read = (p: string) => readFileSync(p, "utf8");
const room = read("src/routes/duel.$code.tsx");
ok(/const holdUntil = useSignatureHold\(/.test(room), "rooms: hold worked out from the stored verdict");
ok(/const boardHeld = holdUntil !== null && Date\.now\(\) < holdUntil;/.test(room), "rooms: held until the beat ends");
ok(/locked=\{!!myResult\}\s*held=\{boardHeld\}/.test(room), "rooms: locked board held undimmed");
ok(/\{myResult && !boardHeld && \(/.test(room), "rooms: Locked card waits for the hold");
````

## scripts/thumb-row-check.tsx · 546142874

Keep the control host in GameLayout mounted independently of the header.

[L120–125](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/thumb-row-check.tsx#L120-L125)

````tsx
const shell = read("src/components/duel/PhoneShell.tsx");
check(/const thumbRowOn = Boolean\(frame && type && hasThumbRow\(type\)\);/.test(shell) && /\{thumbRowOn \? <ThumbRowHost setNode=\{setThumbHost\} \/> : null\}/.test(shell), "GameLayout draws the row only for a game in the table");
check(/<ThumbRowContext\.Provider value=\{thumbRowOn \? thumbHost : null\}>/.test(shell), "GameLayout gives games the row through the context");

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
````

## scripts/desktop-buttons-check.tsx · 546142874

Retain key hints and the desktop control scheme on the same shell.

[L172–173](https://github.com/Joefed98/brain-blitz-duel/blob/5461428745cd8846e753b1e1748d70b82425c7b1/scripts/desktop-buttons-check.tsx#L172-L173)

````tsx
const shell = read("src/components/duel/PhoneShell.tsx");
check(/hiddenPadFor\(type, scheme\)/.test(shell) && /useKeyHints\(regionRef, type, /.test(shell) && /data-pad-hidden=\{padHidden \?\? undefined\}/.test(shell), "GameLayout wires the hide attribute and the hints from the control scheme");
````
