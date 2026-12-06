Sections 1 and 2 APPLIED with Joe's approval, 6 Dec 2026. Section 3 (offline-media-refresh-check line 165) stays HELD (not approved yet).

# Group 2: check edits held for Joe

Wiring Joe's picks for N049 (the lobby meter's fill), N061 (GO) and N068 (Time's up) makes six existing check lines fail. None
of them was edited (Joe's rule: no existing check line changes without him). Each failure is what the line says now; the OLD and
NEW lines are the edit that makes it follow the change, full text. Everything else in those checks passes.

The failing output was recorded on this branch at 5 Dec 2026 (`bun scripts/celebrations-check.tsx`: `FAIL: 4 of 10956 checks failed`,
the browser pass inside it `6 of 91 browser checks failed`, of which the rows below are the ones this branch causes; its other four
rows ("off, reveal150/home: the screen's markup differs from today's", "reveal 200: the lap is not on screen 1 s in", "reveal 200: a
tap does not skip the lap") are the known browser-pass failures on main; and `bun scripts/offline-media-refresh-check.ts`).

## 1. N049, the lobby meter: `meterFill` in place of `crackle` (celebrations-check.tsx, celebrations-browser.ts)

`ChargeMeter` sounds `celebrationSound("meterFill")` (Joe's pick, `shared.celebrate.meterFill`); the three `shared.celebrate.crackle*`
slots stay for Gemstone, Ball Tracker and the expansion games. `nextCrackleSlot` and its rotation check (celebrations-check.tsx 528) are unchanged.

Failing: `a join: meterFill`, `a leave crackles`, `lobby: a join does not crackle`.

`scripts/celebrations-check.tsx` line 392

OLD:
```
  check(sounds.join() === "crackle" && !requests.some((r) => r.kind === "burst"), `a join: ${sounds.join()}`);
```
NEW:
```
  check(sounds.join() === "meterFill" && !requests.some((r) => r.kind === "burst"), `a join: ${sounds.join()}`);
```

`scripts/celebrations-check.tsx` line 394

OLD:
```
  check(sounds.join() === "crackle", "a leave crackles");
```
NEW:
```
  check(sounds.join() === "meterFill", "a leave crackles");
```

`scripts/celebrations-browser.ts` line 509

OLD:
```
    check((await o.log()).some((e) => e.kind === "sound:crackle"), "lobby: a join does not crackle");
```
NEW:
```
    check((await o.log()).some((e) => e.kind === "sound:meterFill"), "lobby: a join does not crackle");
```

## 2. N061, GO: one sound (`go`) in place of the zap and the thunder (celebrations-check.tsx, celebrations-browser.ts)

`goStrike()` sounds `go` (Joe's pick, `shared.celebrate.go`) alone; the room's final round sounds `finalGo` (N059) and the rated VS slam `vs` (N094).
The zap stays for Create a room and the other strikes (celebrations-check.tsx 628 and celebrations-browser.ts 628 are unchanged).

Failing: `reduced motion: GO's zap and thunder are not all that sounds (go)`, and in the browser pass `GO: countStrike,sound:go,strike`.

`scripts/celebrations-check.tsx` line 460

OLD:
```
  check(sounds.join() === "zap,thunder", `reduced motion: GO's zap and thunder are not all that sounds (${sounds.join()})`);
```
NEW:
```
  check(sounds.join() === "go", `reduced motion: GO's sound is not all that sounds (${sounds.join()})`);
```

`scripts/celebrations-browser.ts` line 607

OLD:
```
    check(!!strike && log.some((e) => e.kind === "sound:zap"), `GO: ${log.map((e) => e.kind).join(",") || "nothing"}`);
```
NEW:
```
    check(!!strike && log.some((e) => e.kind === "sound:go"), `GO: ${log.map((e) => e.kind).join(",") || "nothing"}`);
```

## 3. N068, Time's up: `time_up.mp3` left the Lovable pins (offline-media-refresh-check.ts)

Joe's pick replaces the buzzer file, so it leaves `assets-archive/lovable-sounds/sources.json` and `src/assets/sounds/time_up.mp3.asset.json`
(the precedent of the 19 picks of 5 Dec 2026); one fewer copied Lovable sound is lazy. `sound-manifest-check` passes unchanged (it treats the
file as a slot with a test file).

Failing: `115 copied Lovable sounds are lazy (got 114)`.

`scripts/offline-media-refresh-check.ts` line 165

OLD:
```
check(lazyReal.length === 115, `115 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted; 5 Dec 2026 (Lane D sound wiring): Joe's picks replaced 19 of them, which left sources.json
```
NEW:
```
check(lazyReal.length === 114, `114 copied Lovable sounds are lazy (got ${lazyReal.length})`);  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): pz_safe_open deleted; 5 Dec 2026 (Lane D sound wiring): Joe's picks replaced 19 of them, which left sources.json; 5 Dec 2026 (Lane D moments, group 2): N068's pick replaced time_up, which left it too
```
