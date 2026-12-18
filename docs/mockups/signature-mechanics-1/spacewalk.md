# Spacewalk · moving convoy routes (+ deliveries)

Sheets: [`390 × 844`](sheets/spacewalk-390x844.webp) · [`375 × 667`](sheets/spacewalk-375x667.webp) · clip: [`clips/spacewalk-signature.webp`](clips/spacewalk-signature.webp) · today: `crossRev 17` (main: rideable freighters, docking bays). One new stamp (the next free `crossRev`); older rounds replay as now.

Drawn on main's live look. The signed Retro redesign (PR #711, signed 14 Dec, not yet built) changes the look, not these rules; the mechanic ports onto it.

**Signed off by Joe (18 Dec) as drawn.** To be built on the Retro redesign (#711) once it lands.

## The signature

The middle belt's cargo convoys are **rideable** and told apart from hostile ships by silhouette: cargo is a flat
container train with a deck rail (cyan rail along its top), hostile ships keep today's capsule shape. Every convoy's
**direction is previewed**: chevrons run ahead of its nose. Some convoys **switch lanes** on their route; the switch is
lit ahead (a dashed path and a beacon, "ROUTE UP"). Where two convoys overlap in neighbouring lanes a **transfer**
bridge marks the safe hop.

Layered on it, **deliveries**: every cargo ship carries a bay plate (1–5, a tint each) on its cab; the bays carry the
same plates. Dock at the bay the ship you last rode names and it is a delivery.

## Trimmed set

| | |
|---|---|
| **Kept** | Crossings, the five bays, lives, PAR and the fast-dock timing. |
| **Changed** | Transfers count once each (one per pair of convoys per crossing). |
| **Cut** | The no-stop streak (its place on the bottom bar now shows DELIVERED and TRANSFERS). |
| **New** | Bay plates on cargo ships and bays (deliveries). |
| **Unchanged** | Overcharge stays as it is. |

## Levels

| Level | Adds |
|---|---|
| **E** | No route switches; plates on every ship. |
| **N** | Route switches lit 1.5 s ahead. |
| **H** | Convoys that split; bays that close for a few seconds (shown). |
| **X** | Switch preview 1 s; deliveries only count on the first try at a bay. |

## The 200 (Joe's split; every part is a sim count)

| Part | Pts | What the server counts |
|---|---|---|
| Dockings | 80 | Bays reached (`crossings`). |
| Matching deliveries | 55 | Dockings at the bay named by the last ship ridden (`dock` against the ridden ship's plate). |
| Transfers | 40 | Hops from one convoy straight onto another, each pair once per crossing. |
| Crossings under par | 25 | Crossings finished under the deal's par (today's `fast` count). |

## Multiplayer

1. **Seeded and input-only.** Convoys, switches, plates and bays are all lane maths from the seed; the input is the hops. A rival's ghost is exact.
2. **The rival at a glance** (mid-play frame): their ghost astronaut on the convoy they ride, with that ship's plate over them, and a card: crossing, the bay they are carrying to, deliveries and transfers.
3. **Ticks up live.** Transfers count on the hop's landing tick, dockings and deliveries on the docking tick, under-par on the docking tick.
4. **Versus hook:** *Reroute* — a matching delivery swaps two plates on the rival's next convoys (named only, not built).
5. **First 20 seconds:** the first crossing takes 6–12 s on N, so the first delivery and transfers come inside 20 s.

## Risks

- Plates add a second read (lane and bay): plates are large, one tint each, with the number.
- Lit switches must be early enough on phones; 1.5 s on N.
- The loss frame names the death ("HIT BY A PATROL SHIP"); a delivery miss is not a loss, only lost points.
