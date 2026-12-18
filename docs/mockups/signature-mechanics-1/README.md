# Signature mechanics · gallery 1 (mockups only)

Six arcade games, each with one defining mechanic layered on today's live look (main), its extras trimmed to the ones
that give the player something to do, and a note on race, ghost, live and Versus play. **Mockups only: nothing under
`src/` changes, no stamp is dealt.** Every rule here would go on one new stamp per game; older rounds replay and score
exactly as now.

| Game | Signature (+ layer) | Sheet | Clip (8 s) | Design page |
|---|---|---|---|---|
| High Rise | Counterbalanced floors + reinforcement | [sheet](sheets/highrise-390x844.webp) | [clip](clips/highrise-signature.webp) | [highrise.md](highrise.md) |
| Hover | Momentum gates + visible currents | [sheet](sheets/hover-390x844.webp) | [clip](clips/hover-signature.webp) | [hover.md](hover.md) |
| Roofbound | Surface abilities (stone, crystal, rough rock) | [sheet](sheets/roofbound-390x844.webp) | [clip](clips/roofbound-signature.webp) | [roofbound.md](roofbound.md) |
| Spacewalk | Moving convoy routes + deliveries | [sheet](sheets/spacewalk-390x844.webp) | [clip](clips/spacewalk-signature.webp) | [spacewalk.md](spacewalk.md) |
| Breaker | Hit-point angle + dead-centre pierce | [sheet](sheets/breaker-390x844.webp) | [clip](clips/breaker-signature.webp) | [breaker.md](breaker.md) |
| Moon Climb | Wall launches + lantern kicks | [sheet](sheets/moonclimb-390x844.webp) | [clip](clips/moonclimb-signature.webp) | [moonclimb.md](moonclimb.md) |

Each sheet is 390 × 844 per frame: **TODAY** (main's live renderer on a real bot or deal-witness run) over **NEW**
(the mockup), four columns: mid-play, the signature moment, win, loss. The NEW mid-play frame also shows a **rival
mini-view** (Multiplayer point 2). Single frames are in `frames/<game>/`.

## The 200 splits (Joe's, 18 Dec; every part is a count the server makes from the sim)

| Game | Parts |
|---|---|
| High Rise | floors 85 · floors within balance 55 · reinforcement landings 35 · width left 25 |
| Hover | gates 90 · right vertical speed at the gate 60 · tight gates 30 · unbroken momentum runs 20 |
| Roofbound | gates cleared clean 100 · surface-boosted crossings 50 · longest clean run 30 · optional passages 20 |
| Spacewalk | dockings 80 · matching deliveries 55 · transfers 40 · crossings under par 25 |
| Breaker | bricks 90 · gold armour 45 · pierce shots hitting 2+ bricks 45 · balls kept 20 |
| Moon Climb | height 100 · marked ledges 40 · lantern-to-ledge launches 35 · clean hazard sections 25 |

Overcharge is left exactly as it is in every game (decided later in the scoring pass).

## How the mockups were made

The TODAY row is the live renderer from `src/lib/arcade/*.renderer.ts` drawn in Node (`@napi-rs/canvas`, the shim in
`source/today.ts`) on bot runs from `scripts/arcade-skill-bands` at the stamp the room deals today (Moon Climb uses the
deal's own witness route, since the bot does not climb on `ricoRev 8`). The NEW row draws the same run with the same
brushes and adds the mechanic; where an extra is cut, it is stripped from the state before today's renderer draws it.
Counts shown in the NEW frames are illustrative, not replayed scores.

Rebuild (from the repo root):

```bash
SIG_SCRATCH=/tmp/sig-clips bun docs/mockups/signature-mechanics-1/source/build.ts
```

```bash
python3 docs/mockups/signature-mechanics-1/source/assemble.py /tmp/sig-clips/highrise docs/mockups/signature-mechanics-1/clips/highrise-signature.webp
```

(`build.ts` takes game names to rebuild some: `highrise hover roofbound spacewalk breaker moonclimb`.)

## Decisions taken (Joe travelling; each is easy to reverse)

1. **One best version per game**; alternatives only where close (High Rise: no balance outline on N+; Hover: lips without the gap chevron; Roofbound: stone as an active grip surface).
2. **Drawn on main's live look**, not on the signed Retro redesign (PR #711, not yet built) for Hover, Breaker and Spacewalk; the rules port onto it unchanged.
3. **High Rise:** gold blocks become steel-braced reinforcement floors (steel, not gold: gold stays "you / act" per DESIGN.md; the balance ring and outline are gold because they are where you act). Wide and narrow blocks weigh 1.3 and 0.75. Wind is forecast on the hanging block and in a NEXT WIND pill.
4. **Hover:** asks are drawn as tilted lips plus a chevron on E–H; solid tilted channels on X. Currents every third gap. Flight arcs are dotted lines on today's chain positions. The one optional shield is today's second shield pickup position. SPEED/RUN replace the GOLD and CHAINS chips in place.
5. **Roofbound:** stone is the plain wall (no ability); crystal = vault, rough rock = slow. The earlier charged wall is dropped (Joe's list), and its violet is no longer used. Optional passages are specified but **not drawn** in this sheet.
6. **Spacewalk:** deliveries use five bay plates (number + tint; no gold, no lime). The bottom bar's NO-STOP becomes DELIVERED and TRANSFERS; FAST AT and PAR stay (crossings under par).
7. **Breaker:** "gold armour" read as *the gold bricks are the armoured ones*: six per wall on N, a steel plate with a gold window; today's GOLD chip counts them. The predictable multiball is the wall's first double-ball brick, with its second ball's angle drawn.
8. **Moon Climb:** every other mid-ledge is marked (pennant); FLOW pill becomes LEDGES, second row LAUNCHES. A kick sends the lantern up (streaks) and the Captain on.
9. **Multiplayer:** each rival mini-view is a small steel-toned card (gold stays you); Spacewalk shows the rival as a ghost astronaut in the lanes as well. Versus hooks are named only.
10. **Win/loss frames** keep today's finish animation; the NEW frames add the tally and, on a loss, the player's own mistake in words.

## For Joe to choose

1. Sign off (or change) each game's trimmed set and layer, and the one best version.
2. Breaker: is "gold armour" the gold bricks armoured (as drawn), or armour plus separate gold?
3. Roofbound: is stone the plain wall (as drawn), or a third active surface? Approve optional passages, which are new.
4. Hover: the optional shield's place (today's second pickup) and whether it is on E at all.
5. Spacewalk: plate tints/numbers vs. matching the ship's own colour.
6. Versus hook names (Crosswind, Flip, Crack, Reroute, Plate, Snuff) — names only, to keep or replace.
7. Whether the next step builds these on main's look or after #711's Retro build.

## Not done / not verified

- Sheets are at 390 × 844 only; the 375 × 667 comparison (Joe's rule for redesigns) is not made yet.
- No checks were run: the change is docs only (images, Markdown and the mockup scripts under `docs/`).
- Nothing was tested on a phone.
