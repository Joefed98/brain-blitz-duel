# Joulz · Arcade studies

**[Round two · Four-way review for 32 games](second/README.md)** · [Download the new gallery and seven motion studies](https://raw.githubusercontent.com/Joefed98/brain-blitz-duel/codex/arcade-ultimate-art/docs/arcade-atlas/second/Joulz-Round-Two.zip)

## Round one

[Download the offline gallery](https://raw.githubusercontent.com/Joefed98/brain-blitz-duel/codex/arcade-ultimate-art/docs/arcade-atlas/Joulz-Arcade.zip) · [Detailed rankings](scores.md) · [Evidence](#evidence)

Extract the ZIP and open **index.html** to switch sizes, compare states and play the five Canvas studies. Or open any game below for the comparisons on GitHub.

[Hover](hover.md) | [Moon Climb](ricochet.md) | [Grappler](swing.md) | [Pinball](pinball.md) | [Coral Pop](bubble.md)
---|---|---|---|---
[![hover](images/hover/cnormal-390.webp)](hover.md) | [![ricochet](images/ricochet/cnormal-390.webp)](ricochet.md) | [![swing](images/swing/cnormal-390.webp)](swing.md) | [![pinball](images/pinball/cnormal-390.webp)](pinball.md) | [![bubble](images/bubble/cnormal-390.webp)](bubble.md)

### Build Moon Climb and Hover first

Moon Climb has the clearest silhouette in the new collection. The highest return is Hover, up 33 points. Its pilot, wake and heat shields make the timing window visible even without animation. Both can be tested with layered Canvas art before any renderer migration.

Grappler needs a hand-to-rope alignment test. Coral Pop needs the short tank tested at maximum density. Pinball is the one hero I would fund as a genuine 3D table, with a locked camera. Bonk is my reserve choice.


### Keep the best work

Roofbound leads the current build at 90. Keep its camera and hero. Keep Mahjong’s faces and Free Cell’s open cards. Both Roofbound and Mahjong lose three points in my alternatives. Gemstone earns a local ice revision.

The least successful approved choices are Hover’s luminous posts, Rainbow Bridge’s white birds on white clouds and the blurred landscape in Pull! Replace those worlds. Iron Wall ranks last on B, though the approved townscape has yet to land there.

## Retro

| Game | Direction | Current | Proposed | Change |
|---|---|---:|---:|---:|
| [Hover](hover.md) | Saffron orbit | 60 | 93 | +33 |
| [Breaker](breaker.md) | Polar fracture | 73 | 80 | +7 |
| [Pinball](pinball.md) | Tiger Club | 75 | 93 | +18 |
| [Blockzone](blockfall.md) | The escapement | 67 | 77 | +10 |
| [Meteor](snake.md) | Little solar dragon | 78 | 85 | +7 |
| [Fission](burst.md) | The alchemist | 66 | 81 | +15 |
| [Spacewalk](cross.md) | Customs at midnight | 77 | 83 | +6 |
| [Wavefront](wavefront.md) | Scarab fleet | 78 | 87 | +9 |
| [Rally](rally.md) | Cold court | 60 | 74 | +14 |
| [Tempo](beat.md) | Mechanical keys | 60 | 80 | +20 |

## Action

| Game | Direction | Current | Proposed | Change |
|---|---|---:|---:|---:|
| [Grappler](swing.md) | The flooded temple | 70 | 95 | +25 |
| [Moon Climb](ricochet.md) | Vermilion ascent | 85 | 96 | +11 |
| [High Rise](skyline.md) | Blue hour | 73 | 86 | +13 |
| [Roofbound](flip.md) | Kiln run | 90 | 87 | -3 |
| [Orbit](orbit.md) | Perihelion | 75 | 84 | +9 |
| [Iron Wall](bastion.md) | Sun gate | 55 | 81 | +26 |

## Strategy

| Game | Direction | Current | Proposed | Change |
|---|---|---:|---:|---:|
| [Gemstone](matchup.md) | The lapidary | 79 | 81 | +2 |
| [Coral Pop](bubble.md) | Puffer’s grotto | 82 | 94 | +12 |
| [Rainbow Bridge](inkbridge.md) | Windmill weather | 62 | 88 | +26 |
| [Tilt](tilt.md) | The navigator | 72 | 85 | +13 |

## Cards & Board

| Game | Direction | Current | Proposed | Change |
|---|---|---:|---:|---:|
| [Free Cell](freecell.md) | Admiralty deck | 73 | 77 | +4 |
| [Summit](tripeaks.md) | The last traverse | 75 | 83 | +8 |
| [Five Hands](fivehands.md) | The red room | 66 | 77 | +11 |
| [Mahjong Solitaire](mahjong.md) | Crane pavilion | 80 | 77 | -3 |

## Puzzle engines

| Game | Direction | Current | Proposed | Change |
|---|---|---:|---:|---:|
| [Bonk](whack.md) | Harvest fair | 77 | 91 | +14 |
| [Tenfall](tendrop.md) | Clockwork arithmetic | 71 | 82 | +11 |
| [Pull!](clayshoot.md) | Heather light | 61 | 84 | +23 |
| [Minefield](minesweeper.md) | Chart room | 74 | 78 | +4 |

## Sports

| Game | Direction | Current | Proposed | Change |
|---|---|---:|---:|---:|
| [Crazy Golf](minigolf.md) | The mill garden | 72 | 77 | +5 |
| [Cue Ball](pool.md) | Midnight billiards | 75 | 84 | +9 |
| [Curl Champ](curling.md) | House lights | 63 | 82 | +19 |
| [Apex](racing.md) | Riviera grand prix | 76 | 88 | +12 |

## Evidence

Baseline. The first integration pull was e4781e703429a16ddcc1879c77dbf4266a92e275. During capture the head advanced to 9eec407643e6ab834bf62c06c343b1a74323cd6c. I reviewed that revision and verified the intervening diff was confined to release-review documents. The captured application code is identical. The handover trail is the consolidated release manifest, batch-three checkpoint, category review notes, design rules, project guide, master plan and the gallery revisions below.


Inventory. The catalogue and group lists give 28 active Arcade titles plus Bonk, Tenfall, Pull! and Minefield in puzzle categories. The 23 requested games are joined by Tilt, with a gated 3D pilot, and eight active games with gallery targets outside the integrated art passes. These are Rally, Tempo, Orbit, Iron Wall and the four Sports games. Retired entries are excluded. Pull! counts once.


A. Original HTML studies rendered at the two phone viewports, or the corresponding Sports gallery frames reduced from double density. Each repeats across pressure modes. Sports uses Apex round 2 gameplay and the round 3 candidates for the other games. Only Apex has explicit Sports approval in the available gallery. A clock, sample score or pose in A is independent of B.


B. Real practice stages in headless Chromium with the repository’s local harness, simulated network and seed 41. Normal and Expert deals, including opening moments and captures after input. Expert indicates difficulty, not a guarantee of a late-game state. Pull! uses the review harness’s 3D switch. Tilt shows the default plus a separate pilot comparison. For Hover’s pressure view I used the native Expert mid-run frame from the repository’s Retro review sheet. Its game renderer and stage match the integration revision. The captures represent browser rendering, not hardware tests.


C. Original generated environment and sprite artwork combined with custom Canvas drawing at double density, downsampled to the specified dimensions. All comparison frames are WebP. Ordinary and pressure are composed examples. They illustrate the mechanics, not validated deals or replays. Counts, poses, hit areas and layouts are illustrative. The five optional motion sketches move individual Canvas elements. Their victory and alternate frames are static studies at 390 × 844.


Delivery assumptions. Effort is combined artist and engineer person-weeks for a polished visual pass. Extra compressed downloads are per game, lazy loaded and estimated, not measured builds. Keep simulation bounds, score logic, accessible inputs and replay timing unchanged. Preserve the actual menu, live counters, mode-specific prompts and safe areas when porting. Target 44 px for controls outside dense boards and verify small cells on hardware. Use shape as well as colour, hold a crisp contact frame instead of flashing, and skip motion on reduced settings. Each preview is opt-in and scrubbable.


Rendering decision. Prototype real 3D for Pinball, Tilt, Apex, Curl Champ, Cue Ball and Crazy Golf. Roofbound can use a projected tunnel but already works. Keep the other games primarily 2D, with optional 3D lighting or scenery behind a fixed play plane. Resolve readability in flat colour first.

- [Action · a625268737e966e032b9dfa386a986a4ac92e06e](https://github.com/Joefed98/brain-blitz-duel/tree/a625268737e966e032b9dfa386a986a4ac92e06e/docs/mockups)
- [Cards · 8d4890fc56eca2453ff9c301bee01e041e451b0a](https://github.com/Joefed98/brain-blitz-duel/tree/8d4890fc56eca2453ff9c301bee01e041e451b0a/docs/mockups)
- [Logic · b8d35c7e103d54cf73cf66cb21b9e8d058db556b](https://github.com/Joefed98/brain-blitz-duel/tree/b8d35c7e103d54cf73cf66cb21b9e8d058db556b/docs/mockups)
- [Retro · 6bcf68e746b57dbd0cf5ed831b1c32de8caebbd8](https://github.com/Joefed98/brain-blitz-duel/tree/6bcf68e746b57dbd0cf5ed831b1c32de8caebbd8/docs/mockups)
- [Speed · 2eb5761b39c765f40fc1dddc11dad7e3a4aacd5c](https://github.com/Joefed98/brain-blitz-duel/tree/2eb5761b39c765f40fc1dddc11dad7e3a4aacd5c/docs/mockups)
- [Sports · 95b3fd90941801bbcf44e2572c09d78ebe022caf](https://github.com/Joefed98/brain-blitz-duel/tree/95b3fd90941801bbcf44e2572c09d78ebe022caf/docs/mockups)
- [Strategy · eb724174620ef7bd150ecff67dfc14437ae49562](https://github.com/Joefed98/brain-blitz-duel/tree/eb724174620ef7bd150ecff67dfc14437ae49562/docs/mockups)
