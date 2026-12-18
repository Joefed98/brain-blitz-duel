# Check-line changes waiting for Joe's yes (18 Dec 2026)

Joe's review of #762: only the pre-approved counts and ids are applied on the branch. That is one line:
`scripts/three-tilt-check.ts` registered views `"tilt bomb gravity clayshoot"` → `"tilt bomb gravity clayshoot orbit bastion"` ("four" → "six").

Everything below is **not applied**. Each item gives the file, the line number on main and the exact old and new lines.
Applying all of it is one command: `git apply screenshots/action-build-dec-2026/check-lines-pending.patch`.
Until it is applied, the checks below fail on this branch where they assert the old live stamp. The PR lists them.

## `scripts/arcade-standard-check.ts`

1. line 47

   Old:
   ```ts
     { type: "tilt", field: "tiltRev", rev: 13, batch: "A" },
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build): tiltRev 14, the pad leans the disc.
     { type: "tilt", field: "tiltRev", rev: 14, batch: "A" },
   ```

2. line 105

   Old:
   ```ts
     { type: "orbit", field: "orbitRev", rev: 18, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     { type: "orbit", field: "orbitRev", rev: 19, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

## `scripts/arcade-standard/orbit.ts`

3. line 20

   Old:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_LOST, ORBIT_REV_OC } from "../../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC for ORBIT_REV_BIG
   import { orbitRev3Game, orbitStartForPuzzle, ORBIT_STD_V18, type OrbitRev3State } from "../../src/lib/arcade/orbitRev3"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): initLostFrom; 27 Nov 2026: ORBIT_STD_V17 for ORBIT_STD; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitStartForPuzzle and ORBIT_STD_V18
   const startOf = (e: OrbitFuelBankEntry) => orbitStartForPuzzle({ orbitRev: ORBIT_REV_OC, planets: e.planets, holes: e.holes, extras: e.extras, seed: e.seed })!(); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17)
   ```
   New:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE } from "../../src/lib/arcade/orbit"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC for ORBIT_REV_BIG // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   import { orbitRev3Game, orbitStartForPuzzle, ORBIT_STD_V19, type OrbitRev3State } from "../../src/lib/arcade/orbitRev3"; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): initLostFrom; 27 Nov 2026: ORBIT_STD_V17 for ORBIT_STD; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitStartForPuzzle and ORBIT_STD_V18 // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   const startOf = (e: OrbitFuelBankEntry) => orbitStartForPuzzle({ orbitRev: ORBIT_REV_CHASE, planets: e.planets, holes: e.holes, extras: e.extras, seed: e.seed })!(); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

