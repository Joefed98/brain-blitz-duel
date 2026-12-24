# Charge & Bank: what is left

Sheets: `docs/design/build-sheets-dec-2026/chargebank/`. Most visible first.

1. **The box's two windows.** Signed: "Deposits" and "Clutch bonus". The server stores one part, "Energy secured" (`part_core`, the whole score), so there is no split to show and none is worked out here. The windows show what the hook gives: "Time" in words today; "Energy secured" and "Time" with `joulz-box-parts.patch`. Needs a decision: store the split, or sign a box with these two.
2. **The result line** is the shared "Solved in 63.0 s" or "Round played", not "Clutch took you to 16,000.", "10,080 banked at the buzzer." or "Surge hit. 10,080 stayed safe.".
3. **"+320" and "MISS"** are still drawn. The signed play screen shows "+320"; the general arcade rule says no floating points; `chargebank2-check` asserts both words. Kept as signed and checked.
4. **The win's gold** is a little warmer and less white than signed, most of all on the pylons at both sides and the bolt in the dial, and the glow below the keys is weaker.
5. **The braid of light round the dial** is a little thinner than signed (about 1 px), and its loops are drawn live, so their shape differs.
6. The box sits up to 8 px higher than signed at 375x667 (the shared host's centring).

Lengths: win 3,600 ms, losses 3,400 ms. Reduced motion shows the settled last frame.
