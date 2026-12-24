# Session brief for every looks build session (December 2026)

Your paste message names your games, your slug and the points most likely to be built wrong. This file is the rest of your instructions. Follow it exactly.

Read first, in this order: CLAUDE.md, DESIGN.md and the AGENTS.md files; docs/build-dec-2026/README.md (how every session adds a look, a finish and a box); BRIEF.md in this folder; then for PUZZLES the rules and "must not miss" sections of puzzle-finals.md, your games' blocks in it and your games in puzzle-gap-list.md; for ARCADE the same in arcade-finals.md and arcade-gap-list.md, plus your games in arcade-feel-notes.md; and each game's rules page docs/gameplay/games/<id>.md.

THE JOB
Joe has signed a final mockup for each of these games: the play screen, the win finish, each loss finish and the performance box. Build each game so that it matches its signed pictures at 375x667 and 390x844, on every level. The gameplay is already built and stays as it is. Codex follows you to close the last small differences, so the closer you get, the less is left; aim to leave nothing.

BRANCH
New branch claude/looks-<your slug>-dec24 off claude/gameplay-batch-dec22. Merge origin/claude/looks-foundations-dec24 (the shared pieces) and origin/claude/project-thread-573bcj (the brief files) if the batch does not hold them yet. Unpack the signed pictures as the guide says (they live on origin/claude/signed-pack-dec24 and are never committed by you). Open a draft PR based on claude/gameplay-batch-dec22. Do not merge. Merge the batch again before every push.

The foundations land in two stages. Stage 1 (the contract and the guide, docs/build-dec-2026/README.md) is in now. Stage 2 (the working finish and box sequence, the placement helpers, the compare tool scripts/shots/signed-compare.ts and the final Captain) lands later: merge origin/claude/looks-foundations-dec24 again whenever it has moved, and build against the names the guide fixes meanwhile. Start with the play screens. Until the compare tool exists, capture your own screens with scripts/shots/ and compare by eye; run the tool on every game once it lands, before you report. If your game takes the Captain, leave him until stage 2.

If a game is on the guide's open win and loss list, build every signed finish, use the reading given, and say so in your report.

FOR EACH GAME, ONE AT A TIME, FINISHED BEFORE THE NEXT (one commit a game)
1. Read its folder in the signed pack: SOURCE.md first, then look/, finish/, box/. Open the pictures and study them; do not work from the descriptions alone. Where a look folder holds Before and After sheets, build the After. Where finish/ holds a loss-from-final folder, the signed loss is its loss rows only. A pill, box or band drawn behind a moves, par or progress count is out of date in any picture: the count is bold white on the background.
2. Build the play screen to the signed look, every level, both sizes.
3. Build the win finish and each loss finish through the shared finish registration.
4. Build the performance box through the shared box hook: the game's own object and layout, the same for win and loss.
5. Apply every build note in its block. WHERE A NOTE AND A PICTURE DISAGREE, THE NOTE WINS: some pictures are knowingly out of date and each is marked. Where a finish or box picture shows an older screen than the look, the look wins and the finish idea is kept.
6. Run the compare tool, look at every sheet yourself, and list every difference from the signed picture, however small. Fix what you can and run it again. Write what is left in docs/build-dec-2026/differences/<id>.md, most visible first. That file is Codex's work list, so be exact (where, what, by how much).

RULES THAT DO NOT BEND
- No rule, deal, physics, timing or scoring changes. This is view work. A view or control change must leave the input log and the server replay identical. If a game cannot match its picture without a stamp, stop on that game, write down why, and carry on with the others.
- The server is the arbiter: every number on a finish or box is the stored score or its stored parts, and must be possible under the rules.
- PUZZLES: Puzzle counts are bold white on the background with no pill; Easy boards keep square cells on a game background; bottom buttons are never full width; no instructions on the play screen; colour only where colour tells pieces apart.
- ARCADE: the arcade engine stays deterministic: art, camera, sound and effects observe the sim and never write to it. Drawn art sits within 2 px of the sim's collision bounds.
- Motion is part of the look. The arcade feel notes say how each game must move, respond and be filmed; a game that matches its picture but moves stiffly is not done. Record a short clip of real play for each game and check it against its feel note line by line.
- Lives sit top left under the header (the agreed exceptions are marked in the blocks); race progress is the header strip; the camera is the signed one.
- No text cut with "...". One font. DESIGN.md tokens. Never a fresh dangerouslySetInnerHTML object on render. Leave bun.lock alone. Never rewrite stored data or re-record a fixture for an existing game.
- Not yours: intro demos (stills stay), game tiles, how to play pages, tuning numbers, rooms, results and Home screens, other sessions' games, the shared foundations code (if it lacks something, report it; do not fork it).

ART
Draw everything you can in code (3D only through src/lib/three/). Where a picture needs painted art that code cannot draw to the mockup's standard, build the game so the art drops in, use a placeholder with "placeholder" in its file name, and list the piece in docs/build-dec-2026/assets-needed/<your slug>.md: what it is, pixel size, format, and which signed picture shows it. Codex supplies those.

CHECKS
Run each game's own checks and the ones CLAUDE.md lists for what you touched ("When you change..."). Do not run the full suite. List every check by name with pass, fail or timeout. Never loosen a limit or delete an assertion. Show the exact before and after of any check line you change; lines that only follow from your change are pre-approved, anything that loosens a limit or removes a line waits for Joe's yes.

REPORT
For each game: the build sheet paths, the differences left (or "none"), each build note and how it was applied, checks by name, art needed, and anything that needs Joe's yes. Say only what code and checks proved; Joe does all phone testing.
