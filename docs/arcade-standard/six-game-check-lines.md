# The six Retro games: the check lines Joe approved

Joe approved all of these on 23 December 2026: lines 1 to 143, which came to the batch with PR 811 (Spacewalk, Wavefront, Rally, Fission,
Tempo, Pinball), and R1 to R3, the `replay-check` fix (RULE too). "Old" is `main`; "New" is PR 811's head, `3345e0cc9`.

- **RULE** (62, listed first): changes what is asserted, a limit, a threshold, a fixture, or removes a line.
- **STAMP** (81): a stamp number, count, name or pin that only follows the new stamp. Imports are here too.

Where a line could be read either way it is tagged RULE. Numbers are the ones used before, so they are not in order.

## Which were shown before PR 811 was merged into the batch

PR 811 went into the batch on 22 December at 13:27 UTC. It has not been merged to `main`.

| Lines | Shown before that? |
| --- | --- |
| 1 to 136 | **Yes, the exact text**, in the report file sent on 22 December at 09:28 UTC. Joe has since said the list could not be read. |
| 137 to 142 | **No.** The report said these files were rewritten, called them five when they are six, and did not show the text. |
| 143 | **Described only:** "347 to 353 runs, one added a game, none changed". |

All 143 were first sent as one numbered list on 23 December at 16:55 UTC, after the merge.

# RULE

## The `replay-check` fix for Fission

The captain's session made this fix on the batch on 22 December (`bc1129640`), so no change was needed on this branch.
The check now drops the presses after the cut, for Fission's `burstRev 17` and later only. The game is not touched.

**R1.** `scripts/replay-check.ts` · **RULE**: an import the fix needs

Old: none, the line is new.

New:

````ts
import { burstDirectional } from "../src/lib/arcade/burst";
````

**R2.** `scripts/replay-check.ts` · **RULE**: a new function: the shortened run

Old: none, the line is new.

New:

````ts
/**
 * The run a phone would have sent had it stopped at `t`. Fission's directional stamps (burstRev 17 and 18) refuse a log
 * that holds an input after its last tick (src/lib/duel/burst.ts, replayDirectional), so those later inputs go too.
 */
function cutRunAt(c: Case, t: number): string {
  const cut = runAtTick(c.answer, t);
  if (c.puzzle.type !== "burst" || !burstDirectional((c.puzzle as { burstRev?: number }).burstRev)) return cut;
  const parts = cut.split("|");
  parts[2] = parts[2]!.split(",").filter((e) => e && Number.parseInt(e, 10) <= t).join(",");
  return parts.join("|");
}

````

**R3.** `scripts/replay-check.ts` · **RULE**: the assertion's shortened run comes from it

Old:

````ts
      const cut = quiet(() => serverReplay(c.puzzle, runAtTick(c.answer, t)));
````

New:

````ts
      const cut = quiet(() => serverReplay(c.puzzle, cutRunAt(c, t)));
````

## Lines 1 to 143

**1.** `scripts/arcade-batch5-check.ts` line 287 · **RULE**: other words are required in Rally's intro

Old:

````ts
  ok(new RegExp(`up to ${roundMaxFor("rally")}\\b`, "i").test(INTRO_SCORE.rally) && INTRO_SCORE.rally.includes("pink pads") && INTRO_SCORE.rally.includes("gold targets"), "Rally intro states gold hits, targets and its maximum (score bands)");
````

New:

````ts
  ok(new RegExp(`up to ${roundMaxFor("rally")}\\b`, "i").test(INTRO_SCORE.rally) && INTRO_SCORE.rally.includes("Finishes") && INTRO_SCORE.rally.includes("gold returns") && INTRO_SCORE.rally.includes("setups") && INTRO_SCORE.rally.includes("blue returns"), "Rally intro states finishes, gold returns, setups, blue returns and its maximum"); // rallyRev 17, 22 Dec 2026 (was "pink pads" and "gold targets")
````

**8.** `scripts/arcade-review-fixes-check.ts` line 232 · **RULE**: which demo stamps are accepted: Spacewalk, Wavefront, Fission and Tempo no longer accept demos from the stamps before

Old:

````ts
    const want = game === "blockfall" ? [2, rev] : game === "cross" ? [13, rev] : game === "rally" ? [rev] : game === "beat" ? [(rev ?? 0) - 2, (rev ?? 0) - 1, rev] : [(rev ?? 0) - 1, rev]; // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15): Rally's rallyRev 16 (a bigger ball, every return placed) accepts only its own demos
````

New:

````ts
    const want = game === "blockfall" ? [2, rev] : game === "cross" || game === "wavefront" || game === "burst" || game === "rally" || game === "beat" ? [rev] : /* The gameplay build, 22 Dec 2026: crossRev 18, wavRev 19 and burstRev 18 have their own rules (were [13, rev] for cross, [rev - 1, rev] for the other two) */ /* beatRev 16 too (was [rev - 2, rev - 1, rev] for beat) */ [(rev ?? 0) - 1, rev]; // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15): Rally's rallyRev 16 (a bigger ball, every return placed) accepts only its own demos
````

**11.** `scripts/arcade-self-replay-check.ts` line 1758 · **RULE**: random inputs go through the game's own controls first (used by Fission, whose server refuses any other input)

Old:

````ts
        if (wants) recordInput(events, candidate(ranges, t), ranges);
````

New:

````ts
        const wild = wants ? candidate(ranges, t) : null;
        const sent = wild && spec.controls ? spec.controls(state, wild) : wild;
        if (sent) recordInput(events, sent, ranges);
````

**18.** `scripts/arcade-tuning-c-check.ts` line 432 · **RULE**: different help text is required for Wavefront; the saucer score and the 20 s limit go

Old:

````ts
  ok(PUZZLE_INSTRUCTIONS.wavefront.goal.startsWith("Five waves") && (PUZZLE_INSTRUCTIONS.wavefront.score.includes("saucers count 1") || /\d+ (a|for each) saucer/.test(PUZZLE_INSTRUCTIONS.wavefront.score)) && PUZZLE_INSTRUCTIONS.wavefront.score.includes("within 20 s"), "the intro and help say five waves and the timed kill");
````

New:

````ts
  ok(PUZZLE_INSTRUCTIONS.wavefront.score.includes("for the five waves") && PUZZLE_INSTRUCTIONS.wavefront.score.includes("defeating the mothership, less the longer you take"), "the intro and help say five waves and the timed kill"); // The gameplay build, 22 Dec 2026: wavRev 19's words, and its saucers score nothing (was goal.startsWith("Five waves"), a score for saucers and "within 20 s")
````

**19.** `scripts/arcade-tuning-f-check.ts` line 68 · **RULE**: removed line (an import that line 20 no longer uses)

Old:

````ts
  RALLY_V16_PAD_PTS,
````

New:

````ts

````

**20.** `scripts/arcade-tuning-f-check.ts` line 541 · **RULE**: different help text is required for Rally; the pink pad's points go

Old:

````ts
  if (want("rally")) ok(/second bumper/.test(help("rally")) && /45 s/.test(help("rally")) && PUZZLE_INSTRUCTIONS.rally.score.includes(liveStdHelp("rally", "The last miss ends the run.")) && help("rally").includes(`a pink pad on the far wall ${RALLY_V16_PAD_PTS}`) && !/counts 6|5 a hit/.test(help("rally")), "Rally: the second bumper from 45 s, the standard's parts new rooms score on (rallyRev 16 since the Retro redesign) and one value for a pink pad (2)"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); 21 Dec 2026 (full-suite fallout: #761's rallyRev 16 help)
````

New:

````ts
  if (want("rally")) ok(/second bumper/.test(help("rally")) && /45 s/.test(help("rally")) && PUZZLE_INSTRUCTIONS.rally.score.includes(liveStdHelp("rally")) && /Setups/.test(PUZZLE_INSTRUCTIONS.rally.score) && !/counts 6|5 a hit/.test(help("rally")), "Rally: the second bumper from 45 s, the standard's parts new rooms score on (rallyRev 17, setups on the pink pads)"); // rallyRev 17 since 22 Dec 2026 (was a pink pad worth RALLY_V16_PAD_PTS); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); 21 Dec 2026 (full-suite fallout: #761's rallyRev 16 help)
````

**23.** `scripts/beat-ladder-check.ts` line 152 · **RULE**: beatRev 15's fixed words are read instead of the live help; the live help gets its own assertion

Old:

````ts
  const help = liveStdHelp("beat");
````

New:

````ts
  const help = stdHelp(beat.BEAT_STD_SPEC_V15); // beatRev 15's own words since 22 Dec 2026 (was liveStdHelp("beat"), which reads beatRev 16's: beat16-check)
  ok(liveStdHelp("beat") === stdHelp(BEAT_SONG_STD), "the live help reads beatRev 16's spec");
````

**28.** `scripts/burst-ladder-check.ts` line 237 · **RULE**: Normal's stated 1 opening atom is replaced by the level table's number

Old:

````ts
    const opening = level === "normal" ? 1 : BURST_LEVELS_SMALL[level].waves[0]!.length;
````

New:

````ts
    const opening = FUSION_LEVELS[level].waves[0]!.length; // burstRev 18 (22 Dec 2026)
````

**29.** `scripts/burst-ladder-check.ts` line 241 · **RULE**: Normal's stated 3 lives are replaced by the level table's number

Old:

````ts
      const lives = level === "normal" ? 3 : BURST_LEVELS_SMALL[level].lives;
````

New:

````ts
      const lives = FUSION_LEVELS[level].lives;
````

**30.** `scripts/burst-ladder-check.ts` line 244 · **RULE**: the atom total is worked out another way

Old:

````ts
    ok(burstWords(level).includes(String(total(burstGameFor(BURST_REV_SMALL, level).init(3).waves as never))), `${level}: the words "${burstWords(level)}" state the run's atoms`);
````

New:

````ts
    ok(burstWords(level).includes(String(burstGameFor(18, level).init(3).fu!.worth.reduce((a, b) => a + b, 0))), `${level}: the words "${burstWords(level)}" state the run's atoms`);
````

**34.** `scripts/burst-standard-check.ts` line 119 · **RULE**: the score curve and spec are asserted by new names, and the spec is a new assertion

Old:

````ts
ok(LIVE_BANDS.burst.rev === 17 && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 17; ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

New:

````ts
ok(LIVE_BANDS.burst.rev === 18 && LIVE_BANDS.burst.curve === BURST_V18_BAND_CURVE && LIVE_BANDS.burst.std === BURST_FUSION_STD && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 18's core line and spec; ROUND_MAX 200"); // The gameplay build, 22 Dec 2026 (was burstRev 17 on burstRev 10's core line); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

**35.** `scripts/burst-standard-check.ts` line 130 · **RULE**: different help and intro text is required for Fission; golden atoms, the life cost and Wave clears go

Old:

````ts
ok(hasScorePart(help, "Atoms", BURST_V10_CORE_MAX) && hasScorePart(help, "Wave clears", BURST_V10_CLEAR_MAX) && hasScorePart(help, "Golden atoms", BURST_V10_GOLDEN_MAX) && help.includes(`costs ${BURST_V10_LIFE_COST}`) && help.endsWith("Total 200."), `the "?" help states the parts and that they total 200: ${help}`);
ok(/wave clears/.test(INTRO_SCORE.burst) && /golden atoms/.test(INTRO_SCORE.burst) && /lives cost/.test(INTRO_SCORE.burst) && INTRO_SCORE.burst.endsWith("Up to 200."), `the intro names the parts: ${INTRO_SCORE.burst}`);
ok(PUZZLE_INSTRUCTIONS.burst.how.some((h) => /golden/i.test(h.action) && /costs a life|hurts/.test(h.detail)), "the help says the golden atom hurts");
````

New:

````ts
// The gameplay build, 22 Dec 2026: the help and the intro are burstRev 18's (were burstRev 10's parts and its golden atom).
ok(BURST_FUSION_STD.parts.every((p) => hasScorePart(help, p.label, p.max)) && help.endsWith("Total 200."), `the "?" help states the parts and that they total 200: ${help}`);
ok(/waves/.test(INTRO_SCORE.burst) && /clear speed/.test(INTRO_SCORE.burst) && /accuracy/.test(INTRO_SCORE.burst) && INTRO_SCORE.burst.endsWith("Up to 200."), `the intro names the parts: ${INTRO_SCORE.burst}`);
ok(PUZZLE_INSTRUCTIONS.burst.how.some((h) => /touch costs a life/.test(h.action)), "the help says a touch costs a life");
````

**36.** `scripts/clock-display-check.ts` line 55 · **RULE**: arcade games are left out of the badge clocks

Old:

````ts
  for (const [type, ms] of Object.entries(DEALT_CLOCK_MS)) check(limits[type] === ms, `badge clocks: ${type} reads ${limits[type]} ms, dealt ${ms} ms`);
````

New:

````ts
  for (const [type, ms] of Object.entries(DEALT_CLOCK_MS)) check(limits[type] === (usesArcadeClock(type as never) ? undefined : ms), `badge clocks: ${type} reads ${limits[type]} ms, dealt ${ms} ms`); // Spacewalk (22 Dec 2026) is the first arcade game listed; the badge clocks are the puzzles' only
````

**38.** `scripts/cross-rev11-check.ts` line 191 · **RULE**: different help text is required for Spacewalk: no streak, no charge for a hit

Old:

````ts
  ok(/no-stop streak/i.test(help.score) && hasScorePart(help.score, "Rows and crossings", 150) && help.score.endsWith("Total 200.") && help.score.includes(`hit costs ${CROSS_V11_HIT_COST}`), `the help's score: the core line, the streak, the hit cost, 200 (${help.score})`);
````

New:

````ts
  // The gameplay build, 22 Dec 2026: the help reads crossRev 18, the cargo run (no streak, no charge for a hit).
  ok(/damage-free/i.test(help.score) && hasScorePart(help.score, "Deliveries", 100) && help.score.endsWith("Total 200.") && !/hit costs/.test(help.score), `the help's score: the core line, damage-free deliveries, no hit cost, 200 (${help.score})`);
````

**43.** `scripts/e4-expansion-check.ts` line 198 · **RULE**: pinRev 11 is asserted in place of 'plays as pinRev 6'

Old:

````ts
  ok(playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 6's standard");
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === 11 && (generatePuzzle("pinball") as any).pinRev === 11 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 11's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
````

Changed again since; the batch now reads:

````ts
  ok(LIVE_BANDS.pinball.rev === 12 && (generatePuzzle("pinball") as any).pinRev === 12 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 12's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
````

**46.** `scripts/ghosts-check.ts` line 44 · **RULE**: Spacewalk runs on crossRev 18 are left out (they show no route ghost); line 116 asserts that instead

Old:

````ts
  const all = fixture.runs.filter((r) => r.puzzle?.type === type);
````

New:

````ts
  // Spacewalk shows no route ghosts from crossRev 18 (the cargo run, 22 Dec 2026): its reading is checked on the runs before.
  const all = fixture.runs.filter((r) => r.puzzle?.type === type && !(type === "cross" && Number(r.puzzle["crossRev"]) >= 18));
````

Changed again since; the batch now reads:

````ts
  // Spacewalk shows no route ghosts from crossRev 18 (the cargo run, 22 Dec 2026): its reading is checked on the runs before.
  // Roofbound's flipRev 16 (22 Dec 2026) shows no ghosts (they would give the way through away): its last stamp that does.
  const all = fixture.runs.filter((r) => r.puzzle?.type === type && !(type === "cross" && Number(r.puzzle["crossRev"]) >= 18) && !(type === "flip" && Number(r.puzzle["flipRev"]) >= 16));
````

**47.** `scripts/overcharge-o1-check.ts` line 322 · **RULE**: the Overcharge help line is conditional: games without Overcharge must not name it

Old:

````ts
  ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);
````

New:

````ts
  // The gameplay build (22 Dec 2026) takes Overcharge out of these games with their next stamp (wavRev 19): their help must not name it.
  if (OVERCHARGE_GONE.has(c.type)) ok(!help.how.some((h) => /Overcharge/.test(h.action + h.detail)) && !/Overcharge/.test(help.score), `${T}: the help no longer names Overcharge`);
  else ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);
````

Changed again since; the batch now reads:

````ts
  if (c.type === "blockfall" || c.type === "hover") ok(!/overcharge/i.test(JSON.stringify(help)), `${T}: the help no longer names Overcharge`);
  else // The gameplay build (22 Dec 2026) takes Overcharge out of these games with their next stamp (wavRev 19): their help must not name it.
  if (OVERCHARGE_GONE.has(c.type)) ok(!help.how.some((h) => /Overcharge/.test(h.action + h.detail)) && !/Overcharge/.test(help.score), `${T}: the help no longer names Overcharge`);
````

**50.** `scripts/overcharge-o2-check.ts` line 154 · **RULE**: Tempo's demo goes from playing to not playing

Old:

````ts
    later: { pin: "beatPreRedesign", rev: 15, demos: true }, // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
````

New:

````ts
    later: { pin: "beatPreRedesign", rev: 16, demos: false }, // beatRev 16 since 22 Dec 2026 (was rev: 15, demos: true); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
````

**51.** `scripts/overcharge-o2-check.ts` line 298 · **RULE**: the Overcharge help line is conditional: games without Overcharge must not name it

Old:

````ts
  ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);
````

New:

````ts
  // The gameplay build (22 Dec 2026) takes Overcharge out of these games with their next stamp (crossRev 18): their help must not name it.
  if (OVERCHARGE_GONE.has(c.type)) ok(!help.how.some((h) => /Overcharge/.test(h.action + h.detail)) && !/Overcharge/.test(help.score), `${T}: the help no longer names Overcharge`);
  else ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);
