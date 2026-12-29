# Arcade gap list: built gameplay against the final mockups (24 December 2026)

For the build sessions. Made in the thread "Finalise arcade mockup designs".

**Method.** For each of the 48 arcade games: the rules page (`docs/gameplay/games/<id>.md`, Objective and Controls) on the captain's batch (PR 813, `claude/gameplay-batch-dec22`, 3d55db2c) or on the game's control draft (PRs 848 to 852, 854, 855), read beside the final signed mid-play picture. Where a picture implied something the page did not say, the code was searched. Nothing was run and nothing was played. Only the Normal mid-play screen was compared, not Easy and Expert separately.

**Result.** The rules and controls agree with the signed pictures in 46 of 48 games. Two need a decision (Iron Wall, Crazy Golf) and one rule covers the whole set (lives). Everything else below is look work the build has to do anyway.

## Decisions for Joe

1. **Iron Wall, the map. DECIDED (Joe, 24 Dec 01:05).** Keep the built River Valley map as it is, hills, river and stone bridge included (bastionRev 8), and draw it in the signed muddy, muted war look instead of bright green. No rule or stamp change. The later maps get the same muted colours.
2. **Crazy Golf, the opening sweep. DECIDED (Joe).** The signed sweep over the hole is not in the code. To build: the sweep plays before the clock starts, a tap skips it, and it is view only (no stamp).
3. **Lives in one place. DECIDED (Joe).** Signed pictures put them top left under the header in Breaker, Wavefront, Fission, Meteor, Storm and Swerve, but bottom left in Spacewalk and Rally. To build: top left in every game, except where the lives are an object in the world (High Rise's crane lamps, Outpost's hearts on the core).

## Pictures that are out of date (the code is right)

- **Curl Champ:** the aim picture still shows In, Out, a power bar and Throw. curlRev 7 has none of them. Build the signed cameras and scene with no bottom bar; power shows live during the push.
- **Cue Ball:** the view from behind the white stays switched off for players until Joe's phone test; the signed camera B is the aiming view.

## Camera and screen work the build must do (no rule change)

- **Apex, Slipstream:** the signed lower cameras. No session has rebuilt these (Downhill's is built in PR 849).
- **Free Cell:** its page still lists "restore portrait presentation" as outstanding; the signed picture is portrait.
- **Roofbound, Moon Climb, Grappler, Hover:** race progress strip in the header.
- **Iron Wall:** three tank builds by size show hits needed (code: Scout 1, Medium 2, Heavy 4). No colour strips.
- **Captain Joulz:** the final 3D Captain in Roofbound, Downhill, Slipstream; the final 2D Captain in Night Shift, Moon Climb, Grappler, Rainbow Bridge.
- **Every finish and performance box** is drawn with the final art, on the play screen's own camera.

## Checked and agreeing (not gaps)

- Joulz: Storm (drag anywhere, rivals alive count), Charge & Bank, Circuit Duel (6 by 8, next tile outline, Overdrive), The Divide (thin rail, three lives), The Reactor (Coolant, Rods, Vent, Steam, emergency sequence).
- Cards & Board: Mahjong (Undo, Reset, no Shuffle), Summit (no hints or undo, park slot, run count), Five Hands (nominated column), Rummy Rush, Free Cell (Undo, Reset).
- Action: Orbit, Swerve (Fire and Lance are two buttons in swerveRev 4), High Rise (two-floor preview, wind, three lives), Vertigo (no strip), Night Shift (tap to walk, dotted path).
- Retro: Hover (boost bar), Breaker, Rally, Wavefront, Fission (edge buttons kept), Tempo (Standard and Advanced charts), Meteor, Spacewalk, Pinball (plunger lane, no meter), Blockzone (Hold, next three), Gold Rush (Depth 43 of 80, TNT bottom right, recover bottom left), Touchdown (two rotate buttons, thrust, coloured pad).
- Sports: Flightpath (target shrinks with each arrow in code, shown as near, middle, far), Swish (tap to call, flick), Top Bins (Direct and Short pass, number 10), Ringer, Puck Rush, Home Run (no buttons), Apex (two laps, push to pass), Downhill, Slipstream.
- Strategy: Coral Pop, Rainbow Bridge (Undo, Reset, Release), Outpost (Arc and Lance upgrade names match the code), Tilt (pad, plates), Gemstone.

## Limits of this check

- Vertigo, Swish, Puck Rush, Blockzone and Gemstone were compared on their last full-set round, not a review-fix folder. Gemstone was compared on Codex round 3.
- Tuning numbers were not judged. Those are Joe's phone play.
- Left for later on purpose: Vertigo's ball weight, new intro demos.
