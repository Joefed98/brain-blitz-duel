# Arcade layout · Round 2

**Maximise the part of the screen where the player makes decisions.** Start with the shortest usable rectangle for each game. Fix the information, collision rules and timing for everyone in a match. Let the game decide which distances can grow. Option C is superseded. Background coverage earns zero credit here.

**Start with High Rise.** Its landing decision is horizontal, so the crane can use the available height independently. Coral Pop and Rainbow Bridge have the strongest case for new short-screen layouts. Both need new puzzles and replay versions. Grappler, Moon Climb, Wavefront and Fission need proof of contacts and motion before their larger art or changing spacing can be accepted.

## Compare the seven games

Open A or B for two native-size rows. Each row reads **signed design → current redesign → maximum-play study**. The first column is the visual brief. The middle column is gameplay. The last reuses that tick and illustrates proposed art and positions. No new simulation ran. New trajectories, scores and contact outcomes cannot be inferred from the last frame.

| Game | A · 375×667 & 360×800 | B · 390×844 & 430×932 | What to inspect at 375×667 · CSS px |
|---|---|---|---|
| Grappler | [Swing](grappler-a.webp) | [Swing](grappler-b.webp) | Captain height 27.4 → 42.9. Narrower natural pose. |
| High Rise | [Tenth slab](high-rise-a.webp) | [Tenth slab](high-rise-b.webp) | Easy slab width 49 → 250. Deliberate upper bound. |
| Moon Climb | [Jump](moon-climb-a.webp) | [Jump](moon-climb-b.webp) | Ninja box 25×42.7 → 25×50. |
| Coral Pop | [Flying shot](coral-pop-a.webp) | [Flying shot](coral-pop-b.webp) | Bubble diameter 31.5 → 37.1. |
| Rainbow Bridge | [Coin drop](rainbow-bridge-a.webp) | [Coin drop](rainbow-bridge-b.webp) | Coin diameter 26.8 → 34.6. |
| Wavefront | [Dive](wavefront-a.webp) | [Dive](wavefront-b.webp) | Ship drawing parameter 47.1 → 51.9. Six rows retained. |
| Fission | [Split and beam](fission-a.webp) | [Split and beam](fission-b.webp) | Small atom diameter 17.3 → 20.8. |

Numbers are projections of drawing dimensions, excluding glow. The coin's nominal circle includes the rim. Wavefront's size argument differs from its opaque hull. [Capture details, revisions, limitations and acceptance tests](method.md). Action's 360 and 430 examples extrapolate the signed artwork. The two right columns use a representative outer header and controls around the actual game painters.

[![Coral Pop short and narrow screen comparisons](coral-pop-a.webp)](coral-pop-a.webp)

## How much space is actually available?

All numbers below are CSS pixels, rounded. The study keeps a 52 px header, zero device insets and a separate 56 px Bridge dock. The current Action and Strategy samples reserve another 16 px. The study tests reclaiming it **only where safe**. In-game counters and gestures still occupy parts of these rectangles. The first column of dimensions is an upper bound for the five full-width games. It includes the HUD and any in-field controls.

| Screen | After header | Coral board now → study | Extra input height | Bridge board now → study | Extra input height |
|---|---|---|---:|---|---:|
| 375×667 | 375×615 | 319×599 → 375×615 | 0 | 290×543 → 375×558 | 1 |
| 360×800 | 360×748 | 360×676 → 360×590 | 158 | 360×674 → 360×535 | 157 |
| 390×844 | 390×792 | 390×732 → 390×639 | 153 | 385×720 → 390×580 | 156 |
| 430×932 | 430×880 | 430×808 → 430×705 | 175 | 430×805 → 430×639 | 185 |

**The real limit.** An unchanged board of width A and height B fits a slot W by H at scale min(W/A, H/B). Filling both edges exactly with one scale requires matching ratios. A 390×730 shaft at 375 wide needs 702 high. Even reclaiming 16 leaves it 87 short. More backing pixels cannot recover those 87. A 360-wide phone has more vertical room per unit of width than the 430. Choose by usable ratio after browser bars, event strips, dock and safe insets.

