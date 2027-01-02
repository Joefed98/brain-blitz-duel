# Party games: the Joulz cast, round four

I dropped every old name but Ohm, and went back to the Captain’s. A joule is a unit of energy, so his squad are units of electricity and magnetism: the volt, the ohm, the amp, the farad and the gauss. Each one’s power is what their unit really does, and each visor takes its shape from that unit. Open `index.html`, or [the one sheet](sheets/the-cast-4.jpg).

**One unit.** They share the same boots, gloves, belt and hexagon bolt badge, and a stencilled number. Each one’s power sits somewhere you can see: four carry charge cells of caged glass, brass and stored light, and Amp has a dynamo that spins as she runs.

**Built for every game.** Nobody carries anything in their hands, so they can grip a vine or shove a rival. Each backpack is different, because in games like Roofbound you only see their back. Only Farad wears cloth, and it streams behind him.

## The three to show players first

1. **Farad.** Every hero needs someone to beat. He’s the Captain’s opposite, and the one people will pick to wind up their friends.
2. **Volta.** She looks best where our games are busiest: in the air. The V, the plait and the springs read even at thumbnail size.
3. **Ohm.** You already liked him, and he’s the easiest to spot in a room of 16. He also gives the first three a big man, a tall woman and a villain.

## Volta

The volt: pressure. She only goes up.

Tall and long in the leg, in cobalt blue plates. Her visor is a V, running from her brow to her chin. A thick plait of cable runs from her helmet.

**Kit:** A spring and ram up the back of each calf, wound tight before a jump. A winch on her back throws a line. Three charge cells on a strap across her chest.

**At home in:** Grappler and Moon Climb.

## Ohm

The ohm: resistance. Nothing gets past him.

The big man you liked, rebuilt. Bottle green plates and stacked cream porcelain on his shoulders, the same insulators that hang on a pylon. His visor is the ohm sign itself, arched over a nose guard.

**Kit:** Four porcelain resistors on his back. One charge cell in the middle of his chest.

**At home in:** Ring Out.

## Farad

The farad: charge held back. The Captain gives his charge away. Farad keeps it.

The rival, in place of Static. Crimson over black, with a long split coat. His main plates are two sheets with light trapped between them. His visor is two bars, one over the other, which is the sign for a capacitor.

**Kit:** Six tall charge cells across his back, always full.

**At home in:** Night Shift, and wherever the Captain is.

## Amp

The ampere: current. She has never stood still.

The smallest and lightest, in racing orange with a white stripe. A teardrop helmet with a tail fin. Her visor is the dial of a meter, needle and all.

**Kit:** A dynamo on her back that charges as she runs. A blade behind each calf.

**At home in:** Roofbound.

## Gauss

The gauss: magnetism. She walks on the outside of ships.

A proper pressure suit: off-white shells over violet, ribbed at every joint, with worn copper edges. The widest visor in the squad, behind two bars bent like the field round a magnet.

**Kit:** A copper-wound lifting magnet over her shoulders, and magnetic boots.

**At home in:** Spacewalk.

## In the games

- **Grappler.** Drawn flat with an ink line, as that game draws the Captain. The trail takes their light.
- **Moon Climb.** Feet and a hand on the wall, looking back over a shoulder.
- **Roofbound.** From behind, where the backpack does the work of a face.
- **Spacewalk.** Pixels the same size as the game’s own, with its two outlines. The head is a little larger so the visor reads.
- **Ring Out.** With 4 and with 16 on the TV.

## What you buy

What you buy is the shape, the helmet, the visor and the light. What you already own goes on top: your colours on the plates, your card frame on the brass, your trail, and your ring underfoot.

## Worth knowing

- **The Captain is unchanged,** and beside this squad he now looks the cleanest of the six. I’d offer a battle-worn finish for him, with the same chips and dust. That’s your call, so I haven’t drawn it.
- **Nothing is copied from your picture.** I took the weight, the layers and the wear. I kept away from its olive green and amber visor together, its helmets and its markings.
- **Names need a search.** They’re all units of measurement, but Volta, Gauss and Ampere are also company or product names, so ask your adviser before you sell one.
- **Pictures, not a build.** The figures are set into the signed looks of each game by hand. Each one needs a lighter model to run live, and nobody has played these.
- **The shop price is a stand-in.** The shop doesn’t sell characters yet. I used today’s Legendary price.
- **Everything is modelled in Blender.** No picture was generated.

## Earlier rounds, not chosen

[Round three](../cast-3/README.md), better but still not what Joe wanted. [Round two](../cast-2/README.md). [Round one](../cast/README.md). [Contenders, Heavyweights and Bruisers](../characters/README.md).

## How it is made

`source/`: `forge.py` cuts plate from outlines and bends it to the body, `unit.py` is the kit they share, `squad.py` is the five, `coats.py` and `finish.py` the paint and wear, `poses4.py` the poses. `studio4.py`, `sprites4.py` and `ring4.py` draw them in Blender. `toon.py`, `games.mjs` and `others.py` set them into the signed games, `phones.mjs` draws the ghost and the shop card, and `build.mjs` makes this page and the sheet.
