# Check-line changes for the Action and Strategy redesign build (applied 19 Dec 2026, with Joe's approval)

Joe's review of #762, round 2: "Joe has approved all check edits this PR needs unless they loosen a game rule or hide a
bug; flag only those." All of the list below is now applied on the branch (it was `check-lines-pending.patch`), each
line marked "Changed with Joe's approval, 19 Dec 2026" in the code. None loosens a game rule or hides a bug: a line that
named the old live stamp names the new one, and the old stamp's deals it checked are still checked under its pin.

The one line applied in round 1 (a pre-approved count): `scripts/three-tilt-check.ts` registered views
`"tilt bomb gravity clayshoot"` → `"tilt bomb gravity clayshoot orbit bastion"` ("four" → "six").

## Round 2's two further check edits (applied)

1. `scripts/bastion-big-check.ts`, the size line. bastionRev 7's size curve was redrawn (never dealt; the mockup's
   lead-tank size), so the line pins the new curve. Not a loosening: it pins the exact value at the wall and adds a rule
   (never smaller nearer the wall); the bounds, legacy-replay and 200-on-every-seed lines are unchanged.

   Old:
   ```ts
       if (b < s || b > 256) shrinks++;
     }
     ok(bastionSize256(256) === 256 && shrinks === 0, `size: 256 at the wall, never below the perspective scale nor above 256 (${shrinks} out of range)`);
   ```
   New:
   ```ts
       if (b < s || b < bastionSize256(s - 1) || b > BASTION_BIG_WALL_256) shrinks++;
     }
     ok(bastionSize256(256) === BASTION_BIG_WALL_256 && BASTION_BIG_WALL_256 === 358 && shrinks === 0, `size: 358 (1.4×) at the wall, never below the perspective scale, never smaller nearer the wall (${shrinks} out of range)`);
   ```

