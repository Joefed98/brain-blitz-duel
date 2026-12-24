# Small fixes waiting for Codex (from Joe's 19 Dec review)
- DONE: Home Run / Top Bins 3D 'Maximum update depth' loop fixed in #783 (ArcadeCanvasStage setLiveScoreHost).
Joe's rule (19 Dec 01:40): anything very close that only needs a small fix is passed; the fix waits for Codex.

- Apex (#763): road is dark purple-maroon; make it the mockup's grey asphalt with the white edge line.
- Home Run (#767): practice reveal is a flat spray chart on blue; mockup flies over the 3D park (polish pass).
- Ringer (#765): speed lanes shorter than the mockup.
- Orbit (#762): no CORONA ring round the sun on the win.
- Rally (#761): win's gold table glow softer than the mockup.
- Blueprint (#776), Untangle (#777): add the mockup's in-world result pill and the gold/red finish edge.
- Round Trip (#770): add the mockup's in-world result pill ("Loop closed +190" / "Time up +87") on win and loss. (Joe confirmed its three rule choices: only the exact best loop scores 200; no crossing hint on Expert; 4+ towns each bank.)
- True Colours (#772): add the win/loss result banner over the board; background warmer orange like the mockup (frame's Speed gradient reads grey-purple). (Joe confirmed its rule choices.)
- Landing Lights (#775): pink Attention border round the field; moving, denser fog like the mockup. (Traffic density thin on Expert: Joe's tuning.)
- Puck Rush (#774): clear keeper figure with 'Keeper reach' ring and 'Open' tag; slim win pill with score; live loss frame (red rails + Time up pill); rename score part 'Beat the read' -> 'Read beaten'. (Goal mouth width: Joe's tuning.)
- Vertigo (#778): loss drop camera keeps the deck and red rail in shot; 2D boost flame thin like 3D; slim win/loss pills near the bottom (not big centred plaques over the Dart); touch strip ‹ › arrows.
- Swerve (#765 rev 3): rock mix like the mockup (more dark and grey faceted iron rocks, fewer all-teal); near-miss/Lance tags visible in play; reveal ship scene (after #760).
- Gold Rush (#771 r2): sunset sky strip at the top in every state like the mockup; reveal's lit cave route (after #760).
- Cue Ball (#764): power bar gradient to red like the mockup (balls and cue fixed in poolRev 7).
- Touchdown (#781): win light beam + cyan/gold frame edge; loss red frame edge (as the mockup); reveal after #760.
- The Divide (#780): stronger gold/red frame rim on win/loss; bigger claim-front flare; board fills width at 375; Hard 4 sparks like the mockup; Expert 'Edge patrol in the last 15 s' chip; header/reveal after #760. (Tuning, Joe: small 24-32-cell loops fill the chain on every Hard seed.)
- The Reactor (#779): gold-brown world-card surround + gold/red outline on win/loss; slim score pill instead of the big REACTOR HELD/MELTDOWN plaque; header/reveal after #760. (Tuning, Joe: bots score generously, avg ~190 on Normal.)
- Reveal strip (#760 + #767 HeroLane): the Joulz figure has no room on the 44 px strip at good scores, so he's never drawn there; give him his own lane or a taller strip.
- Outpost (#782): spires/boulders as lit 3D objects (bigger cluster by the portal); patchier lightning in play; ~150 px extra rock below the map at 390x844; win towers keep their own colours; road end and join notch; header/reveal after #760.
- Practice challenges: write puzzle play kits for Ball Tracker, Three Cups, Free Kick and Rings, record their challenge runs, and put them back in the practice-challenge pool (taken out 21 Dec for the deploy).
- Round music: Swerve, Touchdown, Downhill, Slipstream, Gold Rush borrow existing beds (stopgap); need their own tracks. arcade-fill look seams (tilt, curling, beat, black strips on fill games). arcade-play-desktop frame times over limit for flip, slipstream, downhill (main fails too).
- Fill-look black strip / border line at the bottom (mostly home-screen-app size): Ringer, Swish, Flightpath, Top Bins, Circuit Duel, Night Shift, Outpost, Reactor, Rummy Rush, Storm, Swerve.
- Hanoi (live on main 73e2e2bc, seen 22 Dec in the Today capture of PR 793 tower.png at 390 wide): the progress line "Moves 0 · Par 34 · 0/9 on gold" is drawn too large and is cut off at both screen edges. Breaks the no-cut-text rule. The redesign replaces this screen; fix sooner only if the redesign slips.
