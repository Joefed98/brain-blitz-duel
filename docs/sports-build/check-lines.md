# Check-line changes for Joe (Sports build, Dec 2026)

Each line below is listed old and new. Nothing is loosened: each one widens an exact list to name a new 3D view (the new
view has its own check), or follows a display change Joe approved, with a stronger assertion in place of the old one.

## Apex (racing)

**scripts/three-tilt-check.ts, part 4 ("the switch and loading"), the registered-views line.** Status: **approved by
Joe, 18 Dec 2026 (review of #763); will clash with B2's Downhill/Slipstream line, the captain combines them.** (Commit
0ad19c9d, left as it is.) Apex's 3D view is a
fifth entry in `THREE_VIEWS` (src/lib/three/gate.ts), so the exact list the check pins grows by one name. It is still
an exact match (order included); Apex's own switch, loading and stamp gate are proved by the new three-racing-check.

OLD:

```ts
  if (views.join(" ") === "tilt bomb gravity clayshoot") pass("switch: four registered views, in order");
```

NEW:

```ts
  if (views.join(" ") === "tilt bomb gravity clayshoot racing") pass("switch: five registered views, in order");
```

The header comment's list (part 4) gains Apex in the same commit:

OLD: ` *  4. The switch and loading: THREE_ENGINE_GAMES is empty (off by default), Tilt, Bomb Defusal, Topsy-Turvy and Pull! have views, the light modules`

NEW: ` *  4. The switch and loading: THREE_ENGINE_GAMES is empty (off by default), Tilt, Bomb Defusal, Topsy-Turvy, Pull! and Apex have views, the light modules`

**scripts/three-racing-check.ts (new on this branch), parts 1, 1b and 1c: the closed circuit.** Status: **a display-only
change approved by Joe, 18 Dec 2026 (review of #763: "close the 3D circuit so it never crosses itself or shows the low
ground; the sim's track is unchanged").** The 3D centre line is no longer the sim's curvature laid out flat (which did
not close and crossed itself) but a closed layout (src/lib/three/games/racing3dCircuits.data.ts, written by
scripts/racing-3d-circuits.ts). Every lane, bounds, observe-only and scheme assertion is unchanged and still passes.

Part 1's header, OLD:

```ts
 *     centre line integrated from the sim's curvature, on every circuit at every level, over both laps.
```

NEW:

```ts
 *     closed centre line (the sim's corners, the straights bent to close the lap: racing3dCircuits.data.ts), on every
 *     circuit at every level, over both laps.
```

Part 1b (the ground), its search for other parts. On a closed lap node i and node i + 1,290 stand at the same place, so
"another part" is counted round the lap, over one lap's nodes. OLD:

```ts
          for (let k = 0; k < n; k++) {
            const j = k - NODES_BEFORE;
            if (Math.abs(j - i) <= 6) continue;
```

NEW:

```ts
          for (let j = 0; j < RACING_LAP_SEGS; j++) {
            if (nodeGap(path, i, j) <= 6) continue;
```

Part 1b's count of edges at their cap (the ground now reaches 150 m outside the lap and 700 m, half way to the next
part, inside it, so the whole infield is ground). OLD:

```ts
          if (r * LAT_M >= OUTFIELD_M - 1e-9) full++;
```

NEW:

```ts
          if (r * LAT_M >= groundCapM(path, side) - 1e-9) full++;
```

Part 1b's PASS line, OLD: `…outfield edges (…, ${…} % reaching the full ${OUTFIELD_M} m; …)`. NEW: `…ground edges (…,
${…} % reaching their cap, ${OUTFIELD_M} m outside the lap and ${INFIELD_M} m inside; …)`. The FAIL conditions (an edge
inside another part's wall, a folded quad) are unchanged.

Part 1c, OLD (removed with the near-car hiding it proved): at every car position on 3 circuits (Normal), no other part
of the circuit is drawn within HIDE_NEAR_M (70 m) of the car:

```ts
          if (drawn && d < HIDE_NEAR_M && bad.length < 5) bad.push(`seed ${seed} car at segment ${node}: segment ${i} (another part) is drawn ${d.toFixed(1)} m from the car`);
```

NEW (stronger, on every circuit at every level, by brute force over every pair of segments): the lap is closed, no two
parts more than RACING_CLOSED_GAP (40) segments apart come within each other's tyre walls (0 crossings, wherever the car
is), and the corners keep the sim's turn:

```ts
          if (d < 2 * wallBackM) {
            crossings++;
            if (bad.length < 5) bad.push(`seed ${seed} ${level}: segments ${i} and ${j} are ${d.toFixed(1)} m apart, inside their walls (${(2 * wallBackM).toFixed(1)} m)`);
          }
  if (worstEnd > 1e-6) bad.push(`a lap ends ${worstEnd.toExponential(1)} (m or rad) from where it starts`);
  if (worstCorner > 4) bad.push(`a corner turns ${worstCorner.toFixed(2)}° off the sim's turn (at most 4°)`);
  if (worstSeg > 1) bad.push(`a corner segment turns ${worstSeg.toFixed(2)} curvature units off the sim's (at most 1)`);
  if (worstSweep > 12) bad.push(`a sweeper turns ${worstSweep.toFixed(2)}° off the sim's turn (at most 12°)`);
```

Part 1d (new, added): the far layer (the rest of the lap drawn beyond the near chunks) never stands under a near chunk,
and at most two far pieces' worth of nodes (the near window's two ends) are drawn by neither.
