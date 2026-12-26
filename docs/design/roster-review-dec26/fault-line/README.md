[Roster](../README.md#what-to-build) / Study 03

# Fault Line

Split an island fairly with one stroke. The shoreline separates and every crystal rolls into one of two scales. Pattern flagship with a strong Daily.

[375 × 667](375x667.png) · [390 × 844](390x844.png) · [Moment](moment.png) · [Full 2× sheet](sheet.png)

![Fault Line play on two phones followed by the payoff](sheet.png)

## The clock

| Seconds | What happens |
|---|---|
| 0–4 | One crystal flashes its value. Two edge posts pulse. Drag between any two posts to stretch a fault across the rock. |
| 4–10 | The cut previews which side owns each crystal. You see colours and values, no totals. Cross a crystal and the line turns broken. Move either end. |
| 10–15 | Press Split. Equal sums open a strait. An unequal split shows both sums, records a miss and releases the handles. A correct split opens the next island immediately. |
| 15–35 | Expected second and third islands. Introduce a hollow crystal worth minus its numeral. One straight line still has to do the whole job. |
| 35–55 | Fourth island puts small values in a crowded bay. Counting backwards from half the total beats adding both sides repeatedly. |
| 55–75 | Last island. A broad tempting cut leaves a single unit out of balance. The final equal split holds on screen. These are pacing targets, never forced transitions. |

**What gets better with practice** — Arithmetic helps, but the real skill is finding a line that separates the desired subset. Watch which one changes side when you move a post. In the pictured final island, 4 + 3 + 2 and 5 + 3 + 1 both make nine.

**Scoring** — Five solved islands earn 150. Add 30 through 45 seconds, declining linearly to zero at 75, and 20 less five per committed unequal cut, minimum zero. Round speed down. Unfinished earns 26 per solved island, less five per miss, floor zero. Invalid geometry cannot be committed.

**Same deal and private answers** — Room seed selects five verified integer polygons, posts and gem coordinates with signed weights. Server enumerates post pairs, rejects cuts within a gem radius and empty halves, and keeps only layouts with a nontrivial equal partition and a timed perfect witness. Store all valid pairs privately. Grade committed endpoint IDs by signed side tests. Allow symmetry and reverse strokes.

**Biggest risk** — Random post fishing. Compare a brute tapper with a careful novice. If there are too many lucky cuts, restrict valid partitions to one up to equivalent endpoints. Reject any map whose only good line grazes a crystal on the small screen.
