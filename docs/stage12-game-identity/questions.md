# Questions for Joe (stage 12)

**Answered (Joe, 3 Dec 2026): every recommendation below is approved**, with these changes: Overcharge goes on the 19
games of rule 5 (Minefield out), batched about five a PR, with no band measuring or tuning (Joe's tuning week); the new
Apex fixture's exact check change is shown to Joe in its PR before he approves it; and the slim plan's art pass covers
only what isn't yet rendered in Blender plus the withdrawn cosmetics, so 17 (avatar finishes) and 18 (re-rendering the
pins) leave stage 12 (the finishes are rendered and live; the pins' navy-enamel re-render stays with stage 6). Question 1's
"first 20" order is superseded: each family PR now covers all of its games at once.

1. **The first 20.** Nucleus, Strikeout, Exact, Ascend, Pull!, Eagle Eye, Gridlock, Box Six, Minefield, Breaker,
   Meteor, Blockzone, High Rise, Orbit, Summit, Free Cell, Apex, Cue Ball, Gemstone, Coral Pop.
   *Recommendation:* approve as listed (every family at least once; reuses the pilots, Overcharge games and v5 tiles).
2. **Motif colours on light pages.** All eleven family colours fall under 3:1 on the light page (not five; measured
   3 Dec 2026). *Recommendation:* a deeper ink per family on light pages only (`--jz-motif-<family>`, ≥ 3.4:1), the bright
   colours everywhere else; game screens stay dark in every theme.
3. **Mixed Signals' motif** in the mock-ups is a retired game. *Recommendation:* drop it; draw Strikeout in its place in
   the first batch.
4. **Perfect-moment names** (`games.md`). *Recommendation:* approve the drafts as a starting set; each family PR shows
   them in place for a final word.
5. **Hit-stop on perfect moments.** *Recommendation:* keep your 29 Nov rule: the hold only on the run's end; perfect
   moments get the callout, particles and sound, never a hold.
6. **The finish in rooms.** *Recommendation:* it plays only inside the hold each stage already has (at most 1.6 s), with
   the answer already sent, so no room, clock or reveal gets longer; a tap skips it.
7. **Overcharge's reach.** 20 more games fit (`games.md`). *Recommendation:* yes for Retro (9), Action (Moon Climb,
   Iron Wall, Orbit), Strategy (Coral Pop, Ball Tracker), Cards (Mahjong, Summit, Thirteen) and Pull! and Bonk; **no for
   Minefield** (a thinking game; doubling rewards rushing); no for Sports, Free Cell, Five Hands, Roofbound, Grappler,
   Tilt and Rainbow Bridge (discrete or time-based cores).
8. **Overcharge at every level, rated play and the Daily.** *Recommendation:* every level, as Breaker; rated play and the
   Daily deal it at Normal (the window is the same for everyone).
9. **The tile pipeline.** The brief says "the game's own art"; you asked for one Blender script. *Recommendation:* both:
   the v5 harness exports each tile's layers from the game's own renderers and components, and one Blender script lights
   them (pieces as cards in depth, the spotlight, contact shadows, vignette, grade), so 83 tiles share one light.
10. **Signature sounds.** 166 slots (`<game>.signature`, `<game>.finish`). *Recommendation:* silent until you record them,
    except where a moment already played a library sound (it keeps it until yours arrives); the list goes in
    `docs/sound-cues/stage12-elevenlabs.md`.
11. **Apex's car and skins-default-check.** A redrawn car changes frames that check pins ("never re-record").
    *Recommendation:* a new pinned fixture for the new car (as the cards' `skins-default-frames-cards.json` did), the old
    one kept, with your approval in that PR.
12. **Roofbound's run.** *Recommendation:* eight rendered frames from the Captain rig at the shipped size, inside the
    runner's box (art-check holds the bounds), still under reduced motion.
13. **Orbit's crash.** *Recommendation:* diagnose first; if it is the lost flight or the off-view rule (both play the
    crash look with nothing hit), fix the look with no stamp ("Out of reach", the rocket drifting off); a new stamp only
    if the sim misjudges a reachable flight.
14. **Retro edges.** *Recommendation:* each game's own world continued past the fixed world, quiet and still, as the
    Action games do; never a flat fill or a black strip.
15. **The optional items** (wider Pinball, Wavefront and Blockzone; Ball Tracker, Top Bins and Home Run redesigns).
    *Recommendation:* after the beta, each as its own stage.
16. **The art pass's scope.** *Recommendation:* include S5's PR E remainder (emotes, celebrations, tile styles, the
    accessory, the special edition) and re-shoot the shop and look pictures, so nothing flat reaches the beta.
17. **Avatar finishes.** *Recommendation:* whole renders, 32 × 7 (a finish is a material, not a tint).
18. **Pins.** Stage 6 set one dark navy enamel with the metal by rarity; S5's live pins have enamel by rarity.
    *Recommendation:* re-render all 54 to stage 6's rule.
19. **Diamond Plate, Frost and Aurora.** *Recommendation:* steel tread plate under a raking light; frosted glass with an
    etched fern of ice; one green-to-teal curtain over a dark ridge. No sparkle, no rainbow.
20. **Where the plan lives.** You asked for no PR to main. *Recommendation:* keep the plan on this branch until you
    approve it; each build PR then opens as a draft from main.
