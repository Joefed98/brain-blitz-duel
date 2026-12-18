# Breaker · pierce shot

Sheets: [`390 × 844`](sheets/breaker-390x844.webp) · [`375 × 667`](sheets/breaker-375x667.webp) · clip: [`clips/breaker-signature.webp`](clips/breaker-signature.webp) · today: `brkRev 15` (main, the continuous hit-point angle agreed 13 Dec is already dealt). One new stamp (the next free `brkRev`); older rounds replay as now.

Drawn on main's live look; the signed Retro redesign (PR #711) changes the look, not these rules.

**Signed off by Joe (18 Dec) as drawn.** To be built on the Retro redesign (#711) once it lands.

## The signature

Keep today's continuous hit-point angle: where the ball meets the paddle sets its angle (±60°). The paddle's dead
centre carries a small gold notch; a ball met there leaves straight up as a **pierce shot** that goes through every
armoured brick in its column. An ordinary ball clinks off armour. No hold, no charge: the skill is placing the paddle.

Armour guards the wall's **gold bricks** (gold armour): a steel plate with a gold window, so the prize is visible and
only a pierce takes it.

## Trimmed set

| | |
|---|---|
| **Kept** | The hit-point angle, the paddle, the wall, the gold bricks (now armoured). |
| **Changed** | Fireball → the pierce shot. Multiball → one predictable double-ball brick per wall, in a fixed place, its second ball's angle drawn. |
| **Cut** | The laser, the extra shots (×3/×5), falling capsules, hit combos. |
| **Unchanged** | Overcharge stays as it is. |

## Levels

| Level | Adds |
|---|---|
| **E** | Gold notch ±5 px, armour on two gold bricks. |
| **N** | Notch ±3 px, six armoured gold bricks. |
| **H** | Armour that slides along its row; two-hit armour (one pierce cracks it). |
| **X** | Notch ±2 px; armour shields the gold from the sides too (only a straight pierce gets it). |

## The 200 (Joe's split; every part is a sim count)

| Part | Pts | What the server counts |
|---|---|---|
| Bricks | 90 | Bricks broken of the wall's size. |
| Gold armour | 45 | Armoured gold bricks broken (`goldBroken`). |
| Pierce shots hitting 2+ bricks | 45 | Pierce shots whose column pass broke two or more bricks. |
| Balls kept | 20 | Lives left at the end. |

## Multiplayer

1. **Seeded and input-only.** Wall, armour and the double-ball brick come from the seed; the input is the paddle's path. Ghosts are exact.
2. **The rival at a glance** (mid-play frame, card): their wall in miniature, armour cells gold when broken and steel when whole, ARMOUR 3/6, pierce shots and balls.
3. **Ticks up live.** Every part counts on the tick the brick breaks or the ball is lost.
4. **Versus hook:** *Plate* — a pierce through 3+ bricks adds one armour plate to the rival's wall (named only, not built).
5. **First 20 seconds:** armour sits in the lower rows, reachable by the second or third return.

## Risks

- A ±3 px notch on a phone is tight; E is ±5 px and the notch lights as the ball comes down.
- Fewer power-ups means a quieter mid-game; the predictable multiball and armour carry it.
- Today's HUD keeps its GOLD chip, now counting armoured gold (GOLD 0/6).
