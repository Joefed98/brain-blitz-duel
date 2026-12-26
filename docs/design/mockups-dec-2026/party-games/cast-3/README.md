# Party games: the Joulz cast, round three

**Not chosen: better, but still not what Joe wants. [Round four](../cast-4/README.md) replaces it.**

Ten new designs, two for each of the five. Every one is a person in armour, built on the Captain’s own signed body. Their power is in kit they wear, never in the body. Mockups only: nothing here is built. Open `index.html`, or [the one sheet](sheets/the-cast-3.jpg).

Light shows in three places only: the visor, the chest and the piece of kit. Their hands stay empty, so they can still shove.

## Static: the rival

1. **Duellist.** Never lost a fair fight. Doesn’t fight fair. White plates over an oxblood suit, with the Captain’s bolt snapped in two on his chest. The visor dips to a point, a blade of a crest runs back off the helmet, and he wears a half cape on one shoulder. **Kit:** A sabre at his hip with a line of red light down it.
2. **Commander.** He’s already read your file. Black armour with crimson chest plates, under a long crimson leather coat with the collar turned up. A sharp, pointed red visor. **Kit:** Two shock batons, crossed on his back.

**My pick:** Commander. The Captain has a cape and stands in the open. Static has a long coat, a turned-up collar and two weapons on his back. You can tell he’s the rival from the outline alone.

## Spark: the sprinter

1. **Racer.** Quick off the line, quicker off the ground. A white race suit with a black stripe, lime plates, and a visor that runs from ear to ear. Three chevrons on the chest. **Kit:** A jump pack with two short jets and a pair of small wings.
2. **Runner.** First there. Every time. A black suit with lime piping and light lime plates. A white rally helmet with a peak, and a lime scarf. **Kit:** Spring-steel heels strapped behind her calves.

**My pick:** Runner. The scarf shows which way she’s going, and the sprung heels tell you what she’s for.

## Flux: the magnet

1. **Navigator.** Nothing touches her unless she lets it. Pearl plates over a violet suit, a tall split collar and a long violet panel down the front. One curved sheet of visor covers the whole face. **Kit:** A six-sided field shield on her left arm.
2. **Engineer.** If it’s metal, it’s hers. Violet plates over a charcoal suit, a six-sided visor, and one slot of light down the chest. **Kit:** A huge horseshoe magnet on her back, standing up behind the helmet.

**My pick:** Navigator. Pearl on violet is the smartest suit of the lot, and nobody else carries a shield.

## Ember: the forge

1. **Breacher.** Doors are a suggestion. Heavy orange plates over a dark brown suit, a square visor, and a welder’s face plate pushed up on her brow. A lit hexagon on the chest. **Kit:** A two-handed hammer across her back.
2. **Firefighter.** Walks in when everyone else walks out. A tan canvas fire suit with reflective bands under orange plates, a brimmed fire helmet, and a breathing mask with two filters. **Kit:** Two air tanks, and a cutting torch at her hip.

**My pick:** Breacher. A welder’s plate and a hammer say forge straight away, and nothing about her says samurai any more.

## Coil: the patient one

1. **Marksman.** One shot. He can wait. Blue plates over a grey suit, a hood pulled up over the helmet, and a short cape across one shoulder. A narrow visor with a sight that folds down. **Kit:** A long rail launcher slung across his back.
2. **Charger.** Give him a second. Then stand back. Bright blue plates over a navy suit, a wide visor, a radio mast and a round target on the chest. **Kit:** A wound power drum behind his shoulders, wired to a launcher on his right arm.

**My pick:** Marksman. The hood and the long rail make the best outline of the ten, and they say patient without a word.

## Ohm and the Captain

**Ohm.** I checked him against your rule, and he did lean towards a machine: a porthole for a face, no neck, and twice anyone’s width. Now there’s a big man in there. You can see his neck, the helmet is a real helmet with a wide caged visor, and he’s a little narrower. Still the green plates, copper edges, three bars of light and the biggest shoulders in the squad.

**The Captain.** His own signed model. Every suit here is built on his body: same height, same proportions, same woven cloth under the plates.

## In Ring Out

Ring Out is as you passed it, with the 4-player camera tipped up a touch so nobody sits behind the title. These are my suggested five with the Captain and Ohm. With 16 playing, four people have picked the Captain and two have picked each of the others, on purpose. The plates turn the player’s colour, and so does the ring underfoot. The helmet, the outline and the visor light stay the character’s.

## Worth knowing

- **Names still need a search.** Static is the riskiest, because a well-known comic already has an electric hero called Static. Null is a spare.
- **The kit is for show.** The sabre, batons, hammer and launcher stay on their backs and hips. No game here uses a weapon, but they may matter for an age rating, so ask your adviser.
- **Hats.** The Commander, Runner, Breacher, Firefighter and Marksman already have a peak, brim, plate or hood. It would come off when a player wears a hat.
- **Pictures, not a build.** Each one needs a lighter model to run live on a TV, and nobody has played these.
- **Second outfits.** The five designs you don’t pick could be sold later as another outfit for the same character.
- **Everything is modelled in Blender.** No picture was generated.

## Earlier rounds, not chosen

[Round two of the cast](../cast-2/README.md), which read as robots, cyborgs and aliens. [Round one](../cast/README.md), where only the Captain and Ohm passed. [Contenders, Heavyweights and Bruisers](../characters/README.md).

## Rebuilding

The Captain's body and signed source come from `../cast/source/`, and the plate tools from `../cast-2/source/kit.py`. This round adds `source/squad.py` (the eleven suits), `source/cloths.py` (what each is made of), `source/moves.py` (how they stand and move), `source/crew.py` (puts them together), `source/studio3.py` and `source/ring3.py`. Blender is `bpy` from PyPI, with `scikit-image` and `scipy`. `OUT` is the folder, `FONT` a TTF of Archivo Black, `SCULPT_CACHE` where finished solids are kept, `DRAFT=1` a quick look.

1. `python source/studio3.py lineup shapes back close-<design> poses-<design>`
2. `python source/ring3.py ring/tv-4 ring/tv-16`. The set is round 3's own.
3. `PICS=<out> FRAMES=<frames> node ../round-3/source/capture.mjs ring/tv-4 ring/tv-16` puts the TV panels on and checks the text.
4. `PICS=<out> FRAMES=<frames> node source/build.mjs` writes this file, `index.html` and the sheet. The words are in `source/words.mjs`.
