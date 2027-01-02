# All-Rounder: every check line that changed (2 Jan 2027)

All follow only from adding the game, which Joe approved in the build's own message. No limit was raised, no assertion taken out, and no stored
run, deal or score of another game changed. Files new for this game are not listed.

## `scripts/arcade-fx-check.ts`

```text
+ added: const { rounderArtGame } = await import("../src/lib/arcade/allrounder.renderer");
+ added: allrounder: rounderArtGame("normal") as AnyGame,
+ added: allrounder: [],
```

## `scripts/arcade-self-replay-check.ts`

```text
+ added: import { AR_CHECKPOINT_INTERVAL as ROUNDER_INTERVAL, rounderCheckpoint, rounderGameFor } from "@/lib/arcade/allrounder";
+ added: import { encodeRounderRun, replayRounderRun } from "@/lib/duel/allrounder";
+ added: import { allrounderDealSeed } from "@/lib/duel/allrounderDeal.server";
+ added: // All-Rounder (rounderRev 1, 2 Jan 2027), every level on its own proved seeds, appended last.
+ added: ...(["easy", "normal", "hard", "expert"] as const).map((level) => ({ key: `allrounder/${level}`, interval: ROUNDER_INTERVAL, game: rounderGameFor(level), checkpoint: rounderCheckpoint, mode: "events" as const, rate: 30, encode: encodeRounderRun, replay: (seed: number, raw: string) => replayRounderRun(seed, raw, level), seedFor: (n: number) => allrounderDealSeed(n, level) })),
```

## `scripts/arcade-standard-check.ts`

```text
+ added: { type: "allrounder", field: "rounderRev", rev: 1, batch: "Sports" },
```

## `scripts/audit/playthrough/runs.ts`

```text
+ added: allrounder: async (_p, l, s) => ({ events: full((await import("../../allrounder-lib")).proveRun(s, l)!.events) }),
```

## `scripts/cast-check.ts`

```text
+ added: // All-Rounder (2 Jan 2027; follows from adding the game): the gold Captain for everyone.
+ added: allrounder: ["src/lib/three/games/allrounder3d.ts"],
```

## `scripts/category-pool-check.ts`

```text
+ added: // All-Rounder (2 Jan 2027): a new Sports game, practice only for now.
+ added: expect("allrounder", "arcade", false);
- old: if (ACTIVE_ARCADE_GAMES.length !== 46) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 46`); // Past Lives and Return to Sender, 27 Dec 2026: 52 → 54
+ new: if (ACTIVE_ARCADE_GAMES.length !== 47) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 47`); // Past Lives and Return to Sender, 27 Dec 2026: 52 → 54
- old: if (ACTIVE_PUZZLE_TYPES.length !== 109) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 109`); // the same two: 115 → 117
+ new: if (ACTIVE_PUZZLE_TYPES.length !== 110) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 110`); // the same two: 115 → 117
```

## `scripts/challenge-kits.ts`

```text
+ added: import { proveRun as proveRounder } from "./allrounder-lib";
+ added: allrounder: (p) => run(proveRounder(p.seed, "normal")!.raw),
```

## `scripts/haptics-check.tsx`

```text
- old: const FEEL = { success: 39, error: 16, impact: 67, tick: 12, go: 2, celebrate: 10 };
+ new: // All-Rounder (2 Jan 2027; follows from adding the game): a bar cleared (success 39 → 40), a false start, a trip and a foul (error 16 → 19), a
+ new: // landing and a throw (impact 67 → 69) and the meeting won (celebrate 10 → 11).
+ new: const FEEL = { success: 40, error: 19, impact: 69, tick: 12, go: 2, celebrate: 11 };
```

## `scripts/honest-logs.ts`

```text
+ added: import { AR_CHECKPOINT_INTERVAL as ROUNDER_INTERVAL, rounderCheckpoint } from "@/lib/arcade/allrounder";
+ added: import { encodeRounderRun } from "@/lib/duel/allrounder";
+ added: allrounder: { stage: "allrounder", names: ["rounderCheckpoint", "AR_CHECKPOINT_INTERVAL", "encodeRounderRun"], checkpoint: rounderCheckpoint, interval: ROUNDER_INTERVAL, encode: (run) => encodeRounderRun(run) },
```

## `scripts/identity-screens-check.tsx`

