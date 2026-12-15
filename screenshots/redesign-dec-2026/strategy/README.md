# Strategy comparison

The reference is `eb72417462` on `claude/strategy-redesign-gallery`. These are the remaining differences I found in the two Chromium viewports.

## Shared differences

* The practice header, live score or best, progress line, safe insets, type sizes and menus come from the app. The gallery draws a taller header with sample names, bests and timers. Changing the shared header would also affect games outside this request.
* The gallery scripts one run per game. Easy and Expert use real opening deals here. The reference repeats its opening, using Rainbow's zoomed-out scene for Expert. Play and finish frames use Normal. Layouts, counts, paths, lighting, particles, timing and outcomes vary with the deal and inputs. No example values or pointer illustrations are built into the stages.
* The game moment and RUN BANKED use the existing stage hold and reduced-motion path. The gallery takes several seconds, removes controls, and puts an example final score and parts in the panel. The app keeps the stage in place, shows actual counters in a compact panel and leaves the awarded result and breakdown to the server reveal. The panel can cover the lower controls or goals once play stops.
* The old Coral Pop and Rainbow Bridge intro recordings use incompatible geometry. The intro uses its still until a compatible recording exists. No recordings or stored data were replaced.

## Gemstone · round 3

* The live board has a slightly different vertical inset and cell height on the tall screen. The existing 70% symbol size is slightly smaller than the exported mockup sprite. Keeping the hit grid and rendered cell boundaries together takes precedence over fractional pixels.
* The gallery always shows six goals. The row follows the actual five, six or eight colours, including the extra Expert pieces. Real chests, ice strength, progress, hinting and Overcharge follow the current game. The compact chest can use the code-art fallback and carries its gameplay marker.
* Chip proportions, sockets, tray edge, glow and callout lettering use the game painters. The strip is empty between events. The game celebrates completed goals with a radial gold clear and freezes along a diagonal on timeout. Flash, frost front, shatter and confetti follow the existing effect budget and hold.

## Coral Pop · round 3

* Ten full bubbles and nine staggered bubbles fit between the existing side walls. The gallery paints almost to the edges. The stage fits the full 390 × 730 trajectory, leaving more side space at 375 and more seabed at 390. This keeps bubbles circular, bank shots lined up and the launcher reachable. The gallery uses a viewport-relative gun, reef and danger line. The live line sits 94 world pixels above the gun and uses the lower edge of the bubble.
* The full-width HUD pair, rock ledge, kelp, sand height, gun, next bubble and trail differ in spacing and scale. The ceiling advances with shots. The reef starts with 75, 86 or 110 pieces, with specials and a level-specific trail. Power shows during drag and flight. An idle launcher has an unlit arc.
* The last cluster and loss shape are emergent. The win bursts the remaining cells and celebrates up to two earned treasures even if earned earlier. The gallery scripts two chests in the final cluster. The light sweep, coin flight and greying use live timings. Timeout and reaching the line have separate captions.

## Rainbow Bridge · round 4

* The gallery has fixed daytime and sunset paths at two zooms. All four levels use a taller 390 × 730 world, scaled uniformly into the space above the app dock. The actual spout, cloud obstacles, clovers, bird groups, moving pots, island, Captain and day or sunset follow the level. The lowest islands can extend behind the dock. Side space on short screens preserves the full drop and touch mapping.
* The birds keep the 14 px obstacle height, so the same side-view art is smaller and flatter than the gallery. Pot bodies grow around the actual level mouths. The coin tapers on Hard and Expert to leave room between the rim caps. The brass spout sits closer to the HUD and the game coin and rainbow strokes use the existing materials.
* The ink number, par tick, LIVE badge, budget, stroke colours and control states follow actual input. The dock keeps the app's button padding and disabled states. A successful run showers coins. A missed drop can be retried. The bounce, splash and Captain lean are display effects, with a timeout vignette for an unfinished run. The gallery stages a specific last-level miss, bounce and cheer.

## How to read the sheets

The comparison harness mounts the practice frame at CSS pixel ratio 1. It holds the outer timer and header, then paints each selected simulation state with the production canvas renderer at the measured arena bounds. The aiming preview supplies a three-step drag. The winning logs score 200. Losses use an unfinished timeout or repeated vertical shots. The header is not a synchronised replay. These are headless Chromium captures, with no physical-device testing.

Serve the reference tree's `docs/mockups/strategy-redesign` at a local HTTP origin. Run `bun scripts/shots/strategy-redesign.ts <origin>` with PLAYWRIGHT_CHROMIUM set to the local Chromium shim. The unscaled pairs go to `.shots/strategy`.

Area is a bounding rectangle divided by all screen area below the header, including margins, HUD and controls in the denominator. The reference header is 60 px and the mounted one 52 px. Gemstone uses the 7 × 10 board, Coral Pop the opening reef, and Rainbow Bridge the playable sky below its HUD and above the dock. Piece sizes are nominal diameters before shadows. The mock uses the same opening reef and board for both difficulties.

## Reproduction and proof

The fixture in `scripts/fixtures/strategy-redesign-legacy.json.gz` was recorded from `f2d73cc27`. The recorder creates the file exclusively. The check uses the old submitted logs, scores and final-state hashes, with every prior revision represented. Gemstone stays on its existing gameplay stamps and existing replay fixtures.

The Coral Pop bank contains 64 Easy, 54 Normal, 25 Hard and 16 Expert seeds. Rainbow Bridge has 20 per difficulty. Production loads only seeds and the public Rainbow geometry, with oracle strokes kept in the compressed test fixture. `bun scripts/strategy-redesign-check.ts` plays each witness through the production simulation and the server replay, requiring 200, no flag and identical final-state digests. It also checks the era pin, geometry, pointer mapping and power thresholds.

To search additional candidates offline, run `bun scripts/strategy-redesign-deals.ts <bubble|inkbridge> <new.jsonl> <successes-per-level> <first-seed-index>`. The packer accepts disjoint JSONL batches. It writes a new bank, so use it only while developing a new stamp. Shipping a different plan under an existing stamp could invalidate replays.