**The choice we control.** Whether a slab is capped at 13%, how many units separate a launcher and the first row, where the HUD sits, and how a game maps empty flight distance are design decisions. Equal ticks alone do not guarantee equal apparent speed, aim precision or warning.

**A real cost on tall screens.** The compact puzzle boards use 77–81% of available tall height. Both already come close to maximal width there. The labelled pad is a potential way to move a finger off the action. It does not increase board area. If the pad gives better visibility, finer control or extra reach, omit it. For existing deals keep the deeper current board on every device. For a new mixed-device competition choose one board format in advance for everyone. A separate deep-board playlist could retain the original depth, with smaller pieces on short screens. Never pick the level from the player's screen. There is no single best rectangle across these two objectives.

## Seven decisions

### 1 · Grappler

The current projection squeezes the canopy and expands the middle of the swing. The same captain can change shape while travelling. The study fixes a 48-unit-high pose at its natural width in the 420-wide view, opens the canopy gap below Stretch, Gates and Streak, and keeps the same horizontal follow and hooks. Check the vine endpoint against the raised hand in every pose. The lower river is still a failure boundary. A swing near the top cannot legitimately occupy the entire screen at once.

**Conditional.** Keep a common camera history and reveal mask. Test a follow offset driven by the swing state only if the same gates and hazards enter on the same ticks. The current 14-radius body cannot justify this pose. For the larger version author a common upright capsule from the pose, define the grip pivot and swept foot clearance, then regenerate squeeze gaps, ledges, hook reach, slides, gates and course witnesses. Stamp the new swing rules. If the capsule cannot track the drawing through every band, lock the local contact scale and move the camera outside that band. Keep the existing body until proven.

### 2 · High Rise

The sample support spans 260 of 390 track units. Projecting the full rail gives 250 px at 375. The present 13% cap makes it 49. Every moving edge, supporting edge and overhang must use the same origin and scale for that drop. Position the suspended course at 21% and the landing at 49% of the region below the 40 px counters. Rebuild the facade with repeated window modules. Keep the crane, illuminated edges, gold, Next and Lives.

**First candidate for presentation work.** Preserve the exact horizontal sweep, tap tick, trimming, perfect interval and score. Extra cable length cannot add fall ticks. Full width makes a broad building and moves the edges about five times faster in pixels on this deal. It departs from the slim signed tower. Review the upper bound against the signed silhouette and timed releases. If it overwhelms the scene, test a 19% cap (71 px here) uniformly across devices. Neither requires new physics. A genuinely narrower starting slab on a full rail changes release tolerance and requires a new revision.

### 3 · Moon Climb

Keep the full wall separation, the existing camera's above/below limits and the Height and Flow pills. Draw the ninja, blades, coins and throwing stars at one scale around their centres. The short phone regains the signed 25×50 pose. At 390×844 this also removes the current 55.3 px vertical elongation, returning to 52. The study spreads centres vertically with the slot. A tall screen must never expose the next wall patch earlier.

**Contact limit.** Even with the extra 16 px, a 52-unit body projected through 615/730 is only 43.8 px high. Centring 50 px of ink over that misses by 3.1 px per end. Reject that shortcut. Try rigid local contact regions first, allowing changes only between disconnected groups. If a continuous wall or crossing hazard prevents that, build a common roughly 390×639 shaft, keep the 26×52 body, retune jump arcs, ledges, blade clearance, lantern paths, scoring height and camera triggers, and rebuild tower witnesses under a new revision. Preserve one jump window for all phones. An extra visible ledge is never a height bonus.

### 4 · Coral Pop

Ten 34-unit bubbles already take 340 of 344 units. Removing side padding alone buys about 1%. The short study takes the full width by reducing the visible height from 646 to 564. Keep the grid pitch, fish, treasure, counters, brass launcher, next bubble and multiplier arc. Lift the gun from y=622 to 540 and the danger line from 528 to 446. The flying shot is shown 82 units higher, before a bank. A lower touch band on tall screens could carry the same drag control available over the short board.