```text
- old: const NEEDS: Record<string, number> = { amber: 10, "rose-quartz": 20, ruby: 30, jade: 50, amethyst: 75, aquamarine: 100, sapphire: 125, pearl: 150, obsidian: 200, diamond: 327 };
+ new: const NEEDS: Record<string, number> = { amber: 10, "rose-quartz": 20, ruby: 30, jade: 50, amethyst: 75, aquamarine: 100, sapphire: 125, pearl: 150, obsidian: 200, diamond: 330 };
- old: starTotalLine(view) === "21 / 327 stars",
+ new: starTotalLine(view) === "21 / 330 stars",
- old: "Profile's Mastery stars section shows the server's star total out of 327",
+ new: "Profile's Mastery stars section shows the server's star total out of 330",
```

## `scripts/joulz-replay-entry.ts`

```text
+ added: import { proveRun as proveRounder } from "./allrounder-lib";
+ added: import { ALLROUNDER_DEALS } from "../src/lib/duel/allrounderDeal.server";
+ added: allrounder: () => {
+ added: const seed = ALLROUNDER_DEALS.normal[7]!;
+ added: return { seed, raw: proveRounder(seed, "normal")!.raw, label: "proved run" };
+ added: },
```

## `scripts/no-overcharge-check.ts`

```text
+ added: import { rounderGameFor } from "../src/lib/arcade/allrounder";
+ added: allrounder: (p) => rounderGameFor(levelOfPuzzle(p)),
```

## `scripts/practice-goals-check.ts`

