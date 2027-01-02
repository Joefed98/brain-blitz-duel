# Gold Rush: the signed picture beside goldrushRev 4

2 January 2027. Sheets: `goldrush-signed-vs-now-375.jpg` and `goldrush-signed-vs-now-390.jpg`, the signed picture on the left, mid
play on Easy on the right. The right side is the game's own canvas at the phone's size, drawn by the real renderer from a real run.
The header and the two round buttons belong to the page round it, so they are not in it.

## Fixed

The digger, the gold, the gems, the relic, the dynamite crate, the crates of rock and the boulders are at the signed size. What the
game counts as touching grew with them, within 2 px.

## Still different

1. **Lying sideways the digger's tracks are 4 art dots shorter** than the picture's. *The drill and hull fill the two cells it covers;
   longer tracks would stick out behind what collides.*
2. **Standing upright the digger is 28 art dots wide**, not 32. *The same rule: wider would overlap the rock beside its shaft.*
3. **The smokestack is 1 to 2 dots shorter.**
4. **The load shows as lumps in the hopper**, more as it fills. The picture heaps them over the edge.
5. **A small gem stands beside the load number** while a find is aboard. The picture shows the number alone.
6. **The drill draws back a little when it meets rock it cannot cut.** The picture has no such moment.
7. **The golds of the vault overlap a little**, because they stand one cell apart.
8. **The gauge and "Depth" read 60 or so**, the depth of this level's mine, where the picture says 80.
9. **The screen shows 9 of the mine's 13 columns** and slides sideways with the digger, with a strip of bedrock at the two sides. *The
   mine is wider than the picture's.*
10. **The depot stands one row higher, on two posts.** *The digger parks above the ground.*
11. Not in any picture, and drawn in the same manner: a placed charge, a blast, a rock about to fall, a damaged digger and the wait
    for a new one.

The finish and performance box are as they were: `docs/build-dec-2026/differences/goldrush.md`.
