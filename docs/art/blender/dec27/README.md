# Joulz small art • Joe’s review
**[Round two • Joe’s latest review](second/README.md)**


Stage 1 on gameplay batch 1a7d8c327. For the update after the batch deploys. Only the review files live here. The Blender scene builder makes 30 Cycles studies in pairs. No changes to app assets, builders, UI, rewards, prices, saved data, tests or lockfile.

## Pick by family

Open the originals at 100% to read the small rows. Each study shows today on the left. These are representative designs for the larger sets.

| Family | A | B | My pick |
|---|---|---|---|
| [Joulz, Joules and stars](mint.png) | Milled gold coin with an ink bolt, exposed lime bolt, single faceted star | Black enamel coin with gold marks, peridot cell, diamond-set star | **A**. The three silhouettes and the solid gold disc hold at a glance. B’s coin reads like a dial and the star’s central jewel merges at 8 px. |
| [Five rarities](pins.png) | Winged shields with coloured fields | Ribbon medals with dark fields | **A**. The larger fields leave room for achievement marks. B’s dark centres have good contrast, but the ribbons compete with the wings. |
| [Four avatars](cast.png) | Race crew, distinct visors | Pocket crew, expressive eyes | **B**. The two light eyes survive the ticker. Keep A’s cyan visor for Captain if recognisability comes first. |
| [Pass symbols](prizes.png) | Warm metal with open ice crystal | Glass, silver and sapphire | **B** for the brighter ticket, **A** for the open snowflake. Both crowns risk confusion with Expert, so keep the title text prominent. |

[375 × 667](small-375.png) · [390 × 844](small-390.png). Chromium, 1 CSS px per image pixel. Only the available space differs. The art, order and test sizes are identical. These are review strips, not device captures or a proposal to change the UI. The pass row compares the separate Shop-kit drawings. Both studies bring its gold Joules bolt back to electric lime. No signed direction yet.

## Current sheets and index

[Balances, marks and star states](marks.png) · [54 permanent badges](badges.png) · [32 default avatars](avatars.png) · [Gems and finishes](variants.png) · [16 guest icons](guest.png) · [Pass](pass.png) · [78 Shop stills](shop.png) · [Other prizes and Captain](awards.png).

[Draw sites](draw-sites.csv) lists source lines, JSX inputs, parent-sized slots and shared renderers, including dormant code and galleries. [Asset index](assets.csv) gives file dimensions and current byte counts for the relevant directories including fallback and adjacent art. [Tier index](tiers.csv) maps all 90 populated cells over 60 levels to their renderer. Unpaid odd free levels have no picture. The pass sheet groups repeated pictures and uses Joe for the personalised name. Study boxes fit the drawings. The optional offline atlas includes native rasters and all 32 × 18 avatar looks at default colour and small size. It omits the combinatorial player colour permutations and holds animation still.

### Balances, rewards and stars

Sizes are CSS px. Source references below are under src. Dynamic sizes depend on the containing box, player, frame and viewport. Small samples are rounded. The index is a source audit, not a runtime census of every possible account state.

| Source and route | Sizes and use |
|---|---|
| components/app/CoinCounter.tsx → Coin, polish-layout/identity.css | Inline bolt disc. Header and desktop rail counter, Customise and ItemCard 18. ShopShelf item 16 and set 14, BundleSheet 16, BundleCard, SetCard and TryOn 20, ShopConfirm 22. PracticeChallenges 14 and 16, ChallengeRows 14. Shop uses the header balance. |
| components/shop/KitArt.tsx | Collections 34, pass coins 40, CoinPacks 44 per disc. Pass level Joules 40. PlusPart gem 56. scripts/shop-art.ts supplies 1×/2×/3× from docs/design/style-guide/art. |
| components/pass/JoulesBolt.tsx | Ring and bolt. HomeSections, PassHomeCard and ChallengeRows 14. Pass progress 18 and weekly rows 16. JoulesLine 16 on AsyncResults, AnswerReveal, FinalResult and Podium. RatedParts forwards 16 or 24 in rated and multi results, including owed awards. |
| components/pass/PassScreen.tsx | RewardArt uses CardPiece for frames and art, NamePiece for colours, ShopArt for the other items. Phone picture height 48 with fluid width, 72 × 56 from 700 wide. Ticket uses tournaments, freeze uses streak, title uses rewards, fallback star, all 22. Claim, time and lock marks 18. Earlier seasons reuse the same renderer. PassLevelNotice is unmounted text. AppTabBar uses the Shop dot. BadgeMoment pays in text alongside its badge. NewBestMoment has a text line. |
| components/shop/ShopArt.tsx | scripts/shop-previews.ts → public/shop + shopPreviews.data.ts. Collections crops to 64 × 40, LitArt fills an 8:5 box, set compositions share the tile, confirm width min(240px,70%). See shop-shine.css, shop-s10.css, shop.css and pass.css. The separate 27 game look samples use scripts/look-previews.ts. |
| design/components/Stars.tsx, components.css | Three level polygons, S 12 and M 16. GameTile cards in HomeSections and GamesCatalogue use 8.7% of container width with a 0.9% gap. 92 wide gives 8.004 px. No fixed pixel floor in that rule. Dim siblings at 40% for current level. Empty tile and row backgrounds differ. RoundIntro S, ArenaGamePanel and YouStars M, GamePage S/M and poster tab 18, level switch 14 via games.css. Legacy bronze, silver, gold in gallery only. |
| design/components/Icon.tsx | docs/icons/svg/star.svg → scripts/icons-build.ts → icons.data.ts. GamesCatalogue total, AnswerReveal and RaceLanes 18, RatedMatchScreens 22, profile 24. DailyGrid uses a font star at 18. The final round glyph in RoundTitle and TV signals the round, outside earned progress. |
| components/results/ArcMeter.tsx and components/fx/GameFx.tsx | Own filled paths. Practice arc at 175/200 uses 12 or 14 on the band and can hide on slim layouts. FxStars 28, reveal band 18. Stars on player cards are a separate 1.15em path tinted to the frame with a 1.4em Expert crown. The full constellation uses max(11px,11u), so its smallest star is about 13 px. paintCard.ts mirrors these paths on share canvas. |
| design/art/Art.tsx | Rank shields 28 default, 16 × 20 chip, 22 × 28 band, 36u × 44u card before fit, 18 legacy strip. Rated, feed and season wrappers vary up to 176. Medal S/M/L 22/36/64, tournament trophies 44/48/56 and winner championship 176. PodiumAwards uses four 36 px pictures. Preserve rank semantics and shared-place overlays. |

