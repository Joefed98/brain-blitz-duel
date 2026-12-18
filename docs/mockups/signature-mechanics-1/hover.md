# Hover · momentum gates (+ visible currents)

Sheet: [`sheets/hover-390x844.webp`](sheets/hover-390x844.webp) · clip: [`clips/hover-signature.webp`](clips/hover-signature.webp) · today: `hoverRev 14` (main). One new stamp (the next free `hoverRev`; note `hover.ts` already names an explicit revision 15); older rounds replay as now.

## The signature

Each gate asks to be passed **climbing, falling or level**, and the gate's own edges say which: lips at its mouth and
exit tilted up (cyan, climb), tilted down (magenta, fall) or flat (white, level), with a chevron in the gap. Pass it with
the vertical speed it asks and it counts. The saucer's own trail and the chevron under it show which way it is moving
now, so the player compares two pictures, never a number.

Layered on it, **visible currents**: columns of streaks in the open space between barriers that lift (cyan) or sink
(magenta) the saucer. They are how you arrive at a gate with the right momentum without a wasted flap. Today's star
chains become **flight arcs**: a dotted line on the flap's arc, nothing to collect; following one keeps a momentum run.

## Trimmed set

| | |
|---|---|
| **Kept** | Barriers and their gaps, tight gates, the flap control. |
| **Changed** | Star chains → drawn flight arcs (no pickups). Shields → one optional shield per run, placed on a hard line. GOLD and CHAINS chips → SPEED (gates at the right vertical speed) and RUN. |
| **Cut** | Single gold stars, the centre grading of tight gates. |
| **Unchanged** | Overcharge stays as it is (decided later in the scoring pass). |

## Levels

| Level | Adds |
|---|---|
| **E** | Only climb and level asks, wide gaps, the lips plus a chevron on every gate. |
| **N** | All three asks, currents every third gap. |
| **H** | Moving gaps whose ask is fixed, currents that change strength between gates, tight gates on fall asks. |
| **X** | Solid tilted channels instead of lips (the gate *is* the ask), back-to-back opposite asks. |

## The 200 (Joe's split; every part is a sim count)

| Part | Pts | What the server counts |
|---|---|---|
| Gates | 90 | Barriers passed (`gates`) of the deal's total. |
| Right vertical speed at the gate | 60 | Gates where `vy` on the tick the saucer crosses the gate's centre line falls in the gate's ask band. |
| Tight gates | 30 | Tight gates threaded (`tight`). |
| Unbroken momentum runs | 20 | Runs of 4+ consecutive right-speed gates, counted once each. |

## Multiplayer

1. **Seeded and input-only.** Asks, currents, arcs and the one shield are placed from the seed; the input is the flap ticks. Ghosts replay exactly.
2. **The rival at a glance** (mid-play frame, bottom-left card): their last eight gates as squares in the ask's colour, filled when passed at the right speed, hollow when not; their run and SPEED count.
3. **Ticks up live.** Gates, right-speed gates and tight gates count on the crossing tick; a run counts when it reaches 4.
4. **Versus hook:** *Flip* — a long run flips the rival's next gate's ask (named only, not built).
5. **First 20 seconds:** gate 1 already has an ask, and the first current is before gate 3.

## Risks

- Colour alone must not carry the ask: the lip tilt and chevron carry it (colour-blind safe).
- Currents could feel like luck if they are not visible far enough ahead: they show a full screen ahead.
- A thumb-only flap game with three asks may feel busy on E; E has two asks.

## Alternative (close)

Lips only (no chevron in the gap) on N+: cleaner art, slightly harder to read. Shown with the chevron.
