# Check-line changes waiting for Joe (Sports build, Dec 2026)

Each line below is in its own commit starting `PENDING JOE:`. Nothing is loosened: each one widens an exact list to
name a new 3D view, and the new view has its own check.

## Apex (racing)

**scripts/three-tilt-check.ts, part 4 ("the switch and loading"), the registered-views line.** Apex's 3D view is a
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
