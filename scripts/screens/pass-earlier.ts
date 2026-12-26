/**
 * The Pass part just after a new season has begun, with rewards still to claim in the last one (26 Dec 2026, E13 of the
 * ranked and economy audit): the card that says how many, until when, and opens them.
 */
import { passFixture } from "../pass-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

export default function passEarlierScreens(): ThemeScreen[] {
  return [
    {
      name: "pass, last season's rewards still to claim",
      mode: "pass",
      plain: true,
      globals: { __harnessPass: passFixture({ others: [{ id: "s1", epoch: 1, name: "Midnight Carnival", claimable: 28, claimBy: "2027-02-08T00:00:00.000Z" }] }) },
      waitMs: 800,
      sizes: ALL_SIZES,
    },
  ];
}
