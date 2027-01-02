name: Pipeline
stamp: pipesRev 7 (26 Dec 2026), no open rebuild
signature: you lay the pipe while the water is chasing you down it.
verdict: The plumbing puzzle done properly, with a real clock you can see. It looks wonderful once the water runs, and for half the round it doesn't.
fix: Let the water run from 20 seconds, not 35, and make the last joint before it arrives the big moment.
list: tuning
marks: fun 7, skill 7, clarity 7, look 8, feel 7, overall 7
---
**1. Clear in ten seconds?** Turning pipes, yes. What the red wheel does, and when, no. It trembles at 30 seconds but nothing says that tapping it is an option and a gamble.
**2. Signature.** Yes: water that comes whether you are ready or not, and wet pipes that lock. That turns an old puzzle into a chase. Opening the valve early to win time is a real bet.
**3. Does skill pay?** Yes. Normal: beginner 82, good 174, master 191. What a beginner does not know: work outwards from the valve, use the edges (a pipe there has only one or two ways to face), and open early.
**4. By heart, or by one rule?** Turning pipes at random scored 7. But the bet is worth nothing to most people: on Normal the good computer player scored 174 opening with most of the board mended, 172 opening at once and 174 never touching the valve. Only the master gains by it. Boards come from a bank: 300 deals gave 174 on Normal and 105 on Expert.
**5. Levels.** They step for the good player (193, 174, 172, 130), though Normal and Hard are the same to them. The master does better on Hard (200) than on Normal (191), so Normal's speed target is set tight.
**6. Controls.** Tiles are 64 px on Normal and 55 px on Expert. But the right half turns one way and the left half the other, so the real target is 27 to 32 px wide and nothing on the tile shows it. Half of a player's first taps will turn the wrong way.
**7. Reads at a glance?** Yes. Steel pipes on dark tiles, a red valve. Dead ends are round grilles and take a moment.
**8. Premium?** Yes. The steel is good and the running water, bright and moving, is the best effect among the puzzles.
**9. Faults.** None seen. The repo's own scripted player for this game never opens the valve and scores 0 on every board, so it has not been measuring anything since the rules changed.
**10. Exciting?** From 35 seconds, yes, and very. Before that it is a quiet puzzle with no water in sight, and a quick player can finish without ever seeing the chase.
**What is wrong.** The signature arrives too late, and the bet it offers doesn't pay.
**The smallest change that would make it great.** 1) Water comes at 20 seconds on Normal, at a slower pace (2 s a pipe) that quickens every ten pipes. 2) Make opening by hand worth it: every second the valve is opened early adds a point. 3) When you join a pipe less than a second before the water reaches it, show it: a burst of spray, a ring, a count of saves. 4) One tap always turns clockwise; a swipe turns it back.
**How this was measured.** 20 deals a level with computer players I wrote for the current rules (2.6, 1.4 and 0.8 seconds a pipe), graded by the server code. They always know which way a pipe should face, so they measure pace and the bet, not the working out. Played by real touches at 390x844 on Normal, Hard and Expert, with half a board on Easy.
