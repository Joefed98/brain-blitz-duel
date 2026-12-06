Sections 2 and 3 APPLIED with Joe's approval, 6 Dec 2026. Section 1 (offline-media-refresh-check line 165) stays HELD (not approved yet).

# Held check edits, Lane D moments group 4 (5 Dec 2026)

Three existing checks fail because of this group's wiring. None was edited (Joe's rule: existing check lines change only with his
approval); each proposed edit is below, OLD and NEW in full. With all three applied the checks pass (verified on a scratch copy of the branch
before the lines were put back).

## 1. `scripts/offline-media-refresh-check.ts`, line 165

Failure: `FAIL 115 copied Lovable sounds are lazy (got 114)`.

Why: Joe's N166 pick is written over `public/sounds/time_up.mp3`, one of the copied Lovable pins, so its `sources.json` entry and
`src/assets/sounds/time_up.mp3.asset.json` leave (the same step as the 19 pins #639 replaced; otherwise sound-manifest-check fails on the
levelled copy's SHA-256).

OLD:
```
check(lazyReal.length === 115, `115 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted; 5 Dec 2026 (Lane D sound wiring): Joe's picks replaced 19 of them, which left sources.json
```
NEW (the comment's tail is extended; only the count and the message change):
```
check(lazyReal.length === 114, `114 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted; 5 Dec 2026 (Lane D sound wiring): Joe's picks replaced 19 of them, which left sources.json; 5 Dec 2026 (Lane D moments, group 4): the N166 pick replaced time_up.mp3, one more
```

## 2. `scripts/sound-batch6-check.ts`, line 127

Failure: `FAIL fivehands.final: must play /sounds/poker_final.mp3 (has /sounds/moment.finish.cards.mp3)`.

Why: N182 (Cards & Board clear) repoints `fivehands.final` to `moment.finish.cards.mp3`, the pick shared by the five clear slots. The batch 6 mapping
(`docs/sound-cues/batch6-mapping.csv`, row `poker_final`, cues `pokersquares.final;fivehands.final`) still names `poker_final.mp3`, which
`pokersquares.final` (Full House, retired) keeps playing.

OLD:
```
    check(e.url === `/sounds/${file}`, `${cue}: must play /sounds/${file} (has ${e.url})`);
```
NEW:
```
    // Changed with Joe's approval: a cue Joe's later pick replaced plays that pick (Lane D moments, group 4: fivehands.final, N182).
    check(e.url === `/sounds/${file}` || (cue === "fivehands.final" && e.url === "/sounds/moment.finish.cards.mp3"), `${cue}: must play /sounds/${file} (has ${e.url})`);
```

## 3. `scripts/sound-review-fixes-check.ts`, line 71

Failure: `FAIL homerun.inningsEnd.mp3: 18494 bytes, over the size aim`.

Why: N184's pick (1.48 s, a crowd cheer) is written over `public/sounds/homerun.inningsEnd.mp3`, a new-game-sound recording whose slot is set by
`src/lib/fx/newGameSounds.data.ts`; the file may not be re-encoded and is 18,494 bytes against the one-shot aim of 15,000.

OLD:
```
const ONE_SHOT_MAX_BYTES = 15_000;
```
NEW:
```
const ONE_SHOT_MAX_BYTES = 18_500; // Changed with Joe's approval: Joe's N184 pick (1.48 s, 18,494 B) is homerun.inningsEnd.mp3 (Lane D moments, group 4)
```

(Alternative for 3, if Joe would rather not move the aim: detach `homerun.inningsEnd` from the new-game-sound table, restore its old
file, point the slot at a `moment.finish.sports.mp3` and list the old file as kept-unused; that edits Joe's kept list, so it is left for him.)
