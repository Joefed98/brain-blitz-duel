# Selected art · 27 December

[Draft PR 1008](https://github.com/Joefed98/brain-blitz-duel/pull/1008) builds on the [batch at 7f8192d7a](https://github.com/Joefed98/brain-blitz-duel/commit/7f8192d7a). These are the before and after pictures for Joe’s picks from the [second look](../second/). The [inventory](../README.md) records the previous drawings and where they appeared.

## Review sheets

Each pair shows the previous batch on the left and the new WebPs on the right. Open the PNG at 100% for the 16 px samples under each picture. The balance sheet uses a common 132 px display area for the largest export and enlarges the smaller exports for comparison. The other sheets use the native file dimensions.

| Sheet | What to look for |
| --- | --- |
| [Balances, stars and pass rewards](balances.png) | Sunburst in brighter yellow gold, Peridot Cell with a light green lower edge, Cut Gold, brass ticket, sapphire freeze and Ice and Silver title |
| [Competitive badges](competition.png) | The five rarities progress from copper to jade, red, violet and cyan. Count the lights under the mark from one to five. |
| [Crew 1](crew-1.png) · [Crew 2](crew-2.png) · [Crew 3](crew-3.png) · [Crew 4](crew-4.png) | All 32 default looks, from Captain Joulz to Orbit |
| [Finishes](finishes.png) · [Gems](gems.png) | All seven finishes and ten gems on the same pilot |

![Balances and pass rewards](balances.png)
![Competitive badges](competition.png)

## What changed

- The shared Coin and JoulesBolt components and the Shop and pass use the same two renders. Ticket, freeze and title now have their own pictures. The small ticket has a one-pixel inset at 1×.
- The shared star icon, earned level stars, Daily, reveal effects, passed meter marks and the live and shared player cards use Cut Gold. Unlit slots, the Expert crown, legacy three-metal tiers and in-game pickups keep their previous meanings and drawings.
- Lightning Strikes and Top 500 have polished black faces, cyan metal, a bright crown, paired arcs and glints. The effect is baked into the render. There is no new movement or reduced-motion dependency. The pair bypass the metal tint on both live and shared cards so even a bronze frame keeps the cyan. The separate rank emblems are unchanged.
- The five race crew helmet styles carry the 32 existing identities through tint, neon, solid finishes and gems. The other 27 pilots have their own game marks. Lightning Core’s existing streaks now fit inside its allotted space. The accessory, named special edition and guest icons remain separate. Eighteen Shop previews that show a pilot were rebuilt.
- Ownership and balances still come through the same server paths. No changes to prices, rewards, eligibility, scoring, unlocks, equipment selection, server code or bun.lock. No new HTML payload is created on render.

## Delivery size

Only files added or replaced in the app are counted. The PNG review sheets and Blender inputs stay outside the app.

| Group | Files after | Before, bytes | After, bytes |
| --- | ---: | ---: | ---: |
| Avatar art | 704 | 9,123,388 | 8,720,874 |
| Competitive badges | 11 | 73,426 | 68,180 |
| Balances, star and pass marks | 18 | 15,012 | 47,120 |
| Shop previews | 18 | 391,120 | 437,502 |
| **Total** | **751** | **9,602,946** | **9,273,676** |

The largest avatar file is 16,656 bytes. The six currency files now share a folder with twelve additional WebPs for the star and the three pass marks. The unchanged Plus files are excluded.

## Rebuilding

Run from the repository root with Blender 4.3.2, Pillow, Bun and Chromium. The Cycles scripts share the approved second-look geometry and studio. The crew renderer builds five sets of material plates and 32 visibility masks. Use a fresh render directory when changing the models. Blender 4.3 uses the glass IOR without the newer dispersion sockets. The masks remain lossless and the crew colour plates use a small grain filter and WebP quality 63.

```sh
D=docs/art/blender/dec27/selected
OUT=$(mktemp -d)
blender -b -t 2 --python-exit-code 1 -P "$D/build.py"
blender -b -t 3 --python-exit-code 1 -P scripts/identity-art/race_crew.py -- "$OUT" plates heads composite
python3 scripts/identity-art/publish_avatars.py "$OUT/heads" --px=280 --crew
python3 scripts/identity-art/publish_rewards.py "$D" --merge
bun scripts/icons-build.ts
bun scripts/shop-art.ts
bun scripts/shop-previews.ts $(ls public/shop | grep -E '^(avatar-(accessory|finish)|frame\.|celebration\.)' | sed 's/\.webp$//')
REVIEW_FILE=/tmp/Joulz-selected.html bun "$D/sheets.tsx"
```

The two publishers and three Bun builders accept `--check`. The archive reader in `sheets.tsx` needs the batch commit available locally. After an approved change to the avatar pixels, `bun scripts/identity-art-record.ts` records the new picture reference.
