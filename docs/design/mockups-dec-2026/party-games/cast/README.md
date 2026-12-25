# Party games: the Joulz cast, round one

**Only Captain Joulz and Ohm passed. [Round three](../cast-3/README.md) replaces the other five.**

Mockups only: no app code. Seven heroes from one world: Captain Joulz as signed, and six new ones. A player picks one, and it is them in the party games and their ghost in the others. Open `index.html`, or [the one sheet](sheets/the-cast.jpg). [Off Balance and Ring Out](../round-3/README.md) are exactly as Joe passed them.

## Captain Joulz

**The hero.** Stands like the job is already done. His signed model, untouched: black suit, pilot helmet, cyan visor, gold bolt, gold cape. Everyone else was drawn to stand beside him. He’s the one everybody knows, so he’s the one everybody starts with.

## Static

**The rival.** The Captain’s bolt, snapped in two. The Captain turned inside out: a bone-pale helmet and chest where his are black, slit eyes for a visor, one horn broken off, and a torn cape off one shoulder. He stands side-on with his chin down. He’s the one you pick to annoy your friends.

## Spark

**The sprinter.** Gone before the whistle. The lightest of them. Swept-back helmet with two fins, blades down her arms and legs, and a long scarf that is always behind her. She never has both feet down. She looks fast standing still.

## Ohm

**The wall.** You run into him. He doesn’t notice. Twice as wide as anyone. His head sits down inside his armour, his porthole visor is framed in a copper horseshoe (the sign for ohms), and his fists are as big as his helmet. Nobody wants to see him coming.

## Flux

**The magnet.** She never touches the floor. Tall and thin, with a smooth helmet and a kite-shaped visor. A broken ring floats behind her head, her shoulders float off her body, and rings circle her wrists. She’s the strangest and the most elegant.

## Ember

**The forge.** One big fist, and no hurry to use it. Strong and square, in a welder’s mask with a letterbox visor and a glowing grille. Smith’s apron, a chimney on her back, a furnace in her chest, and one gauntlet far bigger than the other. She looks like she made her own armour.

## Coil

**The patient one.** Waiting for you to blink. Low and hooded, under a short cloak, with two round lenses for eyes and a coil of light wound round his arm, ready to let go. He’s the quiet one people get attached to.

Your five names are all here. I added Coil because nobody else crouches, wears a hood or glows blue, so he fills a shape the others leave empty.

## Make it yours

- **Always theirs:** The black suit, the shape, the helmet, the visor and the colour of the light. That’s how you know it’s Ohm.
- **Always yours:** The plates and the cloth take your colours, every metal edge takes your card frame, and you add a hat and a trail. That’s how you know it’s you.

## When several people pick the same one

The Captain keeps his gold cape whoever plays him. His shoulders, arms and legs turn your colour, and so do the hem of the cape and the ring under his feet.

- **Your colour is on the character**, front and back, and nobody else in the room has it.
- **The same colour is under your feet**, in a ring edged with your card frame.
- **The same colour is on your tile** in the score strip, next to your profile picture and name.
- **For the first three seconds, and whenever you tap your phone,** your name stands over your head, as in this picture.

## As a ghost

This is the signed Downhill screen, with nothing on it changed. The Captain is you. Static is your friend’s best run, skiing it again beside you: the same model, see-through, in his own red, with no shadow.

## What I think

I’d build **the Captain, Static and Ohm first**. The Captain is the hero, Static gives everyone someone to beat, and Ohm is the shape nobody can mistake. Those three prove the idea.

**Flux is the one I’d sell first.** She looks the least like anyone else, so she’s the one people will ask about.

## Worth knowing

- **Names need a search before anything is sold.** Static is the riskiest, because a well-known comic already has an electric hero called Static. A spare name is Null. Spark, Ohm, Flux, Ember and Coil are everyday words that other games may use too.
- **Flux is kept clear of a famous magnet villain:** no cape, no helmet like his, and none of his colours together.
- **Hats and trails aren’t in the shop yet.** Card frames and colours are. Characters to own would be new to the shop as well.
- **In the 16-player pictures** four people picked the Captain, three picked Static and three picked Spark, on purpose, to test the worst case.
- **These are pictures, not a build.** A TV would need lighter models of each one, and so would a phone for the ghosts.
- **Off Balance and Ring Out are exactly as you passed them.** Only the players changed.
- **Everything is modelled in Blender.** No picture was generated.
- **Not in this round:** the other six games keep their round 3 characters until the cast passes.

## Not chosen

[Contenders, Heavyweights and Bruisers](../characters/README.md), turned down on 25 December 2026.

## Rebuilding

The Captain is his signed source, copied unchanged into `source/captain/` from `claude/looks-foundations-dec24` (`scripts/three-art/captain/`). The others are sculpted as solids on the same skeleton (`source/body.py`, `source/heroes.py`) and drawn in Blender (`bpy` from PyPI, with `scikit-image`). `OUT` is the folder, `FONT` a TTF of Archivo Black, `SCULPT_CACHE` where finished solids are kept, `DRAFT=1` a quick look.

1. `python source/studio.py lineup shapes wear same close-<who> poses-<who>`
2. `python source/arena.py balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16`. The sets are round 3's own.
3. `PICS=<out> FRAMES=<frames> node ../round-3/source/capture.mjs balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16` puts the TV panels on and checks the text.
4. `python source/ghost.py tuck`, then `python source/ghost.py put <signed Downhill frames> <out>/ghost/on`. The signed frames are `docs/design/signed-dec-2026/downhill/look/full-set/frames/` on `claude/signed-pack-dec24`.
5. `PICS=<out> FRAMES=<frames> node source/build.mjs` writes this file, `index.html` and the sheet. The words are in `source/words.mjs`.