4. line 40

   Old:
   ```ts
     const r = replayOrbitRun(e.seed, raw, ORBIT_REV_OC, e.planets, e.holes, e.extras); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
     rev: ORBIT_REV_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
     before: ORBIT_REV_LOST, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
     parts: ORBIT_STD_V18.parts,
     spec: ORBIT_STD_V18,
   ```
   New:
   ```ts
     const r = replayOrbitRun(e.seed, raw, ORBIT_REV_CHASE, e.planets, e.holes, e.extras); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
     rev: ORBIT_REV_CHASE, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
     before: ORBIT_REV_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
     parts: ORBIT_STD_V19.parts, // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
     spec: ORBIT_STD_V19, // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

## `scripts/arcade-standard/tilt.ts`

5. line 9

   Old:
   ```ts
   (none: a line is added)
   ```
   New:
   ```ts
    * tiltRev 14 since 18 Dec 2026 (the Strategy redesign build: the pad leans the disc): the same four parts; the perfect runs
    * are its deal's witnesses (scripts/tilt-lean-deal.ts). Pending Joe's yes, 18 Dec 2026: the entry moved to tiltRev 14.
   ```

6. line 18

   Old:
   ```ts
     TILT_REV_THREE,
   ```
   New:
   ```ts
     TILT_REV_LEAN,
   ```

7. line 30

   Old:
   ```ts
     // Changed with Joe's approval, 23 Nov 2026 (D6): tiltRev 13.
     rev: TILT_REV_THREE,
   ```
   New:
   ```ts
     // Changed with Joe's approval, 23 Nov 2026 (D6): tiltRev 13. Pending Joe's yes, 18 Dec 2026: tiltRev 14 (the lean).
     rev: TILT_REV_LEAN,
   ```

8. line 39

   Old:
   ```ts
     /** The tiltRev 13 deal's stored witnesses (the oracle held to human limits), replayed by the server; their parts from the sim's own scoring. */
       const path = new URL("../fixtures/tilt-deal-v13-witness.json.gz", import.meta.url);
       const runs = (JSON.parse(gunzipSync(readFileSync(path)).toString()) as { witnesses: Run[] }).witnesses;
           const r = replayTiltRun(run.seed, run.raw, TILT_REV_THREE);
           return { label: `the tiltRev 13 deal's witness on seed ${run.seed}, server replay`, score: r.flagged ? -1 : r.score, parts: { core: p.core, par: p.par, clean: p.clean, speed: p.speed } };
   ```
   New:
   ```ts
     /** The tiltRev 14 Normal deal's stored witnesses (the oracle held to human limits), replayed by the server; their parts from the sim's own scoring. */
       // Pending Joe's yes, 18 Dec 2026: the tiltRev 14 Normal deal's witnesses (scripts/tilt-lean-deal.ts).
       const path = new URL("../fixtures/tilt-lean-deal-witness.json.gz", import.meta.url);
       const runs = (JSON.parse(gunzipSync(readFileSync(path)).toString()) as { witnesses: (Run & { deal: string })[] }).witnesses.filter((w) => w.deal === "normal");
           const r = replayTiltRun(run.seed, run.raw, TILT_REV_LEAN);
           return { label: `the tiltRev 14 deal's witness on seed ${run.seed}, server replay`, score: r.flagged ? -1 : r.score, parts: { core: p.core, par: p.par, clean: p.clean, speed: p.speed } };
   ```

## `scripts/arcade-tuning-g3-check.ts`

9. line 553

   Old:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(src), "Orbit's demo plays only on orbitRev 17 and 18");
   ```
   New:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC && demo\.puzzle\.orbitRev !== ORBIT_REV_CHASE\) return null/.test(src), "Orbit's demo plays only on orbitRev 17, 18 and 19"); // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19)
   ```

## `scripts/d6-normal-stamps-check.ts`

10. line 145

   Old:
   ```ts
     ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 13, "tilt: rooms deal tiltRev 13 (three mazes, speed full by 55 s); LIVE_BANDS lists it");
       const p = deal("tilt", n);
       ok(p.tiltRev === 13 && TILT_DEAL_V13.includes(p.seed) && !("level" in p), `tilt: Normal deal ${n} is tiltRev 13 from TILT_DEAL_V13`);
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14; its pin tiltPreLean deals tiltRev 13 as before).
     ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 14, "tilt: tiltRev 13 has three mazes, speed full by 55 s; LIVE_BANDS lists the dealt tiltRev 14");
       const p = pinned("tiltPreLean", () => deal("tilt", n));
       ok(p.tiltRev === 13 && TILT_DEAL_V13.includes(p.seed) && !("level" in p), `tilt: under tiltPreLean, Normal deal ${n} is tiltRev 13 from TILT_DEAL_V13`);
   ```

## `scripts/d6-strategy-levels-check.ts`

11. line 35

   Old:
   ```ts
   (none: a line is added)
   ```
   New:
   ```ts
   import { setDealPin } from "../src/lib/duel/dealEra";
   ```

12. line 173

   Old:
   ```ts
         const p = dealAt("tilt", l, n);
         check(p.tiltRev === TILT_REV_THREE && p.level === l && TILT_DEAL_LEVELS_V13[l].includes(p.seed), `tilt ${l} ${n}: tiltRev 13, a proved seed, level ${l}`);
   ```
   New:
   ```ts
         // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14; its pin tiltPreLean deals tiltRev 13's levels as before).
         const p = pinned((on) => setDealPin("tiltPreLean", on), () => dealAt("tilt", l, n));
         check(p.tiltRev === TILT_REV_THREE && p.level === l && TILT_DEAL_LEVELS_V13[l].includes(p.seed), `tilt ${l} ${n}: under tiltPreLean, tiltRev 13, a proved seed, level ${l}`);
   ```

## `scripts/intro-demo-check.ts`

13. line 26

   Old:
   ```ts
   import { orbitGame, ORBIT_REV3, ORBIT_REV_OC } from "@/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC
   ```
   New:
   ```ts
   import { orbitGame, ORBIT_REV3, ORBIT_REV_OC, ORBIT_REV_CHASE } from "@/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

