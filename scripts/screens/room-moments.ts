/** The signed room moments (24 Dec 2026) in the real room screen, at every phone size: theme-check and no-wrap-check draw them. */
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

import { MOMENT_SHOTS, momentScreen } from "./room-moments-fixture";

export default function roomMomentScreens(): ThemeScreen[] {
  return MOMENT_SHOTS.map((shot) => momentScreen(shot, "dark", ALL_SIZES));
}
