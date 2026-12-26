# Joulz · Grid crew

[Line-up](lineup.png) · [Helmets](helmets.png) · [All thirty game views](in-play.png)

**Put Bank, Luna and Veil in front of players first.** Show the line-up without names, then ask players to find their pick again in the game views. Bank has the widest shoulders and narrowest window. Luna has a bright round head and a copper horizon across the glass. Veil has a dark hood and a split hem that survives the rear view. Those three give us the clearest test of whether a player can recognise their choice when the colour drops out.

## Who keeps the city lit?

When the grid goes down, the Captain calls six people who can carry a charge across the city. Every breastplate has his bolt set between two contacts. The lit bars beside the straps show the stored charge. Turn a soldier around and the cells frame the same bolt on the pack. Only the Captain wears the gold cape.

My previous round asked the player to recognise an axe, a shield or a ring. Those props would get in the way on a vine. This time each job changes the helmet, the outline of the load on the shoulders and the way the wearer stands. I took two lessons from enduring game rosters. A good choice has a shape you can draw from memory and a detail worth seeing up close. In a chase camera the back deserves as much thought as the face.

| Suit | Job and reason to choose it |
| --- | --- |
| [Switch](switch.png) | A courier who puts braking energy back into the suit. The swept red vents and dipping blue glass lean into the next jump. |
| [Bank](bank.png) | Restarts a district from a heavy reserve. The rails protecting the recessed visor echo the heavy bands on the shoulders. |
| [Luna](luna.png) | Brings stranded workers back from orbit. The white rescue suit has paired reserve cylinders, one for each traveller. |
| [Relay](relay.png) | Climbs towers to find a working signal. The long green peak keeps glare off the glass and the receivers rise above one shoulder. |
| [Surge](surge.png) | Collects charge on the roofs during storms. Twin blue fins take heat off the pack. The amber visor carries the warm colour of the roofs. |
| [Veil](veil.png) | Climbs in darkness. A violet insulating mantle covers the neck contacts and frames a pointed pink window. |

## What the game views prove

The line-up uses the same orthographic scale for all seven. The small row fits each to 40 px. View the 2× PNGs at half their pixel dimensions. Each character sheet has a portrait, full suit, ghost, shop card and five static composites. The new recruit stands on the cyan circle in the foreground of Ring Out.

| Game | Camera test and branch artwork |
| --- | --- |
| [Grappler](../../../action-redesign/grappler.webp) | 40 px, swinging with the upper hand pinned to the vine. |
| [Moon Climb](../../../action-redesign/moon-climb.webp) | 40 px, opposite profile with a raised knee. The climbing vine extends up the wall to the grip. |
| [Roofbound](../../../action-redesign/roofbound.webp) | 53 px, running away from camera. The pack gets the brightest mark. |
| [Spacewalk](../../../build-sheets-dec-2026/cross/look-easy.jpg) | 37 px, floating over the deck. This tests rendered armour in the existing pixel scene. |
| [Ring Out](../cast-3/frames/ring-tv-4.webp) | 48 px in the arena with the previous round’s opponents. |

At this size Relay loses contrast against jungle green and Veil is hardest to see over the star field. Switch and Surge are closer in silhouette in profile than in the shop. The pose is shared within each action so the differences in kit can be judged directly. These are proposed display sizes. No device, animation, collision or gameplay tests. The ghost is a treatment of the render and 800 Joules is a placeholder.

## Rebuild

From this directory with Blender 4.3.2 and Python 3.12 with numpy, scikit-image, Pillow, fonttools, brotli and opencv-python-headless installed, run in Bash.

```bash
work=$(mktemp -d)
python pose.py "$work"
bash render.sh "$work" studio-{captain,switch,bank,luna,relay,surge,veil}
bash render.sh "$work" games-{switch,bank,luna,relay,surge,veil}
python boards.py "$work"
```

[pose.py](pose.py) uses the [Captain source](../cast/source/captain/) and the branch’s pose helpers. [squad.py](squad.py) builds the six new helmets, layered armour, packs, materials and lighting in Blender and renders the figures in Cycles. The Captain uses the signed sculpt under the same studio lights. Geometry helpers and Archivo layout functions come from [the previous round](../cast-codex/). [games.py](games.py) aligns the rendered poses with the branch art. [boards.py](boards.py) assembles the sheets. No generated pictures or reference pixels are used for the characters.
