name: Minefield
stamp: minesRev 8 Easy, 9 Normal, 10 Hard, 11 Expert, no open rebuild
signature: none. It is Minesweeper, with an opening that never needs a guess.
verdict: Broken for Ranked. Tapping every square as fast as you can, mines and all, scores 180 on every level and beats a good player outright on Hard and Expert.
fix: Make a mine hurt: each one locks the board for 3 seconds and takes 15 points, with no floor. Do this before any round of it is ranked again.
list: design
marks: fun 5, skill 3, clarity 8, look 7, feel 7, overall 3
---
**1. Clear in ten seconds?** To anyone who has used a computer, yes. To anyone else the numbers mean nothing without the help.
**2. Signature.** None. The best thing in it, boards that are always solvable by thought alone, can't be seen.
**3. Does skill pay?** Not where it matters. On Normal the beginner scored 176, the good player 195, the master 200. All three are inside 24 points, because a cleared board pays 150 however it was cleared.
**4. By heart, or by one rule?** **One rule beats it.** "Open any hidden square, twice a second" hit about 15 mines on Normal and scored **180 on every one of 20 deals**. On Hard it hit 25 mines and scored 180, against the good player's 123. On Expert, 39 mines and 180, against 99. A mine costs 5 points from an accuracy part worth 20, and nothing after the fourth. Speed is paid in full.
**5. Levels.** For honest players they step (good: 197, 195, 123, 99). For the tapper every level is the same.
**6. Controls.** Tap to open, hold or the Flag button to flag, tap a number to open round it. Sound, and the hold is at the usual length.
**7. Reads at a glance?** Large squares and coloured numbers. Good.
**8. Premium?** Handsome enough for a grid. See the picture.
**9. Faults.** The scoring above. It is in the scoring rule itself (src/lib/arcade/minesweeper.ts:754-757), not a slip in one deal.
**10. Exciting?** It should be the tensest puzzle on the roster, since every tap could be the end. Here a mine is a shrug, so there is no tension at all.
**What is wrong.** The danger has no teeth, so the thinking is optional. In a rated match the player who thinks loses to the player who hammers.
**The smallest change that would make it great.** First the repair: 15 points a mine with no floor, and the board frozen for 3 seconds while the blast rolls out. By my sum the tapper on Normal would fall from 180 to 0. Then give it a signature. I would prototype **the chain**: each square proved safe and opened within 3 seconds of the last builds a fuse that burns across the top, and a mine snaps it. Long chains pay. That rewards seeing the next three squares before tapping the first, which is exactly what masters do and beginners don't know.
**How this was measured.** 20 deals a level. The computer players read only what a player can see: the repo's own board-reading bot at weak, good and near-perfect. The tapper knows nothing at all. Every run was replayed and scored by the server code. Also played in the browser at 390x844 on all four levels, by real touches; a careful Normal round finished on 194, with no faults seen.