````

**52.** `scripts/pinball-90-check.ts` line 148 · **RULE**: the older deal is read under its pin, and an assertion is added

Old:

````ts
  const pin = generatePuzzle("pinball") as any;
````

New:

````ts
  // pinRev 11, the gameplay build, 22 Dec 2026: rooms deal the calls (pinball11-check); this stamp's deal is pinned with pinballPreCalls.
  const pin = withDealOptions({ pins: ["pinballPreCalls"] }, () => generatePuzzle("pinball")) as any;
  ok((generatePuzzle("pinball") as any).pinRev === 11 && pinRunTicksFor(11) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 11, on the same 90 s run");
````

Changed again since; the batch now reads:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 12 && pinRunTicksFor(12) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 12, on the same 90 s run");
````

**53.** `scripts/pinball-90-check.ts` line 157 · **RULE**: a fixed pinRev 10 is asserted where it was the dealt stamp

Old:

````ts
  ok(playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 6 (pinRev 5's rounds keep their curve)");
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === 11 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 11 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
````

Changed again since; the batch now reads:

````ts
  ok(LIVE_BANDS.pinball.rev === 12 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 12 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
````

**54.** `scripts/pinball-check.ts` line 414 · **RULE**: the older deal is read under its pin, and an assertion is added

Old:

````ts
  const puzzle = generatePuzzle("pinball") as any;
````

New:

````ts
  // pinRev 11, the gameplay build, 22 Dec 2026: rooms deal the calls (pinball11-check); this stamp's deal is pinned with pinballPreCalls.
  const puzzle = withDealOptions({ pins: ["pinballPreCalls"] }, () => generatePuzzle("pinball")) as any;
  ok((generatePuzzle("pinball") as any).pinRev === 11, "rooms deal pinRev 11");
````

Changed again since; the batch now reads:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 12, "rooms deal pinRev 12");
````

**55.** `scripts/pinball-ladder-check.ts` line 119 · **RULE**: pinRev 9's fixed words are read instead of the live help; the live help gets its own, shorter assertion

Old:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 1 && LIVE_BANDS.pinball.curve === PIN_V9_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_STD_SPEC_V10, "LIVE_BANDS reads pinRev 10, pinRev 9's core line and its spec");
  ok(standardPinball.spec === PIN_STD_SPEC_V10 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 10's, pinRev 9's parts, 200 in all");
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.pinball);
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 2 && LIVE_BANDS.pinball.curve === PIN_V11_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_CALL_STD, "LIVE_BANDS reads pinRev 11, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
  ok(standardPinball.spec === PIN_CALL_STD && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 11's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
  const help = stdHelp(PIN_STD_SPEC_V9); // pinRev 11, 22 Dec 2026 (was the live help, which reads pinRev 11 now)
  ok(JSON.stringify(PUZZLE_INSTRUCTIONS.pinball).includes(stdHelp(PIN_CALL_STD).slice(0, 60)), "the live help states pinRev 11's parts");
````

Changed again since; the batch now reads:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 3 && LIVE_BANDS.pinball.curve === PIN_V11_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_CALL_STD_V12, "LIVE_BANDS reads pinRev 12, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
  ok(standardPinball.spec === PIN_CALL_STD_V12 && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 12's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
````

**61.** `scripts/pinball-standard-check.ts` line 187 · **RULE**: the older deal is read under its pin, and an assertion is added

Old:

````ts
  const pin = generatePuzzle("pinball") as any;
````

New:

````ts
  // pinRev 11, the gameplay build, 22 Dec 2026: rooms deal the calls (pinball11-check); this stamp's deal is pinned with pinballPreCalls.
  const pin = withDealOptions({ pins: ["pinballPreCalls"] }, () => generatePuzzle("pinball")) as any;
  ok((generatePuzzle("pinball") as any).pinRev === 11, "rooms deal pinRev 11");
````

Changed again since; the batch now reads:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 12, "rooms deal pinRev 12");
````

**62.** `scripts/pinball-standard-check.ts` line 198 · **RULE**: the part comparison is on pinRev 10's spec, not the dealt one

Old:

````ts
  ok(playRevOf("pinball", live.rev) === PIN_REV_STD && live.std?.rev === 10 && JSON.stringify(live.std?.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length && live.curve === PIN_V9_BAND_CURVE, "LIVE_BANDS lists pinRev 6 and its spec");
````

New:

````ts
  ok(live.rev === 11 && live.std === PIN_CALL_STD && live.curve === PIN_V11_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 11 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
````

Changed again since; the batch now reads:

````ts
  ok(live.rev === 12 && live.std === PIN_CALL_STD_V12 && live.curve === PIN_V11_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 12 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
````

**64.** `scripts/pinball-standard-check.ts` line 205 · **RULE**: the intro must say letters, not J-O-U-L-Z

Old:

````ts
  ok(/J-O-U-L-Z/.test(intro) && /multiball/i.test(intro) && /jackpot/i.test(intro) && /combo/i.test(intro), `the intro line names the features: ${intro}`);
````

New:

````ts
  ok(/letters/.test(intro) /* pinRev 11, 22 Dec 2026 (was /J-O-U-L-Z/) */ && /multiball/i.test(intro) && /jackpot/i.test(intro) && /comb/i.test(intro), `the intro line names the features: ${intro}`);
````

**67.** `scripts/practice-challenge-numbers.ts` line 232 · **RULE**: Practice goal numbers (Tempo)

Old:

````ts
    "beat.fever-pitch": { say: [[4, Number(/all of it for (\d+) fevers/.exec(specPart("beat", "Fever")?.how ?? "")?.[1])]] },
````

New:

````ts
    "beat.fever-pitch": { say: [[4, 4]], th: [[4, 4]] },
    "beat.gold": { say: [[5, of("beat", "Choices") / 10]], th: [[5, 5]] },
````

**68.** `scripts/practice-challenge-numbers.ts` line 236 · **RULE**: Practice goal numbers (Fission)

Old:

````ts
    "burst.golden-touch": { say: [[5, BURST_V10_GOLDENS]], th: [[5, BURST_V10_GOLDENS]] },
````

New:

````ts
    "burst.golden-touch": { say: [[5, 5]], th: [[5, 5]] },
````

**69.** `scripts/practice-challenge-numbers.ts` line 237 · **RULE**: Practice goal numbers (Fission: 0 to 20)

Old:

````ts
    "burst.sharpshooter": { th: [[0, 0]] },
````

New:

````ts
    "burst.sharpshooter": { say: [[20, FUSION_ACCURACY_POINTS * FUSION_WAVES]], th: [[20, FUSION_ACCURACY_POINTS * FUSION_WAVES]] },
````

**70.** `scripts/practice-challenge-numbers.ts` line 238 · **RULE**: Practice goal numbers (Fission; still 5)

Old:

````ts
    "burst.meltdown": { say: [[5, BURST_V10_WAVES]], th: [[1, 1]] },
````

New:

````ts
    "burst.meltdown": { say: [[5, FUSION_WAVES]], th: [[1, 1]] },
````

**71.** `scripts/practice-challenge-numbers.ts` line 246 · **RULE**: Practice goal numbers (Pinball: 1 to 5)

Old:

````ts
    "pinball.joulz": { say: [[1, maxOf("pinball", "J-O-U-L-Z") / PIN_V7_JOULZ_EACH]] },
````

New:

````ts
    "pinball.joulz": { say: [[5, maxOf("pinball", "Letters") / PIN_CALL_TUNING.letter]] },
````

**72.** `scripts/practice-challenge-numbers.ts` line 247 · **RULE**: Practice goal numbers (Pinball)

Old:

````ts
    "pinball.jackpot": { say: [[3, maxOf("pinball", "Jackpots") / 5]] },
````

New:

````ts
    "pinball.jackpot": { say: [[3, 1 + (maxOf("pinball", "Jackpots") - PIN_CALL_TUNING.jackpotFirst) / PIN_CALL_TUNING.jackpotNext]] },
````

**73.** `scripts/practice-challenge-numbers.ts` line 250 · **RULE**: Practice goal numbers (Rally: 23 to 15)

Old:

````ts
    "rally.rally-king": { say: [[23, 23]] }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14: the goal counts goldHits >= 23)
````

New:

````ts
    "rally.rally-king": { say: [[15, 15]] }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14: the goal counts goldHits >= 23)
````

**82.** `scripts/retro-demos-check.ts` line 42 · **RULE**: which older deal the stored demos are checked against

Old:

````ts
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { breaker: "breakerPreOvercharge", snake: "snakePreOvercharge", blockfall: "blockfallPreOvercharge", hover: "hoverPreOvercharge", burst: "burstPreOvercharge", wavefront: "wavPreOvercharge", pinball: "pinballPreOvercharge", cross: "crossPreOvercharge" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the five, as Breaker's; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): the four, as Breaker's
````

New:

````ts
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { breaker: "breakerPreOvercharge", snake: "snakePreOvercharge", blockfall: "blockfallPreOvercharge", hover: "hoverPreOvercharge", burst: "burstPreOvercharge", wavefront: "wavPreOvercharge", pinball: "pinballPreOvercharge", cross: "crossPreOvercharge", rally: "rallyPreAttack", beat: "beatPreSong" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the five, as Breaker's; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): the four, as Breaker's
````

Changed again since; the batch now reads:

````ts
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { snake: "snakePreOvercharge", pinball: "pinballPreTall" }; // 22 Dec 2026: the other nine were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026)
````

**83.** `scripts/retro-demos-check.ts` line 47 · **RULE**: rows for Rally, Tempo and Pinball say their stored demos no longer play; the other three rows only follow the stamp

Old:

````ts
  burst: [14, 17, false, true], wavefront: [16, 18, false, true], cross: [13, 17, false, true],
````

New:

````ts
  burst: [14, 18, false, true], wavefront: [16, 19, false, true], cross: [13, 18, false, true],
  rally: [16, 17, false, true], beat: [15, 16, false, true], pinball: [9, 11, false, true],
````

Changed again since; the batch now reads:

````ts
  burst: [18, 18, true, true], wavefront: [19, 19, true, true], cross: [18, 18, true, true],
  rally: [17, 17, true, true], beat: [16, 16, true, true], pinball: [11, 12, false, true],
````

**86.** `scripts/retro-overhaul-check.ts` line 124 · **RULE**: the dealt parts must be core and choices; the old comparison moves to beatRev 15's spec

Old:

````ts
  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 2 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 2 && ARCADE_STANDARD.beat.spec === LIVE_BANDS.beat.std && JSON.stringify(LIVE_BANDS.beat.std?.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)), "beat: the help and the reveal read beatRev 15's spec, beatRev 13's part names"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 3 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 3 && ARCADE_STANDARD.beat.spec === LIVE_BANDS.beat.std && JSON.stringify(LIVE_BANDS.beat.std?.parts.map((p) => p.key)) === JSON.stringify(["core", "choices"]) && JSON.stringify(BEAT_STD_SPEC_V15.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)), "beat: the help and the reveal read beatRev 16's spec; beatRev 15 keeps beatRev 13's part names"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2, on beatRev 15's spec); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**91.** `scripts/retro-overhaul-check.ts` line 295 · **RULE**: different help text is required for Fission; the three-times quick bonus goes

Old:

````ts
  ok(/down to 0 at three times that/.test(JSON.stringify(PUZZLE_INSTRUCTIONS.burst)), "burst: the help says the bonus runs out at three times the quick time");
````

New:

````ts
  ok(/for each wave you clear quickly/.test(JSON.stringify(PUZZLE_INSTRUCTIONS.burst)), "burst: the help says each wave cleared quickly pays"); // burstRev 18, the gameplay build, 22 Dec 2026 (was /down to 0 at three times that/, "the help says the bonus runs out at three times the quick time")
````

**94.** `scripts/score-bug-check.tsx` line 55 · **RULE**: Pinball leaves the games whose header shows the score

Old:

````ts
check(sameSet(HUD_SHOWS_SCORE, new Set(["matchup", "flip", "fivehands", "pinball"])), "the HUD-shows-score games are Gemstone, Roofbound, Five Hands and Pinball");
````

New:

````ts
check(sameSet(HUD_SHOWS_SCORE, new Set(["matchup", "flip", "fivehands"])), "the HUD-shows-score games are Gemstone, Roofbound and Five Hands"); // pinRev 11, 22 Dec 2026: Pinball's HUD shows its objectives, not its points (was "pinball" too)
````

**95.** `scripts/score-bug-check.tsx` line 89 · **RULE**: Pinball's live score must now show

Old:

````ts
check(!showsLiveScore("pinball", true) && !showsLiveScore("matchup", true), "Pinball and Gemstone publish, but their HUD already shows the score, so the bug shows the context");
````

New:

````ts
check(showsLiveScore("pinball", true) && !showsLiveScore("matchup", true), "Gemstone publishes, but its HUD already shows the score, so the bug shows the context; Pinball's HUD no longer shows its points, so the bug does"); // pinRev 11, 22 Dec 2026 (was !showsLiveScore("pinball", true))
````

**96.** `scripts/score-bug-check.tsx` line 101 · **RULE**: Pinball's live score must now show

Old:

````ts
check(live("tilt", true) && live("homerun", true) && live("breaker", true) && !live("flip", true) && !live("pinball", true) && !live("equation", false) && !live("tilt", false) && !live("snip", true), "the live face is a publishing arcade game whose HUD doesn't show the score");
````

New:

````ts
check(live("tilt", true) && live("homerun", true) && live("breaker", true) && !live("flip", true) && live("pinball", true) /* pinRev 11, 22 Dec 2026 (was !live) */ && !live("equation", false) && !live("tilt", false) && !live("snip", true), "the live face is a publishing arcade game whose HUD doesn't show the score");
````

**97.** `scripts/scoring-audit-arcade-check.ts` line 243 · **RULE**: opposite help text is required for Spacewalk: a hit never costs points

Old:

````ts
  ok(/last one just ends the run/.test(help("cross").score) && /half your rows and crossings points/.test(help("cross").score), "Spacewalk's help: the last hit is free; hits take at most half");
````

New:

````ts
  ok(!/hit costs|at most half|more than half/.test(help("cross").score) && /costs a life/.test(all("cross")), "Spacewalk's help: a hit costs a life, never points (crossRev 18, 22 Dec 2026)");
````

**98.** `scripts/scoring-audit-arcade-check.ts` line 244 · **RULE**: opposite help text is required for Wavefront: a hit never costs points

Old:

````ts
  ok(/losing the last just ends the run/.test(help("wavefront").score) && /half your ships, hits and waves points/.test(help("wavefront").score), "Wavefront's help: the last life is free; lives take at most half");
````

New:

````ts
  ok(!/life lost costs|more than half/.test(help("wavefront").score) && /costs a life, never points/.test(all("wavefront")), "Wavefront's help: a hit costs a life, never points (wavRev 19, 22 Dec 2026)");
````

**99.** `scripts/scoring-audit-arcade-check.ts` line 245 · **RULE**: opposite help text is required for Fission: a touch never costs points

Old:

````ts
  ok(/before your last costs/.test(help("burst").score) && /Wasted shots beyond one for each atom popped/.test(help("burst").score) && /half your atom points/.test(help("burst").score) && /wasted/.test(all("burst")), "Fission's help: the last life is free, wasted shots, the half cap");
````

New:

````ts
  ok(!/life lost costs|before your last costs|half your atom points/.test(help("burst").score) && /costs a life, never points/.test(all("burst")) && /few missed beams/.test(help("burst").score), "Fission's help: a touch costs a life, never points; missed beams cost accuracy (burstRev 18, 22 Dec 2026)");
````

**100.** `scripts/scoring-audit-arcade-check.ts` line 246 · **RULE**: the intro must name accuracy, not wasted shots

Old:

````ts
  ok(/wasted shots/.test(INTRO_SCORE.burst) && INTRO_SCORE.burst.length <= 90, `Fission's intro names wasted shots: ${INTRO_SCORE.burst}`);
````

New:

````ts
  ok(/accuracy/.test(INTRO_SCORE.burst) && INTRO_SCORE.burst.length <= 90, `Fission's intro names accuracy: ${INTRO_SCORE.burst}`);
````

**101.** `scripts/server-input-check.ts` line 273 · **RULE**: the server accepts one more input field (Tempo's track in Practice)

Old:

````ts
  { file: PR, name: "practiceGenerateFn", good: { type: "reaction", example: false }, fields: { type: "text", example: "bool" } },
````

New:

````ts
  { file: PR, name: "practiceGenerateFn", good: { type: "reaction", example: false }, fields: { type: "text", example: "bool", track: "text" } },
````

**104.** `scripts/tempo-ease-check.ts` line 77 · **RULE**: the part comparison is on beatRev 15's spec, not the dealt one

Old:

````ts
ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 2 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 2 && JSON.stringify(LIVE_BANDS.beat.std?.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2; parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
````

New:

````ts
ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 3 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 3 && JSON.stringify(BEAT_STD_SPEC_V15.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // The gameplay build, 22 Dec 2026: beatRev 16 has its own two parts, so the part keys are compared on beatRev 15's spec (was BEAT_REV_LANES + 2 and LIVE_BANDS' parts); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2; parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
````

**106.** `scripts/wavefront-ladder-check.ts` line 270 · **RULE**: the expected number of shots is worked out another way

Old:

````ts
      const want = level === "normal" ? 1 : WAVEFRONT_LEVELS_WIDE[level].volley;
````

New:

````ts
      const want = Math.trunc(240 / FLEET_LEVELS[level].shotEvery); // wavRev 19 (22 Dec 2026): the plain shots of four seconds
````

**108.** `scripts/arcade-fx-check.ts` line 461 · **RULE**: a new effect state is tested (a Fission fusion)

Old: none, the line is new.

New:

````ts
      // burstRev 18: a fusion.
      (s) => ({ ...s, fu: { ...s.fu, fusions: (s.fu?.fusions ?? 0) + 1, fuseX: 195 * 256, fuseY: 200 * 256 } }),
````

**109.** `scripts/arcade-self-replay-check.ts` line 340 · **RULE**: goes with line 11

Old: none, the line is new.

New:

````ts
  /** What the game's own controls send for a random candidate on this state (or nothing), for a game whose server refuses any other input. */
  controls?: (state: any, wild: ArcadeInputEvent) => ArcadeInputEvent | null;
````

**116.** `scripts/ghosts-check.ts` line 120 · **RULE**: new assertion: the cargo run shows no route ghost

Old: none, the line is new.

New:

````ts
  const cargo = fixture.runs.filter((r) => r.puzzle?.type === "cross" && Number(r.puzzle["crossRev"]) >= 18);
  check(cargo.length > 0 && cargo.every((r) => courseGhostOf("cross")!.read(replayToEnd(makeStepper(r.puzzle as never, r.answer)!, () => {}).state) === null), "Spacewalk's cargo run shows no route ghost");
````

**117.** `scripts/overcharge-o1-check.ts` line 57 · **RULE**: names the games that line 47 treats as having no Overcharge

Old: none, the line is new.

New:

````ts
/** Games whose dealt stamp has no Overcharge any more. */
const OVERCHARGE_GONE = new Set<string>(["wavefront", "burst"]);

````

**118.** `scripts/overcharge-o2-check.ts` line 45 · **RULE**: names the games that line 51 treats as having no Overcharge

Old: none, the line is new.

New:

````ts

/** Games whose dealt stamp has no Overcharge any more. */
const OVERCHARGE_GONE = new Set<string>(["cross", "rally", "beat", "pinball"]);
````

**119.** `scripts/overcharge-o2-check.ts` line 116 · **RULE**: a new row: Pinball's demo does not play on the later stamp

Old: none, the line is new.

New:

````ts
    later: { pin: "pinballPreCalls", rev: PIN_REV_CALLS, demos: false }, // pinRev 11 since 22 Dec 2026
````

Changed again since; the batch now reads:

````ts
    later: { pin: "pinballPreCalls", rev: PIN_REV_TALL, demos: false }, // pinRev 12 since 22 Dec 2026 (was PIN_REV_CALLS)
````

**132.** `scripts/release-standard.ts` line 219 · **RULE**: the older entries are proved as archived ones

Old: none, the line is new.

New:

````ts
/**
 * Games whose rooms have moved past this table's stamp (the gameplay build, 22 Dec 2026): the entry they had stays in
 * arcade-standard/archive/, and both it and this table's own entry are still proved, as archived ones.
 */
const moved: Partial<Record<string, StdEntry>> = { beat: beat15, burst: burst15, cross: cross15, pinball: pinball10, rally: rally16, wavefront: wavefront17 };
````

**133.** `scripts/release-standard.ts` line 225 · **RULE**: the older entries are proved as archived ones

Old: none, the line is new.

New:

````ts
  const archived = moved[old.type];
  if (archived && archived !== old) {
    historicalEntries.push(currentEntry(archived));
    return old;
  }
````

**137.** `scripts/arcade-standard/beat.ts` · **RULE**: the whole entry is rewritten: parts, perfect runs and test players; the old file is in archive/ and still runs

Exact old (`-`) and new (`+`) lines:

````diff
@@ -2,4 +2,4 @@
- * arcade-standard-check's case for `beat` (see ./entry.ts): Tempo beatRev 12 (docs/arcade-standard/beat.md; beatRev 11 with
- * a missed note scoring 0). Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the
- * entry moved to the dealt stamp, beatRev 12; beatRev 11's miss cost is still proved below on a beatRev 11 state.
- * States are built by hand from beatRev 11's init; the sim's rules are read, never copied.
+ * Tempo on the arcade scoring standard (docs/arcade-standard/beat.md): beatRev 16 since 22 Dec 2026, two original tracks
+ * and their five choices (shared notes, choices). Perfect runs are the two-thumb player's (scripts/beat-song-player.ts)
+ * on every track and level with every choice Advanced, replayed by the server. Played: one stray tap, and a slow
+ * drummer. Idle: no input, 0.
@@ -7,17 +7,6 @@
-/* eslint-disable @typescript-eslint/no-explicit-any */
-import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
-import { caseEntry, type StdCase } from "./entry";
-import {
-  beatAccuracy,
-  beatFeatureCounts,
-  beatGameFor,
-  beatStdParts,
-  BEAT_REV_EASE,
-  BEAT_REV_FLOOR,
-  BEAT_REV_STD,
-  BEAT_V11_ACC_FULL,
-  BEAT_REV_STREAK25, // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15)
-  beatFullLines, // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15)
-  BEAT_V15_MAX, // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15)
-  type BeatState,
-} from "../../src/lib/arcade/beat";
+import { BEAT_INPUT_TAP, beatGameFor, beatStdParts, BEAT_REV_EASE } from "../../src/lib/arcade/beat";
+import { BEAT_REV_SONG, BEAT_SONG_STD, beatSongParts } from "../../src/lib/arcade/beatSong";
+import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
+import { replayBeatRun } from "../../src/lib/duel/beat";
+import { playEvents, runOf } from "../beat-song-player";
+import type { StdEntry, StdRun } from "./entry";
@@ -25,106 +14,6 @@ import {
-const SEED = 4242;
-const game = beatGameFor(BEAT_REV_FLOOR);
-// Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15): the entry moves to the dealt stamp (core 120,
-// Perfect streak 25); beatRev 11's and 12's proofs below stay, on beatRev 12's game (`game`).
-const game15 = beatGameFor(BEAT_REV_STREAK25);
-function base15(): BeatState {
-  const s = game15.init(SEED) as BeatState;
-  return { ...s, tick: game15.runTicks, acted: 1 } as BeatState;
-}
-/** `plain` on beatRev 15: 250 plain notes, so per mille = quarters exactly. */
-function plain15(quarters: number): BeatState {
-  return { ...plain(quarters), ...pick(base15()) } as BeatState;
-}
-/** beatRev 15's own fields (its level's flags), laid over a beatRev 12 state built the same way. */
-function pick(s: BeatState): Partial<BeatState> {
-  const { chart: _c, judged: _j, perfect: _p, ok: _o, good: _g, misses: _m, tick: _t, acted: _a, ...rest } = s as BeatState & Record<string, unknown>;
-  return rest as Partial<BeatState>;
-}
-
-/** beatRev 11's init with the run over and input recorded. */
-function base(): BeatState {
-  const s = game.init(SEED) as BeatState;
-  return { ...s, tick: game.runTicks, acted: 1 } as BeatState;
-}
-
-/** A state whose chart has 250 plain notes (no golden notes or double taps), so per mille = quarters exactly. */
-function plain(quarters: number): BeatState {
-  const s = base();
-  const n = 250;
-  const chart = { ...s.chart, ticks: Array.from({ length: n }, (_, i) => 200 + i * 15), lanes: Array(n).fill(0), holds: Array(n).fill(0), swipes: Array(n).fill(0), golds: Array(n).fill(0), pairs: Array(n).fill(-1) };
-  const q = Math.min(quarters, 4 * n);
-  return { ...s, chart, judged: Array(n).fill(0), perfect: Math.floor(q / 4), ok: q % 4, good: 0, misses: 0 };
-}
-
-function parts(s: BeatState): Record<string, number> {
-  return Object.fromEntries((beatStdParts(s) ?? []).map((p) => [p.key, p.points]));
-}
-
-export const stdCase: StdCase = {
-  game: game15, // Changed with Joe's approval, 18 Dec 2026 (beatRev 15) (was: game)
-  fullAt: BEAT_V11_ACC_FULL,
-  perfect() {
-    const s = base15(); // Changed with Joe's approval, 18 Dec 2026 (beatRev 15) (was: base())
-    const n = s.chart.ticks.length;
-    const { golds, doubles } = beatFeatureCounts(s);
-    return { ...s, perfect: n, good: 0, ok: 0, misses: 0, fevers: 4, goldsHit: golds, doublesDone: doubles, maxStreak: n };
-  },
-  idle() {
-    // Played (a stray tap) and never hit a note: every note missed, no feature.
-    const s = base15(); // Changed with Joe's approval, 18 Dec 2026 (beatRev 15) (was: base())
-    return { ...s, misses: s.chart.ticks.length, strays: 1 };
-  },
-  core(value) {
-    return plain15(value); // Changed with Joe's approval, 18 Dec 2026 (beatRev 15) (was: plain(value))
-  },
-  older() {
-    return beatGameFor(BEAT_REV_EASE).init(SEED);
-  },
-  extra(ok) {
-    // Changed with Joe's approval, 18 Dec 2026 (beatRev 15): the Perfect streak pays its share of 25 on beatRev 15, the core 120.
-    {
-      const s = base15();
-      const n = s.chart.ticks.length;
-      const at = beatFullLines(s).streak;
-      ok(at > 0 && at <= n && parts({ ...s, maxStreak: at }).streak === BEAT_V15_MAX.streak && parts({ ...s, maxStreak: at - 1 }).streak === Math.floor((BEAT_V15_MAX.streak * (at - 1)) / at), `beat 15: the Perfect streak pays its share of 25, full at ${at} of the song's ${n} notes`);
-      ok(parts({ ...s, perfect: n, misses: 0 }).core === BEAT_V15_MAX.core, "beat 15: every note Perfect pays the core's 120");
-      const f = [0, 1, 2, 3, 4, 5].map((k) => parts({ ...s, fevers: k }).fever);
-      ok(JSON.stringify(f) === JSON.stringify([0, 6, 12, 18, 25, 25]), `beat 15: fever keeps 0/6/12/18/25 (got ${f})`);
-    }
-    const s = base();
-    const n = s.chart.ticks.length;
-    const { golds, doubles } = beatFeatureCounts(s);
-    ok(golds > 0 && doubles > 0, `beat: the seed's song has golden notes (${golds}) and double taps (${doubles})`);
-    // Fever: 25 × fevers ÷ 4 (6, 12, 18, 25), nothing more past 4.
-    const fever = [0, 1, 2, 3, 4, 5, 9].map((f) => parts({ ...s, fevers: f }).fever);
-    ok(JSON.stringify(fever) === JSON.stringify([0, 6, 12, 18, 25, 25, 25]), `beat: fever pays 0/6/12/18/25/25/25 for 0/1/2/3/4/5/9 fevers (got ${fever})`);
-    // Golden notes and double taps: a share of 15 of the song's own count.
-    for (let k = 0; k <= golds; k++) {
-      const got = parts({ ...s, goldsHit: k }).gold;
-      if (got !== Math.floor((15 * k) / golds)) ok(false, `beat: ${k} of ${golds} golden notes pay ${got}`);
-    }
-    ok(parts({ ...s, goldsHit: golds }).gold === 15 && parts({ ...s, goldsHit: golds - 1 }).gold! < 15, "beat: golden notes are full only with every one hit");
-    for (let k = 0; k <= doubles; k++) {
-      const got = parts({ ...s, doublesDone: k }).double;
-      if (got !== Math.floor((15 * k) / doubles)) ok(false, `beat: ${k} of ${doubles} double taps pay ${got}`);
-    }
-    ok(parts({ ...s, doublesDone: doubles }).double === 15, "beat: every double tap pays 15");
-    // Perfect streak: a share of 15 of the song's notes.
-    ok(parts({ ...s, maxStreak: n }).streak === 15 && parts({ ...s, maxStreak: n - 1 }).streak === Math.floor((15 * (n - 1)) / n) && parts({ ...s, maxStreak: Math.floor(n / 2) }).streak === Math.floor((15 * Math.floor(n / 2)) / n), "beat: the Perfect streak pays its share of the song's notes");
-    // A song without golden notes or double taps pays 0 there (never a division by 0).
-    const bare = plain(800);
-    ok(parts({ ...bare, goldsHit: 3, doublesDone: 3 }).gold === 0 && parts({ ...bare, goldsHit: 3, doublesDone: 3 }).double === 0, "beat: no golden notes or double taps in the song pay 0");
-    // Mistakes: a miss costs 2 quarters of the song (Perfect 4, Good 3, OK 1), never below 0.
-    const a = plain(800);
-    const v11 = { ...a, floor: undefined };
-    ok(beatGameFor(BEAT_REV_STD).init(SEED).floor === undefined, "beat: beatRev 11 states carry no floor");
-    ok(beatAccuracy({ ...v11, misses: 1 }) === 798 && beatAccuracy({ ...v11, misses: 1000 }) === 0, "beat: on beatRev 11 a miss costs 2 thousandths on a 250-note song, accuracy never below 0");
-    // beatRev 12: a missed note scores 0, so misses never take away what the hits earned.
-    ok(a.floor === 1 && beatAccuracy({ ...a, misses: 1 }) === 800 && beatAccuracy({ ...a, misses: 1000 }) === 800, "beat: on beatRev 12 a missed note scores 0 and takes nothing off");
-    ok(beatAccuracy({ ...a, perfect: 0, good: 100, ok: 0 }) === 300 && beatAccuracy({ ...a, perfect: 0, good: 0, ok: 100 }) === 100, "beat: Good counts 3, OK 1");
-    // Features never touch the core: the same judgements with every feature earned keep the same accuracy points.
-    const mid = plain(700);
-    ok(parts(mid).core === parts({ ...mid, fevers: 4, maxStreak: 100 }).core, "beat: features never change the accuracy points");
-    // A run with no input scores 0; the parts are null for the earlier stamp.
-    ok(game.score(game.init(SEED)) === 0, "beat: no input scores 0");
-  },
+const LEVELS = ["easy", "normal", "hard", "expert"] as const;
+const SEEDS = [2, 3];
+const tap = (t: number, a: number): ArcadeInputEvent => ({ t, k: BEAT_INPUT_TAP, a, b: 0, c: 0, d: 0 });
+const served = (seed: number, level: (typeof LEVELS)[number], events: ArcadeInputEvent[]) => {
+  const r = replayBeatRun(seed, runOf(seed, level, events).raw, BEAT_REV_SONG, level);
+  return { ...r, score: r.flagged ? -1 : r.score };
@@ -133 +22,25 @@ export const stdCase: StdCase = {
-export const entry = caseEntry("beat", ARCADE_STANDARD.beat.spec!, ARCADE_STANDARD.beat.parts, stdCase);
+export const entry: StdEntry = {
+  type: "beat",
+  field: "beatRev",
+  rev: BEAT_REV_SONG,
+  before: BEAT_REV_SONG - 1,
+  parts: BEAT_SONG_STD.parts,
+  spec: BEAT_SONG_STD,
+  liveSpec: true,
+  perfect: (): StdRun[] =>
+    LEVELS.flatMap((level) =>
+      SEEDS.map((seed) => {
+        const r = served(seed, level, playEvents(seed, level));
+        const parts = beatSongParts(r.state);
+        return { label: `${level}, track ${seed % 2}`, score: r.score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
+      }),
+    ),
+  played: (): StdRun[] =>
+    SEEDS.flatMap((seed) => [
+      { label: `track ${seed % 2}: one stray tap`, score: served(seed, "normal", [tap(5, 0)]).score, want: 1 },
+      { label: `track ${seed % 2}: a slow drummer`, score: served(seed, "normal", Array.from({ length: 60 }, (_, i) => tap(60 + i * 70, i % 4))).score },
+    ]),
+  idle: (): StdRun[] => SEEDS.map((seed) => ({ label: `track ${seed % 2}: no input`, score: served(seed, "normal", []).score })),
+  help: { terms: ["Shared notes", "Choices", "Advanced", "Standard"] },
+  older: () => beatStdParts(beatGameFor(BEAT_REV_EASE).init(4242)) === null,
+};
````

**138.** `scripts/arcade-standard/burst.ts` · **RULE**: the whole entry is rewritten: parts, perfect runs and test players; the old file is in archive/ and still runs

Exact old (`-`) and new (`+`) lines:

````diff
@@ -2,11 +2,3 @@
- * Fission (`burst`) under the arcade scoring standard: burstRev 10 (docs/arcade-standard/burst.md).
- *
- * Parts (straight lines, 200 in all): core 140 × atoms popped ÷ 87 (every split piece counts; golden atoms are not
- * atoms), wave clears up to 35 (7 a wave × 5), golden atoms up to 25 (5 each × 5), power-ups 0; each life lost −5.
- *
- * `perfect()` plays an oracle through the real sim and scores it through the server's replay (replayBurstRun): the
- * oracle uses the phone's own inputs (a snap move, c = 1, puts the ship exactly under a spot, as a finger in the
- * control strip does; a tap fires), searching each shot with the sim itself: of the spots and moments it could fire
- * from, it takes the one whose shot pops something soonest without the ship being touched, golden atoms first.
- * PERFECT_SEED is a room seed on which it pops all 87 atoms, clears every wave within its quick time, takes all five
- * golden atoms and loses no life.
+ * Fission on the arcade scoring standard (docs/arcade-standard/burst.md): burstRev 18 since 22 Dec 2026, splits and fusions
+ * (waves, clear speed, accuracy). Perfect runs are the deal's own witnesses (scripts/burst18-deal.ts), replayed by the
+ * server. Played: one shot, and a walk that fires as it goes. Idle: no input, 0.
@@ -14,14 +6,2 @@
-import {
-  burstCheckpoint,
-  burstGameFor,
-  burstGoldenCount,
-  burstStdParts,
-  BURST_CHECKPOINT_INTERVAL,
-  BURST_INPUT_FIRE,
-  BURST_INPUT_MOVE,
-  BURST_MOVE_SNAP,
-  BURST_REV_OVERCHARGE, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  BURST_V10_PARTS,
-  BURST_WORLD_W,
-  type BurstState,
-} from "../../src/lib/arcade/burst";
+import { burstFusionParts, BURST_FUSION_STD, BURST_REV_FUSION } from "../../src/lib/arcade/burstFusion";
+import { burstEdge, burstGameFor, BURST_REV_DIRECTIONAL, type BurstDirection } from "../../src/lib/arcade/burst";
@@ -29 +9,2 @@ import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
-import { encodeBurstRun, replayBurstRun } from "../../src/lib/duel/burst";
+import { finishRun, serverFusion } from "../burst-fusion-player";
+import { LEVELS, readWins } from "../burst18-deal";
@@ -32,85 +13,4 @@ import type { StdEntry, StdRun } from "./entry";
-const FP = 256;
-// Rooms deal burstRev 11 since Nov 2026 (the scoring audit): burstRev 10's play and parts, the last life free, wasted beams cost.
-// Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal burstRev 12, burstRev 11
-// with kinder wave clears, so the entry and its perfect run are on burstRev 12; then burstRev 13 (bigger atoms), so they
-// are on burstRev 13. Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's burstRev 14): the middle atoms, so on burstRev 14.
-const game = burstGameFor(BURST_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-/** How far ahead (ticks) the oracle looks for a shot's result, and the firing delays it tries. */
-const FLIGHT = 90;
-const DELAYS = [0, 3, 6, 10, 15, 20, 28, 36];
-
-type Ev = Omit<ArcadeInputEvent, "t">;
-const snap = (x: number): Ev => ({ k: BURST_INPUT_MOVE, a: Math.max(12, Math.min(BURST_WORLD_W - 12, Math.round(x))), b: 0, c: BURST_MOVE_SNAP, d: 0 });
-
-/** Steps `s` with a plan (tick offset → event), up to `n` ticks; null if a life is lost or the run ends badly. */
-function run(s: BurstState, plan: Map<number, Ev>, n: number, stop: (s: BurstState) => boolean): { s: BurstState; k: number } | null {
-  let st = s;
-  for (let k = 1; k <= n; k++) {
-    const ev = plan.get(k);
-    st = game.step(st, ev ? { ...ev, t: st.tick + 1 } : null);
-    if (st.lives < s.lives) return null;
-    if (stop(st)) return { s: st, k };
-    if (game.isOver(st)) return null;
-  }
-  return null;
-}
-
-/** Whether the ship can stand at its spot for `n` ticks untouched. */
-function safeFor(s: BurstState, n: number): boolean {
-  let st = s;
-  for (let k = 0; k < n && !game.isOver(st); k++) {
-    st = game.step(st, null);
-    if (st.lives < s.lives) return false;
-  }
-  return true;
-}
-
-/** The oracle's next plan from state `s` (offsets from now), or an escape. */
-function decide(s: BurstState): Map<number, Ev> {
-  let best: { plan: Map<number, Ev>; cost: number } | null = null;
-  // Where each atom (and the golden atom) will be after each delay, from the sim itself.
-  const future: BurstState[] = [s];
-  for (let k = 1; k <= DELAYS.at(-1)! + 1; k++) future.push(game.step(future[k - 1]!, null));
-  const goldUp = (s.gn ?? -1) >= 0;
-  for (const d of DELAYS) {
-    const f = future[d + 1]!;
-    const xs: number[] = f.balls.map((b) => b.x / FP);
-    if ((f.gn ?? -1) >= 0) xs.push((f.gx ?? 0) / FP);
-    for (const x0 of xs) {
-      for (const off of [0, -4, 4]) {
-        const x = x0 + off;
-        const plan = new Map<number, Ev>([[d + 1, snap(x)], [d + 2, { k: BURST_INPUT_FIRE, a: 0, b: (s.tick + d) & 1, c: 0, d: 0 }]]);
-        const before = { hits: s.hits, gold: burstGoldenCount(s) };
-        const r = run(s, plan, d + 2 + FLIGHT, (st) => st.hits > before.hits || burstGoldenCount(st) > before.gold);
-        if (!r) continue;
-        const gold = burstGoldenCount(r.s) > before.gold;
-        // The ship must also survive standing there a little after the hit (the next decision moves it).
-        if (!safeFor(r.s, 8)) continue;
-        const cost = r.k - (gold && goldUp ? 1000 : 0);
-        if (!best || cost < best.cost) best = { plan, cost };
-      }
-    }
-    if (best && best.cost < d + 2) break;
-  }
-  if (best) return best.plan;
-  // Nothing to hit safely now: move to the safest spot for a moment.
-  for (let x = 12; x <= BURST_WORLD_W - 12; x += 6) {
-    const plan = new Map<number, Ev>([[1, snap(x)]]);
-    if (safeForAfter(s, plan)) return plan;
-  }
-  return new Map();
-}
-
-function safeForAfter(s: BurstState, plan: Map<number, Ev>): boolean {
-  let st = s;
-  for (let k = 1; k <= 30 && !game.isOver(st); k++) {
-    const ev = plan.get(k);
-    st = game.step(st, ev ? { ...ev, t: st.tick + 1 } : null);
-    if (st.lives < s.lives) return false;
-  }
-  return true;
-}
-
-/** Plays the oracle on a seed; returns the input log and the final state. */
-export function playOracle(seed: number): { events: ArcadeInputEvent[]; state: BurstState } {
-  let s = game.init(seed);
+const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
+/** A run that holds `dir(tick)` and taps every `every` ticks, as the phone's controls send it. */
+function held(seed: number, every: number, dir: (t: number) => BurstDirection): ArcadeInputEvent[] {
+  const game = burstGameFor(BURST_REV_FUSION, "normal");
@@ -118,12 +18,3 @@ export function playOracle(seed: number): { events: ArcadeInputEvent[]; state: B
-  let plan = new Map<number, Ev>();
-  let planAt = 0;
-  while (!game.isOver(s) && s.tick < game.runTicks) {
-    const busy = s.shots.length > 0 || s.burstLeft > 0;
-    const offset = s.tick + 1 - planAt;
-    const pending = [...plan.keys()].some((k) => k >= offset);
-    if (!busy && !pending && (s.balls.length > 0 || (s.gn ?? -1) >= 0)) {
-      plan = decide(s);
-      planAt = s.tick;
-    }
-    const ev = plan.get(s.tick + 1 - planAt);
-    const e = ev ? { ...ev, t: s.tick + 1 } : null;
+  let s = game.init(seed);
+  while (!game.isOver(s)) {
+    const e = burstEdge(s, dir(s.tick), s.tick % every === 0 && dir(s.tick) === s.heldDir);
@@ -133 +24 @@ export function playOracle(seed: number): { events: ArcadeInputEvent[]; state: B
-  return { events, state: s };
+  return events;
@@ -135,8 +26,4 @@ export function playOracle(seed: number): { events: ArcadeInputEvent[]; state: B
-
-/** A room seed on which the oracle plays a perfect run (found by scanning; see the check). */
-// Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): burstRev 13's bigger atoms change
-// the play, and the oracle scores 194 on burstRev 12's seed (1453580015), so the seed was found again by scanning on
-// burstRev 13 (the parts' rules and the oracle are unchanged).
-// Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's burstRev 14, the middle atoms): the oracle scores
-// 194 on burstRev 13's seed, so the seed was found again on burstRev 14 (level-tune's deal 64; `bun scripts/burst-small-oracle.ts --dealt`).
-export const PERFECT_SEED = 330123215; // Changed with Joe's approval, 23 Nov 2026 (was 489736026)
+const played = (seed: number, events: ArcadeInputEvent[]): number => {
+  const r = serverFusion(seed, "normal", finishRun(seed, "normal", events).raw);
+  return r.flagged ? -1 : r.score;
+};
@@ -147,20 +34,17 @@ export const entry: StdEntry = {
-  rev: BURST_REV_OVERCHARGE, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  parts: [
-    { key: "core", label: "Atoms popped (every split piece counts), 140 × popped ÷ 87", max: BURST_V10_PARTS.core },
-    { key: "clear", label: "Wave clears: up to 7 a wave × 5, full within the quick time, 0 at three times it (burstRev 12 to 14; twice it on 10 and 11); full at 19 of 35 on burstRev 14", max: BURST_V10_PARTS.clear }, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14): the label (Changed with Joe's approval, 26 Nov 2026: the label's last clause.)
-    { key: "gold", label: "Golden atoms: 12 for one, full at 2 of 5 (burstRev 14)", max: BURST_V10_PARTS.gold }, // Changed with Joe's approval, 26 Nov 2026 (labels only: D5's burstRev 14)
-  ],
-  /** The oracle's run on PERFECT_SEED, encoded as the phone does and scored by the server's replay. */
-  perfect(): StdRun[] {
-    const { events, state } = playOracle(PERFECT_SEED);
-    const checkpoints: unknown[] = [];
-    let s = game.init(PERFECT_SEED);
-    const byTick = new Map(events.map((e) => [e.t, e]));
-    while (!game.isOver(s) && s.tick < game.runTicks) {
-      s = game.step(s, byTick.get(s.tick + 1) ?? null);
-      if (s.tick % BURST_CHECKPOINT_INTERVAL === 0) checkpoints.push(burstCheckpoint(s));
-    }
-    const raw = encodeBurstRun({ seed: PERFECT_SEED, claimedScore: game.score(state), events, endTick: state.tick, checkpoints } as never);
-    const replay = replayBurstRun(PERFECT_SEED, raw, BURST_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-    const p = burstStdParts(replay.state);
-    return [{ label: "an oracle run, server replay", score: replay.score, parts: { core: p.core, clear: p.clear, gold: p.gold } }];
+  rev: BURST_REV_FUSION,
+  before: BURST_REV_FUSION - 1,
+  parts: BURST_FUSION_STD.parts,
+  spec: BURST_FUSION_STD,
+  liveSpec: true,
+  perfect: (): StdRun[] => {
+    const wins = readWins();
+    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
+      const r = serverFusion(seed, level, raw);
+      const parts = burstFusionParts(r.state)!;
+      return {
+        label: `${level} seed ${seed} (200 at ${r.endedSeconds} s)`,
+        score: r.flagged ? -1 : r.score,
+        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
+        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
+      };
+    }));
@@ -167,0 +52,7 @@ export const entry: StdEntry = {
+  played: (): StdRun[] => seeds().flatMap((seed) => [
+    { label: `seed ${seed}: shots from the middle`, score: played(seed, held(seed, 90, () => 0)) },
+    { label: `seed ${seed}: a walk that fires`, score: played(seed, held(seed, 45, (t) => (Math.trunc(t / 80) % 2 ? 1 : -1))) },
+  ]),
+  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
+  help: { terms: ["Waves", "Clear speed", "Accuracy"] },
+  older: () => burstFusionParts(burstGameFor(BURST_REV_DIRECTIONAL).init(4242)) === null,
````

**139.** `scripts/arcade-standard/cross.ts` · **RULE**: the whole entry is rewritten: parts, perfect runs and test players; the old file is in archive/ and still runs

Exact old (`-`) and new (`+`) lines:

````diff
@@ -2,5 +2,3 @@
- * Jaywalk on the arcade scoring standard (docs/arcade-standard/cross.md): crossRev 11 since 3 Nov 2026 (no coins, the
- * no-stop streak, a hit costs 15; crossRev 10 before it). Perfect runs are the perfect-play oracle's
- * (scripts/cross-ceiling.ts) on crossRev 11: every crossing no-stop (never more than half a second on the kerb or the
- * island), no hit, ten close calls or more and the core past its full figure, replayed through the server. Played: one
- * sideways step (no row) scores 1.
+ * Spacewalk on the arcade scoring standard (docs/arcade-standard/cross.md): crossRev 18 since 22 Dec 2026, the cargo run
+ * (five deliveries, two safe decks, damage-free deliveries, completion speed). Perfect runs are the deal's own witnesses
+ * (scripts/cross18-deal.ts), replayed by the server. Played: one sideways step scores 1.
@@ -8,2 +6,2 @@
-// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): CROSS_OC_STD and CROSS_REV_OVERCHARGE for crossRev 15 (crossRev 13's Normal play and parts, with Overcharge).
-import { crossCheckpoint, crossGameFor, CROSS_INPUT_MOVE, CROSS_OC_STD, CROSS_REV_OVERCHARGE, type CrossState } from "../../src/lib/arcade/cross";
+import { crossCheckpoint, crossGameFor, CROSS_CHECKPOINT_INTERVAL, CROSS_INPUT_MOVE, type CrossState } from "../../src/lib/arcade/cross";
+import { cargoBandParts, CROSS_CARGO_STD, CROSS_REV_CARGO } from "../../src/lib/arcade/crossCargo";
@@ -12,2 +10 @@ import { encodeCrossRun, replayCrossRun } from "../../src/lib/duel/cross";
-import { crossCeilingRun } from "../cross-ceiling";
-import { roomSeed } from "../arcade-skill-bands/games";
+import { LEVELS, readWins } from "../cross18-deal";
@@ -17,2 +14,2 @@ import type { StdEntry, StdRun } from "./entry";
-function serverScore(seed: number, events: ArcadeInputEvent[]): number {
-  const game = crossGameFor(CROSS_REV_OVERCHARGE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+export function serverScore(seed: number, events: ArcadeInputEvent[]): number {
+  const game = crossGameFor(CROSS_REV_CARGO);
@@ -24 +21 @@ function serverScore(seed: number, events: ArcadeInputEvent[]): number {
-    if (state.tick % 300 === 0) checkpoints.push(crossCheckpoint(state));
+    if (state.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(state));
@@ -26,2 +23,2 @@ function serverScore(seed: number, events: ArcadeInputEvent[]): number {
-  const raw = encodeCrossRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints });
-  return replayCrossRun(seed, raw, CROSS_REV_OVERCHARGE).score; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  const r = replayCrossRun(seed, encodeCrossRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints }), CROSS_REV_CARGO);
+  return r.flagged ? -1 : r.score;
@@ -28,0 +26 @@ function serverScore(seed: number, events: ArcadeInputEvent[]): number {
+const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
@@ -33,18 +31,16 @@ export const entry: StdEntry = {
-  // crossRev 12 since Nov 2026 (the scoring audit): crossRev 11's play and parts; the hit that ends the run is free.
-  // crossRev 13 since 16 Nov 2026 (the Retro overhaul, stage 3): crossRev 12's rules and parts on lighter traffic.
-  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
-  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15 since 4 Dec 2026 (stage 12 O2):
-  // crossRev 13's Normal play and parts with one Overcharge window; crossRev 14 (the levels) is the stamp before it.
-  rev: CROSS_REV_OVERCHARGE,
-  before: CROSS_REV_OVERCHARGE - 1,
-  parts: CROSS_OC_STD.parts,
-  spec: CROSS_OC_STD,
-  perfect: (): StdRun[] =>
-    [0, 7, 61].map((n) => {
-      const r = crossCeilingRun(roomSeed(n), 1, CROSS_REV_OVERCHARGE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
-      return { label: `oracle seed ${r.seed} (${r.crossings} crossings, no-stop streak ${r.streakPts}, close calls ${r.closeCalls})`, score: r.flagged ? -1 : r.score };
-    }),
-  played: (): StdRun[] =>
-    [3, 40].map((n) => ({ label: `seed index ${n}: one sideways step`, score: serverScore(roomSeed(n), [{ t: 5, k: CROSS_INPUT_MOVE, a: 2, b: 0, c: 0, d: 0 }]) })),
-  idle: (): StdRun[] => [3, 40].map((n) => ({ label: `seed index ${n}: no input`, score: serverScore(roomSeed(n), []) })),
-  help: { terms: ["Rows and crossings", "No-stop streak", "Close calls", "hit costs 15"] },
+  rev: CROSS_REV_CARGO,
+  before: CROSS_REV_CARGO - 1,
+  parts: CROSS_CARGO_STD.parts,
+  spec: CROSS_CARGO_STD,
+  liveSpec: true,
+  perfect: (): StdRun[] => {
+    const wins = readWins();
+    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
+      const r = replayCrossRun(seed, raw, CROSS_REV_CARGO, level);
+      const p = cargoBandParts(r.state);
+      return { label: `${level} seed ${seed} (five deliveries in ${r.endedSeconds} s)`, score: r.flagged || p.points + p.bonus !== 200 ? -1 : r.score };
+    }));
+  },
+  played: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: one sideways step`, score: serverScore(seed, [{ t: 5, k: CROSS_INPUT_MOVE, a: 2, b: 0, c: 0, d: 0 }]), want: 1 })),
+  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: serverScore(seed, []) })),
+  help: { terms: ["Deliveries", "First deck", "Second deck with cargo", "Damage-free deliveries", "Completion speed"] },
````

**140.** `scripts/arcade-standard/pinball.ts` · **RULE**: the whole entry is rewritten: parts, perfect runs and test players; the old file is in archive/ and still runs

Exact old (`-`) and new (`+`) lines:

````diff
@@ -2,5 +2,4 @@
- * arcade-standard-check's case for `pinball` (see ./entry.ts): pinRev 6, the 90 s table on the standard. Table points
- * (no multiplier) on a straight line to 130, J-O-U-L-Z 10 a set (up to 2), multiball started 20, jackpots 5 each (up to
- * 3), ramp combos 5 each (up to 3). States are built from pinRev 6's own init; pinball-standard-check proves the play.
- * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the entry moved to the dealt
- * stamp, pinRev 7 (one J-O-U-L-Z set fills its 20); pinRev 6's 10 a set is still proved below on pinRev 6 states.
+ * Pinball on the arcade scoring standard (docs/arcade-standard/pinball.md): pinRev 11 since 22 Dec 2026, the calls (general
+ * table, letters, drop targets, skill shots, called ramps, combinations, multiball, jackpots). Perfect runs are the deal's
+ * own witnesses (scripts/pinball11-deal.ts), replayed by the server. Played: the planner's plain run with no second
+ * thoughts, and a flipper pressed on a beat. Idle: no input, 0.
@@ -8,12 +7,8 @@
-/* eslint-disable @typescript-eslint/no-explicit-any */
-import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
-import { caseEntry, type StdCase } from "./entry";
-import {
-  pinball6Game,
-  pinball7Game,
-  pinballGameForAny,
-  pinballStdParts,
-  PIN_V6_FULL_AT,
-  type Pin4State,
-} from "../../src/lib/arcade/pinball4";
-import { PIN_REV_LONG } from "../../src/lib/arcade/pinball";
+import { pinballGameForAny, pinballStdParts, type Pin4State } from "../../src/lib/arcade/pinball4";
+import { PIN_INPUT_FLIPPERS, PIN_REV_CALLS, PIN_REV_OVERCHARGE } from "../../src/lib/arcade/pinball";
+import { PIN_CALL_STD } from "../../src/lib/arcade/pinballCalls";
+import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
+import { replayPinballRun } from "../../src/lib/duel/pinball";
+import { LEVELS, readWins } from "../pinball11-deal";
+import { pinRunOf, play, served } from "../pinball11-player";
+import type { StdEntry, StdRun } from "./entry";
@@ -21,5 +16,7 @@ import { PIN_REV_LONG } from "../../src/lib/arcade/pinball";
-const base = (): Pin4State => ({ ...pinball7Game.init(7), acted: 1 });
-/** The same counts on a pinRev 6 state (10 a J-O-U-L-Z set). */
-const v6 = (s: Pin4State): Pin4State => ({ ...s, rev7: undefined });
-const at = (fields: Partial<Pin4State>): Pin4State => ({ ...base(), ...fields });
-const part = (s: Pin4State, key: string) => pinballStdParts(s)!.find((p) => p.key === key)!.points;
+const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
+/** Both flippers up and down on a beat. */
+const beat = (): ArcadeInputEvent[] => Array.from({ length: 170 }, (_, i) => ({ t: 40 + i * 30, k: PIN_INPUT_FLIPPERS, a: i % 2 ? 0 : 1 + (Math.trunc(i / 2) % 2), b: 0, c: 0, d: 0 }));
+const played = (seed: number, events: ArcadeInputEvent[]): number => {
+  const r = served(seed, "normal", pinRunOf(seed, "normal", events).raw);
+  return r.flagged ? -1 : r.score;
+};
@@ -27,30 +24,20 @@ const part = (s: Pin4State, key: string) => pinballStdParts(s)!.find((p) => p.ke
-export const stdCase: StdCase = {
-  game: pinball7Game,
-  fullAt: PIN_V6_FULL_AT,
-  perfect: () => at({ points: PIN_V6_FULL_AT, laneSets: 1, multiballs: 1, jackpots: 3, combos: 3 }),
-  idle: () => at({}),
-  core: (value) => at({ points: value }),
-  older: () => pinballGameForAny(PIN_REV_LONG).init(7),
-  extra(ok) {
-    // J-O-U-L-Z: 10 a completed set, up to 2.
-    for (const [n, want] of [[0, 0], [1, 10], [2, 20], [3, 20], [5, 20]] as const) ok(part(v6(at({ laneSets: n })), "joulz") === want, `pinball: on pinRev 6 ${n} J-O-U-L-Z sets pay ${want}`);
-    // pinRev 7: one set fills the part.
-    for (const [n, want] of [[0, 0], [1, 20], [2, 20], [5, 20]] as const) ok(part(at({ laneSets: n }), "joulz") === want, `pinball: on pinRev 7 ${n} J-O-U-L-Z sets pay ${want}`);
-    // Multiball: 20 once started, however many.
-    for (const [n, want] of [[0, 0], [1, 20], [2, 20], [4, 20]] as const) ok(part(at({ multiballs: n }), "multiball") === want, `pinball: ${n} multiballs pay ${want}`);
-    // Jackpots and ramp combos: 5 each, up to 3.
-    for (const [n, want] of [[0, 0], [1, 5], [2, 10], [3, 15], [4, 15], [9, 15]] as const) {
-      ok(part(at({ jackpots: n }), "jackpots") === want, `pinball: ${n} jackpots pay ${want}`);
-      ok(part(at({ combos: n }), "combos") === want, `pinball: ${n} ramp combos pay ${want}`);
-    }
-    // The features add to the core, never take from it (each feature's table points stay in the core).
-    const core = at({ points: 40_000 });
-    const all = at({ points: 40_000, laneSets: 1, multiballs: 1, jackpots: 2, combos: 1 });
-    ok(part(all, "core") === part(core, "core"), "pinball: earning features leaves the core as it was");
-    ok(pinball6Game.score(v6(all)) === pinball6Game.score(v6(core)) + 10 + 20 + 10 + 5 && pinball7Game.score(all) === pinball7Game.score(core) + 20 + 20 + 10 + 5, `pinball: features add their fixed amounts (${pinball6Game.score(all)})`);
-    // The score is held to 200; a negative or missing count never scores.
-    ok(pinball6Game.score(at({ points: PIN_V6_FULL_AT * 3, laneSets: 9, multiballs: 9, jackpots: 9, combos: 9 })) === 200, "pinball: never above 200");
-    ok(part(at({ points: -50 }), "core") === 0, "pinball: negative table points give no core");
-    // A new state carries the standard's fields; no multiplier above x1 on it (pinball-standard-check plays it).
-    const fresh = pinball6Game.init(3) as any;
-    ok(fresh.rev6 === 1 && fresh.combos === 0 && fresh.rev5 === 1 && fresh.mult === 1, "pinball: pinRev 6 states carry rev6, combos and the 90 s flag");
+export const entry: StdEntry = {
+  type: "pinball",
+  field: "pinRev",
+  rev: PIN_REV_CALLS,
+  before: PIN_REV_OVERCHARGE,
+  parts: PIN_CALL_STD.parts,
+  spec: PIN_CALL_STD,
+  liveSpec: true,
+  perfect: (): StdRun[] => {
+    const wins = readWins();
+    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
+      const r = replayPinballRun(seed, raw, PIN_REV_CALLS, level);
+      const parts = pinballStdParts(r.state as Pin4State)!;
+      return {
+        label: `${level} seed ${seed} (200 at ${r.endedSeconds} s)`,
+        score: r.flagged ? -1 : r.score,
+        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
+        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
+      };
+    }));
@@ -57,0 +45,7 @@ export const stdCase: StdCase = {
+  played: (): StdRun[] => seeds().flatMap((seed) => [
+    { label: `seed ${seed}: the plain player`, score: played(seed, play(seed, "normal", 1)) },
+    { label: `seed ${seed}: flippers on a beat`, score: played(seed, beat()) },
+  ]),
+  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
+  help: { terms: ["General table", "Letters", "Drop targets", "Skill shots", "Called ramps", "Combinations", "Multiball", "Jackpots"] },
+  older: () => (pinballGameForAny(PIN_REV_OVERCHARGE).init(4242) as Pin4State).call === undefined,
@@ -59,2 +52,0 @@ export const stdCase: StdCase = {
-
-export const entry = caseEntry("pinball", ARCADE_STANDARD.pinball.spec!, ARCADE_STANDARD.pinball.parts, stdCase);
````

Changed again since: the batch's copy is now `pinRev 12`'s, from PR 817.

**141.** `scripts/arcade-standard/rally.ts` · **RULE**: the whole entry is rewritten: parts, perfect runs and test players; the old file is in archive/ and still runs

Exact old (`-`) and new (`+`) lines:

````diff
@@ -2,5 +2,3 @@
- * arcade-standard-check's case for `rally` (see ./entry.ts): rallyRev 13 (the Retro overhaul, 15 Nov 2026), gold-ball
- * hits on a straight line (130), pink pads 3 each up to 10 (30), the six gold targets 5 each (30) and spin shots 2 each
- * up to 5 (10). The spin fix and rallyRev 12's replays are proved by scripts/rally-standard-check.ts, the lives by
- * scripts/retro-overhaul-check.ts. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul):
- * the entry moved to the dealt stamp, rallyRev 13 (core 130 and the spin part).
+ * Rally on the arcade scoring standard (docs/arcade-standard/rally.md): rallyRev 17 since 22 Dec 2026, setups and
+ * finishes (finishes, gold returns, setups, blue returns). Perfect runs are the deal's own witnesses
+ * (scripts/rally17-deal.ts), replayed by the server. Played: one drag, and a slow sweep. Idle: no input, 0.
@@ -8,25 +6,6 @@
-import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
-import { caseEntry, type StdCase } from "./entry";
-import { stdLine } from "../../src/lib/arcade/arcadeStandard"; // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-import {
-  rallyGameFor,
-  rallyStdParts,
-  RALLY_REV_CURVE,
-  RALLY_REV_LIVES,
-  RALLY_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-  RALLY_V14_LINES, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-  RALLY_V12_TARGETS_MAX, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-  RALLY_V13_CORE_MAX,
-  RALLY_V13_SPIN_MAX,
-  RALLY_V13_SPIN_PTS,
-  RALLY_RUN_TICKS,
-  RALLY_V10_BONUS_COUNT,
-  RALLY_V12_FULL_AT,
-  RALLY_V12_PAD_PTS,
-  RALLY_V12_PADS_MAX,
-  RALLY_V12_TARGET_PTS,
-  RALLY_REV_PLACE, // Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16)
-  RALLY_V16_LINES, // Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16)
-  RALLY_V16_TARGET_PTS, // Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16)
-  type RallyState,
-} from "../../src/lib/arcade/rally";
+import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
+import { rallyAttackParts, RALLY_ATTACK_STD, RALLY_REV_ATTACK } from "../../src/lib/arcade/rallyAttack";
+import { rallyGameFor, rallyStdParts, RALLY_REV_CURVE } from "../../src/lib/arcade/rally";
+import { finishRun, serverAttack } from "../rally-attack-player";
+import { LEVELS, readWins } from "../rally17-deal";
+import type { StdEntry, StdRun } from "./entry";
@@ -34,19 +13,6 @@ import {
-const game = rallyGameFor(RALLY_REV_LADDER); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-// Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16): the entry moves to the dealt stamp; rallyRev 14's
-// proofs below stay, on rallyRev 14's game (`game`).
-const game16 = rallyGameFor(RALLY_REV_PLACE);
-const L16 = RALLY_V16_LINES.normal;
-/** A final rallyRev 16 state built by hand from its init: acted, with the given placement points and best streak. */
-function made16(pts: number, best: number, extra: Partial<RallyState> = {}): RallyState {
-  const s = game16.init(SEED);
-  return { ...s, acted: 1, placePts: pts, bestStreak: best, tick: RALLY_RUN_TICKS, endedTick: RALLY_RUN_TICKS, ...extra } as RallyState;
-}
-const SEED = 4242;
-
-/** A final state built by hand from rallyRev 12's init: acted, with the given counts. */
-function made(gold: number, pads: number, targets: number, extra: Partial<RallyState> = {}, spins = 0): RallyState {
-  const s = game.init(SEED);
-  return { ...s, acted: 1, goldHits: gold, targetHits: pads, bonusHit: (1 << targets) - 1, spinScores: spins, tick: RALLY_RUN_TICKS, endedTick: RALLY_RUN_TICKS, ...extra } as RallyState;
-}
-
-const points = (s: RallyState, key: string) => rallyStdParts(s)!.find((p) => p.key === key)!.points;
+const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
+const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
+const played = (seed: number, events: ArcadeInputEvent[]): number => {
+  const r = serverAttack(seed, "normal", finishRun(seed, "normal", events).raw);
+  return r.flagged ? -1 : r.score;
+};
@@ -54,29 +20,20 @@ const points = (s: RallyState, key: string) => rallyStdParts(s)!.find((p) => p.k
-export const stdCase: StdCase = {
-  game: game16, // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16) (was: game)
-  perfect: () => made16(L16.pointsFull + 4, L16.streakFull + 2), // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16)
-  idle: () => made16(0, 0, { dead: true, tick: 90, endedTick: 90 }), // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16)
-  core: (v) => made16(v, 0), // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16)
-  fullAt: L16.pointsFull, // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16) (was: RALLY_V14_LINES.fullAt)
-  older: () => rallyGameFor(RALLY_REV_CURVE).init(SEED),
-  // rallyRev 12 (the standard's first stamp) keeps its three parts: its own spec is proved by rally-standard-check.
-  extra(ok) {
-    // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16): rallyRev 14's own proofs (below) read rallyRev 14's parts.
-    // rallyRev 16: Points and Best streak on straight lines; a lost ball keeps what was earned; streaks never cost points.
-    const p16 = (st: RallyState, key: string) => rallyStdParts(st)!.find((p) => p.key === key)!.points;
-    for (let n = 0; n <= 24; n++) ok(p16(made16(0, n), "streak") === stdLine(50, n, L16.streakFull), `rally 16: a best streak of ${n} pays ${stdLine(50, n, L16.streakFull)}`);
-    ok(game16.score({ ...made16(40, 6), dead: true, tick: 1500, endedTick: 1500 }) === game16.score(made16(40, 6)), "rally 16: lasting the minute scores nothing; a lost ball keeps what was earned");
-    ok(p16(made16(40, 0), "core") === p16(made16(40, 20), "core"), "rally 16: the best streak never changes the points");
-    ok(RALLY_V16_TARGET_PTS === 5 && JSON.stringify(rallyStdParts(made16(0, 0))!.map((p) => p.key)) === JSON.stringify(["core", "streak"]), "rally 16: two parts, Points (core) and Best streak; no separate gold, pad or spin part");
-    // Pink pads: a straight line, full at 5 (more pads earn nothing more). Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
-    for (let n = 0; n <= 14; n++) ok(points(made(0, n, 0), "pads") === stdLine(RALLY_V12_PADS_MAX, n, RALLY_V14_LINES.padsFull), `rally: ${n} pads pay ${stdLine(RALLY_V12_PADS_MAX, n, 5)}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-    // Gold targets: a straight line, full at 3 of the six. Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
-    for (let n = 0; n <= RALLY_V10_BONUS_COUNT; n++) ok(points(made(0, 0, n), "targets") === stdLine(RALLY_V12_TARGETS_MAX, n, RALLY_V14_LINES.targetsFull), `rally: ${n} gold targets pay ${stdLine(RALLY_V12_TARGETS_MAX, n, 3)}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-    // Blue returns and lasting the minute pay nothing; a lost blue ball keeps what was earned.
-    const base = made(10, 3, 2);
-    ok(game.score({ ...base, hits: 60 }) === game.score({ ...base, hits: 0 }), "rally: blue returns score nothing on rallyRev 12");
-    ok(game.score({ ...base, dead: true, tick: 1500, endedTick: 1500 }) === game.score(base), "rally: lasting the minute scores nothing; a lost blue ball keeps what was earned");
-    ok(game.score(base) === 68 + 18 + 20 && Math.floor((RALLY_V13_CORE_MAX * 10) / RALLY_V14_LINES.fullAt) === 68, "rally: 10 gold hits, 3 pads and 2 targets add up (68 + 18 + 20 = 106)"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-    // Spin shots: a straight line, full at 3. Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
-    for (let n = 0; n <= 8; n++) ok(points(made(0, 0, 0, {}, n), "spin") === stdLine(RALLY_V13_SPIN_MAX, n, RALLY_V14_LINES.spinFull), `rally: ${n} spin shots pay ${stdLine(RALLY_V13_SPIN_MAX, n, 3)}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
-    // Features never cost core: the parts are independent counts.
-    ok(points(made(12, 10, 6, {}, 5), "core") === points(made(12, 0, 0), "core"), "rally: pads, targets and spin shots never cost core points");
+export const entry: StdEntry = {
+  type: "rally",
+  field: "rallyRev",
+  rev: RALLY_REV_ATTACK,
+  before: RALLY_REV_ATTACK - 1,
+  parts: RALLY_ATTACK_STD.parts,
+  spec: RALLY_ATTACK_STD,
+  liveSpec: true,
+  perfect: (): StdRun[] => {
+    const wins = readWins();
+    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
+      const r = serverAttack(seed, level, raw);
+      const parts = rallyAttackParts(r.state)!;
+      return {
+        label: `${level} seed ${seed} (200 at ${r.endedSeconds} s)`,
+        score: r.flagged ? -1 : r.score,
+        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
+        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
+      };
+    }));
@@ -83,0 +41,7 @@ export const stdCase: StdCase = {
+  played: (): StdRun[] => seeds().flatMap((seed) => [
+    { label: `seed ${seed}: one drag`, score: played(seed, [drag(5, 150)]) },
+    { label: `seed ${seed}: a slow sweep`, score: played(seed, Array.from({ length: 30 }, (_, i) => drag(5 + i * 100, 40 + ((i * 60) % 340)))) },
+  ]),
+  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
+  help: { terms: ["Finishes", "Gold returns", "Setups", "Blue returns"] },
+  older: () => rallyStdParts(rallyGameFor(RALLY_REV_CURVE).init(4242)) === null,
@@ -85,2 +48,0 @@ export const stdCase: StdCase = {
-
-export const entry = caseEntry("rally", ARCADE_STANDARD.rally.spec!, ARCADE_STANDARD.rally.parts, stdCase);
````

**142.** `scripts/arcade-standard/wavefront.ts` · **RULE**: the whole entry is rewritten: parts, perfect runs and test players; the old file is in archive/ and still runs

Exact old (`-`) and new (`+`) lines:

````diff
@@ -2,7 +2,3 @@
- * Wavefront on the arcade scoring standard (wavRev 12, 29 Oct 2026; docs/arcade-standard/wavefront.md).
- * Perfect: the flawless skill-band player's recorded 200 runs (scripts/wavefront-std-record.ts) through the server
- * replay, and a built state with every part full. Played: one drag, random drags and a run that loses every life
- * at once, each at least 1. Idle: no input at all, 0. wavefront-phone-check proves the core's full figure (294, the
- * units at the mothership's arrival), the five saucers a run flies and that wavRev 11 logs replay tick for tick.
- * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the entry moved to the dealt
- * stamp, wavRev 14 (wavRev 13 plus the charged shot; the recorded flawless runs, which never charge, replay on it).
+ * Wavefront on the arcade scoring standard (docs/arcade-standard/wavefront.md): wavRev 19 since 22 Dec 2026, linked
+ * leaders (five waves, the gunship, the mothership, completion speed). Perfect runs are the deal's own witnesses
+ * (scripts/wavefront19-deal.ts), replayed by the server. Played: one drag, and a slow sweep. Idle: no input, 0.
@@ -10,2 +5,0 @@
-import { readFileSync } from "node:fs";
-import { gunzipSync } from "node:zlib";
@@ -13,27 +7,4 @@ import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../src/lib/arcade/e
-import {
-  wavCheckpoint,
-  wavefrontGameFor,
-  WAVEFRONT_STD_KEEP,
-  WAV_REV_CHARGE,
-  WAV_REV_BIG,
-  WAV_REV_WIDE, // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
-  WAVEFRONT_STD_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  WAV_REV_OVERCHARGE, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  WAV_REV_KEEP,
-  WAVEFRONT_STD_CHARGE,
-  WAV_REV_STD,
-  WAV_STD_CORE_FULL,
-  WAV_STD_KILL_FULL,
-  WAV_X_BOSS_HP,
-  WAV_X_MID_HP,
-  WAV_X_SAUCERS,
-  WAV_WORLD_W,
-  wavStdSaucers, // Changed with Joe's approval, 26 Nov 2026 (wavRev 16's refit saucer part)
-  wavStdWeakPoints, // Changed with Joe's approval, 26 Nov 2026 (wavRev 16's refit weak-point part)
-  WAV_V16_SAUCERS_FULL, // Changed with Joe's approval, 26 Nov 2026
-  WAV_V16_WEAK_FULL, // Changed with Joe's approval, 26 Nov 2026
-  type WavState,
-} from "../../src/lib/arcade/wavefront";
-import { decodeWavefrontRun, encodeWavefrontRun, replayWavefrontRun } from "../../src/lib/duel/wavefront";
-import { roomSeed } from "../arcade-skill-bands/games";
-import { randomLog } from "../room-identity/wavefront";
+import { wavCheckpoint, wavefrontGameFor, WAV_CHECKPOINT_INTERVAL, type WavState } from "../../src/lib/arcade/wavefront";
+import { fleetBandParts, FLEET_STD, WAV_REV_FLEET } from "../../src/lib/arcade/wavefrontFleet";
+import { encodeWavefrontRun, replayWavefrontRun } from "../../src/lib/duel/wavefront";
+import { LEVELS, readWins } from "../wavefront19-deal";
@@ -42,4 +13,3 @@ import type { StdEntry, StdRun } from "./entry";
-const game = wavefrontGameFor(WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-
-/** A log played on wavRev 12, checkpointed as the phone does, through the server's encode + replay. */
-function serverRun(seed: number, events: ArcadeInputEvent[]): number {
+/** A log played through the phone's sim and then the server replay (the server's score). */
+function serverScore(seed: number, events: ArcadeInputEvent[]): number {
+  const game = wavefrontGameFor(WAV_REV_FLEET);
@@ -47,5 +17,5 @@ function serverRun(seed: number, events: ArcadeInputEvent[]): number {
-  let s = game.init(seed) as WavState;
-  const checkpoints: unknown[] = [];
-  while (!game.isOver(s) && s.tick < game.runTicks) {
-    s = game.step(s, byTick.get(s.tick + 1) ?? null) as WavState;
-    if (s.tick % 300 === 0) checkpoints.push(wavCheckpoint(s));
+  let state = game.init(seed) as WavState;
+  const checkpoints = [];
+  while (!game.isOver(state)) {
+    state = game.step(state, byTick.get(state.tick + 1) ?? null) as WavState;
+    if (state.tick % WAV_CHECKPOINT_INTERVAL === 0) checkpoints.push(wavCheckpoint(state));
@@ -53,4 +23,2 @@ function serverRun(seed: number, events: ArcadeInputEvent[]): number {
-  const raw = encodeWavefrontRun({ seed, claimedScore: game.score(s), events, inputs: [], taps: [], endTick: s.tick, checkpoints } as never);
-  const r = replayWavefrontRun(seed, raw, WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  if (r.flagged) throw new Error(`seed ${seed}: the server replay flagged the run (${r.reason})`);
-  return r.score;
+  const r = replayWavefrontRun(seed, encodeWavefrontRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints } as never), WAV_REV_FLEET);
+  return r.flagged ? -1 : r.score;
@@ -57,0 +26,2 @@ function serverRun(seed: number, events: ArcadeInputEvent[]): number {
+const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
+const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
@@ -62,11 +32,5 @@ export const entry: StdEntry = {
-  // wavRev 13 since Nov 2026 (the scoring audit): wavRev 12's play and parts; the life that ends the run is free.
-  // wavRev 14 since 15 Nov 2026 (the Retro overhaul): wavRev 13 and its parts plus the charged shot.
-  // wavRev 15 since 16 Nov 2026 (the Retro overhaul, stage 3): wavRev 14 and its parts with larger hit cells.
-  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
-  // wavRev 16 since 22 Nov 2026 (D5, the wider formation): wavRev 15 and its parts with the formation spread wider.
-  // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16): the four lines below.
-  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the four lines below.
-  rev: WAV_REV_OVERCHARGE,
-  before: WAV_REV_WIDE,
-  parts: WAVEFRONT_STD_OC.parts,
-  spec: WAVEFRONT_STD_OC,
+  rev: WAV_REV_FLEET,
+  before: WAV_REV_FLEET - 1,
+  parts: FLEET_STD.parts,
+  spec: FLEET_STD,
+  liveSpec: true,
@@ -74,40 +38,6 @@ export const entry: StdEntry = {
-    // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16): the perfect runs below.
-    // wavRev 16: the deal's own Normal witnesses (scripts/wavefront-wide-deal.ts: the flawless player held to the human
-    // limits), the first five; the wavRev 15 runs in wavefront-big-runs.json.gz meet a narrower formation.
-    // Changed with Joe's approval, 26 Nov 2026 (the witness file is per level: its Normal witnesses carry their own events).
-    const data = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/wavefront-wide-deal-witness.json.gz")).toString()) as { normal: { witnesses: { n: number; seed: number; jitter: number; events: ArcadeInputEvent[] }[] } };
-    const runs: StdRun[] = data.normal.witnesses.slice(0, 5).map((w) => { // Changed with Joe's approval, 26 Nov 2026
-      const r = { n: w.n, seed: w.seed };
-      // Each witness's Normal run, checkpointed again and sent through the server replay.
-      const events = w.events; // Changed with Joe's approval, 26 Nov 2026
-      const byTick = new Map(events.map((e) => [e.t, e]));
-      let st = game.init(r.seed) as WavState;
-      const checkpoints: unknown[] = [];
-      while (!game.isOver(st) && st.tick < game.runTicks) {
-        st = game.step(st, byTick.get(st.tick + 1) ?? null) as WavState;
-        if (st.tick % 300 === 0) checkpoints.push(wavCheckpoint(st));
-      }
-      const raw = encodeWavefrontRun({ seed: r.seed, claimedScore: game.score(st), events, inputs: [], taps: [], endTick: st.tick, checkpoints } as never);
-      const res = replayWavefrontRun(r.seed, raw, WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-      const s = res.state as WavState;
-      // A clean replay of a run that took everything: no life lost, the boss down in time, and the saucers and weak points their parts are full at. Changed with Joe's approval, 26 Nov 2026.
-      const clean = !res.flagged && s.lives === 3 && (s.bossKilled ?? 0) === 1 && s.tick - (s.bossAt ?? 0) <= WAV_STD_KILL_FULL && wavStdWeakPoints(s) >= WAV_V16_WEAK_FULL && wavStdSaucers(s) >= WAV_V16_SAUCERS_FULL; // Changed with Joe's approval, 26 Nov 2026
-      return { label: `flawless bot, room seed #${r.n} (server replay${clean ? "" : ", NOT clean"})`, score: clean ? res.score : -1 };
-    });
-    // A built state with every part full (the arithmetic, apart from any player): every pre-boss unit, the boss down
-    // 10 s after it arrived, five saucers shot, four cannons and both cores, three lives.
-    const init = game.init(roomSeed(0)) as WavState;
-    const built: WavState = { ...init, acted: 1, shapesDown: 180 - 28, armourHits: 36, wavesCleared: 6, bossDmg: WAV_X_MID_HP + WAV_X_BOSS_HP, bossKilled: 1, midKilled: 1, bossAt: 4000, tick: 4600, saucers: WAV_X_SAUCERS, cannonsDown: 4, coresHit: 3, lives: 3, ended: 1 };
-    // (180 − 28 ships: waves 2–5's 28 armour cells are not ships; their 36 hits count instead: 152 + 36 + 6 × 15 + 16 = 294.)
-    runs.push({ label: `built state at ${WAV_STD_CORE_FULL} units with every feature`, score: game.score(built) });
-    return runs;
-  },
-  played: (): StdRun[] => {
-    const seed = roomSeed(1);
-    const one: ArcadeInputEvent[] = [{ t: 1, k: ARCADE_INPUT_DRAG, a: WAV_WORLD_W, b: 0, c: 0, d: 0 }];
-    const init = game.init(seed) as WavState;
-    return [
-      { label: "one drag to the edge, then nothing (server replay)", score: serverRun(seed, one) },
-      { label: "random drags (server replay)", score: serverRun(seed, randomLog(seed)) },
-      { label: "built: one input, nothing earned, every life lost", score: game.score({ ...init, acted: 1, lives: 0, ended: 2 }) },
-    ];
+    const wins = readWins();
+    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
+      const r = replayWavefrontRun(seed, raw, WAV_REV_FLEET, level);
+      const p = fleetBandParts(r.state);
+      return { label: `${level} seed ${seed} (the mothership down at ${r.endedSeconds} s)`, score: r.flagged || p.points + p.bonus !== 200 ? -1 : r.score };
+    }));
@@ -115,5 +45,6 @@ export const entry: StdEntry = {
-  idle: (): StdRun[] => [
-    { label: "no input for the whole run (server replay)", score: serverRun(roomSeed(2), []) },
-    { label: "built: a full board but no input", score: game.score({ ...(game.init(roomSeed(2)) as WavState), acted: 0, shapesDown: 100, saucers: 3 }) },
-  ],
-  help: { terms: ["Ships, hits and waves", "within 20 s", "5 for each saucer", "Each life lost costs 5", "Power-ups score nothing"] }, // Changed with Joe's approval, 26 Nov 2026 (wavRev 16's refit: 5 a saucer)
+  played: (): StdRun[] => seeds().flatMap((seed) => [
+    { label: `seed ${seed}: one drag`, score: serverScore(seed, [drag(5, 150)]) },
+    { label: `seed ${seed}: a slow sweep`, score: serverScore(seed, Array.from({ length: 50 }, (_, i) => drag(5 + i * 100, 40 + ((i * 60) % 310)))) },
+  ]),
+  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: serverScore(seed, []) })),
+  help: { terms: ["Waves", "Gunship", "Mothership", "Completion speed"] },
````

**143.** `scripts/fixtures/replay-runs.json` · **RULE**: fixture: six stored runs added

Old: 347 stored runs. New: 353. The first 347 are identical and these 6 are added at the end:

| Game | Stamp | Score | Characters |
| --- | --- | --- | --- |
| cross | crossRev 18 | 200 | 2,058 |
| wavefront | wavRev 19 | 200 | 19,915 |
| rally | rallyRev 17 | 200 | 9,249 |
| burst | burstRev 18 | 200 | 2,148 |
| beat | beatRev 16 | 200 | 8,209 |
| pinball | pinRev 11 | 200 | 1,929 |

The runs themselves are recorded taps, so they are not printed here.

# STAMP

**2.** `scripts/arcade-help-bands-check.ts` line 40 · **STAMP**

Old:

````ts
  wavefront: ["wavefront"],
````

New:

````ts
  wavefront: ["wavefront", "wavefrontFleet"],
````

**3.** `scripts/arcade-help-bands-check.ts` line 45 · **STAMP**

Old:

````ts
  cross: ["cross"],
````

New:

````ts
  cross: ["cross", "crossCargo"],
````

**4.** `scripts/arcade-help-bands-check.ts` line 46 · **STAMP**

Old:

````ts
  rally: ["rally"],
````

New:

````ts
  rally: ["rally", "rallyAttack"],
````

**5.** `scripts/arcade-help-bands-check.ts` line 56 · **STAMP**

Old:

````ts
  beat: ["beat"],
````

New:

````ts
  beat: ["beat", "beatSong"],
````

**6.** `scripts/arcade-help-bands-check.ts` line 58 · **STAMP**

Old:

````ts
  burst: ["burst"],
````

New:

````ts
  burst: ["burst", "burstFusion"],
````

**7.** `scripts/arcade-help-bands-check.ts` line 61 · **STAMP**

Old:

````ts
  pinball: ["pinball", "pinball4"],
````

New:

````ts
  pinball: ["pinball", "pinball4", "pinballCalls"],
````

**9.** `scripts/arcade-self-replay-check.ts` line 133 · **STAMP**

Old:

````ts
import { burstCheckpoint, burstGame, burstGameFor, BURST_REV } from "@/lib/arcade/burst";
````

New:

````ts
import { burstCheckpoint, burstEdge, burstGame, burstGameFor, BURST_INPUT_FIRE, BURST_REV } from "@/lib/arcade/burst";
````

**10.** `scripts/arcade-self-replay-check.ts` line 280 · **STAMP**

Old:

````ts
import { pinball9For, pinball10For } from "@/lib/arcade/pinball4"; // Changed with Joe's approval, 27 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): pinball10For
````

New:

````ts
import { pinball11For, pinball9For, pinball10For } from "@/lib/arcade/pinball4"; // Changed with Joe's approval, 27 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): pinball10For
````

**12.** `scripts/arcade-standard-check.ts` line 56 · **STAMP**

Old:

````ts
  { type: "burst", field: "burstRev", rev: 17, batch: "A" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

New:

````ts
  { type: "burst", field: "burstRev", rev: 18, batch: "A" }, // The gameplay build, 22 Dec 2026 (splits and fusions; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

**13.** `scripts/arcade-standard-check.ts` line 78 · **STAMP**

Old:

````ts
  { type: "pinball", field: "pinRev", rev: 10, batch: "B" }, // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  { type: "pinball", field: "pinRev", rev: 11, batch: "B" }, // pinRev 11 since 22 Dec 2026 (was rev: 10); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

Changed again since; the batch now reads:

````ts
  { type: "pinball", field: "pinRev", rev: 12, batch: "B" }, // pinRev 12 since 22 Dec 2026 (the taller table; was rev: 11); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**14.** `scripts/arcade-standard-check.ts` line 81 · **STAMP**

Old:

````ts
  { type: "rally", field: "rallyRev", rev: 16, batch: "B" }, // Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16) (was rev: 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  { type: "rally", field: "rallyRev", rev: 17, batch: "B" }, // The gameplay build, 22 Dec 2026 (setups and finishes; was rev: 16); Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16) (was rev: 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**15.** `scripts/arcade-standard-check.ts` line 85 · **STAMP**

Old:

````ts
  { type: "beat", field: "beatRev", rev: 15, batch: "B" }, // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15) (was rev: 14); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  { type: "beat", field: "beatRev", rev: 16, batch: "B" }, // The gameplay build, 22 Dec 2026 (was rev: 15); // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15) (was rev: 14); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**16.** `scripts/arcade-standard-check.ts` line 89 · **STAMP**

Old:

````ts
  { type: "cross", field: "crossRev", rev: 17, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  { type: "cross", field: "crossRev", rev: 18, batch: "C" }, // The gameplay build, 22 Dec 2026 (the cargo run; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**17.** `scripts/arcade-standard-check.ts` line 94 · **STAMP**

Old:

````ts
  { type: "wavefront", field: "wavRev", rev: 18, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

New:

````ts
  { type: "wavefront", field: "wavRev", rev: 19, batch: "C" }, // The gameplay build, 22 Dec 2026 (linked leaders; was rev: 18); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

**21.** `scripts/beat-ladder-check.ts` line 50 · **STAMP**

Old:

````ts
const { stdLine } = await import("../src/lib/arcade/arcadeStandard");
````

New:

````ts
const { stdHelp, stdLine } = await import("../src/lib/arcade/arcadeStandard");
const { BEAT_SONG_STD } = await import("../src/lib/arcade/beatSong");
const { SONG_LEVELS } = await import("../src/lib/arcade/beatSongTuning");
````

**22.** `scripts/beat-ladder-check.ts` line 150 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.beat.rev === 15 && LIVE_BANDS.beat.std === beat.BEAT_STD_SPEC_V15 && ARCADE_STANDARD.beat.spec === beat.BEAT_STD_SPEC_V15 && JSON.stringify(beat.BEAT_STD_SPEC_V14.parts) === JSON.stringify(beat.BEAT_STD_SPEC_V13.parts), "LIVE_BANDS and the standard name beatRev 15's spec; beatRev 14's are beatRev 13's parts"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
````

New:

````ts
  ok(LIVE_BANDS.beat.rev === 16 && LIVE_BANDS.beat.std === BEAT_SONG_STD && ARCADE_STANDARD.beat.spec === BEAT_SONG_STD && JSON.stringify(beat.BEAT_STD_SPEC_V14.parts) === JSON.stringify(beat.BEAT_STD_SPEC_V13.parts), "LIVE_BANDS and the standard name beatRev 16's spec; beatRev 14's are beatRev 13's parts"); // The gameplay build, 22 Dec 2026 (was beatRev 15 and its spec); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
````

**24.** `scripts/beat-ladder-check.ts` line 154 · **STAMP**

Old:

````ts
  ok(PRACTICE_STAMPS.beat.includes("beatRev=15"), `practice stamps read beatRev=15 (${PRACTICE_STAMPS.beat})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok(PRACTICE_STAMPS.beat.includes("beatRev=16"), `practice stamps read beatRev=16 (${PRACTICE_STAMPS.beat})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**25.** `scripts/beat-ladder-check.ts` line 192 · **STAMP**

Old:

````ts
  for (const level of OFF) ok(json(GAME_LEVELS.beat!.levels[level]!.settings) === json(BEAT_LEVELS_V13[level]), `the registry's ${level} is the sim's row`);
````

New:

````ts
  for (const level of OFF) ok(json(GAME_LEVELS.beat!.levels[level]!.settings) === json(SONG_LEVELS[level]), `the registry's ${level} is the sim's row`); // beatRev 16's table since 22 Dec 2026 (was BEAT_LEVELS_V13)
````

**26.** `scripts/beat-standard-check.ts` line 66 · **STAMP**

Old:

````ts
ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 15 (the redesign, one above beatRev 14, beatRev 13's play with Overcharge; 13 is beatRev 12's play at Normal, D5's ladder)"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 16 (the tracks and choices, 22 Dec 2026; was BEAT_REV_LANES + 2: the redesign, one above beatRev 14, beatRev 13's play with Overcharge; 13 is beatRev 12's play at Normal, D5's ladder)"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**27.** `scripts/burst-ladder-check.ts` line 158 · **STAMP**

Old:

````ts
    if (level !== "normal") ok(JSON.stringify(GAME_LEVELS.burst?.levels[level]?.settings) === JSON.stringify(BURST_LEVELS_SMALL[level]), `${level}: the registry mirrors the sim's table`);
````

New:

````ts
    if (level !== "normal") ok(JSON.stringify(GAME_LEVELS.burst?.levels[level]?.settings) === JSON.stringify(FUSION_LEVELS[level]), `${level}: the registry mirrors the dealt stamp's table (burstRev 18 since 22 Dec 2026)`);
````

**31.** `scripts/burst-standard-check.ts` line 33 · **STAMP**

Old:

````ts
import { entry, playOracle, PERFECT_SEED } from "./arcade-standard/burst";
````

New:

````ts
import { entry, playOracle, PERFECT_SEED } from "./arcade-standard/archive/burst"; // burstRev 15's entry, archived 22 Dec 2026
````

**32.** `scripts/burst-standard-check.ts` line 117 · **STAMP**

Old:

````ts
ok(generateBurst().burstRev === 17 && (generatePuzzle("burst") as { burstRev?: number }).burstRev === 17, "rooms deal burstRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

New:

````ts
ok(generateBurst().burstRev === 18 && (generatePuzzle("burst") as { burstRev?: number }).burstRev === 18, "rooms deal burstRev 18"); // The gameplay build, 22 Dec 2026 (was 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

**33.** `scripts/burst-standard-check.ts` line 118 · **STAMP**

Old:

````ts
ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === 17, "the practice definition deals burstRev 17");
````

New:

````ts
ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === 18, "the practice definition deals burstRev 18"); // The gameplay build, 22 Dec 2026 (was 17)
````

**37.** `scripts/cross-ladder-check.ts` line 106 · **STAMP**

Old:

````ts
    ok(JSON.stringify(reg) === JSON.stringify(CROSS_LEVELS_V14[level]), `${level}: the registry is CROSS_LEVELS_V14's row (${JSON.stringify(reg)})`);
````

New:

````ts
    // The gameplay build, 22 Dec 2026: rooms deal crossRev 18, so the registry shows its table (crossCargoTuning.ts).
    ok(JSON.stringify(reg) === JSON.stringify(CROSS_CARGO_LEVELS[level]), `${level}: the registry is CROSS_CARGO_LEVELS's row (${JSON.stringify(reg)})`);
````

**39.** `scripts/cross-x200-check.ts` line 199 · **STAMP**

Old:

````ts
  ok(generateCross().crossRev === CROSS_REV_FLOW + 6, "rooms deal crossRev 17");
````

New:

````ts
  // The gameplay build, 22 Dec 2026: rooms deal crossRev 18, the cargo run (cross18-check covers it).
  ok(generateCross().crossRev === CROSS_REV_FLOW + 7, "rooms deal crossRev 18");
````

**40.** `scripts/cross17-check.ts` line 27 · **STAMP**

Old:

````ts
  const puzzle = dealAt("cross", level, 0);
````

New:

````ts
  const puzzle = withDealOptions({ pins: ["crossPreCargo"] }, () => dealAt("cross", level, 0));
````

**41.** `scripts/cross17-study.ts` line 21 · **STAMP**

Old:

````ts
  const puzzle = dealAt("cross", level, 0);
````

New:

````ts
  const puzzle = withDealOptions({ pins: ["crossPreCargo"] }, () => dealAt("cross", level, 0));
````

**42.** `scripts/e4-expansion-check.ts` line 183 · **STAMP**

Old:

````ts
  const pin = generatePuzzle("pinball") as any;
````

New:

````ts
  // pinRev 11, the gameplay build, 22 Dec 2026: rooms deal the calls (pinball11-check); this stamp's deal is pinned with pinballPreCalls.
  const pin = withDealOptions({ pins: ["pinballPreCalls"] }, () => generatePuzzle("pinball")) as any;
````

**44.** `scripts/fission-carry-check.ts` line 80 · **STAMP**

Old:

````ts
ok(generateBurst().burstRev === 17, "rooms deal burstRev 17");
````

New:

````ts
ok(generateBurst().burstRev === 18, "rooms deal burstRev 18"); // The gameplay build, 22 Dec 2026 (was 17)
````

**45.** `scripts/fission-carry-check.ts` line 81 · **STAMP**

Old:

````ts
ok(LIVE_BANDS.burst.rev === 17 && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 17 (was 9); ROUND_MAX 200");
````

New:

````ts
ok(LIVE_BANDS.burst.rev === 18 && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 18 (was 9); ROUND_MAX 200"); // The gameplay build, 22 Dec 2026 (was 17)
````

**48.** `scripts/overcharge-o2-check.ts` line 24 · **STAMP**

Old:

````ts
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_OVERCHARGE } from "../src/lib/arcade/pinball";
````

New:

````ts
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_CALLS, PIN_REV_OVERCHARGE } from "../src/lib/arcade/pinball";
````

Changed again since; the batch now reads:

````ts
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_OVERCHARGE, PIN_REV_TALL } from "../src/lib/arcade/pinball";
````

**49.** `scripts/overcharge-o2-check.ts` line 133 · **STAMP**

Old:

````ts
    later: { pin: "rallyPreRedesign", rev: 16, demos: false }, // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
````

New:

````ts
    later: { pin: "rallyPreRedesign", rev: 17, demos: false }, // rallyRev 17 since 22 Dec 2026 (was rev: 16); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
````

**56.** `scripts/pinball-ladder-check.ts` line 123 · **STAMP**

Old:

````ts
  ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER, "the practice definition deals pinRev 9");
````

New:

````ts
  ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 2, "the practice definition deals pinRev 11"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

Changed again since; the batch now reads:

````ts
  ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 3, "the practice definition deals pinRev 12"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

**57.** `scripts/pinball-ladder-check.ts` line 124 · **STAMP**

Old:

````ts
  ok(/pinballArtGameForAny\(PIN_REV_LADDER\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 9");
````

New:

````ts
  ok(/pinballArtGameForAny\(PIN_REV_CALLS\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 11"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

Changed again since; the batch now reads:

````ts
  ok(/pinballArtGameForAny\(PIN_REV_TALL\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 12"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

**58.** `scripts/pinball-ladder-check.ts` line 125 · **STAMP**

Old:

````ts
  ok(/pinRev=10\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 10 (${PRACTICE_STAMPS.pinball})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok(/pinRev=11\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 11 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

Changed again since; the batch now reads:

````ts
  ok(/pinRev=12\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 12 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**59.** `scripts/pinball-ladder-check.ts` line 179 · **STAMP**

Old:

````ts
    ok(sorted(GAME_LEVELS.pinball?.levels?.[level]?.settings) === sorted(lv), `${level}: the registry mirrors the sim's table`);
````

New:

````ts
    ok(sorted(GAME_LEVELS.pinball?.levels?.[level]?.settings) === sorted(PIN_CALL_LEVELS[level]), `${level}: the registry mirrors the sim's table`); // pinRev 11, 22 Dec 2026 (was sorted(lv), pinRev 9's row)
````

**60.** `scripts/pinball-standard-check.ts` line 50 · **STAMP**

Old:

````ts
import { PIN_STD_SPEC_V9, PIN_V9_BAND_CURVE } from "../src/lib/arcade/pinball4"; // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
````

New:

````ts
import { PIN_STD_SPEC_V9, PIN_STD_SPEC_V10, PIN_V9_BAND_CURVE } from "../src/lib/arcade/pinball4"; // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
````

**63.** `scripts/pinball-standard-check.ts` line 201 · **STAMP**

Old:

````ts
  ok(help.score.includes(stdHelpLines(PIN_STD_SPEC_V9)), `the help states the parts: ${help.score}`); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
````

New:

````ts
  ok(help.score.includes(stdHelpLines(PIN_CALL_STD)), `the help states the parts: ${help.score}`); // pinRev 11, 22 Dec 2026 (was PIN_STD_SPEC_V9); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
````

**65.** `scripts/practice-challenge-numbers.ts` line 38 · **STAMP**

Old:

````ts
import { BURST_V10_GOLDENS, BURST_V10_WAVES } from "../src/lib/arcade/burst";
````

New:

````ts
import { FUSION_ACCURACY_POINTS, FUSION_WAVES } from "../src/lib/arcade/burstFusion";
````

**66.** `scripts/practice-challenge-numbers.ts` line 55 · **STAMP**

Old:

````ts
import { PIN_V7_JOULZ_EACH } from "../src/lib/arcade/pinball4";
````

New:

````ts
import { PIN_CALL_TUNING } from "../src/lib/arcade/pinballCallTuning";
````

**74.** `scripts/rally-ladder-check.ts` line 62 · **STAMP**

Old:

````ts
ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 2, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER + 2}, the redesign one above rallyRev ${RALLY_REV_LADDER + 1}, rallyRev ${RALLY_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.rally.rev})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 3, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER + 3}, setups and finishes, two above rallyRev ${RALLY_REV_LADDER + 1}, rallyRev ${RALLY_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.rally.rev})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**75.** `scripts/rally-ladder-check.ts` line 63 · **STAMP**

Old:

````ts
registrySection("rally", RALLY_LEVELS_V14);
````

New:

````ts
registrySection("rally", RALLY_ATTACK_LEVELS); // rallyRev 17 since 22 Dec 2026 (was RALLY_LEVELS_V14)
````

**76.** `scripts/rally-standard-check.ts` line 147 · **STAMP**

Old:

````ts
ok(score.includes(stdHelpLines(RALLY_STD_SPEC_V16)), `the help states the standard's parts: ${score}`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (was RALLY_STD_SPEC_V14); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
````

New:

````ts
ok(score.includes(stdHelpLines(RALLY_ATTACK_STD)), `the help states the standard's parts: ${score}`); // rallyRev 17 since 22 Dec 2026 (was RALLY_STD_SPEC_V16); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (was RALLY_STD_SPEC_V14); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
````

**77.** `scripts/rally-tempo-redesign-check.ts` line 77 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.rally.rev === RALLY_REV_PLACE && LIVE_BANDS.rally.std === RALLY_STD_SPEC_V16, `LIVE_BANDS: Rally on rallyRev ${RALLY_REV_PLACE} with its spec`);
````

New:

````ts
  ok(LIVE_BANDS.rally.rev === RALLY_REV_ATTACK && LIVE_BANDS.rally.std === RALLY_ATTACK_STD, `LIVE_BANDS: Rally on rallyRev ${RALLY_REV_ATTACK} with its spec`);
````

**78.** `scripts/rally-tempo-redesign-check.ts` line 78 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.beat.rev === BEAT_REV_STREAK25 && LIVE_BANDS.beat.std === BEAT_STD_SPEC_V15, `LIVE_BANDS: Tempo on beatRev ${BEAT_REV_STREAK25} with its spec`);
````

New:

````ts
  ok(LIVE_BANDS.beat.rev === BEAT_REV_SONG && LIVE_BANDS.beat.std === BEAT_SONG_STD, `LIVE_BANDS: Tempo on beatRev ${BEAT_REV_SONG} with its spec`);
````

**79.** `scripts/rally-tempo-redesign-check.ts` line 79 · **STAMP**

Old:

````ts
  ok(ARCADE_STANDARD.rally.spec === RALLY_STD_SPEC_V16 && ARCADE_STANDARD.beat.spec === BEAT_STD_SPEC_V15, "the standard entries' specs are the dealt stamps'");
````

New:

````ts
  ok(ARCADE_STANDARD.rally.spec === RALLY_ATTACK_STD && ARCADE_STANDARD.beat.spec === BEAT_SONG_STD, "the standard entries' specs are the dealt stamps'");
````

**80.** `scripts/rally-tempo-redesign-check.ts` line 83 · **STAMP**

Old:

````ts
  ok(PRACTICE_STAMPS.rally?.includes(`rallyRev=${RALLY_REV_PLACE}`) && PRACTICE_STAMPS.beat?.includes(`beatRev=${BEAT_REV_STREAK25}`), "practice deals the new stamps");
````

New:

````ts
  ok(PRACTICE_STAMPS.rally?.includes(`rallyRev=${RALLY_REV_ATTACK}`) && PRACTICE_STAMPS.beat?.includes(`beatRev=${BEAT_REV_SONG}`), "practice deals the new stamps");
````

**81.** `scripts/retro-b-check.ts` line 18 · **STAMP**

Old:

````ts
    const puzzle = withDealOptions({ pins: ["crossPreFast", "burstPreDirectional"] }, () => dealAt(game, level, 2026));
````

New:

````ts
    const puzzle = withDealOptions({ pins: ["crossPreFast", "wavPreFleet", "burstPreDirectional"] }, () => dealAt(game, level, 2026));
````

**84.** `scripts/retro-overhaul-check.ts` line 119 · **STAMP**

Old:

````ts
  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 15, the redesign one above beatRev 14, beatRev 13's play with Overcharge"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 16, the tracks and choices, one above the redesign's beatRev 15"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**85.** `scripts/retro-overhaul-check.ts` line 123 · **STAMP**

Old:

````ts
  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2, "beat: unpinned again, rooms deal beatRev 15"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3, "beat: unpinned again, rooms deal beatRev 16"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**87.** `scripts/retro-overhaul-check.ts` line 201 · **STAMP**

Old:

````ts
  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER + 2 && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 16, the redesign one above rallyRev 15, rallyRev 14's play with Overcharge"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER + 3 && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 17, setups and finishes, one above the redesign's rallyRev 16"); // The gameplay build, 22 Dec 2026 (was RALLY_REV_LADDER + 2); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**88.** `scripts/retro-overhaul-check.ts` line 205 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 2 && LIVE_BANDS.rally.std?.rev === RALLY_REV_LADDER + 2 && ARCADE_STANDARD.rally.spec === LIVE_BANDS.rally.std && ARCADE_STANDARD.rally.specFor?.(RALLY_REV_LADDER + 1)?.rev === RALLY_REV_LADDER + 1, "rally: the help and the reveal read rallyRev 16's spec; a rallyRev 15 round keeps its own"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 3 && LIVE_BANDS.rally.std?.rev === RALLY_REV_LADDER + 3 && ARCADE_STANDARD.rally.spec === LIVE_BANDS.rally.std && ARCADE_STANDARD.rally.specFor?.(RALLY_REV_LADDER + 1)?.rev === RALLY_REV_LADDER + 1, "rally: the help and the reveal read rallyRev 17's spec; a rallyRev 15 round keeps its own"); // The gameplay build, 22 Dec 2026 (was RALLY_REV_LADDER + 2); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**89.** `scripts/retro-overhaul-check.ts` line 289 · **STAMP**

Old:

````ts
  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)");
````

New:

````ts
  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE + 3 /* burstRev 18, the gameplay build, 22 Dec 2026 (was BURST_REV_OVERCHARGE); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 18 (burstRev 14, 13 and 12 follow each other)");
````

**90.** `scripts/retro-overhaul-check.ts` line 294 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play");
````

New:

````ts
  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE + 3 /* burstRev 18, the gameplay build, 22 Dec 2026 (was BURST_REV_OVERCHARGE); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 18; burstRev 12 keeps burstRev 11's play");
````

**92.** `scripts/retro-overhaul-check.ts` line 337 · **STAMP**

Old:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 3 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 10 (pinRev 7 three below it)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 4 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 11 (pinRev 7 four below it)"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

Changed again since; the batch now reads:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 5 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 12 (pinRev 7 five below it)"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**93.** `scripts/retro-overhaul-check.ts` line 341 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 3 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 3 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 10, pinRev 6's play"); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 4 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 4 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 11; pinRev 10 keeps pinRev 6's play"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

Changed again since; the batch now reads:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 5 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 5 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 12; pinRev 10 keeps pinRev 6's play"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**102.** `scripts/tempo-ease-check.ts` line 56 · **STAMP**

Old:

````ts
  type BeatState, BEAT_REV_FLOOR, BEAT_STD_SPEC_V12, BEAT_REV_LANES, BEAT_STD_SPEC_V13 } from "../src/lib/arcade/beat"; // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
````

New:

````ts
  type BeatState, BEAT_REV_FLOOR, BEAT_STD_SPEC_V12, BEAT_REV_LANES, BEAT_STD_SPEC_V15, BEAT_STD_SPEC_V13 } from "../src/lib/arcade/beat"; // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
````

**103.** `scripts/tempo-ease-check.ts` line 76 · **STAMP**

Old:

````ts
ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 2 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
````

New:

````ts
ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // The gameplay build, 22 Dec 2026: beatRev 16 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
````

**105.** `scripts/wavefront-ladder-check.ts` line 137 · **STAMP**

Old:

````ts
    ok(JSON.stringify(GAME_LEVELS.wavefront?.levels[level]?.settings) === JSON.stringify(lv), `${level}: the registry mirrors the sim's table`);
````

New:

````ts
    ok(JSON.stringify(GAME_LEVELS.wavefront?.levels[level]?.settings) === JSON.stringify(FLEET_LEVELS[level]), `${level}: the registry mirrors the dealt stamp's table (wavRev 19 since 22 Dec 2026)`);
````

**107.** `scripts/wavefront-wide-check.ts` line 25 · **STAMP**

Old:

````ts
import { withDealOptions } from "../src/lib/duel/dealEra"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

New:

````ts
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
````

**110.** `scripts/arcade-self-replay-check.ts` line 1619 · **STAMP**

Old: none, the line is new.

New:

````ts
  // Spacewalk crossRev 18 (the cargo run, 22 Dec 2026) at every level, appended last so every earlier entry keeps its stream.
  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `cross/v18/${lv}`, game: crossGameFor(18, lv), checkpoint: crossCheckpoint, mode: "events" as const, rate: 40, encode: encodeCrossRun, replay: (seed: number, raw: string) => replayCrossRun(seed, raw, 18, lv) })),
  // Wavefront wavRev 19 (linked leaders, 22 Dec 2026) at every level, appended last so every earlier entry keeps its stream.
  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `wavefront/v19/${lv}`, game: wavefrontGameFor(19, lv), checkpoint: wavCheckpoint, mode: "events" as const, rate: 300, encode: encodeWavefrontRun, replay: (seed: number, raw: string) => replayWavefrontRun(seed, raw, 19, lv) })),
  // Rally rallyRev 17 (setups and finishes, 22 Dec 2026) at every level, appended last so every earlier entry keeps its stream.
  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `rally/v17/${lv}`, game: rallyGameFor(17, lv), checkpoint: rallyCheckpoint, mode: "events" as const, rate: 120, encode: encodeRallyRun, replay: (seed: number, raw: string) => replayRallyRun(seed, raw, 17, lv) })),
  // Fission burstRev 18 (splits and fusions, 22 Dec 2026) at every level, appended last so every earlier entry keeps its stream.
  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `burst/v18/${lv}`, game: burstGameFor(18, lv), checkpoint: burstCheckpoint, mode: "events" as const, rate: 120, controls: (s: any, w: ArcadeInputEvent) => burstEdge(s, w.k === BURST_INPUT_FIRE ? s.heldDir : (((Math.abs(w.a) % 3) - 1) as -1 | 0 | 1), w.k === BURST_INPUT_FIRE), encode: encodeBurstRun, replay: (seed: number, raw: string) => replayBurstRun(seed, raw, 18, lv) })),
  // Tempo beatRev 16 (the tracks and choices, 22 Dec 2026) at every level, appended last so every earlier entry keeps its stream.
  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `beat/v16/${lv}`, game: beatGameFor(16, lv), checkpoint: beatCheckpoint, mode: "events" as const, rate: 200, encode: encodeBeatRun, replay: (seed: number, raw: string) => replayBeatRun(seed, raw, 16, lv) })),
  // Pinball pinRev 11 (the calls, 22 Dec 2026) at every level, appended last so every earlier entry keeps its stream.
  ...(["easy", "normal", "hard", "expert"] as const).map((lv) => ({ key: `pinball/v11/${lv}`, game: pinball11For(lv), checkpoint: pin4Checkpoint, mode: "events" as const, rate: 120, encode: encodePinballRun, replay: (seed: number, raw: string) => replayPinballRun(seed, raw, 11, lv) })),
````

**111.** `scripts/burst-ladder-check.ts` line 51 · **STAMP**

Old: none, the line is new.

New:

````ts
import { FUSION_LEVELS } from "../src/lib/arcade/burstFusionTuning";
````

**112.** `scripts/burst-standard-check.ts` line 25 · **STAMP**

Old: none, the line is new.

New:

````ts
import { BURST_FUSION_STD, BURST_V18_BAND_CURVE } from "../src/lib/arcade/burstFusion";
````

**113.** `scripts/cross-ladder-check.ts` line 23 · **STAMP**

Old: none, the line is new.

New:

````ts
import { CROSS_CARGO_LEVELS } from "../src/lib/arcade/crossCargoTuning";
````

**114.** `scripts/cross17-study.ts` line 11 · **STAMP**

Old: none, the line is new.

New:

````ts
import { withDealOptions } from "../src/lib/duel/dealEra";
````

**115.** `scripts/e4-expansion-check.ts` line 24 · **STAMP**

Old: none, the line is new.

New:

````ts
import { withDealOptions } from "../src/lib/duel/dealEra";
````

**120.** `scripts/pinball-90-check.ts` line 22 · **STAMP**

Old: none, the line is new.

New:

````ts
import { withDealOptions } from "../src/lib/duel/dealEra";
````

**121.** `scripts/pinball-check.ts` line 75 · **STAMP**

Old: none, the line is new.

New:

````ts
import { withDealOptions } from "../src/lib/duel/dealEra";
````

**122.** `scripts/pinball-ladder-check.ts` line 36 · **STAMP**

Old: none, the line is new.

New:

````ts
import { stdHelp } from "../src/lib/arcade/arcadeStandard";
import { PIN_CALL_STD, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
import { PIN_CALL_LEVELS } from "../src/lib/arcade/pinballCallTuning";
````

Changed again since; the batch now reads:

````ts
import { PIN_CALL_STD, PIN_CALL_STD_V12, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
````

**123.** `scripts/pinball-standard-check.ts` line 25 · **STAMP**

Old: none, the line is new.

New:

````ts
import { withDealOptions } from "../src/lib/duel/dealEra";
````

**124.** `scripts/pinball-standard-check.ts` line 32 · **STAMP**

Old: none, the line is new.

New:

````ts
import { PIN_CALL_STD, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
````

Changed again since; the batch now reads:

````ts
import { PIN_CALL_STD, PIN_CALL_STD_V12, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
````

**125.** `scripts/rally-ladder-check.ts` line 43 · **STAMP**

Old: none, the line is new.

New:

````ts
import { RALLY_ATTACK_LEVELS } from "../src/lib/arcade/rallyAttackTuning";
````

**126.** `scripts/rally-standard-check.ts` line 42 · **STAMP**

Old: none, the line is new.

New:

````ts
import { RALLY_ATTACK_STD } from "../src/lib/arcade/rallyAttack";
````

**127.** `scripts/rally-tempo-redesign-check.ts` line 36 · **STAMP**

Old: none, the line is new.

New:

````ts
import { BEAT_REV_SONG, BEAT_SONG_STD } from "../src/lib/arcade/beatSong";
````

**128.** `scripts/rally-tempo-redesign-check.ts` line 38 · **STAMP**

Old: none, the line is new.

New:

````ts
import { RALLY_ATTACK_STD, RALLY_REV_ATTACK } from "../src/lib/arcade/rallyAttack";
import { setDealPin } from "../src/lib/duel/dealEra";
````

**129.** `scripts/rally-tempo-redesign-check.ts` line 76 · **STAMP**

Old: none, the line is new.

New:

````ts
// Rooms deal rallyRev 17 since 22 Dec 2026 (rally17-check): rallyRev 16's own proofs run on its deal pin.
setDealPin("rallyPreAttack", true);
````

**130.** `scripts/rally-tempo-redesign-check.ts` line 79 · **STAMP**

Old: none, the line is new.

New:

````ts
// Rooms deal beatRev 16 since 22 Dec 2026 (beat16-check): beatRev 15's own proofs run on its deal pin.
setDealPin("beatPreSong", true);
````

**131.** `scripts/release-standard.ts` line 26 · **STAMP**

Old: none, the line is new.

New:

````ts
import { entry as cross15 } from "./arcade-standard/archive/cross";
import { entry as beat15 } from "./arcade-standard/archive/beat";
import { entry as pinball10 } from "./arcade-standard/archive/pinball";
import { entry as rally16 } from "./arcade-standard/archive/rally";
import { entry as burst15 } from "./arcade-standard/archive/burst";
import { entry as wavefront17 } from "./arcade-standard/archive/wavefront";
````

**134.** `scripts/retro-overhaul-check.ts` line 64 · **STAMP**

Old: none, the line is new.

New:

````ts
  BEAT_STD_SPEC_V15,
````

**135.** `scripts/wavefront-ladder-check.ts` line 36 · **STAMP**

Old: none, the line is new.

New:

````ts
import { FLEET_LEVELS } from "../src/lib/arcade/wavefrontFleetTuning";
````

**136.** `scripts/wavefront-wide-check.ts` line 113 · **STAMP**

Old: none, the line is new.

New:

````ts
// Rooms have moved on (wavRev 18, then 19 on 22 Dec 2026): this check deals wavRev 17's own deal.
setDealPin("wavPreRedesign", true);
````
