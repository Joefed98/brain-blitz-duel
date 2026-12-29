# Session brief for every looks build session (December 2026)

Your paste message names your games, your slug and the points most likely to be built wrong. This file is the rest of your instructions. Follow it exactly.

Read first, in this order: CLAUDE.md, DESIGN.md and the AGENTS.md files; docs/build-dec-2026/README.md (how every session adds a look, a finish and a box); BRIEF.md in this folder; then for PUZZLES the rules and "must not miss" sections of puzzle-finals.md, your games' blocks in it and your games in puzzle-gap-list.md; for ARCADE the same in arcade-finals.md and arcade-gap-list.md, plus your games in arcade-feel-notes.md; and each game's rules page docs/gameplay/games/<id>.md.

THE JOB
Joe has signed a final mockup for each of these games: the play screen, the win finish, each loss finish and the performance box. Build each game so that it matches its signed pictures at 375x667 and 390x844, on every level. The gameplay is already built and stays as it is. Codex follows you to close the last small differences, so the closer you get, the less is left; aim to leave nothing.

BRANCH
New branch claude/looks-<your slug>-dec24 off claude/gameplay-batch-dec22. Merge origin/claude/looks-foundations-dec24 (the shared pieces) and origin/claude/project-thread-573bcj (the brief files) if the batch does not hold them yet. Unpack the signed pictures as the guide says (they live on origin/claude/signed-pack-dec24 and are never committed by you). Open a draft PR based on claude/gameplay-batch-dec22. Do not merge. Merge the batch again before every push.

The foundations land in two stages. Stage 1 (the contract and the guide, docs/build-dec-2026/README.md) is in now. Stage 2 (the working finish and box sequence, the placement helpers, the compare tool scripts/shots/signed-compare.ts and the final Captain) lands later: merge origin/claude/looks-foundations-dec24 again whenever it has moved, and build against the names the guide fixes meanwhile. Start with the play screens. Until the compare tool exists, capture your own screens with scripts/shots/ and compare by eye; run the tool on every game once it lands, before you report. If your game takes the Captain, leave him until stage 2.

WIN OR LOSS (Joe, 24 Dec). A game with a stated objective is won when the objective is completed. A game with no finish line (it only scores) is won at 150 or more. Where a signed loss shows a cause the rules say does not end the run (a blade, a fall, a beam, an edge, being overtaken, a penalty, a save), the round is still lost on the clock, and the loss finish shown is the one for whatever last set the player back, or the plain time-out if nothing did. No rule is added to any sim for this. The foundations session is writing this into src/lib/roundEnd/outcomes.data.ts; build every signed finish and take the outcome from there.

IF YOU RUN SHORT OF ROOM. Never rush the last games to fit. Finish the game you are on, push, and report which games are not started. A game built carefully and four left for a fresh session is the right result; six built loosely is the wrong one. Push after every game.

FOR EACH GAME, ONE AT A TIME, FINISHED BEFORE THE NEXT (one commit a game)
1. Read its folder in the signed pack: SOURCE.md first, then look/, finish/, box/. Open the pictures and study them; do not work from the descriptions alone. Where a look folder holds Before and After sheets, build the After. Where finish/ holds a loss-from-final folder, the signed loss is its loss rows only. A pill, box or band drawn behind a moves, par or progress count is out of date in any picture: the count is bold white on the background.
2. Build the play screen to the signed look, every level, both sizes. The pictures show some levels only (puzzles Easy and Expert, arcade mostly Normal): build the levels between in the same style and scale, and capture them too. Numbers, words and names in a picture are examples; real values come from the game, and game names from src/lib/duel/gameNames.ts.
3. Build the win finish and each loss finish through the shared finish registration.
4. Build the performance box through the shared box hook: the game's own object and layout, the same for win and loss.
4a. Carry the new look everywhere this game's board or scene is drawn: the answer reveal's picture of the run, the run summary, the intro still, the desktop mode and the TV view. The layout of those screens does not change; only the game's own art inside them does. Say what you checked.
5. Apply every build note in its block. WHERE A NOTE AND A PICTURE DISAGREE, THE NOTE WINS: some pictures are knowingly out of date and each is marked. Where a finish or box picture shows an older screen than the look, the look wins and the finish idea is kept.
6. Run the compare tool, look at every sheet yourself, and list every difference from the signed picture, however small. Fix what you can and run it again. Write what is left in docs/build-dec-2026/differences/<id>.md, most visible first. That file is Codex's work list, so be exact (where, what, by how much).

