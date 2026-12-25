# Party games: who you play as (not chosen)

**Joe turned all three down on 25 December 2026. [The Joulz cast](../cast-3/README.md) replaces them.**

Mockups only: no app code. Joe passed the eight games in [round 3](../round-3/README.md) but not their characters. These are three directions for him to pick from. Open `index.html`, or [the one sheet](sheets/three-directions.jpg).

## 1. Contenders

Real athletes in padded kit, one body and face each. Four builds, twelve head styles, and faces that act: they grin, scowl and scream. The kit is moulded armour over cloth, so a shove looks like it hurts.

- **What you wear:** The shirt, shorts, gloves and boots are your colour. Card art goes on the breastplate, and your frame rims the plate, the shoulders, the buckle and the toe caps.
- **For:** The closest match to the Sports players you passed, and the easiest to see as “me”.
- **Against:** From the sofa they’re the most alike: at 16 you find yourself by kit colour, not by shape. Real faces are also the hardest thing to get right, and a small error looks odd.

## 2. Heavyweights

Big animal wrestlers in trunks and a champion’s belt. Eight animals: bear, lion, crocodile, bull, wolf, rhino, gorilla and ram. Heavy shoulders, small legs, big jaws. Fur, scales and horn are all modelled.

- **What you wear:** The whole animal is your colour. Card art is printed on the trunks, and your frame is the metal of the belt.
- **For:** The most personality. Eight outlines nobody mixes up, and a rhino falling in a pool is funny before anything else happens.
- **Against:** With 16 playing, each animal appears twice, so those two are told apart by colour. Fur is the dearest thing here for a TV to draw live, so the real game would use painted fur with a few loose tufts.

## 3. Bruisers

Dented enamel robots with a face made of light. Six heads on one heavy chassis, with pistons, vents, chipped paint and an exhaust pipe. The face is a screen, so every feeling reads from across the room.

- **What you wear:** The whole body is your colour. Card art lights up the chest screen, and your frame rims the screen, the shoulders and the toe plates.
- **For:** The clearest at 16: solid blocks of colour and bright eyes, even over lava. The cheapest to build, because metal parts don’t bend.
- **Against:** The least warm of the three, and six heads shared by 16 players means the shape alone won’t find you.

## My pick: Heavyweights

They’re the funniest and the easiest to follow. You remember being the rhino, and you shout for the rhino. The fall and the hit already get a laugh as still pictures. The cost is the fur, which has to be simplified for a TV. If you want the quickest and clearest to build, Bruisers are a close second. Contenders suit Sports best, but 16 of them look most like each other.

## Worth knowing

- **All three use the same skeleton and moves.** The run, hit, fall and win are the same action each time, so you’re comparing the characters and nothing else.
- **Everything is modelled in Blender.** No picture was generated.
- **Hats and trails aren’t in the shop yet.** Card art, frames and colours are. The hats and the trail here show there’s a place for them: one hat design fits all three.
- **They stay clear of Captain Joulz.** Nobody wears his black and gold suit or his cyan visor.
- **These are pictures, not a build.** A TV would need lighter models. Machines need the least work, people more, and fur the most.
- **Names:** Contenders, Heavyweights and Bruisers are working names. None has been searched.
- **Not in this round:** the other six games keep their round 3 characters until you pick.

## Rebuilding

The figures are sculpted as solids (`source/sculpt.py`) and drawn in Blender (`bpy` from PyPI, with `scikit-image`). `OUT` is the folder, `FONT` a TTF of Archivo Black, `SCULPT_CACHE` where finished solids are kept, `DRAFT=1` a quick look.

1. `python source/studio.py people hero faces lineup poses wear`, and the same for `beasts` and `machines`.
2. `python source/arena.py people balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16`, and the same for the others. The sets are round 3's own.
3. `PICS=<out>/people FRAMES=<frames>/people node ../round-3/source/capture.mjs balance ring` puts the TV panels on and checks the text, once per direction.
4. `PICS=<out> FRAMES=<frames> node source/build.mjs` writes this file, `index.html` and the sheet. The words are in `source/words.mjs`.
