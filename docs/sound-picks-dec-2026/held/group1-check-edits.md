Section 1 (finished-pings-check) APPLIED with Joe's approval, 6 Dec 2026. Section 2 (offline-media-refresh-check line 165) stays HELD (not approved yet).

# Group 1: check edits held for Joe

Two existing checks fail on this branch because of what the wiring did. Neither was edited (Joe's rule of 5 Dec 2026); each needs
his approval of the exact edit below. Everything else the group touches passes (see the pull request).

## 1. `scripts/finished-pings-check.ts`: "pings are silent"

Cause: N019 and N020 (Joe's picks for the other players' and the friend-challenge rivals' "finished" pings) make
`src/components/duel/FinishedPings.tsx` call `playCueSlot`. The check pinned the Oct 2026 rule that the ping strip is silent.

Failing output:

```
finished-pings-check: 11115 passed, 1 failed
FAIL: src/components/duel/FinishedPings.tsx: pings are silent
```

Line 217-218, OLD:

```ts
  for (const file of ["src/components/duel/FinishedPings.tsx", "src/lib/duel/finishedPings.ts"])
    check(!/playSound|soundCue|playCue|buzz\(/.test(readFileSync(file, "utf8")), `${file}: pings are silent`);
```

NEW (the strip's file may play only the one named slot; the rules file stays silent):

```ts
  // Changed with Joe's approval, 5 Dec 2026 (Lane D moments, N019 / N020): the ping hook plays Joe's pick, only its own two slots.
  check(!/playSound|soundCue|playCue|buzz\(/.test(readFileSync("src/lib/duel/finishedPings.ts", "utf8")), "src/lib/duel/finishedPings.ts: pings are silent");
  check(
    (readFileSync("src/components/duel/FinishedPings.tsx", "utf8").match(/playCueSlot\(/g) ?? []).length === 1 && !/playSound|soundCue|buzz\(/.test(readFileSync("src/components/duel/FinishedPings.tsx", "utf8")),
    "src/components/duel/FinishedPings.tsx: one ping sound, through playCueSlot only",
  );
```

## 2. `scripts/offline-media-refresh-check.ts`: "115 copied Lovable sounds are lazy"

Cause: N018 overwrites `public/sounds/time_up.mp3`, a Lovable pin, with Joe's pick, so (as for the 19 pins of the 5 Dec 2026
wiring) it leaves `assets-archive/lovable-sounds/sources.json` and `src/assets/sounds/time_up.mp3.asset.json`, and the count of
copied Lovable sounds drops by one. If other groups also replace pins, the count drops by one for each.

Failing output:

```
FAIL 115 copied Lovable sounds are lazy (got 114)
FAIL offline-media-refresh-check: 1 failure(s)
```

Line 165, OLD:

```ts
check(lazyReal.length === 115, `115 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted; 5 Dec 2026 (Lane D sound wiring): Joe's picks replaced 19 of them, which left sources.json
```

NEW (the byte line below it, `lazyBytes > 50 * 1048576`, still holds: 57.8 MB):

```ts
check(lazyReal.length === 114, `114 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted; 5 Dec 2026 (Lane D sound wiring): Joe's picks replaced 19 of them, which left sources.json; 5 Dec 2026 (Lane D moments, group 1): the buzzer's pick (time_up) left it too
```