RULES THAT DO NOT BEND
- No rule, deal, physics, timing or scoring changes. This is view work. A view or control change must leave the input log and the server replay identical. If a game cannot match its picture without a stamp, stop on that game, write down why, and carry on with the others.
- The server is the arbiter: every number on a finish or box is the stored score or its stored parts, and must be possible under the rules.
- PUZZLES: Puzzle counts are bold white on the background with no pill; Easy boards keep square cells on a game background; bottom buttons are never full width; no instructions on the play screen; colour only where colour tells pieces apart.
- ARCADE: the arcade engine stays deterministic: art, camera, sound and effects observe the sim and never write to it. Drawn art sits within 2 px of the sim's collision bounds.
- Motion is part of the look. The arcade feel notes say how each game must move, respond and be filmed; a game that matches its picture but moves stiffly is not done. Record a short clip of real play for each game and check it against its feel note line by line.
- Lives sit top left under the header (the agreed exceptions are marked in the blocks); race progress is the header strip; the camera is the signed one.
- Old rounds still work. The new look is for the stamp dealt today. A stored round on an older stamp must still replay, draw and reveal correctly, so never delete a renderer path or layout an old stamp needs. Prove it with the game's legacy-replay or identity check.
- The control changes in the feel notes (lines marked DIFFERS, and Joe's control decisions) are already built in the batch. Do not rebuild or re-tune a control. If the built control does not behave as its feel note says, report it.
- The shared header, the round intro, the countdown and the answer reveal's layout are signed and built elsewhere. Do not restyle them for a game, even where a picture draws them slightly differently.
- Keep it fast. Each game still loads only its own chunk. Loops use arenaFrame, canvases arcadeCanvasRatio(), and the low-end path must still hold its frame rate. Compress new art (webp where it suits) and report the bytes each game adds.
- Sound: use the cue slots the guide names. Add no audio files and no haptics.
- Rules pages (docs/gameplay/games/) are the authority and are not yours to edit. Where a build note says a page line is out of date, list the exact old and new line in your report for Joe.
- Rivals' live progress during a puzzle is not part of this build.
- Shared list files (cue manifest, check lists, self-replay entries): add your lines at the end, never mid-list, so the captain can merge 21 branches.
- No text cut with "...". One font. DESIGN.md tokens. Never a fresh dangerouslySetInnerHTML object on render. Leave bun.lock alone. Never rewrite stored data or re-record a fixture for an existing game.
- Not yours: intro demos (stills stay), game tiles, how to play pages, tuning numbers, rooms, results and Home screens, other sessions' games, the shared foundations code (if it lacks something, report it; do not fork it).

JOE'S DECISIONS, 24 DECEMBER MIDDAY (they settle items the first reports raised)
- The 3D view is switched on across the app. A game whose signed picture is 3D needs a real 3D view through src/lib/three/, with its 2D view kept as the weak-phone fallback. The foundations session flips the switch (THREE_ENGINE_GAMES); you build the view.
- Hero sizes (Grappler, Moon Climb, Orbit, Pull!): a small increase, by a bigger collision body on a new stamp, in those games' own sessions.
- Iron Wall: tank armour stays 1, 3 and 6 hits, as built.
- Tilt and Outpost: keep the dealt mazes and map, drawn in the signed style. No stamp to match the pictures' layouts.
- Gemstone: the refill preview stays three rows.
- Colour Flood Easy: square cells.
- Labyrinth: hide the arrows or joystick setting on phones, where the pad is gone.
- Hundred Metres: keep the signed camera.
- Performance boxes show only the parts the server stores, in the signed style. No new stored figures, and nothing worked out on the phone.
- Circuit Duel and The Reactor: no "out of time" loss finish; reaching the buzzer is a win in both.

ART
Draw everything you can in code (3D only through src/lib/three/).

USE THE MOCKUP'S OWN SOURCE WHERE IT EXISTS (corrected 24 Dec). Many signed mockups were made from source that is on their mockup branch: Blender scripts, scene code, sprites. Your game's SOURCE.md names the branch; look there for it before you draw anything from scratch, because the source is what gets closest to the signed picture. For 3D models, run the mockup's Blender scripts in a scratch folder outside the repo (docs/three-engine.md describes installing Blender's Python module), cut the models down for phones, and commit them as .glb files the way Downhill's and Slipstream's models are stored today. Keep the scripts' outputs deterministic, report the bytes each model adds, and load them only in their own game's chunk. Any outside data a script needs must be free to ship (CC0 or equivalent): name it, its source and its licence in your report, and commit nothing whose licence you cannot state. Add nothing to package.json or bun.lock for this. Where a picture needs painted art that code cannot draw to the mockup's standard, build the game so the art drops in, use a placeholder with "placeholder" in its file name, and list the piece in docs/build-dec-2026/assets-needed/<your slug>.md: what it is, pixel size, format, and which signed picture shows it. Codex supplies those.

CHECKS
If node_modules is missing, use the documented bun.lock registry workaround in CLAUDE.md (Joe's standing yes), restore bun.lock and confirm its diff is empty. Run each game's own checks and the ones CLAUDE.md lists for what you touched ("When you change..."). Do not run the full suite. List every check by name with pass, fail or timeout. If a check fails only because a tile, an intro demo or a guide page is now out of date, do not regenerate them: list the check and say why (a later session rebuilds all three). Never loosen a limit or delete an assertion. Show the exact before and after of any check line you change; lines that only follow from your change are pre-approved, anything that loosens a limit or removes a line waits for Joe's yes.

REPORT
Follow the guide's report list. For each game: the build sheet paths, the differences left (or "none"), each build note and how it was applied, checks by name, art needed, and anything that needs Joe's yes. Say only what code and checks proved; Joe does all phone testing.
