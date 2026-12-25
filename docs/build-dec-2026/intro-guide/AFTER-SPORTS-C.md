# Text that waits for Sports C

These lines describe the new look of Top Bins, Apex, Downhill and Slipstream, so they go in only once Sports C (pull request 876) is in the batch. Until then the app keeps its present lines, which match the present screens.

When it lands:

1. Put the `+` lines below in place of the `-` lines, then run `bun scripts/game-guide.ts`.
2. In another terminal, build and serve the app: `bun scripts/staged-demos-serve.ts 5397`. Leave it running for steps 3 and 4.
3. Record Apex and Top Bins again (their buttons move): `bun scripts/staged-demos-record.ts racing`, then `freekick`.
4. Watch all four: `bun scripts/staged-demos-watch.ts <id>`.
   A touch is saved at a fixed place, so a button that moves only a little can be missed without any error (Blueprint's Check was). Record Downhill (`downhill`) and Slipstream (`slipstream`) again too, compare where each thumb goes down with the saved file, and keep the new recording if any press has moved.
5. Run `bun scripts/staged-demos-check.ts` and `bun scripts/game-guide-check.ts`.

```diff
diff -u -r a/src/lib/duel/instructions.ts b/src/lib/duel/instructions.ts
--- a/src/lib/duel/instructions.ts	2026-12-24 19:18:40.492242826 +0000
+++ b/src/lib/duel/instructions.ts	2026-12-24 19:18:46.045255933 +0000
@@ -1462,11 +1463,12 @@
         { action: "The flick:", detail: "the ball goes the way you flick, and a faster flick hits it harder. A slow flick, or one that misses the ball, does nothing.", helpOnly: true },
         { action: "Where you strike it:", detail: "start under the ball to lift it over the wall, on its middle or top to drive it low. Strike it off centre and it bends the other way.", helpOnly: true },
         { action: "Bend:", detail: "curve the flick out and back and the ball does the same, round the wall and in.", helpOnly: true },
-        { action: "Direct shot or Short pass:", detail: "choose before each kick. On a pass the ball is squared to one side; flick through it as the gold ring closes. Too early or too late and it skews wide.", helpOnly: true },
+        { action: "Direct or Short pass:", detail: "tap a plate on the grass before each kick. On a pass the ball is rolled to one side; flick through it as the gold ring closes. Too early or too late and it skews wide.", helpOnly: true },
         { action: "The keeper dives", detail: "for where the ball is going. If it touches his gloves or body it's saved, so go past his reach or beat him with pace.", helpOnly: true },
         { action: "He reads you:", detail: "he leans toward the side of your last shot that reached the goal, scored or saved. Change sides, or go where he can't reach.", helpOnly: true },
         { action: "Top corners:", detail: "a ring marks each upper corner on every kick. In through either is a top corner.", helpOnly: true },
         { action: "The wall", detail: "jumps on some kicks as the ball is struck. A low shot goes under it.", helpOnly: true },
+        { action: "Wind:", detail: "on a windy kick two gold flags fly over the net. They point the way the ball will drift, and stand further out in a stronger wind.", helpOnly: true },
         { action: "Levels:", detail: "Easy has a wall of three, big corners, more time to meet the pass and a slow keeper who doesn't read you. Normal has a wall of four with one late jumper, a light wind, a defender closing on the pass and a keeper who reads your last shot. Hard adds rain (less curl), a wall of five, wider kicks and a keeper who reads your last two and feints. Expert has the widest and longest kicks, the smallest corners, the quickest keeper and the strongest wind.", helpOnly: true },
         { action: "At time,", detail: "a ball already in the air still counts.", helpOnly: true },
         { action: "Everyone", detail: "faces the same kicks, walls, winds and keepers.", helpOnly: true },
@@ -1497,8 +1499,8 @@
       goal: "Finish two laps before everyone else.",
       how: [
         { action: "Five red lights:", detail: "go when they go out." },
-        { action: "Joystick:", detail: "left and right steer, push up to go, pull down to brake." },
-        { action: "PUSH:", detail: "one two-second burst of extra speed a race. Its button comes on along the pit straight; braking ends it early." },
+        { action: "Press low on the screen:", detail: "a stick appears under your thumb. Left and right steer, push up to go, pull down to brake." },
+        { action: "The push button:", detail: "one two-second burst of extra speed a race. It pulses along the pit straight, when you can use it; braking ends it early." },
         { action: "The lane:", detail: "each circuit has a shorter way round one bend. Miss its opening and you lose more than it saves." },
         { action: "Stay on the tarmac:", detail: "grass and walls cost time." },
         { action: "The start:", detail: "the car waits on its grid spot while five red lights come on, one a second. When they all go out, the race clock starts.", helpOnly: true },
@@ -1508,7 +1510,7 @@
         { action: "In a lane", detail: "a barrier stands between you and the road until the exit. Steer in before it starts and back out where it ends.", helpOnly: true },
         { action: "Corner speed signs:", detail: "the red-ringed sign before a sharp corner shows the speed it can be taken at. Braking boards (150, 100, 50) count down to it.", helpOnly: true },
         { action: "The gravel", detail: "slows the car to about two thirds of its speed; back on the tarmac it picks up faster.", helpOnly: true },
-        { action: "Sector times", detail: "show as you drive. They are for you alone and score nothing.", helpOnly: true },
+        { action: "The ring", detail: "at the top right shows your lap and how much of it is done, a quarter at a time. The dial at the bottom left is your speed.", helpOnly: true },
         { action: "Ghost cars", detail: "show the other players in the room. They can’t touch you and passing them scores nothing.", helpOnly: true },
         { action: "Everyone", detail: "races the same track. The faster finish wins; anyone still out at 90 s is placed by how far they got.", helpOnly: true },
         { action: "Levels:", detail: "Easy has a wider road, braking points painted before each sharp corner and gravel that keeps 80 % of your speed; Hard a narrower road and lane and gravel that keeps half your speed; Expert the narrowest road and lane, tighter hairpins (Ridge Loop keeps its own), gravel that keeps about a third of your speed and only the corner speed signs to help.", helpOnly: true },
@@ -1930,15 +1932,15 @@
       goal: "Race down the mountain. The fastest time wins, and a missed gate costs two seconds.",
       how: [
         { action: "Drag to lean", detail: "through each gate." },
-        { action: "Swipe down", detail: "as the rings meet to push." },
+        { action: "Swipe down", detail: "as the two blue rings meet round your boots to push." },
         { action: "Hold still", detail: "to tuck for speed." },
         { action: "Leaning", detail: "hard turns fast but costs speed; let go to run straight.", helpOnly: true },
         { action: "Gates:", detail: "pass between the two poles. Miss a gate and two seconds are added to your time; clip a pole and you slow down.", helpOnly: true },
         { action: "The pole push", detail: "works only on flat skis, not mid-carve: on the beat, as the rings meet round your boots, for a full push.", helpOnly: true },
         { action: "The tuck:", detail: "more speed, but wider turns. Lean gently and it holds; lean hard and you stand up.", helpOnly: true },
-        { action: "Splits:", detail: "a third and two thirds of the way down you see how far you are ahead of or behind par, and your own best.", helpOnly: true },
+        { action: "Splits:", detail: "two arches on the way down show your time and how far ahead or behind you are: against your best run on this phone, or against the target time if you have none.", helpOnly: true },
         { action: "The hill:", detail: "steep pitches run fast and gentle ones slower. It is the same length at every level.", helpOnly: true },
-        { action: "Tilt:", detail: "tap TILT to steer by tilting the phone; your finger still pushes and tucks.", helpOnly: true },
+        { action: "Tilt:", detail: "tap the round phone icon, top right, to steer by tilting the phone; your finger still pushes and tucks.", helpOnly: true },
         { action: "Keys:", detail: "← → lean, ↑ or Space pushes, hold ↓ to tuck.", helpOnly: true },
         { action: "The same course", detail: "for everyone.", helpOnly: true },
         { action: "Levels:", detail: "Easy has 40 wide, evenly spaced gates. Normal has 48, Hard 54 and Expert 60: narrower, on faster skis, with more runs of close gates to link your turns through.", helpOnly: true },
@@ -1954,8 +1956,8 @@
         { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
         { action: "Hold anywhere below", detail: "to sprint; let go to stop. It drains your energy, three times slower in a slipstream." },
         { action: "Swipe left or right", detail: "to change lane. When a rival attacks, swipe to his side before the gold ring closes to ride on his wheel." },
-        { action: "Swipe up in a bend", detail: "to climb the banking, then swipe down as you leave it to swoop: on the gold chevrons for a perfect swoop." },
-        { action: "The mark on your energy", detail: "is what a sprint held from here to the line would take. The bell rings for the last lap.", helpOnly: true },
+        { action: "Swipe up in a bend", detail: "to climb the banking, then swipe down as you leave it to dive: at the gold arrows on the high boards for the biggest burst." },
+        { action: "The bar at the bottom is your energy.", detail: "The white mark is what a sprint held from here to the line would take; the bar turns amber when you have less than that. The bell rings for the last lap.", helpOnly: true },
         { action: "Slingshots:", detail: "pull out of a rival's slipstream, or swoop, and pass him while the speed lasts. It scores nothing by itself: it gets you to the line sooner.", helpOnly: true },
         { action: "Keys:", detail: "hold Space or ↑ to sprint; ← → change lane, W climbs, S dives.", helpOnly: true },
         { action: "The same rivals", detail: "for everyone: they never react to you. The faster finish wins; anyone still out at 75 s is placed by how far they got.", helpOnly: true },
--- a/src/puzzles/downhill.tsx	2026-12-24 19:18:40.499327250 +0000
+++ b/src/puzzles/downhill.tsx	2026-12-24 19:18:46.045656418 +0000
@@ -362,7 +362,7 @@
       { action: "Pass between", detail: "each gate's inner poles. A missed gate adds two seconds; clip a pole or a flag panel and you slow down." },
       { action: "Swipe down", detail: "to push with your poles as the rings meet round your boots (only while your skis run straight)." },
       { action: "Hold still", detail: "to tuck: faster, but you turn wider. Lean gently and the tuck holds; lean hard and you stand up." },
-      { action: "Tilt:", detail: "tap TILT to steer by tilting the phone; your finger still pushes and tucks." },
+      { action: "Tilt:", detail: "tap the round phone icon, top right, to steer by tilting the phone; your finger still pushes and tucks." },
     ],
     score: "Finish for 150; short of it, up to 149 by how far down you got. Time: finish by par for all 50, 2 fewer for each second after it. Total 200.",
   } satisfies PuzzleInstructions,
diff -u -r a/src/puzzles/slipstream.tsx b/src/puzzles/slipstream.tsx
--- a/src/puzzles/slipstream.tsx	2026-12-24 19:18:40.495933958 +0000
+++ b/src/puzzles/slipstream.tsx	2026-12-24 19:18:46.045577531 +0000
@@ -205,7 +205,7 @@
       { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
       { action: "Hold anywhere below", detail: "to sprint; let go to stop. It drains your energy, three times slower in a slipstream." },
       { action: "Swipe left or right", detail: "to change lane. When a rival attacks, swipe to his side before the gold ring closes to ride on his wheel." },
-      { action: "Swipe up in a bend", detail: "to climb the banking, then swipe down as you leave it to swoop: on the gold chevrons for a perfect swoop." },
+      { action: "Swipe up in a bend", detail: "to climb the banking, then swipe down as you leave it to dive: at the gold arrows on the high boards for the biggest burst." },
     ],
     score: "Race: up to 149 for how far you get, 150 for finishing. Finish time: up to 50 more, all of it for crossing before the fastest rival. Total 200.",
   } satisfies PuzzleInstructions,
```
