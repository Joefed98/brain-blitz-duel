# Puzzle finals for the build (written 24 Dec 2026, 01:30)

From the thread "Finalise puzzle mockup designs". One block per puzzle: where the signed look, win and loss, and performance box are, and every build note. All 60 are signed by Joe (23 Dec 23:53). Gap decisions are Joe's of 24 Dec 00:54. Companion: /mnt/project-files/puzzle-build/gap-list-dec24.md.

All paths are in the repo Joefed98/brain-blitz-duel. Every branch below is an open DRAFT PR of pictures only; none is merged. The short hash after @ is the commit I read: copy from that commit, so a later push cannot change what is signed.

Gameplay code: `claude/gameplay-batch-dec22` (draft PR 813). I checked it at 3d55db2c. It has since moved to 0503a00e (two arcade merges, Vertigo and Gold Rush); I have not re-read the puzzles there.

"Matches" in a note means I compared the rules page, the level table and the buttons in the component with the Easy and Expert pictures. I ran no checks and no game.

## Rules for every puzzle

1. THE LOOK WINS. Where a finish or box picture shows an older board, background or count, build the newest look and keep the finish idea.
2. Moves, par and progress count: bold white text straight on the background above the board. NO pill or box behind it. Applies to all 60, including Number, Speed and Attention pictures that still show a pill. Reference sheets: `docs/design/mockups-dec-2026/logic/round-9/overview/logic.png` (PR 793), `docs/design/mockups-dec-2026/pattern/round-13/overview.png` (PR 788), `docs/design/mockups-dec-2026/word/round-8/overview/sheet.png` (PR 792).
3. Easy boards keep SQUARE cells and sit on a proper game background; never stretch a small board to fill the screen.
4. Colour only: no symbol, letter or number inside a coloured piece where colour already tells pieces apart. Colours must then be clearly distinct.
5. No instructions or teaching text on a play screen. No text cut with "...": shrink to 10 px at least, or take two lines. One font.
6. Bottom buttons are never full width, and are coloured to suit the game's background (no dark grey or black stock buttons).
7. Word games share one colour meaning: mint = solved or correct, cyan = selected, coral = misplaced. Exceptions: Swapword keeps gold, Lookout keeps its own colours. All nine use the clean shared button: `docs/design/mockups-dec-2026/word/review-fixes/shared-button/` (PR 792).
8. Win and loss finish: plays on the play screen with the same camera, 2.5 to 4 seconds, no cut to another scene. A win is built from the game's own pieces and ends brighter. A loss is quiet and darker and shows what was missed. No confetti, tick or cross, praise words, "+points" or count-up tallies in the scene.
9. Performance box: arrives after the finish and before the existing answer reveal. One solid object from the game's own world (never paper), centred, the SAME object for win and loss. Contents in this order: score counting up, two to four scoring parts, one result line, one button.
10. Every number on a finish or box comes from the server's stored score and must be possible under the rules. An unfinished round scores below 150.
11. Rules do not change in this build. A view or control change must leave the input log and the replay identical, or it needs a stamp and Joe's yes.

## Not built anywhere, and not drawn

- Rivals' live progress during a puzzle. The rules pages ask for it; no puzzle has it. In or out of this build is Joe's call.

## Needs Joe's yes when reached

- Re-recording the intro demos on the new stamps (they show a still until then).
- Rules page lines: colour only (truecolours.md, landing.md, codebreaker.md, gravity.md); Checkout strike-through; any tick lines (Box Six, Island Link).
- True Colours' new object set if it changes what is dealt.
- Common Ground's lock time (0.5 s drawn, 0.8 s in code): not put to Joe yet.

## Still out with a session

Nothing. Every puzzle look, finish and box session has reported and been approved.

## Number (6)

### balance = Counterweight
- Look: PR 787, branch `codex/number-directions-dec26` @ e077bd9a, `docs/design/mockups-dec-2026/number/review-fixes/balance/`
- Win and loss: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/final-3/balance/`
- Box: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/performance-box-2/balance/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- No Confirm button. Real chains on every level; the plates of the holes in use are lit.

### checkout = Checkout
- Look: PR 787, branch `codex/number-directions-dec26` @ e077bd9a, `docs/design/mockups-dec-2026/number/review-fixes/checkout/`
- Win and loss: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/final-3/checkout/`
- Box: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/performance-box-2/checkout/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- A closed wedge's number goes grey. NO strike-through line (Joe). checkout.md still says strike through: page line to correct, needs Joe's yes.