**New bubble revision.** The gun now meets the bottom row sooner. Recompute the launch origin, guide, wall reflections, flight duration, row descent and loss threshold together. Reassess opening row counts, available misses, shot queue, solvability and scoring across seeds. Do not silently give the short screen an easier line. Use the inverse uniform board transform for direct aim, including the (23,26) view offset. A relative gesture must produce the same quantised direction on every device. Keep the existing deal if those tests fail.

### 5 · Rainbow Bridge

Drawing a diagonal makes vertical stretching especially costly. The pen, falling coin and collision normal must agree. Use a 390×580 level with the same 36-unit coin, 64-unit sample pot, rigid birds, rainbow, island, Level pill and gold ink gauge. The sample holds the top spout and moves the rim from 584 to 462. Keep Undo, Reset, Release and Drop Again below the drawing area. The tall pad illustrates indirect drawing for a hand that would cover the line. It must remain unavailable during a locked drop, just like drawing on the board.

**New bridge revision.** Re-author all obstacle and moving pot paths, valid stroke bounds, bounces, gravity, release timing, par and ink costs. For example, the sample's last leg falls 340 units across 109 horizontally. After reflow it falls about 257. Its angle, ink length and exit speed change. Replay a newly solved reference for every level and seed. Use one invertible scale for both stroke axes, the same clipping, sampling and length budget and no extra points from the pad. Stretching an old solution is only a drawing aid.

### 6 · Wavefront

The six ranks already read close to the signed fleet. Preserve pitch through the formation and spend height on the approach to the ship, with the same boss, saucer, divers, counters and warning ticks. The study pins the first 420 units and sends the ship line at 734 to 58 units above the bottom. The pixel ship grows from drawing size 49 to 54. Keep the lower-quarter drag semantics and map x to the same 390-wide lane.

**Speed is the constraint.** The final 314 units become about 162 on the short phone and 332 on the narrow tall one, in width-normalised units. A fixed tick count still gives roughly double the apparent closing speed. Do not ship that linear example as-is. Protect a fixed last approach for shots and dives, keeping local scale around all contacts. Absorb slack only in proven empty intervals. If a continuous stream bridges the gap, fall back to the common encounter span for everyone. For the larger hull, derive the actual solid mask, change hit bounds, edge clamps, pickup reach, firing origin and diver clearance together under a new revision. Keep current hull geometry if only rearranging the view.

### 7 · Fission

Keep the green chamber, wave, lives and atom counters, and a clear baseline above the hold/fire labels. Fix the last 100 world units near the cannon. Use a 49-unit footer and enlarge the pixel base and round atoms by 20%. The small split target gets the most useful readability gain. Two thumbs still need independent hold and fire contacts in the bottom 18%. A raised baseline alone does not remove thumb occlusion.

**New burst revision for the enlargement.** Scale the active radius table consistently (35, 24, 15, 9 become 42, 28.8, 18, 10.8 before fixed-point rounding and level factors). Respecify cannon bounds and travel limits, split offsets, spawn clearance, ceiling and floor rebounds, beam hits and collection. Preserve the exact same split ticks for equal inputs within a revision. The illustrated rigid circles can intersect a wall early where centre spacing changes. Lock scale at every bounce and beam contact or retain the current geometry. Never stretch a circle across the floor transition.

## Decision order

1. Measure real safe rectangles and header modes once in the shared shell. Retain the visibility rules, HUD, projection, inverse and contact tests in each game. For future 3D views, lock competitive sight lines before changing framing.
2. Review High Rise's width and timing. Separately continue HUD legibility, art trimming, safe controls and unchanged-revision replay work on the redesign branches.
3. Decide whether the short-screen target gains justify two new puzzle formats. Prototype new deals only after approval. Treat the four moving-contact studies as visual targets until they pass the gates below.
4. [Review the evidence and acceptance gates](method.md). [Round 1](../README.md) records the earlier options and [shared layout/check investigation](../evidence.md). No aspect assertion, collision tolerance or gameplay revision is changed by this study.