14. line 105

   Old:
   ```ts
         if (p.orbitRev === ORBIT_REV_OC && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame;
   ```
   New:
   ```ts
         if ((p.orbitRev === ORBIT_REV_OC || p.orbitRev === ORBIT_REV_CHASE) && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame; // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

## `scripts/orbit-expand-check.ts`

15. line 26

   Old:
   ```ts
   import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```
   New:
   ```ts
   import { lapPhases, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_STRICT, ORBIT_REV_XP, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

16. line 342

   Old:
   ```ts
   ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_OC && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V13_BAND_CURVE), "LIVE_BANDS lists the live orbitRev (18, Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with orbitRev 13's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
   ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_CHASE && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V13_BAND_CURVE), "LIVE_BANDS lists the live orbitRev (19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with orbitRev 13's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

17. line 352

   Old:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 17 or 18"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC && demo\.puzzle\.orbitRev !== ORBIT_REV_CHASE\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 17, 18 or 19"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

## `scripts/orbit-fuel-check.ts`

18. line 31

   Old:
   ```ts
   import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```
   New:
   ```ts
   import { FP, orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_STD, ORBIT_REV_XP, ORBIT_TOTAL, orbitXpRev } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

19. line 331

   Old:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V18 carry the live orbitRev (18, Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts)");
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 17 or 18 (18 the stamp rooms deal, 17's play with Overcharge)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_CHASE && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries the live orbitRev (19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts) and ORBIT_STD_V18 orbitRev 18"); // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
     ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_LOST && demo\.puzzle\.orbitRev !== ORBIT_REV_OC && demo\.puzzle\.orbitRev !== ORBIT_REV_CHASE\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 17, 18 or 19 (19 the stamp rooms deal, 18's play without the checkpoint button)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

## `scripts/orbit-lost-check.ts`

20. line 29

   Old:
   ```ts
   import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC
   ```
   New:
   ```ts
   import { orbitCheckpoint, orbitXpRev, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_BIG, ORBIT_REV_GRACE, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_TOTAL } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

21. line 353

   Old:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS and ORBIT_STD_V18 carry orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)");
     ok(/orbitRev=18\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=18 (${PRACTICE_STAMPS["orbit"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ```
   New:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CHASE && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS carries orbitRev 19, ORBIT_STD_V18 orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)"); // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
     ok(/orbitRev=19\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=19 (${PRACTICE_STAMPS["orbit"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

## `scripts/orbit-overhaul-check.ts`

22. line 41

   Old:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```
   New:
   ```ts
   import { orbitCheckpoint, ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_TOTAL, innerLobe } from "../src/lib/arcade/orbit"; // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on): ORBIT_REV_CHASE; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ORBIT_REV_OC; // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17): ORBIT_REV_LOST
   ```

23. line 262

   Old:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_OC && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS and ORBIT_STD_V18 carry orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)");
     ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_OC}`), "PRACTICE_STAMPS carry orbitRev 18");
   ```
   New:
   ```ts
     ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CHASE && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries orbitRev 19 and ORBIT_STD_V18 orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)"); // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
     ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_CHASE}`), "PRACTICE_STAMPS carry orbitRev 19"); // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

24. line 738

   Old:
   ```ts
         if (p.orbitRev === ORBIT_REV_OC && ORBIT_LADDER_BANKS.normal.some((e) => JSON.stringify(e.planets) === JSON.stringify(p.planets))) dealt++; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
       ok(dealt === 40, `rooms deal orbitRev 18 on a Normal ladder-bank course (${dealt} / 40)`); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); 27 Nov 2026 (its ladder bank); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
       ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && !big.orbitXpRev(ORBIT_REV_OC + 1), "orbitRev 16, 17 and 18 keep the expansion's view, features and corner");
   ```
   New:
   ```ts
         if (p.orbitRev === ORBIT_REV_CHASE && ORBIT_LADDER_BANKS.normal.some((e) => JSON.stringify(e.planets) === JSON.stringify(p.planets))) dealt++; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
       ok(dealt === 40, `rooms deal orbitRev 19 on a Normal ladder-bank course (${dealt} / 40)`); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17); 27 Nov 2026 (its ladder bank); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
       ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && big.orbitXpRev(ORBIT_REV_CHASE) && !big.orbitXpRev(ORBIT_REV_CHASE + 1), "orbitRev 16, 17, 18 and 19 keep the expansion's view, features and corner"); // Pending Joe's yes, 18 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
   ```

## `scripts/strategy-demos-check.ts`

25. line 26

   Old:
   ```ts
   (none: a line is added)
   ```
   New:
   ```ts
   // Pending Joe's yes, 18 Dec 2026: re-recorded again on tiltRev 14 (the Strategy redesign build); still today's game, no pin.
   ```

26. line 72

   Old:
   ```ts
   ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_THREE/.test(rules), "Tilt: only a tiltRev 13 demo plays"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
   // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build: Tilt's demo re-recorded on the dealt tiltRev 14).
   ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_LEAN/.test(rules), "Tilt: only a tiltRev 14 demo plays");
   ```

## `scripts/three-tilt-check.ts`

27. line 381

   Old:
   ```ts
     // Changed under Joe's pre-approval of counts and ids, 18 Dec 2026 (the Action redesign build adds Orbit's and Iron Wall's views after Clay Shoot).
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Action redesign build adds Orbit's and Iron Wall's views after Clay Shoot).
   ```

28. line 403

   Old:
   ```ts
     if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \? "tilt" : undefined\}/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on today's stamp (tiltRev 13) only");
     else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13");
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build: tiltRev 14's leaned table is drawn in 3D too).
     if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \|\| data\?\.tiltRev === TILT_REV_LEAN \? "tilt" : undefined\}/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on tiltRev 13 and 14 only");
     else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13 and 14");
   ```

## `scripts/tilt-expand-check.ts`

29. line 59

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

30. line 355

   Old:
   ```ts
     ok(live.rev === TILT_REV_THREE && live.curve === TILT_V11_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 13 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 14 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
   ```

## `scripts/tilt-rev11-check.ts`

31. line 53

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

32. line 108

   Old:
   ```ts
     ok(live.field === "tiltRev" && live.rev === TILT_REV_THREE && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 13 on tiltRev 11's core line");
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 14 on tiltRev 11's core line");
   ```

33. line 124

   Old:
   ```ts
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_THREE, "the standard module names the dealt tiltRev 13 (tiltRev 11's parts on three mazes)");
     ok(/tiltRev !== TILT_REV_THREE\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 13 (D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_LEAN, "the standard module names the dealt tiltRev 14 (tiltRev 11's parts on three mazes)");
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 14 (18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```

## `scripts/tilt-rev12-check.ts`

34. line 56

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

35. line 111

   Old:
   ```ts
     ok(live.field === "tiltRev" && live.rev === TILT_REV_THREE && live.curve === TILT_V13_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 13 (since D6) on tiltRev 12's and 11's core line");
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V13_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 14 (since 18 Dec 2026; 13 since D6) on tiltRev 12's and 11's core line");
   ```

36. line 120

   Old:
   ```ts
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_THREE, "the standard module names tiltRev 13 (since D6; its perfect runs are the tiltRev 13 deal's witnesses)");
     ok(/tiltRev !== TILT_REV_THREE\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 13 (D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(entry.type === "tilt" && entry.field === "tiltRev" && entry.rev === TILT_REV_LEAN, "the standard module names tiltRev 14 (13 since D6; its perfect runs are the tiltRev 14 deal's witnesses)");
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 14 (18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```

## `scripts/tilt-standard-check.ts`

37. line 48

   Old:
   ```ts
     type TiltState,
   } from "../src/lib/arcade/tilt";
   ```
   New:
   ```ts
     type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
   ```

38. line 143

   Old:
   ```ts
     ok(entry.rev === TILT_REV_THREE && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 13 since D6 (tiltRev 12 from 3 Nov 2026, tiltRev 11 before it)");
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(entry.rev === TILT_REV_LEAN && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 14 since 18 Dec 2026 (tiltRev 13 since D6, 12 from 3 Nov 2026, 11 before it)");
   ```

39. line 243

   Old:
   ```ts
     ok(live.field === "tiltRev" && live.rev === TILT_REV_THREE && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 13 on tiltRev 11's core line (tiltRev 10, 11, then 12, before)");
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 14 on tiltRev 11's core line (tiltRev 10, 11, then 12, before)");
   ```

40. line 259

   Old:
   ```ts
     ok(/tiltRev !== TILT_REV_THREE\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 13 since D6, 23 Nov 2026)"); // Changed with Joe's approval, 23 Nov 2026
   ```
   New:
   ```ts
     // Pending Joe's yes, 18 Dec 2026 (the Strategy redesign build deals tiltRev 14).
     ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
   ```

## `scripts/deal-identity-lib.ts`

41. line 150

   Old:
   ```ts
   export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
   ```
   New:
   ```ts
   // Pending Joe's yes, 18 Dec 2026 (the redesign build's orbitPreChase and tiltPreLean are newer than main's recording).
   export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "orbitPreChase", "tiltPreLean"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
   ```

## deal-identity-check (no line of the check itself)

- The pins `orbitPreChase` and `tiltPreLean` are new, so main's recording has no variant for them. Their `options ...` lines read "104 differ", the same way main's 29 other unrecorded pins do. The last item above (`scripts/deal-identity-lib.ts`) appends both to `POST_RECORDING_PINS`, the way `minesPreLogic` was handled.
- The era-count line `ok(names.size === 106, ...)` is untouched. It already fails on main (135 there; 137 on this branch, with the two new pins).
