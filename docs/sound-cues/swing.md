# Sound cues: Grappler, the race through the forest (swingRev 24, 2 Jan 2027)

The race's sounds are in src/lib/fx/gameSounds.ts `grapplerRaceSounds`, an observer: nothing there writes to the sim. Its moments are listed in
[arcade.md](arcade.md) under Grappler. The vine, the splash, the landing, the pterodactyl, the jungle behind it all and both finishes are Joe's
own recordings, as before. The eight new moments play shared sounds until they have recordings: each has its own manifest entry, so a
recording drops in by changing that entry's url alone.

## What the new recordings should be

- `swing.pull` (0.3 s): rope running hard through two hands. The game raises it a little with the speed.
- `swing.overTop` (0.3 s): a soft rising note as he passes over the top. Three in a row, each higher, count the turns.
- `swing.goldOpen` (0.4 s): a clear bell. It means "let go now", so nothing else in the game should sound like it. Each turn's is higher.
- `swing.fling` (0.6 s): a big rush of air and a rope letting go.
- `swing.kick` (0.3 s): two boots off a hollow trunk, and the push.
- `swing.leap` (0.3 s): a light push off a branch.
- `swing.plant` (0.2 s): boots landing flat on bark.
- `swing.knock` (0.25 s): a shoulder on wood, dull.