### kakuro = Kakuro
- Look: PR 787, branch `codex/number-directions-dec26` @ e077bd9a, `docs/design/mockups-dec-2026/number/round-5/kakuro/`
- Win and loss: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/final-2/kakuro/`
- Box: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/performance-box/kakuro/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- OUT OF DATE IN THE PICTURE: Easy 5x5 is drawn with tall cells. Build square cells on a game background (Joe, 24 Dec).

### numline = Ballpark
- Look: PR 787, branch `codex/number-directions-dec26` @ e077bd9a, `docs/design/mockups-dec-2026/number/play-fixes/numline/`
- Win and loss: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/final-2/numline/`
- Box: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/performance-box/numline/`
- The ruler is a brushed steel bar standing UPRIGHT in the picture. The code tape is believed to run across with pins above (not confirmed). View and control change only, no rule change; check whether the input log is affected before touching it.
- Earlier pins stay numbered.

### numpyramid = Integer Pyramid
- Look: PR 787, branch `codex/number-directions-dec26` @ e077bd9a, `docs/design/mockups-dec-2026/number/play-fixes/numpyramid/`
- Win and loss: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/final-2/numpyramid/`
- Box: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/performance-box/numpyramid/`
- Remove the Undo button (code has Undo + Check; picture has Check only).
- Linked bricks are shown by colour and link lines.

### target = Exact
- Look: PR 787, branch `codex/number-directions-dec26` @ e077bd9a, `docs/design/mockups-dec-2026/number/round-8/target/`
- Win and loss: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/final-2/target/`
- Box: PR 837, branch `codex/number-finishes-dec26` @ 3247ee64, `docs/design/mockups-dec-2026/finishes/number/performance-box/target/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Gold number plates and the number glow; other keys textured like tiles.


## Speed (8)

### whack = Bonk
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/round-3/whack/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final/whack/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box/whack/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### numhunt = Ascend
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/play-fixes/numhunt/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final/numhunt/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box/numhunt/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- The picture shows a reshuffle countdown ring and a direction arrow. The code has shuffle warning cues; I did not confirm a visible ring exists. Check and add it as a view if missing.

### chain = Don't Break the Chain
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/round-4/chain/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final/chain/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box/chain/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### clayshoot = Pull!
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/review-fixes/clayshoot/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final-3/clayshoot/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box-2/clayshoot/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### tendrop = Tenfall
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/round-5/tendrop/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final/tendrop/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box/tendrop/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- ALREADY IN THE CODE (tenRev 9): next target, next three tiles at the top, landing preview, Clear.
- Joe queried a control pill at the bottom on 23 Dec and agreed it goes. If any picture still shows one, follow tendrop.md.

### snap = Snap
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/round-4/snap/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final/snap/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box/snap/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### sprint = Hundred Metres
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/review-fixes/sprint/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final-3/sprint/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box-2/sprint/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- No on-screen buttons or instructions. The controls are taught in the intro demo (demo needs re-recording, Joe's yes).

### truecolours = True Colours
- Look: PR 791, branch `codex/speed-directions-dec26` @ 787e2d92, `docs/design/mockups-dec-2026/speed/review-fixes/truecolours/`
- Win and loss: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/final-3/truecolours/`
- Box: PR 836, branch `codex/speed-finishes-dec26` @ 4a1f88d1, `docs/design/mockups-dec-2026/finishes/speed/performance-box-2/truecolours/`
- DECIDED (Joe, 24 Dec): use the picture's object set (gem, boot, key, lamp, shell, mug, flask) in place of the code's seven. The word clues must name objects from that set.
- OUT OF DATE IN THE PICTURE: the Expert screen shows the word "Kite", which is not in the set.
- Changing the object set changes what is dealt: treat as a stamped change unless it is display only (check).
- Colour only, no marks. truecolours.md needs a colour-only line (Joe's yes).


## Attention (7)

### spotdiff = Double Take
- Look: PR 797, branch `codex/attention-round-one` @ 3e177789, `docs/design/mockups-dec-2026/attention/round-3/spotdiff/`
- Win and loss: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/final/spotdiff/`
- Box: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/performance-box/spotdiff/`
- ART TO PAINT: the code has three scenes drawn in code (harbour, market, camp), 12 changes each. The picture is ONE painted scene (lighthouse). Every scene needs painting in that style with its 12 changes. The review warned about the volume of painted scenes.
- Counters and miss dots match the code.

### pairmatch = Matchmaker
- Look: PR 797, branch `codex/attention-round-one` @ 3e177789, `docs/design/mockups-dec-2026/attention/round-4/pairmatch/`
- Win and loss: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/final/pairmatch/`
- Box: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/performance-box/pairmatch/`
- ART TO PAINT: cards are pictures (fruit, sweets), not colour-and-shape symbols. Expert needs at least 28 distinct pictures.
- No tick on found pairs: a soft gold glow.

### commonground = Common Ground
- Look: PR 797, branch `codex/attention-round-one` @ 3e177789, `docs/design/mockups-dec-2026/attention/review-fixes/commonground/`
- Win and loss: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/final-3/commonground/`
- Box: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/performance-box-2/commonground/`
- ART TO PAINT: one painted picture set, no white sticker borders.
- NOT DECIDED BY JOE: the picture's lock badge says 0.5 s, the code locks for 0.8 s. My reading: the rule stays, the badge shows the code's value.

### cups = Three Cups
- Look: PR 797, branch `codex/attention-round-one` @ 3e177789, `docs/design/mockups-dec-2026/attention/round-10/cups/`
- Win and loss: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/final-4/cups/`
- Box: inside the finish sheet above (`finishes.png`). The older `docs/design/mockups-dec-2026/finishes/attention/performance-box-2/cups/` is on the old view: do not use.
- View only: the higher view down onto a round table, larger cups in a row. ALREADY IN THE CODE (cupsRev 2): cups pass in front and behind.
- The performance box is drawn inside the final-4 finish sheet (finishes.png), not in a box folder.

### landing = Landing Lights
- Look: PR 797, branch `codex/attention-round-one` @ 3e177789, `docs/design/mockups-dec-2026/attention/review-fixes/landing/`
- Win and loss: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/final-3/landing/`
- Box: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/performance-box-2/landing/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Colour only, no shapes on the aircraft or runways (Joe overruled the review). landing.md needs a colour-only line (Joe's yes).

### maze = Labyrinth
- Look: PR 797, branch `codex/attention-round-one` @ 3e177789, `docs/design/mockups-dec-2026/attention/review-fixes/maze/`
- Win and loss: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/final-3/maze/`
- Box: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/performance-box-2/maze/`
- Remove the arrow pad and the Undo button under the maze on phones: drag only. Keyboard keys stay on desktop.
- Gates and keys match the code.

### bomb = Bomb Defusal
- Look: PR 797, branch `codex/attention-round-one` @ 3e177789, `docs/design/mockups-dec-2026/attention/round-9/bomb/`
- Win and loss: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/final-2/bomb/`
- Box: PR 839, branch `codex/attention-finishes` @ 423b2a73, `docs/design/mockups-dec-2026/finishes/attention/performance-box/bomb/`
- Replace the icon clue cards (bombClueIcons / bombClueCards) with the PHRASE cards. Tapping a card lights the parts it means. View only, no rule change.
- Reset, step slots and Defuse match the code.


## Word (9)

### wordslide = Slider
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-8/wordslide/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/wordslide/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/wordslide/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- One connected grid in the brass drum; a locked row shows a clamp and padlock.

### strikeout = Strikeout
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-8/strikeout/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/strikeout/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/strikeout/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Cream letter tiles on a quiet dark blue, no cabinet. Solve is its own yellow key. The lamp box appears once.

### swapword = Swapword
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-4/swapword/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-2/swapword/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box/swapword/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Keeps its GOLD letters: the mint/cyan/coral word colours do not apply here.

### tilegrid = Interlock
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-8/tilegrid/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/tilegrid/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/tilegrid/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### wordhunt = Forage
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-8/wordhunt/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/wordhunt/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/wordhunt/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Dark woodland ground, cream tiles once lit.

### wordsearch = Lookout
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/review-fixes/wordsearch/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/wordsearch/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/wordsearch/`
- DECIDED (Joe, 24 Dec): keep the code's board sizes (7x7, 7x8, 8x9, 9x9). OUT OF DATE IN THE PICTURE: boards are drawn about 8x8 and 9x11.
- Keeps its own many colours for found words: the mint rule does not apply here. Gets the clean shared button.

### letterwheel = Roundabout
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-8/letterwheel/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/letterwheel/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/letterwheel/`
- DECIDED (Joe, 24 Dec): drop the "+3" counter beside the wheel. The bonus jar was cut at wheelRev 7. OUT OF DATE IN THE PICTURE.

### wordsmith = Nucleus
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-8/wordsmith/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/wordsmith/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/wordsmith/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### wordthief = Word Thief
- Look: PR 792, branch `codex/word-directions-dec26` @ 944c5400, `docs/design/mockups-dec-2026/word/round-8/wordthief/`
- Win and loss: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/final-3/wordthief/`
- Box: PR 838, branch `codex/word-finishes-dec26` @ a9157ce3, `docs/design/mockups-dec-2026/finishes/word/performance-box-2/wordthief/`
- Rules, level sizes and controls in the code match the picture. Build the look only.


## Pattern (12)

### blockparty = Tessellate
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/review-fixes/blockparty/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-3/blockparty/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box-2/blockparty/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Rotate and flip sit beside the piece.

### blueprint = Blueprint
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/round-9/blueprint/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final/blueprint/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box/blueprint/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- NOT IN THE CODE: the platform turns a quarter by swipe or arrows so the player can see other sides. View only, no rule change (Joe).
- Undo, Remove, Check and Reset match the code.

### flow = Chroma Lines
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/round-13/flow/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-3/flow/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box-2/flow/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Marbles in an indigo tray with a socket in every square. Colour only, no marks on the marbles.

### gravity = Topsy-Turvy
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/review-fixes/gravity/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-3/gravity/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box-2/gravity/`
- SCREEN NOT BUILT: the rules are in the code (gravityRev 10) but gravityMaze.tsx still draws the old tray. Build the square 10x10 3D tray, the gravity dial and the home cups tray. 3 marbles on Easy, 8 on Expert.
- Colour only: no marks on marbles or homes; homes are solid colour. gravity.md says "marked glass marbles": page line to correct (Joe's yes).

### iceslide = Skid
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/review-fixes/iceslide/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-3/iceslide/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box-2/iceslide/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Immovable blocks are plain steel.

### laser = Lightbender
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/review-fixes/laser/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-3/laser/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box-2/laser/`
- Remove the Undo button (code still has it).
- Splitter shows its two directions as clean arrows; the block sits off the beam.

### pipes = Pipeline
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/round-13/pipes/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-3/pipes/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box-2/pipes/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Filled pipes are glass with glowing water, empty pipes are steel; real elbow, tee and cross joints lit from one side.
- Square cells on Easy, on the teal wall background.
- Anticlockwise turn stays long press or swipe: no button.

### push = Heave
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/review-fixes/push/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-3/push/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box-2/push/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### rings = Turntable
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/play-fixes/rings/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-2/rings/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box/rings/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.

### trio = Trio
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/round-6/trio/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final-2/trio/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box/trio/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Tiles, not cards: no corner number or suit mark. The gold outline is the selected mark only.

### unblock = Gridlock
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/round-6/unblock/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final/unblock/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box/unblock/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.

### untangle = Untangle
- Look: PR 788, branch `codex/pattern-directions-r1` @ 61721143, `docs/design/mockups-dec-2026/pattern/round-6/untangle/`
- Win and loss: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/final/untangle/`
- Box: PR 842, branch `codex/pattern-finishes-r1` @ ca65d19b, `docs/design/mockups-dec-2026/finishes/pattern/performance-box/untangle/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.


## Logic (18)

### balltrack = Ball Tracker
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/review-fixes/balltrack/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-3/balltrack/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/balltrack/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### bridges = Island Link
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/bridges/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-2/bridges/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box/bridges/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- A finished island changes colour. NO tick (code draws one: remove).

### codebreaker = Codebreaker
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/review-fixes/codebreaker/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-3/codebreaker/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/codebreaker/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Pegs are colour only: remove the glyphs. Red pin = right colour right place, yellow = right colour wrong place. codebreaker.md says symbol-marked: page line to correct (Joe's yes).

### fences = Loopline
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/fences/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final/fences/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box/fences/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- OUT OF DATE IN THE PICTURE: the Easy board has tall cells. Build square cells on a game background (Joe, 24 Dec).

### fillomino = Regions
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/round-7/fillomino/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-2/fillomino/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box/fillomino/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- OUT OF DATE IN THE PICTURE: the Easy board has tall cells. Build square cells on a game background (Joe, 24 Dec).
- Use the round 7 region colours (the gentler set); no dashes under given numbers.

### flood = Colour Flood
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/review-fixes/flood/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-3/flood/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/flood/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### lightup = Lamplighter
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/round-9/lightup/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-2/lightup/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box/lightup/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Square Easy cells on the round 9 background.

### minesweeper = Minefield
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/review-fixes/minesweeper/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-3/minesweeper/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/minesweeper/`
- Rules, level sizes and controls in the code match the picture. Build the look only.

### nonogram = Mosaic
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/round-9/nonogram/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-3/nonogram/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/nonogram/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Square cells on the round 9 background.

### queens = Crowns
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/round-9/queens/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-2/queens/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box/queens/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- DECIDED (Joe, 24 Dec): keep the quota line above the buttons. OUT OF DATE IN THE PICTURE: no quota is drawn.
- Square Easy cells on the purple diamond background.

### roundtrip = Round Trip
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/roundtrip/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final/roundtrip/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box/roundtrip/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- The market towns map, with NO roads (distances are straight lines).

### safe = Safe Cracker
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/safe/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final/safe/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box/safe/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Keys in brass.

### shikaku = Shikaku
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/shikaku/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-2/shikaku/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box/shikaku/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.

### sudoku = Box Six
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/sudoku/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-2/sudoku/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box/sudoku/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- NO gold tick on a finished cage (code draws one: remove). sudoku page line to correct if it asks for a tick.

### tents = Tents and Trees
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/round-9/tents/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-3/tents/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/tents/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Square Easy cells on the round 9 background.

### tower = Hanoi
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/review-fixes/tower/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-3/tower/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/tower/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Bigger size steps between rings; no numbers on rings. No sun in the background.

### trail = Trail
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/round-9/trail/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-3/trail/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box-2/trail/`
- Rules, level sizes and controls in the code match the picture. Build the look only.
- Matte tiles, cream number stones, gold path, purple contour-map background.

### tubes = Polypotions
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/tubes/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-2/tubes/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box/tubes/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.


## What the build plan must not miss (from the puzzle thread)

1. Copy from the commits listed, not branch heads. The newest folder per game is already the one named.
2. The look wins over finish and box pictures. About 28 finishes and boxes were drawn before the last look changes. The three count overview sheets and the word shared button live outside the per-game folders: the signed pack needs them too.
3. Some pictures are knowingly out of date (Lookout sizes, Roundabout "+3", True Colours "Kite", Crowns without its quota, tall Easy cells in Kakuro, Loopline, Regions). Each is marked in its block. A session told only "match the picture" will build these wrong.
4. Rules do not change. Blueprint's turn, Ballpark's upright ruler, Labyrinth losing its arrow pad and the removed Undo buttons are view or control changes: each must leave the input log and replay identical, or it needs a stamp and Joe's yes. Old stamps and old reveals must still draw.
5. Topsy-Turvy's screen was not built by the gameplay batch (rules only): a full screen build.
6. Painted art is not a coding job: Double Take (three scenes, 12 changes each), Matchmaker (28 pictures), Common Ground's set. Decide who makes it before a build session reaches those games.
7. Finishes and boxes are new in all 60 games. Agree ONE shared mechanism first (when the finish plays, then the box, then the existing answer reveal; reduced motion; sound cues), or each session invents its own.
8. Not put to Joe yet: Common Ground's lock time; rivals' live progress in or out; who paints the art.
9. The puzzles were read on the batch at 3d55db2c with no checks run; the batch is now 0503a00e.
