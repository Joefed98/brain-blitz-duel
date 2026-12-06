APPLIED with Joe's approval, 6 Dec 2026 (committed on this branch: crowd-beds-check deleted, final-round-check and moments-final-check edited as below).

# Held: check edits for the crowd removal (Joe's rule, 5 Dec 2026)

HELD: these edits to existing checks need Joe's yes before they are applied. The draft PR leaves every file under `scripts/` untouched, so the three checks below are red in it, and only because they test the removed code (`src/lib/sound/crowd.ts`, `src/lib/sound/useCrowdBed.ts`, the `crowd.*` slots).

Apply with: `git apply docs/sound-picks-dec-2026/held/crowd-removal-check-edits.patch` (it deletes crowd-beds-check and edits the two others). With the patch applied: final-round-check PASS (34 assertions), moments-final-check PASS (74 checks), ci-shards-check PASS (659 routine checks, was 660 with crowd-beds-check).

## 1. scripts/crowd-beds-check.tsx: delete the whole file

Failing output:

    error: Cannot find module '../src/lib/sound/crowd' from '.../scripts/crowd-beds-check.tsx'

It tests only the removed bed (its files, levels, hook, fades, swells, wiring). Nothing else in it survives.

## 2. scripts/final-round-check.tsx

Failing output:

    error: Cannot find module '../src/lib/sound/crowd' from '.../scripts/final-round-check.tsx'

The check is the same at every other point; sections 1 to 3, 5 and 6 pass once the import and section 4 go.

Edit A, header comment, OLD:

     *  4. The crowd: in the final round both beds play at their final levels, the big layer on whatever the room says, a live
     *     puzzle keeps three quarters; nothing when the bed isn't audible (music muted or at zero, effects muted) or isn't on;
     *     off again returns the old levels.
     *  5. The hook: useFinalRoundSound sets both flags from its one argument, before passive effects, and clears them on unmount.
     *  6. The wiring: the room route and the Daily's run each mount it once with a final-round derivation and the Daily brings
     *     its own crowd bed; neither file reads a score for it.

NEW:

     *  4. (The crowd was removed on 5 Dec 2026, Joe's rule.)
     *  5. The hook: useFinalRoundSound sets the flag from its one argument, before passive effects, and clears it on unmount.
     *  6. The wiring: the room route and the Daily's run each mount it once with a final-round derivation; neither file reads a
     *     score for it.

Edit B, line 129 (the import), OLD: `const crowd = await import("../src/lib/sound/crowd");`  NEW: (line deleted).

Edit C, lines 258 to 301 (all of section 4, from `/* ---- 4. the crowd */` down to and including `crowd.resetCrowd();` and the blank line after it), OLD (every line):

    /* ------------------------------------------------------------------ 4. the crowd */
    const L = crowd.CROWD_LEVELS;
    const F = crowd.CROWD_FINAL_LEVELS;
    check(F.murmur > L.murmur && F.big > L.big, "the final levels are above the ordinary ones");
    check(crowd.FINAL_LIVE_FACTOR > crowd.LIVE_FACTOR, "a live puzzle keeps more of the crowd in the final round");
    check(F.murmur + F.big <= 0.95, "both final beds together stay below the music");
    const S = (on: boolean, big: boolean, live: boolean) => ({ on, big, live, final: true });
    check(crowd.crowdLevel("murmur", S(true, false, false), true) === F.murmur, "final: the murmur at its final level");
    check(crowd.crowdLevel("big", S(true, false, false), true) === F.big, "final: the big layer on whatever the room says");
    check(crowd.crowdLevel("big", S(true, true, true), true) === F.big * crowd.FINAL_LIVE_FACTOR, "final, live: three quarters, not half");
    check(crowd.crowdLevel("murmur", S(false, true, false), true) === 0, "final but the bed isn't on: nothing");
    check(crowd.crowdLevel("big", S(true, true, false), false) === 0, "final but not audible: nothing");
    check(crowd.crowdLevel("big", { on: true, big: false, live: false }, true) === 0, "not the final round: the big layer stays off as before");

    const calls: string[] = [];
    let audible = true;
    crowd.setCrowdDriver({ audible: () => audible, start: ..., level: ..., stop: ..., swell: ... });
    crowd.applyCrowd({ on: true, big: false, live: false });
    calls.length = 0;
    crowd.setCrowdFinal(true);
    check(... "the final flag brings both beds up at the final levels");
    calls.length = 0;
    crowd.applyCrowd({ on: true, big: false, live: true });
    check(... "a live puzzle keeps three quarters of them");
    calls.length = 0;
    audible = false;
    crowd.applyCrowd();
    check(... "music or effects muted: both beds stop, in the final round too");
    audible = true;
    calls.length = 0;
    crowd.applyCrowd({ on: false, big: false, live: false });
    check(... "the bed off (not in a room): nothing plays even in the final round");
    crowd.applyCrowd({ on: true, big: false, live: false });
    calls.length = 0;
    crowd.setCrowdFinal(false);
    check(... "the flag off: the old levels return and the big layer drops away");
    crowd.setCrowdDriver(null);
    crowd.resetCrowd();

(The `...` abbreviate lines shown in full in the patch; the patch has each one verbatim.) NEW: all of it deleted.

Edit D, line 341 to 342, OLD:

    // Changed with Joe's approval, 30 Nov 2026 (lane B PR 4: one signal feeds the hook).
    check(/useCrowdBed\(\{ on: finalNow, big: finalNow/.test(run), "the Daily's final round brings its own crowd bed");

NEW: both lines deleted. (The final check, `lines.length === 4`, still holds: it counts only `useFinalRoundSound(` and `finalNow =` lines.)

## 3. scripts/moments-final-check.tsx, line 116

Failing output:

    FAIL the Daily's run feeds lane D's hook and its crowd from the same value
    FAIL moments-final-check: 73 checks passed, 1 failed

OLD:

    check(/useFinalRoundSound\(finalNow\);/.test(run) && /useCrowdBed\(\{ on: finalNow, big: finalNow/.test(run) && (run.match(/useFinalRoundSound\(/g) ?? []).length === 1, "the Daily's run feeds lane D's hook and its crowd from the same value");

NEW:

    check(/useFinalRoundSound\(finalNow\);/.test(run) && (run.match(/useFinalRoundSound\(/g) ?? []).length === 1, "the Daily's run feeds lane D's hook from its one value");

## Checks that stay green with no edit (run on this branch)

sound-manifest, sound-review-fixes, sound-on-demand, mp3-gapless, offline-media-refresh, sound-batch6, voice-cues, shared-fx, home-music, ci-shards, brand-sounds, ui-sounds, overcharge-sounds, overcharge, commentary, voice-lines. ci-shards-check passes before the edit too, only because crowd-beds-check still exists and is still counted; once crowd-beds-check is deleted it counts 659.

## Offline media

offline-media-refresh-check passes and names the new install download: 1,070 media files, 34.3 MB (lazy: 115 files, 57.8 MB). The three crowd files were about 156 KB together (64,593 + 64,593 + 27,271 bytes), so the install download is about 0.15 MB smaller.