```text
- old: check(PRACTICE_CHALLENGES.length === 377, `377 challenges (got ${PRACTICE_CHALLENGES.length})`);
+ new: check(PRACTICE_CHALLENGES.length === 380, `380 challenges (got ${PRACTICE_CHALLENGES.length})`);
- old: check(PRACTICE_CHALLENGES.filter((c) => c.level === "classic").length === 307, "307 Classic challenges");
+ new: check(PRACTICE_CHALLENGES.filter((c) => c.level === "classic").length === 309, "309 Classic challenges");
- old: check(PRACTICE_CHALLENGES.filter(challengeLive).length === 255 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 255 Classic ones on live games are live; Hard and Expert wait");
+ new: check(PRACTICE_CHALLENGES.filter(challengeLive).length === 257 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 257 Classic ones on live games are live; Hard and Expert wait");
- old: check(PRACTICE_CHALLENGES.filter((c) => c.level === "hard").length === 49 && PRACTICE_CHALLENGES.filter((c) => c.level === "expert").length === 21, "49 Hard and 21 Expert");
+ new: check(PRACTICE_CHALLENGES.filter((c) => c.level === "hard").length === 50 && PRACTICE_CHALLENGES.filter((c) => c.level === "expert").length === 21, "50 Hard and 21 Expert");
- old: check(games.length === 132, `the catalogue's 132 games (got ${games.length})`);
+ new: check(games.length === 133, `the catalogue's 133 games (got ${games.length})`);
- old: check(PRACTICE_CHALLENGES.filter((c) => c.coins === 0).length === 377 - 18 - 22 - 11, "no coins on the other 326");
+ new: check(PRACTICE_CHALLENGES.filter((c) => c.coins === 0).length === 380 - 18 - 22 - 11, "no coins on the other 329");
- old: check(PRACTICE_CHALLENGES.filter((c) => c.coins === 0).every((c) => c.reward === ""), "no reward on the other 326");
+ new: check(PRACTICE_CHALLENGES.filter((c) => c.coins === 0).every((c) => c.reward === ""), "no reward on the other 329");
- old: check(report.challenges === 377, `the numbers check covers all 377 challenges (got ${report.challenges})`);
+ new: check(report.challenges === 380, `the numbers check covers all 380 challenges (got ${report.challenges})`);
```

## `scripts/practice-progress-check.ts`

```text
- old: check(rules.STAR_TOTAL_MAX === 327 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `327 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
+ new: check(rules.STAR_TOTAL_MAX === 330 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `330 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
```

## `scripts/practice-switch-check.ts`

```text
- old: sports: ["Flightpath", "Crazy Golf", "Cue Ball", "Curl Champ", "Apex", "Downhill", "Slipstream", "Puck Rush"],
+ new: sports: ["Flightpath", "Crazy Golf", "Cue Ball", "Curl Champ", "Apex", "Downhill", "Slipstream", "Puck Rush", "All-Rounder"],
```

## `scripts/replay-server-table.ts`

```text
+ added: import { replayRounderRun } from "../src/lib/duel/allrounder";
+ added: allrounder: (p, a) => replayRounderRun(p.seed, a, p.level),
```

## `scripts/retirement-check.ts`

```text
- old: *  1. The switch: 34 retired games (including both groups of nine, Flash, Slider and the ten of 31 Dec 2026); isPlayable says no to each and yes to the 109
+ new: *  1. The switch: 34 retired games (including both groups of nine, Flash, Slider and the ten of 31 Dec 2026); isPlayable says no to each and yes to the 110
- old: *  3. Counting: the star total is every live game × 3 (327), a retired game's star never counts, and every gem
+ new: *  3. Counting: the star total is every live game × 3 (330), a retired game's star never counts, and every gem
- old: *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 34 and 327; the star total and the badge
+ new: *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 34 and 330; the star total and the badge
- old: check(ACTIVE_PUZZLE_TYPES.length === 109 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `109 live games (${ACTIVE_PUZZLE_TYPES.length})`);
+ new: check(ACTIVE_PUZZLE_TYPES.length === 110 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `110 live games (${ACTIVE_PUZZLE_TYPES.length})`);
- old: // The star total (109 live games × 3): the last migration sets it with the list (20261231100000_ten_games_retired.sql).
+ new: // The star total (110 live games × 3): 20261231100000_ten_games_retired.sql sets it with the list, 20270102100000_allrounder_star_total.sql adds All-Rounder's three.
- old: const FINAL_STARS = 327;
+ new: const FINAL_STARS = 330;
- old: const migration = readFileSync("supabase/migrations/20261231100000_ten_games_retired.sql", "utf8");
+ new: const migration = readFileSync("supabase/migrations/20270102100000_allrounder_star_total.sql", "utf8");
```

## `scripts/roster-moves-check.ts`

```text
+ added: ok(PRACTICE_ONLY_TYPES.has("allrounder"), "All-Rounder, new on 2 Jan 2027, starts practice only");
```

## `scripts/round-max-check.ts`

```text
+ added: // All-Rounder (2 Jan 2027; pre-approved: follows from adding the game), born on the arcade standard at 200.
+ added: "allrounder",
```

## `scripts/score-row-build.ts`

```text
+ added: // All-Rounder (2 Jan 2027): five events of 40; the row shows four chips and counts the fifth.
+ added: "allrounder:Long jump": { short: "Long" },
+ added: "allrounder:High jump": { short: "High" },
```

## `scripts/server-cost/games.ts`

```text
+ added: import { rounderGameFor } from "../../src/lib/arcade/allrounder";
+ added: allrounder: (p) => rounderGameFor(puzzleLevel(p)),
```

## `scripts/sound-review-fixes-check.ts`

```text
+ added: /** All-Rounder (2 Jan 2027; pre-approved: follows from adding the game): every cue url null, a library sound in its place (docs/sound-cues/allrounder.md). */
+ added: const ROUNDER_CUES = [
+ added: "gun", "falseStart", "step", "trip", "line", "push", "leap", "through", "land", "foul", "plant", "clear", "down", "turn", "away", "net", "dizzy", "peg", "spring", "points", "next", "clap", "won", "lost",
+ added: ].map((c) => `allrounder.${c}`);
+ added: ...Object.fromEntries(ROUNDER_CUES.map((id) => [id, "waits for its recording; plays its library stand-in until then (docs/sound-cues/allrounder.md)"])),
```

## `scripts/three-tilt-check.ts`

```text
- old: const SIGNED_3D = ["tilt", "minigolf", "pool", "downhill", "freekick", "racing", "slipstream", "curling", "homerun", "bastion", "orbit", "vertigo", "flip", "bullseye", "bintoss", "alleyroll", "puckrush", "swerverace"];
+ new: const SIGNED_3D = ["tilt", "minigolf", "pool", "downhill", "freekick", "racing", "slipstream", "curling", "homerun", "bastion", "orbit", "vertigo", "flip", "bullseye", "bintoss", "alleyroll", "puckrush", "swerverace", "allrounder"];
- old: if (views.join(" ") === "tilt bomb gravity clayshoot downhill slipstream racing rally beat freekick homerun puckrush vertigo orbit flip bastion alleyroll bintoss bullseye swerve swerverace curling minigolf pool divide outpost") pass("switch: twenty-six registered views, in order");
+ new: if (views.join(" ") === "tilt bomb gravity clayshoot downhill slipstream racing rally beat freekick homerun puckrush vertigo orbit flip bastion alleyroll bintoss bullseye swerve swerverace curling minigolf pool divide outpost allrounder") pass("switch: twenty-seven registered views, in order");
```

## Fixtures

| File | What was added | What was kept |
|---|---|---|
| `scripts/fixtures/replay-runs.json` | one All-Rounder run, at the end | every stored run |
| `scripts/fixtures/deal-identity.json.gz` | 116 All-Rounder deals | every recorded deal and room |
| `scripts/fixtures/practice-challenges-runs.json.gz` | All-Rounder's own runs | every other game's runs |