2. `scripts/three-orbit-check.ts`, line 1c. The review's closer, steeper camera (display only). The check still pins the
   camera's exact numbers (written in the check, not read from the code), to the same 0.5 px.

   Old:
   ```ts
     const W = 390, H = ARENA(844), F = 1.1 * W, H0 = ORBIT3D_FOCUS_DOWN * H, P = 0.33, U = 98 / 50;
     …
       const dyc = ly! + 150, dz = -78;
     …
       const got = project(cam, [lx! * U, 0, -(30 + ly!) * U])!;
     …
     ok(worstPx < 0.5, `1c: the chase camera draws the plane where the signed mockup's camera does (worst ${worstPx.toFixed(3)} px at 390×844)`);
   ```
   New:
   ```ts
     const W = 390, H = ARENA(844), F = 1.1 * W, H0 = ORBIT3D_FOCUS_DOWN * H, P = 0.72, U = 1;
     …
       const dyc = ly! + 160, dz = -180;
     …
       const got = project(cam, [lx! * U, 0, -(20 + ly!) * U])!;
     …
     ok(worstPx < 0.5, `1c: the chase camera draws the plane where the review's camera (pitch 0.72, 160 back, 180 high) does (worst ${worstPx.toFixed(3)} px at 390×844)`);
   ```

## The list applied from round 1 (stamp renames and the deal pins `orbitPreChase`, `tiltPreLean`, `bastionPreBig`)

Each item gives the file, the line number on main and the exact old and new lines (the new lines' marker now reads
"Changed with Joe's approval, 19 Dec 2026").

## `scripts/arcade-standard-check.ts`

1. line 50

   Old:
   ```ts
     { type: "tilt", field: "tiltRev", rev: 13, batch: "A" },
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build): tiltRev 14, the pad leans the disc.
     { type: "tilt", field: "tiltRev", rev: 14, batch: "A" },
   ```

2. line 108

   Old:
   ```ts
     { type: "orbit", field: "orbitRev", rev: 18, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     { type: "orbit", field: "orbitRev", rev: 19, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

3. line 144

   Old:
   ```ts
     { type: "bastion", field: "bastionRev", rev: 6, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6
   ```
   New:
   ```ts
     { type: "bastion", field: "bastionRev", rev: 7, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```


## `scripts/arcade-standard/bastion.ts`

4. line 26

   Old:
   ```ts
     BASTION_STD_SPEC_V6, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     BASTION_REV_BIG, // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
     BASTION_STD_SPEC_V7, // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

5. line 40–41

   Old:
   ```ts
   const game = bastionTankGameFor(BASTION_REV_OC, "normal"); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   const NORMAL_HP = bastionTotalHp(BASTION_REV_OC, "normal"); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
   const game = bastionTankGameFor(BASTION_REV_BIG, "normal"); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   const NORMAL_HP = bastionTotalHp(BASTION_REV_BIG, "normal"); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

6. line 44–45

   Old:
   ```ts
     const g = bastionTankGameFor(BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
     const s = bastionPlayLog(seed, events, BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     const g = bastionTankGameFor(BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
     const s = bastionPlayLog(seed, events, BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

7. line 53

   Old:
   ```ts
     const r = replayBastionTankRun(seed, raw, BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     const r = replayBastionTankRun(seed, raw, BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

8. line 57

   Old:
   ```ts
   const base = (over: Partial<BastionTankState>, level: BastionLadderLevel = "normal"): BastionTankState => ({ ...bastionTankGameFor(BASTION_REV_OC, level).init(4242), acted: 1, ended: 1, base: 0, ...over }); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
   const base = (over: Partial<BastionTankState>, level: BastionLadderLevel = "normal"): BastionTankState => ({ ...bastionTankGameFor(BASTION_REV_BIG, level).init(4242), acted: 1, ended: 1, base: 0, ...over }); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

9. line 62

   Old:
   ```ts
     rev: BASTION_REV_OC, // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     rev: BASTION_REV_BIG, // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

10. line 65–66

   Old:
   ```ts
     before: BASTION_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
     parts: BASTION_STD_SPEC_V6.normal.parts, // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     before: BASTION_REV_OC, // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
     parts: BASTION_STD_SPEC_V7.normal.parts, // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

11. line 69

   Old:
   ```ts
     perfect: () => [0, 1, 2, 59, 10000, 10199, 123456789].map((seed) => replayed(seed, bastionOracleRun(seed, BASTION_REV_OC, "normal"), `the oracle on seed ${seed}`)), // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     perfect: () => [0, 1, 2, 59, 10000, 10199, 123456789].map((seed) => replayed(seed, bastionOracleRun(seed, BASTION_REV_BIG, "normal"), `the oracle on seed ${seed}`)), // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

12. line 90

   Old:
   ```ts
         const hp = bastionTotalHp(BASTION_REV_OC, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
         const hp = bastionTotalHp(BASTION_REV_BIG, level); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

13. line 93

   Old:
   ```ts
         ok(bastionTankGameFor(BASTION_REV_OC, level).score(b({ destroyedHp: hp, weak: 30, fast: 10, drones: 3, base: full })) === 200, `bastion ${level}: ${hp} HP, 30 weak-spot hits, 10 fast reloads, 3 drones and the base whole → 200`); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
         ok(bastionTankGameFor(BASTION_REV_BIG, level).score(b({ destroyedHp: hp, weak: 30, fast: 10, drones: 3, base: full })) === 200, `bastion ${level}: ${hp} HP, 30 weak-spot hits, 10 fast reloads, 3 drones and the base whole → 200`); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```

14. line 95

   Old:
   ```ts
         for (const seed of [0, 10000]) ok(replayed(seed, bastionOracleRun(seed, BASTION_REV_OC, level), `oracle ${level} ${seed}`, level).score === 200, `bastion ${level}: the oracle on seed ${seed} scores 200 through the server replay`); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
         for (const seed of [0, 10000]) ok(replayed(seed, bastionOracleRun(seed, BASTION_REV_BIG, level), `oracle ${level} ${seed}`, level).score === 200, `bastion ${level}: the oracle on seed ${seed} scores 200 through the server replay`); // Changed with Joe's approval, 26 Nov 2026; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
   ```


## `scripts/arcade-standard/orbit.ts`

15. line 23–24

   Old:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_LOST, ORBIT_REV_OC } from "../../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC for ORBIT_REV_BIG
   import { orbitRev3Game, orbitStartForPuzzle, ORBIT_STD_V18, type OrbitRev3State } from "../../src/lib/arcade/orbitRev3"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): initLostFrom; 27 Nov 2026: ORBIT_STD_V17 for ORBIT_STD; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitStartForPuzzle and ORBIT_STD_V18
   ```
   New:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE } from "../../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC for ORBIT_REV_BIG // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   import { orbitRev3Game, orbitStartForPuzzle, ORBIT_STD_V19, type OrbitRev3State } from "../../src/lib/arcade/orbitRev3"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): initLostFrom; 27 Nov 2026: ORBIT_STD_V17 for ORBIT_STD; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitStartForPuzzle and ORBIT_STD_V18 // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

16. line 31

   Old:
   ```ts
   const startOf = (e: OrbitFuelBankEntry) => orbitStartForPuzzle({ orbitRev: ORBIT_REV_OC, planets: e.planets, holes: e.holes, extras: e.extras, seed: e.seed })!(); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
   ```
   New:
   ```ts
   const startOf = (e: OrbitFuelBankEntry) => orbitStartForPuzzle({ orbitRev: ORBIT_REV_CHASE, planets: e.planets, holes: e.holes, extras: e.extras, seed: e.seed })!(); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

17. line 43

   Old:
   ```ts
     const r = replayOrbitRun(e.seed, raw, ORBIT_REV_OC, e.planets, e.holes, e.extras); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     const r = replayOrbitRun(e.seed, raw, ORBIT_REV_CHASE, e.planets, e.holes, e.extras); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

18. line 50–51

   Old:
   ```ts
     rev: ORBIT_REV_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
     before: ORBIT_REV_LOST, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     rev: ORBIT_REV_CHASE, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
     before: ORBIT_REV_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

19. line 54–55

   Old:
   ```ts
     parts: ORBIT_STD_V18.parts,
     spec: ORBIT_STD_V18,
   ```
   New:
   ```ts
     parts: ORBIT_STD_V19.parts, // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
     spec: ORBIT_STD_V19, // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```


## `scripts/arcade-standard/tilt.ts`

20. new line(s) before line 12

   Old: (none)
   New:
   ```ts
    * tiltRev 14 since 18 Dec 2026 (the Strategy redesign build: the pad leans the disc): the same four parts; the perfect runs
    * are its deal's witnesses (scripts/tilt-lean-deal.ts). Changed with Joe's approval, 19 Dec 2026: the entry moved to tiltRev 14.
   ```

21. line 21

   Old:
   ```ts
     TILT_REV_THREE,
   ```
   New:
   ```ts
     TILT_REV_LEAN,
   ```

22. line 33–34

   Old:
   ```ts
     // Changed with Joe's approval, 23 Nov 2026 (D6): tiltRev 13.
     rev: TILT_REV_THREE,
   ```
   New:
   ```ts
     // Changed with Joe's approval, 23 Nov 2026 (D6): tiltRev 13. Changed with Joe's approval, 19 Dec 2026: tiltRev 14 (the lean).
     rev: TILT_REV_LEAN,
   ```

23. line 42

   Old:
   ```ts
     /** The tiltRev 13 deal's stored witnesses (the oracle held to human limits), replayed by the server; their parts from the sim's own scoring. */
   ```
   New:
   ```ts
     /** The tiltRev 14 Normal deal's stored witnesses (the oracle held to human limits), replayed by the server; their parts from the sim's own scoring. */
   ```

24. line 45–46

   Old:
   ```ts
       const path = new URL("../fixtures/tilt-deal-v13-witness.json.gz", import.meta.url);
       const runs = (JSON.parse(gunzipSync(readFileSync(path)).toString()) as { witnesses: Run[] }).witnesses;
   ```
   New:
   ```ts
       // Changed with Joe's approval, 19 Dec 2026: the tiltRev 14 Normal deal's witnesses (scripts/tilt-lean-deal.ts).
       const path = new URL("../fixtures/tilt-lean-deal-witness.json.gz", import.meta.url);
       const runs = (JSON.parse(gunzipSync(readFileSync(path)).toString()) as { witnesses: (Run & { deal: string })[] }).witnesses.filter((w) => w.deal === "normal");
   ```

25. line 50

   Old:
   ```ts
           const r = replayTiltRun(run.seed, run.raw, TILT_REV_THREE);
   ```
   New:
   ```ts
           const r = replayTiltRun(run.seed, run.raw, TILT_REV_LEAN);
   ```

26. line 52

   Old:
   ```ts
           return { label: `the tiltRev 13 deal's witness on seed ${run.seed}, server replay`, score: r.flagged ? -1 : r.score, parts: { core: p.core, par: p.par, clean: p.clean, speed: p.speed } };
   ```
   New:
   ```ts
           return { label: `the tiltRev 14 deal's witness on seed ${run.seed}, server replay`, score: r.flagged ? -1 : r.score, parts: { core: p.core, par: p.par, clean: p.clean, speed: p.speed } };
   ```


## `scripts/arcade-tuning-g3-check.ts`

27. line 556

   Old:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(src), "Orbit's demo plays only on orbitRev 17 and 18");
   ```
   New:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC && demo\.puzzle\.orbitRev !== ORBIT_REV_CHASE\) return null/.test(src), "Orbit's demo plays only on orbitRev 17, 18 and 19"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```


## `scripts/bastion-ladder-check.ts`

28. new line(s) before line 67

   Old: (none)
   New:
   ```ts
     BASTION_STD_SPEC_V7, // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7)
   ```

29. line 311

   Old:
   ```ts
     ok(LIVE_BANDS.bastion.rev === 6 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V6.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V6.normal && JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V5.normal.parts), "LIVE_BANDS and the standard follow bastionRev 6's Normal, bastionRev 5's parts");
   ```
   New:
   ```ts
     ok(LIVE_BANDS.bastion.rev === 7 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V7.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V7.normal && JSON.stringify(BASTION_STD_SPEC_V7.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) && JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V5.normal.parts), "LIVE_BANDS and the standard follow bastionRev 7's Normal, bastionRev 6's and 5's parts"); // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger: the live stamp follows rev 7, rev 6's parts)
   ```

30. line 465

   Old:
   ```ts
   ok(/bastionRev=6\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=6 (${PRACTICE_STAMPS["bastion"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
   ok(/bastionRev=7\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=7 (${PRACTICE_STAMPS["bastion"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7)
   ```


## `scripts/d6-normal-stamps-check.ts`

31. line 148

   Old:
   ```ts
     ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 13, "tilt: rooms deal tiltRev 13 (three mazes, speed full by 55 s); LIVE_BANDS lists it");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14; its pin tiltPreLean deals tiltRev 13 as before).
     ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 14, "tilt: tiltRev 13 has three mazes, speed full by 55 s; LIVE_BANDS lists the dealt tiltRev 14");
   ```

32. line 150–151

   Old:
   ```ts
       const p = deal("tilt", n);
       ok(p.tiltRev === 13 && TILT_DEAL_V13.includes(p.seed) && !("level" in p), `tilt: Normal deal ${n} is tiltRev 13 from TILT_DEAL_V13`);
   ```
   New:
   ```ts
       const p = pinned("tiltPreLean", () => deal("tilt", n));
       ok(p.tiltRev === 13 && TILT_DEAL_V13.includes(p.seed) && !("level" in p), `tilt: under tiltPreLean, Normal deal ${n} is tiltRev 13 from TILT_DEAL_V13`);
   ```


## `scripts/d6-strategy-levels-check.ts`

33. new line(s) before line 38

   Old: (none)
   New:
   ```ts
   import { setDealPin } from "../src/lib/duel/dealEra";
   ```

34. line 176–177

   Old:
   ```ts
         const p = dealAt("tilt", l, n);
         check(p.tiltRev === TILT_REV_THREE && p.level === l && TILT_DEAL_LEVELS_V13[l].includes(p.seed), `tilt ${l} ${n}: tiltRev 13, a proved seed, level ${l}`);
   ```
   New:
   ```ts
         // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14; its pin tiltPreLean deals tiltRev 13's levels as before).
         const p = pinned((on) => setDealPin("tiltPreLean", on), () => dealAt("tilt", l, n));
         check(p.tiltRev === TILT_REV_THREE && p.level === l && TILT_DEAL_LEVELS_V13[l].includes(p.seed), `tilt ${l} ${n}: under tiltPreLean, tiltRev 13, a proved seed, level ${l}`);
   ```


## `scripts/deal-identity-lib.ts`

35. line 153

   Old:
   ```ts
   export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
   ```
   New:
   ```ts
   // Changed with Joe's approval, 19 Dec 2026 (the redesign build's orbitPreChase, tiltPreLean and bastionPreBig are newer than main's recording).
   export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "orbitPreChase", "tiltPreLean", "bastionPreBig"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
   ```


## `scripts/intro-demo-check.ts`

36. line 29

   Old:
   ```ts
   import { orbitGame, ORBIT_REV3, ORBIT_REV_OC } from "@/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC
   ```
   New:
   ```ts
   import { orbitGame, ORBIT_REV3, ORBIT_REV_OC, ORBIT_REV_CHASE } from "@/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

37. line 108

   Old:
   ```ts
         if (p.orbitRev === ORBIT_REV_OC && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame;
   ```
   New:
   ```ts
         if ((p.orbitRev === ORBIT_REV_OC || p.orbitRev === ORBIT_REV_CHASE) && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```


## `scripts/orbit-expand-check.ts`

38. line 29

   Old:
   ```ts
   import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```
   New:
   ```ts
   import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

39. line 345

   Old:
   ```ts
   ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_OC && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V13_BAND_CURVE), "LIVE_BANDS lists the live orbitRev (18, Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with orbitRev 13's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
   ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_CHASE && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V13_BAND_CURVE), "LIVE_BANDS lists the live orbitRev (19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with orbitRev 13's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

40. line 355

   Old:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 17 or 18"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC && demo\.puzzle\.orbitRev !== ORBIT_REV_CHASE\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 17, 18 or 19"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```


## `scripts/orbit-fuel-check.ts`

41. line 34

   Old:
   ```ts
   import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```
   New:
   ```ts
   import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

42. line 334

   Old:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V18 carry the live orbitRev (18, Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts)");
   ```
   New:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_CHASE && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries the live orbitRev (19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts) and ORBIT_STD_V18 orbitRev 18"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

43. line 341

   Old:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 17 or 18 (18 the stamp rooms deal, 17's play with Overcharge)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC && demo\.puzzle\.orbitRev !== ORBIT_REV_CHASE\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 17, 18 or 19 (19 the stamp rooms deal, 18's play without the checkpoint button)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```


## `scripts/orbit-lost-check.ts`

44. line 32

   Old:
   ```ts
   import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC
   ```
   New:
   ```ts
   import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

45. line 356

   Old:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS and ORBIT_STD_V18 carry orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)");
   ```
   New:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CHASE && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS carries orbitRev 19, ORBIT_STD_V18 orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

46. line 362

   Old:
   ```ts
     ok(/orbitRev=18\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=18 (${PRACTICE_STAMPS["orbit"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     ok(/orbitRev=19\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=19 (${PRACTICE_STAMPS["orbit"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```


## `scripts/orbit-overhaul-check.ts`

47. line 44

   Old:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```
   New:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on): ORBIT_REV_CHASE; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```

48. line 265–266

   Old:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V18 carry orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)");
     ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_OC}`), "PRACTICE_STAMPS carry orbitRev 18");
   ```
   New:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CHASE && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries orbitRev 19 and ORBIT_STD_V18 orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
     ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_CHASE}`), "PRACTICE_STAMPS carry orbitRev 19"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

49. line 741

   Old:
   ```ts
         if (p.orbitRev === ORBIT_REV_OC && ORBIT_LADDER_BANKS.normal.some((e) => JSON.stringify(e.planets) === JSON.stringify(p.planets))) dealt++; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
         if (p.orbitRev === ORBIT_REV_CHASE && ORBIT_LADDER_BANKS.normal.some((e) => JSON.stringify(e.planets) === JSON.stringify(p.planets))) dealt++; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

