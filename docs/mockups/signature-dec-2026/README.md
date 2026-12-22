# Signature mechanics and the extras review (sheet only, no build; 18 Dec 2026)

Drawn for Joe's next gallery after the Action and Strategy redesign build (Orbit orbitRev 19, Iron Wall's first-person
view, Tilt tiltRev 14). Nothing here is built: open `index.html` (works from `file://`), or see the pictures in
`screenshots/action-build-dec-2026/signature/` (`bun scripts/shots/signature-sheet.ts` redraws them). Each mechanic
would ship on its own new stamp, its older stamps replaying exactly as before, every deal proved to 200 at every level.
Every score part below is a count the server's replay makes from the input log.

## The rule for extras

An extra stays only if it gives the player something to do: a choice or a skill the core does not already test.
Overcharge is left as it is in every game.

## Orbit: orbital energy

Every full lap round a planet adds an energy pip (three at most), a ring filling round the planet; a lap costs about
1.2 s. Let go with all three and the launch is a boost: the rocket clears the next planet and is caught by the one after,
both counted as reached. Waiting builds the skip; leaving at once saves the time. Server counts: laps completed round the
current planet (the sim's own angle), boosts that cleared a planet, planets reached.

| Extra (today's part) | Verdict | Why |
| --- | --- | --- |
| SET CHECKPOINT | **Cut** (done: orbitRev 19) | A button press with no decision in it. |
| Stardust (15) | **Cut** | The motes lie on the line the release already aims for; no separate choice, and they clutter the chase view. |
| Perfect orbits, the first-lap bonus (11) | **Cut** | It pays leaving on the first lap, which fights orbital energy; Speed already pays leaving early. |
| Slingshots (12) | **Keep** | Flinging round a moon is a chosen route. |
| Asteroid fields (12) | **Keep** | Threading a field is a chosen line with a risk. |
| Speed (20) | **Change** to 30 | It is now the price of waiting for laps, so it carries the trade-off. |
| Skips (new, 16) | **Add** | 4 for each boost that cleared a planet, of 4. |

New parts: Planets 130 + Speed 30 + Skips 16 + Slingshots 12 + Asteroid fields 12 = 200.

## Iron Wall: armour

Each tank has three places to hit, outlined while the crosshair is on them. Tracks halt it where it is; the turret
disarms it (its shots at the base stop); the hull takes hit points and the last destroys it. Server counts: track hits
that halted a moving tank, turret hits that disarmed a tank before it fired, hull hit points destroyed, base hits.

| Extra (today's part) | Verdict | Why |
| --- | --- | --- |
| Drones (30) | **Cut** | A side target that pulls the aim off the road; armour gives the choice of target instead. |
| Reload jams | **Cut** | A punishment with nothing to do but wait. |
| Weak spots (30) | **Change**: folded into Tracks and Turrets | The glowing spot becomes the two places with an effect. |
| Fast reloads (20) | **Keep** | Timing the green zone is a skill under pressure. |
| Base intact (10) | **Change** to 20 | Halting and disarming are how the base is kept, so it pays more. |
| Tracks (new, 20), Turrets (new, 20) | **Add** | 2 for each halt or disarm, up to 10 each. |

New parts: Armour 120 + Tracks 20 + Turrets 20 + Fast reloads 20 + Base intact 20 = 200.

## Tilt: pressure plates (advanced layouts only: Hard and Expert)

A plate is a shallow dish wired to a gate; while a marble rests in it the gate is open. A gentle lean keeps one marble
seated while the other travels through; too hard and it rolls out and the gate shuts. Normal and Easy keep today's
layouts. Server counts: cups holed (mazes finished), progress in the maze being played, mazes finished within par. The
gate's state is the sim's own (a marble's cell is the plate's cell), so it is never scored on its own.

| Extra (today's part) | Verdict | Why |
| --- | --- | --- |
| Finish bonuses: Clean run (12), Speed (24) | **Change**: folded into Cups | A fall already costs time and par; speed duplicates par. |
| Mazes (140) | **Change** to Cups 170 | Each maze's share now holds the finish credit. |
| Par (24) | **Keep**, 30 | Racing against care is a real choice. |

New parts: Cups 170 + Par 30 = 200.

## The other games named in the add-on

Apex, Crazy Golf, Curl Champ, Cue Ball, Rally and Tempo are not in this build; their keep / cut / change lists belong to
their own builds' sheets.
