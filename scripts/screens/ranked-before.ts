/**
 * Before a ranked match (2 Jan 2027; docs/rated/accept.md): match found with Accept and Decline, the tale of the tape (docs/rated/tape.md) and the duel score bar (docs/rated/score-bar.md), for theme-check and
 * no-wrap-check, after the core list (scripts/area-screens.ts finds this file). The pages are always the dark set, so the
 * light set is drawn once, on the page that has the most on it. Drawn from scripts/rated-fixture.tsx.
 */
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const rated = (name: string, screen: string): ThemeScreen => ({ name: `ranked before: ${name}`, mode: "rated", plain: true, globals: { __harnessRated: { screen } }, waitMs: 900 });

const DARK: ThemeScreen[] = [
  rated("match found", "offer"),
  rated("match found, they accepted", "offer-theirs-in"),
  rated("match found, you accepted", "offer-mine-in"),
  rated("match found, both in", "offer-both-in"),
  rated("match found, a recorded run", "offer-recorded"),
  rated("match found, a first meeting in placement", "offer-first-meeting"),
  rated("match found, 16-character names", "offer-long-names"),
  rated("the tape", "tape"),
  rated("the tape, a first meeting", "tape-first-meeting"),
  rated("the tape, a recorded run", "tape-recorded"),
  rated("the tape, both in placement", "tape-placement"),
  rated("the tape, 16-character names and the longest games", "tape-long-names"),
  rated("the tape before its figures arrive", "tape-waiting"),
  rated("bar lead", "bar-lead"),
  rated("bar combo", "bar-combo"),
  rated("bar overcharge", "bar-overcharge"),
  rated("bar overcharge opens", "bar-overcharge-opens"),
  rated("bar theirs", "bar-theirs"),
  rated("bar quiet", "bar-quiet"),
  rated("bar hidden", "bar-hidden"),
  rated("bar race", "bar-race"),
  rated("bar long names", "bar-long-names"),
  rated("searching again after a decline", "searching-fell-through"),
];
const LIGHT = ["ranked before: match found, they accepted"];

export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.filter((s) => LIGHT.includes(s.name)).map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
