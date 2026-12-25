# Party games: the Joulz cast, round two

**Not chosen. None of the five passed: they read as robots, cyborgs and aliens. [Round three](../cast-3/README.md) replaces them.**

Mockups only: no app code. Captain Joulz is exactly as signed, and Ohm is exactly as you liked him. Everyone else is new from the suit up. Twelve designs for five heroes. Open `index.html`, or [the one sheet](sheets/the-cast-2.jpg).

## Static: the rival

1. **Split.** The Captain’s own helmet, broken in half. White armour, cracked, with red light coming through. The helmet is the Captain’s shape split down the middle, with the halves out of line. His bolt is snapped in two, and the cape is black outside and red inside.
2. **Crown.** He wants to be king. Blood-red lacquer from neck to boot. A black mirror where a face should be, a crown of lightning, a blade on each arm, and one wing of broken bolts. The other wing has been snapped off.
3. **Overcoat.** In no hurry at all. A long red leather coat with the collar turned up, black armour on the chest and shoulders, and a chrome mask with no eyes. Three cuts across it glow.

**My pick:** Crown. He looks like he already thinks he’s won, and nobody else in the cast is that red, that sharp or that rude. Split is the safer choice if you want people to think of the Captain first.

## Spark: the sprinter

1. **Slipstream.** Built like a racing bike. A white suit with black panels, lime armour, and a long pointed helmet with one sheet of black glass. Two jets on her back and one on each calf, all lit.
2. **Blades.** Nothing below the knee but speed. A liquid-chrome suit with lime light running through it. Carbon running blades for legs, a chevron visor, and a plume of green fire off her helmet.

**My pick:** Blades. You know she’s the fast one from her feet alone, and her plume shows which way she’s going.

## Flux: the magnet

1. **Halo.** A sunburst made of blades. Pearl armour over a deep violet suit. Fourteen blades hang in the air behind her, and more float round her hips. None of them touch her, and neither do her feet touch the floor.
2. **Orbit.** Her hands aren’t joined on. A suit like oil on water, blue to violet to pink as she turns. Her shoulders and forearms float free with light in the gaps, and two chrome rings turn round her.

**My pick:** Halo. It’s the most beautiful of the twelve and the easiest to spot from the sofa.

## Ember: the forge

1. **Hot rod.** Half engine. Candy-orange car paint over dark leather, with black flames painted on. Six chrome exhausts sweep off her back, hot at the ends, and her helmet has a radiator grille for a mouth.
2. **Furnace.** Don’t shake her hand. Black iron, with a furnace door for a chest. Her arms and legs run from cold black to glowing hot. A welder’s mask, two chimneys, and her head is on fire.
3. **Firewalker.** Walks into the fire on purpose. A crumpled silver heat suit under orange armour, a copper mirror for a visor, two tanks on her back and a burner on one arm.

**My pick:** Furnace. It keeps the forge idea and loses the samurai: no crest, no skirt, no lacquered plates. Beside Ohm she’s the same weight and nothing like him.

## Coil: the patient one

1. **Tower.** Charging. Give him a second. Deep blue enamel on a white suit, silver wire wound round his arms, and springs of light behind his calves. A lightning coil stands up off his back, and it’s live. Three round lenses for a face.
2. **Shade.** Nobody’s sure there’s a face. A deep blue hood with nothing inside it but one ring of light. Silver armour on a slate suit, and a long cloak made of blue light that you can see through.

**My pick:** Tower. The lightning over his head says what he is before you’ve looked at the rest of him.

## In the games, in your colours, as a ghost

The two arenas are exactly as you passed them. With 16 playing, four people have picked the Captain, three Static and three Spark, on purpose. Each wears their own colour on the armour and stands in a ring of it.

The suit, the helmet, the light and the shape stay theirs. The main armour turns your colour, the metal edges take your card frame, and the ring underfoot is yours. So Static is always the one with the crown, whoever plays him.

The signed Downhill screen, with nothing on it changed. The Captain is you. Static is a friend’s best run, skiing it again beside you: the same model, see-through and red, crown and all.

## What I think

**Build the Captain, Static (Crown) and Ohm first.** The hero, the one to beat, and the wall.

**Sell Flux (Halo) first.** She’s the one people will ask about when a friend turns up as her.

**The designs you don’t pick aren’t wasted.** Each could be a second outfit for the same character later, such as Static in his overcoat.

## Worth knowing

- **Names still need a search.** Static is the riskiest, because a well-known comic already has an electric hero called Static. Null is a spare.
- **Looks to have checked, too.** A head on fire and a magnet in violet are both old ideas in comics. These two are drawn well away from the famous ones, but have your adviser look before selling them.
- **Hats.** Crown, Blades and Furnace have something on their heads already. If someone puts a hat on, the crown, plume or flames would come off.
- **Peach players wear copper.** Peach plates looked like bare skin from a distance, so that one colour is painted deeper on the armour. The ring and score tile stay peach.
- **Pictures, not a build.** The flames, the see-through cloak and the mirrored metal would need simpler versions to run live on a TV.
- **The shop doesn’t sell characters, hats or trails yet.**
- **Everything is modelled in Blender.** No picture was generated.

## Earlier rounds

[Round one of the cast](../cast/README.md), where only the Captain and Ohm passed. Not chosen: [Contenders, Heavyweights and Bruisers](../characters/README.md).

## Rebuilding

The skeleton, the Captain (his signed source) and Ohm come from `../cast/source/`. This round adds `source/kit.py` (how plates, shards and flames are cut), `source/paint.py` (the materials), `source/designs.py` (the twelve), `source/finishes.py` (what each is made of) and `source/stances.py`. Blender is `bpy` from PyPI, with `scikit-image` and `scipy`. `OUT` is the folder, `FONT` a TTF of Archivo Black, `SCULPT_CACHE` where finished solids are kept, `DRAFT=1` a quick look.

1. `python source/studio.py lineup shapes shapesall wear options-<character> close-<design> poses-<design>`
2. `python source/arena.py balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16`. The sets are round 3's own.
3. `PICS=<out> FRAMES=<frames> node ../round-3/source/capture.mjs balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16` puts the TV panels on and checks the text.
4. `python source/ghost.py tuck`, then `python source/ghost.py put <signed Downhill frames> <out>/ghost/on`.
5. `PICS=<out> FRAMES=<frames> node source/build.mjs` writes this file, `index.html` and the sheet. The words are in `source/words.mjs`.