### Badges and player identity

- All 54 slugs from lib/badges/catalogue.ts use badgeArtUrl, rewardArt.data.ts and public/identity/badges, with public/art/badges SVG fallback. shownBadges filters availability. FeedRows uses badgeRender directly at 32. Sign-up and account settings use Founding Player at 40. BadgeMoment 40, profile and pinned badges route 44, career 46, You 52, collection and Customise 56. Locked collection uses greyscale at 35% opacity. The older design/art Badge samples are gallery art.
- FullCard width 240–343, u = width / 320. Ring 118u, pins 40u. MiniPlayerCard height 40–150, u = round(height × 300 / 112) / 300. Ring 64u and pins 20u multiplied by min(1, available frame units / 68). One pin from 96, two from 112. The Top 500 frame at 96 gives 16.38 px. Card pin filters override rarity colour. Each new rank adds a wing on each side, and Legendary adds a crown. Counting wings at 16 px is difficult, so retain rarity labels. In PlayerCard.tsx the older 300 × 112 preview uses 58u faces and 26u pins at u = width / 300. Strip 30 and 22, square MiniCard face 74%. The share canvas scales from its fitted card box.
- design/identity/avatars.ts composes 704 WebPs. Per head there are three paint layers and three Neon Glow layers, six fixed finishes and ten gems. Preserve 32 player colours, tint masks, animated outer details, special-edition replacement and accessory seating. Avatar picker 52. Header 32, rail 32/36, rooms 40, home friend/banner squares 56/64, rival 32, friend list 44 and profile 56. Feed wire/row/sheet 34/40/56.
- PlayerDisc default 32 with 2 px padding per side. Band and default chip 34, including compact fallback. Long names can hide the face. Room lobby chips 32/48. RoomMiniCard routes through PlayerDisc. Ticker and pings 18 → 14 inside. Chat 20, toast 24, follow 24/32, duel lineup 38/46/56/76, frame 44 and opponent 36, reveal 22, round result 24, standings 32, awards 22/28, podium 26/30, desktop 34/38. StepCard uses min(height − 34,56) capped by the frame window. Room steps 56/96 high. TV chip 40. BoardList RowChip 30/40 with a 20 option, plus bands and opened cards. Rated score/header 20/52, multi 32/40/48/56. Tournament event 56.
- Guests use components/duel/playerIcons.tsx and PlayerBadge or the card Initial. Glyph width 68% of disc, rounded in PlayerBadge. Lobby picker 32, chart 22, final 30, series 40, account/challenge 56, Nameplate 20/28/64 or caller override. Preserve the selected symbol, initial and hidden state. In-game pickups, puzzle clues and decorative particles are separate art.

## Wider audit and priorities

1. Redo the pass’s generic trophy, flame and gift first. A ticket, ice crystal and a distinct title mark explain the contents faster. Then test guest symbols beside the chosen crew. Keep high-contrast shapes over each player colour.
2. Review reactions in chat at their actual scale. Spark, Zap, Clutch, Captain’s Calls, Retro Arcade and Neon Signs already have enabled redraws. Banter, Holo Stickers and Live Wire have Shop stills but no matching switch in cosmeticRedraws.ts. Verify their availability before drawing. Leave native chat emoji alone.
3. Keep Home, Games, Compete, Shop and You for now. TabBar and rail already use NavArt at 28 via scripts/nav-art.ts. Keep utility icons single-colour. EmptyState already uses rendered Captain at 72/120. A quiet searching pose would be useful for empty lists only if Joe wants another pose. Settings and onboarding kit pictures deserve a later consistency review beside Captain.
4. Preserve December’s Shop redraws, approved frames, celebrations, tier emblems, trophies and podium. Review the 27 look previews against the current game cameras before replacing any. docs/audit-dec24/cosmetics.md records earlier coverage gaps. A preview alone cannot prove the equipped look works.

## Reproduce the review

From repo root with Blender 4.3, Bun, installed project dependencies and Chromium at /usr/bin/chromium. The scene script writes temporary transparent 512 px PNGs under /tmp/new. The sheet script uses local sources only.

```sh
D=docs/art/blender/dec27
bun "$D/inventory.ts"
bun "$D/sheets.tsx" --today
blender -b -t 4 -P "$D/studio.py"
ATLAS=/tmp/Joulz-current.html bun "$D/sheets.tsx"
```

After selection, use scripts/identity-art/{avatar_build,badge_build,publish_avatars,publish_rewards}.py for identity assets and player-card-art.ts and cosmetics-art.ts for their source layers. Existing references and check assertions stay frozen. Check the selected art against identity-art-check before considering any fixture request. Keep stable markup objects and the canvas counterpart. No production export or screen check belongs to this review.