50. line 743

   Old:
   ```ts
       ok(dealt === 40, `rooms deal orbitRev 18 on a Normal ladder-bank course (${dealt} / 40)`); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); 27 Nov 2026 (its ladder bank); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
       ok(dealt === 40, `rooms deal orbitRev 19 on a Normal ladder-bank course (${dealt} / 40)`); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); 27 Nov 2026 (its ladder bank); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

51. line 750

   Old:
   ```ts
       ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && !big.orbitXpRev(ORBIT_REV_OC + 1), "orbitRev 16, 17 and 18 keep the expansion's view, features and corner");
   ```
   New:
   ```ts
       ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && big.orbitXpRev(ORBIT_REV_CHASE) && !big.orbitXpRev(ORBIT_REV_CHASE + 1), "orbitRev 16, 17, 18 and 19 keep the expansion's view, features and corner"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```


## `scripts/overcharge-o3-check.ts`

52. new line(s) before line 68

   Old: (none)
   New:
   ```ts
     /** A later stamp rooms deal now (its own check proves it): the pin that deals `rev` again, and that live stamp. */ // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
     after?: { pin: DealPin; rev: number };
   ```

53. new line(s) before line 124

   Old: (none)
   New:
   ```ts
       after: { pin: "bastionPreBig", rev: 7 }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
   ```

54. new line(s) before line 141

   Old: (none)
   New:
   ```ts
       after: { pin: "orbitPreChase", rev: 19 }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
   ```

55. line 202

   Old:
   ```ts
         const now = quiet(() => withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never))) as unknown as Puzzle;
   ```
   New:
   ```ts
         const now = quiet(() => withSeededRandom(9600 + n, () => withDealOptions({ pins: c.after ? [c.after.pin] : [] }, () => generatePuzzle(c.type, opts as never)))) as unknown as Puzzle; // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
   ```

56. line 211–212

   Old:
   ```ts
     ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
     ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
   ```
   New:
   ```ts
     ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.after?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${c.after?.rev ?? c.rev}`); // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
     ok(new RegExp(`${c.field}=${c.after?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
   ```


## `scripts/strategy-demos-check.ts`

57. new line(s) before line 29

   Old: (none)
   New:
   ```ts
   // Changed with Joe's approval, 19 Dec 2026: re-recorded again on tiltRev 14 (the Strategy redesign build); still today's game, no pin.
   ```

58. line 75

   Old:
   ```ts
   ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_THREE/.test(rules), "Tilt: only a tiltRev 13 demo plays"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
   // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build: Tilt's demo re-recorded on the dealt tiltRev 14).
   ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_LEAN/.test(rules), "Tilt: only a tiltRev 14 demo plays");
   ```


## `scripts/three-tilt-check.ts`

59. line 384

   Old:
   ```ts
     // Changed under Joe's pre-approval of counts and ids, 18 Dec 2026 (the Action redesign build adds Orbit's and Iron Wall's views after Clay Shoot).
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build adds Orbit's and Iron Wall's views after Clay Shoot).
   ```

60. line 406–407

   Old:
   ```ts
     if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \? "tilt" : undefined\}/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on today's stamp (tiltRev 13) only");
     else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build: tiltRev 14's leaned table is drawn in 3D too).
     if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \|\| data\?\.tiltRev === TILT_REV_LEAN \? "tilt" : undefined\}/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on tiltRev 13 and 14 only");
     else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13 and 14");
   ```


## `scripts/tilt-expand-check.ts`

61. line 62–63

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

62. line 358

   Old:
   ```ts
     ok(live.rev === TILT_REV_THREE && live.curve === TILT_V11_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 13 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 14 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
   ```


## `scripts/tilt-rev11-check.ts`

63. line 56–57

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

64. line 111

   Old:
   ```ts
     ok(live.field === "tiltRev" && live.rev === TILT_REV_THREE && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 13 on tiltRev 11's core line");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 14 on tiltRev 11's core line");
   ```

65. line 127

   Old:
   ```ts
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_THREE, "the standard module names the dealt tiltRev 13 (tiltRev 11's parts on three mazes)");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_LEAN, "the standard module names the dealt tiltRev 14 (tiltRev 11's parts on three mazes)");
   ```

66. line 132

   Old:
   ```ts
     ok(/tiltRev !== TILT_REV_THREE\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 13 (D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 14 (18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```


## `scripts/tilt-rev12-check.ts`

67. line 59–60

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

68. line 114

   Old:
   ```ts
     ok(live.field === "tiltRev" && live.rev === TILT_REV_THREE && live.curve === TILT_V13_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 13 (since D6) on tiltRev 12's and 11's core line");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V13_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 14 (since 18 Dec 2026; 13 since D6) on tiltRev 12's and 11's core line");
   ```

69. line 123

   Old:
   ```ts
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_THREE, "the standard module names tiltRev 13 (since D6; its perfect runs are the tiltRev 13 deal's witnesses)");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_LEAN, "the standard module names tiltRev 14 (13 since D6; its perfect runs are the tiltRev 14 deal's witnesses)");
   ```

70. line 128

   Old:
   ```ts
     ok(/tiltRev !== TILT_REV_THREE\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 13 (D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 14 (18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```


## `scripts/tilt-standard-check.ts`

71. line 51–52

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

72. line 146

   Old:
   ```ts
     ok(entry.rev === TILT_REV_THREE && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 13 since D6 (tiltRev 12 from 3 Nov 2026, tiltRev 11 before it)");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(entry.rev === TILT_REV_LEAN && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 14 since 18 Dec 2026 (tiltRev 13 since D6, 12 from 3 Nov 2026, 11 before it)");
   ```

73. line 246

   Old:
   ```ts
     ok(live.field === "tiltRev" && live.rev === TILT_REV_THREE && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 13 on tiltRev 11's core line (tiltRev 10, 11, then 12, before)");
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 14 on tiltRev 11's core line (tiltRev 10, 11, then 12, before)");
   ```

74. line 262

   Old:
   ```ts
     ok(/tiltRev !== TILT_REV_THREE\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 13 since D6, 23 Nov 2026)"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
     // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```


## deal-identity-check (no line of the check itself)

- The pins `orbitPreChase`, `tiltPreLean` and `bastionPreBig` are new, so main's recording has no variant for them: their `options …` lines read "104 differ", the same way main's 29 other pins newer than the recording do (main: 81 of 202 lines fail; this branch: 85 of 206). The `scripts/deal-identity-lib.ts` item above appends the three to `POST_RECORDING_PINS`, the way `minesPreLogic` was handled; with the whole patch applied, 82 lines fail, all of them main's or these three `options` lines.
- The era-count line `ok(names.size === 106, ...)` is untouched. It already fails on main (135 there; 138 on this branch, with the three new pins).
- Checked: with the whole patch applied on a copy of this branch, every Orbit, Tilt and Iron Wall line above passes (orbit-overhaul, orbit-expand, orbit-fuel, orbit-lost, three-tilt, tilt-standard, tilt-rev11, tilt-rev12, tilt-expand, intro-demo, arcade-standard, bastion-ladder, and overcharge-o3's Orbit and Iron Wall lines); what still fails there fails the same on main (overcharge-o3's Moon Climb, strategy-demos 7, d6-normal-stamps 13, d6-strategy-levels 16, arcade-tuning-g3 13).
