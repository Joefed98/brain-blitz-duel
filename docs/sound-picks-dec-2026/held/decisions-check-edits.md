# Existing check lines the decisions wiring turns red (6 Dec 2026)

APPLIED with Joe's approval, 6 Dec 2026: all three lines below are committed on this branch.

Left red on purpose, per the brief: no existing check line was changed. Joe or the captain approves the NEW lines below.

## scripts/commentary-check.tsx (lines 223 and 224), 2 assertions

Joe's N075 / N080 put a sting just before the room's end lines (draw, photo finish, clean sweep), so `Podium.tsx` and `FinalResult.tsx` queue them through `queueEndLine` (`src/lib/fx/endLines.ts`: the sting, then the line after the sting's length; the line alone if the sting has not decoded) in place of a bare `queueVoice(...)`. The commentator is still the last `else` of the same chain, and still the only `sayCommentary` call in each file (the "one commentary call" lines pass).

OLD line 223 (Podium: the commentator is the last else after draw, photo finish and clean sweep):

```ts
check(/queueVoice\("voice\.cleanSweep"\);\s*\/\/[^\n]*\n\s*else if \(!firstShared\) sayCommentary\(podiumMoment\(rows, results, roundOrder\.length\)/.test(podiumSrc), "Podium: the commentator is the last else after draw, photo finish and clean sweep");
```

NEW line 223:

```ts
check(/queueEndLine\("voice\.cleanSweep", END_LINE_STING\.podium, firstLine\);\s*\/\/[^\n]*\n\s*else if \(!firstShared\) sayCommentary\(podiumMoment\(rows, results, roundOrder\.length\)/.test(podiumSrc), "Podium: the commentator is the last else after draw, photo finish and clean sweep");
```

OLD line 224 (FinalResult: the commentator is the last else after photo finish and clean sweep):

```ts
check(/queueVoice\("voice\.cleanSweep"\);\s*\/\/[^\n]*\n\s*else if \(outcome !== "draw"\) sayCommentary\(duelMoment\(breakdown, myTotal, opponentTotal\)/.test(finalSrc), "FinalResult: the commentator is the last else after photo finish and clean sweep");
```

NEW line 224:

```ts
check(/queueEndLine\("voice\.cleanSweep", END_LINE_STING\.final, firstLine\);\s*\/\/[^\n]*\n\s*else if \(outcome !== "draw"\) sayCommentary\(duelMoment\(breakdown, myTotal, opponentTotal\)/.test(finalSrc), "FinalResult: the commentator is the last else after photo finish and clean sweep");
```

moments-decisions-check pins the new `queueEndLine` / `playEndLine` call sites and the sting-then-line order; the chain's last-else shape is guarded only by the two lines above, once approved.

## scripts/voice-lines-check.ts (line 285), 1 assertion

Joe's N015 (a reopened reveal plays `moment.reveal.reopened` in place of the verdict and score sounds, visuals kept) makes the score sting's timer choose between `visualFx` (reopened) and `fx.onRevealScore`. The timing is unchanged (`REVEAL_SCORE_DELAY_MS + beatLand()`); only the call's text differs. The line before it (the announcer) still passes.

OLD line 285:

```ts
check(/fx\.onRevealScore\(score, def\.theme\), REVEAL_SCORE_DELAY_MS \+ beatLand\(\)\)/.test(reveal), "the score sting is at REVEAL_SCORE_DELAY_MS after the score lands");
```

NEW line 285:

```ts
check(/\(reopened \? visualFx\("onRevealScore", score, def\.theme\) : fx\.onRevealScore\(score, def\.theme\)\), REVEAL_SCORE_DELAY_MS \+ beatLand\(\)\)/.test(reveal), "the score sting is at REVEAL_SCORE_DELAY_MS after the score lands");
```
