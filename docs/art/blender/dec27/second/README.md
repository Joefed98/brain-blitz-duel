# Second look • Art review only

[All 53 samples at 16 px](pixels.png) · [Coin, Joules and star](mint.png) · [Crew](crew.png) · [Competitive badges](badges.png) · [Pass](pass.png)

Open a PNG at 100% zoom. Today is on the left throughout. The compact sheets show a 264 px study and a 16 px sample per option. The standalone review also has a 512 px mode. It uses the current SVGs, badge WebPs and composited default avatars as the baseline. Enlarging a current raster exposes its original resolution.

- **Joulz** keeps both mints, with the same bevel, reeded edge and sunburst under two different bolt treatments. A stays mostly gold at a glance. B has a higher contrast face at large sizes.
- **Joules** keeps B’s lime cell. C breaks the circular bezel to make room for a full-height bolt.
- **Star** A has ten broad facets and a narrow illuminated seam. B retains round one’s inset diamond under the new studio lighting.
- **Avatars** A keeps the race crew. C uses dark angular masks. Both sets show Captain Joulz, Moon Climb, Coral Pop, Spacewalk and Apex. No smiling faces in either proposal. The backplate, rim, shoulder armour, fins and headband all sit inside the disc.
- **Competitive** covers all eleven. Form follows the achievement. The same five rarity colours run across the set, with one to five lights below the mark and a crown for Legendary. The small studies use a broader field of enamel. At 16 px the colour and outline do most of the work. The lights and 500 numerals need the larger view, especially when a card tints its pins.
- **Pass** keeps A’s ticket, B’s ice crystal and both title crowns. The new ticket has registration marks, a segmented stub and a raised bolt.

These are Cycles models. The compositor uses the model’s own alpha after fog glow. The small studies render separately at 160 px for the 16 px slot. They simplify the mint engraving, brighten the portrait rims and enlarge the badge colours. All 31 designs were checked at both render sizes for transparent margins. The smallest margins were 9 px on 512 and 2 px on 160. The ten portraits also passed circular bounds. No app integration or device testing.

## Rebuild from the repository root

Blender 4.3, Python with Pillow, Bun with the project dependencies, and Chromium. The last step writes the local review HTML and native-size plates to temporary storage by default. Set OUTPUT to a file path and FULL to a directory to choose their locations.

```sh
R=docs/art/blender/dec27/second
blender -b -t 4 --python-exit-code 1 -P "$R/go.py"
SMALL=1 SAMPLES=24 blender -b -t 4 --python-exit-code 1 -P "$R/go.py"
python3 "$R/bounds.py"
bun "$R/review.tsx"
```
