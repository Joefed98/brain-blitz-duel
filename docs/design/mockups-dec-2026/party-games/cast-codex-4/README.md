# Joulz squad · 04

[Standing together](01-squad.png) · [Finish close-ups](02-finishes.png) · [40 px in play](03-in-play.png) · [Dark-matter loop](04-dark-matter.webp)

Start with **03 at 50% zoom**. Look across a row to follow one player, or down the Downhill column to see which suits you recognise without the visor. The three PNGs are 2×. The studio line uses one scale. Each small test fits the entire pose, including kit, into 80 image pixels vertically.

| Soldier | [Helmet, kit and build](../cast-codex-3/README.md) | What to look for |
| --- | --- | --- |
| Switch | H1 K2 B1 | Ruby lacquer over a dark carbon weave. The short black cape trails off one shoulder. |
| Luna | H3 K1 B2 | Pearl ceramic and copper frame a round canopy. Twin cells widen the back. |
| Bank | H8 K4 B4 | Gold tread plate catches light across a square collar and an oversized charging cuff. |
| Veil | H6 K8 B2 | A field ring echoes the arch of the helmet. Two layers of violet light move in opposite directions under a glossy shell. |
| Relay | H7 K5 B2 | Jade titanium flashes mint along the edges. Three staggered aerials rise above one shoulder. |
| Surge | H12 K7 B3 | Sapphire steel and a wide delta brow lead into swept fins that form a V from behind. |

My strongest reads are **Bank** for weight, **Veil** for the open circle and **Switch** for the trailing cape. Relay is the hardest to spot against Grappler’s green. A thin bright edge on the lit side helps all seven figures in the two darker games. On snow the dark outline does the work.

## How to rebuild

Run `bash build.sh` here with Blender 4.3.2 and the [round two Python dependencies](../cast-codex-2/README.md). [poses.py](poses.py) poses the [signed Captain](../cast/source/captain/). [forge.py](forge.py) fits the [round three armour](../cast-codex-3/picks.py), builds the materials and ski kit, and renders in Cycles. The four-second loop uses 40 Blender frames with a fixed camera and lights.

[display.py](display.py) places the rendered figures over crops from [Grappler](../../../action-redesign/grappler.webp), [Moon Climb](../../../action-redesign/moon-climb.webp) and [Downhill](../../../../../screenshots/downhill-build-dec-2026/downhill-sheet-390x844.png). These are design composites. No app code changed or device tests ran.
