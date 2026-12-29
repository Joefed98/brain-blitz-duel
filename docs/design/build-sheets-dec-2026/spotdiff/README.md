# Double Take (`spotdiff`): build beside its signed pictures

Made by `bun scripts/shots/signed-compare.ts spotdiff`. Every difference, however small, or "none".

| Sheet | Differences at 375x667 | Differences at 390x844 |
| --- | --- | --- |
| [box-loss-clock.jpg](box-loss-clock.jpg) | Stored names; hangs a little higher | The same |
| [box-loss-misses.jpg](box-loss-misses.jpg) | As the other loss | The same |
| [box-win.jpg](box-win.jpg) | Scene as above; stored names; caught as its lenses slide in | The same |
| [finish-loss-clock.jpg](finish-loss-clock.jpg) | Scene as above; lights rise from this scene's own lamp or fire | The same |
| [finish-loss-misses.jpg](finish-loss-misses.jpg) | Scene as above; everything found, so nothing is lit as missed; the full miss row and "+1" (the picture has none past it) | The same |
| [finish-win.jpg](finish-win.jpg) | Scene as above; six finds on Normal (picture 4) | The same |
| [look-easy.jpg](look-easy.jpg) | Codex's painted scene in the game's own layout; the signed bottom button "Next picture" under the first picture, so its panels are 33 px shorter; panels meet as signed | The same |
| [look-expert.jpg](look-expert.jpg) | As Easy | The same |

Codex's scenes on their own, one sheet each (`bun scripts/shots/double-take-art.ts`): [harbour](art-harbour.jpg),
[market](art-market.jpg), [camp](art-camp.jpg). What fails is in `docs/build-dec-2026/assets-needed/attention.md`, "Back to Codex".

The wins are real plays graded by the server (real time, stored 200). In a box sheet the object can be caught a few pixels
from rest: the tool holds the page's clock while its CSS slide is still running. At rest it stands as in the signed picture.

**The polish pass (24 Dec):** [390x844.jpg](390x844.jpg) and [375x667.jpg](375x667.jpg) lay the signed picture, the build before
and the build after side by side; what was closed is in `docs/build-dec-2026/differences/spotdiff.md`.
