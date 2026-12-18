# Signature mechanics · gallery 1 (mockups only)

Six arcade games, each with one defining mechanic layered on today's live look (main), its extras trimmed to the ones
that give the player something to do, and a note on race, ghost, live and Versus play. **Mockups only: nothing under
`src/` changes, no stamp is dealt.** Every rule here would go on one new stamp per game; older rounds replay and score
exactly as now.

| Game | Signature (+ layer) | Status | Sheets | Clip (8 s) | Design page |
|---|---|---|---|---|---|
| High Rise | Counterbalanced floors + reinforcement | **signed off** | [390](sheets/highrise-390x844.webp) · [375](sheets/highrise-375x667.webp) | [clip](clips/highrise-signature.webp) | [highrise.md](highrise.md) |
| Hover | Momentum gates + visible currents | round 2 | [390](sheets/hover-390x844.webp) · [375](sheets/hover-375x667.webp) | [clip](clips/hover-signature.webp) | [hover.md](hover.md) |
| Roofbound | Surface abilities (stone, crystal, rough rock) | round 2 | [390](sheets/roofbound-390x844.webp) · [375](sheets/roofbound-375x667.webp) | [clip](clips/roofbound-signature.webp) | [roofbound.md](roofbound.md) |
| Spacewalk | Moving convoy routes + deliveries | **signed off** | [390](sheets/spacewalk-390x844.webp) · [375](sheets/spacewalk-375x667.webp) | [clip](clips/spacewalk-signature.webp) | [spacewalk.md](spacewalk.md) |
| Breaker | Hit-point angle + dead-centre pierce | **signed off** | [390](sheets/breaker-390x844.webp) · [375](sheets/breaker-375x667.webp) | [clip](clips/breaker-signature.webp) | [breaker.md](breaker.md) |
| Moon Climb | Wall launches + lantern kicks | **signed off** | [390](sheets/moonclimb-390x844.webp) · [375](sheets/moonclimb-375x667.webp) | [clip](clips/moonclimb-signature.webp) | [moonclimb.md](moonclimb.md) |

Each game has two sheets, one per phone Joe compares on: **390 × 844** and **375 × 667** (every frame at the phone's
real size; all overlay text is at least 10 px on the 375 phone, Spacewalk's small labels included). Each sheet is
**TODAY** (main's live renderer on a real bot or deal-witness run) over **NEW** (the mockup), four columns: mid-play,
the signature moment, win, loss. The NEW mid-play frame also shows a **rival mini-view** (Multiplayer point 2).
Hover and Roofbound have a third row from round 2: **ASKS** (one frame per ask, plus a current) and **PASSAGE** (a
crystal vault through an optional passage, in three beats). Single frames (390) are in `frames/<game>/`.

## Joe's review of #755 (18 Dec)

- **Signed off as drawn:** High Rise, Breaker, Moon Climb, Spacewalk.
- **Round 2, done here:** Hover (bold glowing lips with the chevron; currents as lit columns with arrows; one frame
  per ask) and Roofbound (rough rock as dark ridged basalt with a ROUGH chip; an optional passage drawn with a crystal
  vault through it; the loss is now the crash itself, not the same end scene as the win).
- **Answers:** Breaker's gold bricks are the armour. Roofbound's stone stays the plain wall, and passages are
  approved now they are drawn. Hover has one optional shield on every level, at today's second pickup. Spacewalk keeps
  numbered tinted plates. The Versus names are placeholders. Hover, Breaker and Spacewalk are to be built on the Retro
  redesign (#711) once it lands.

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
2. **Drawn on main's live look.** Hover, Breaker and Spacewalk will be built on the Retro redesign (#711) once it lands (Joe); the rules port onto it unchanged.
3. **High Rise:** gold blocks become steel-braced reinforcement floors (steel, not gold: gold stays "you / act" per DESIGN.md; the balance ring and outline are gold because they are where you act). Wide and narrow blocks weigh 1.3 and 0.75. Wind is forecast on the hanging block and in a NEXT WIND pill.
4. **Hover:** asks are drawn as bold tilted lips (8 px, dark outline, glow) plus one big chevron and a colour wash in the gap on E–H; solid tilted channels on X. Currents every third gap, as lit columns with moving arrows. Flight arcs are dotted lines on today's chain positions. The one optional shield is today's second shield pickup, on every level. SPEED/RUN replace the GOLD and CHAINS chips in place (11 px Press Start, so at least 10 px at 375).
5. **Roofbound:** stone is the plain wall (no ability); crystal = vault, rough rock = slow (dark ridged basalt; its colour is the cold blue-white ridge light, #DCE6FF). Surface tags are solid chips. A passage is drawn as a narrower gold-framed opening with posts and a PASSAGE chip; in the mockup the vault's landing opening is the passage and the plain opening is one wall round. The loss frame is a real crash of the weak bot (gate 23, 0:36), not the clock's end.
6. **Spacewalk:** deliveries use five bay plates (number + tint; no gold, no lime). The bottom bar's NO-STOP becomes DELIVERED and TRANSFERS; FAST AT and PAR stay (crossings under par).
7. **Breaker:** "gold armour" read as *the gold bricks are the armoured ones*: six per wall on N, a steel plate with a gold window; today's GOLD chip counts them. The predictable multiball is the wall's first double-ball brick, with its second ball's angle drawn.
8. **Moon Climb:** every other mid-ledge is marked (pennant); FLOW pill becomes LEDGES, second row LAUNCHES. A kick sends the lantern up (streaks) and the Captain on.
9. **Multiplayer:** each rival mini-view is a small steel-toned card (gold stays you); Spacewalk shows the rival as a ghost astronaut in the lanes as well. Versus hooks are named only.
10. **Win/loss frames** keep today's finish animation (except Roofbound's loss, now the crash itself); the NEW frames add the tally and, on a loss, the player's own mistake in words.
11. **375 × 667 sheets:** every overlay is drawn in the design phone's coordinates and mapped the way each live renderer maps its world (width-fit for the Retro games, the stage itself for the rest), so the same frames are compared on both phones.

## For Joe to choose

1. Sign off Hover and Roofbound round 2 (the ASKS and PASSAGE rows).
2. Hover: keep the colour wash in the gap, or lips and chevron only?
3. Roofbound: is the ridged basalt's cold white ridge light right, or should it carry a warmer tone?
4. Final Versus hook names (placeholders now: Crosswind, Flip, Crack, Reroute, Plate, Snuff).

## Not done / not verified

- Counts shown in the NEW frames are illustrative, not replayed scores.
- No checks were run: the change is docs only (images, Markdown and the mockup scripts under `docs/`).
- Nothing was tested on a phone.
