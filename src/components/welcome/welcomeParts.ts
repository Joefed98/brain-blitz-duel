/** The first-time welcome's screens (docs/welcome.md), loaded by welcomeScreens.tsx. */
import { lazy } from "react";

export { WelcomeChoice } from "./WelcomeChoice";
export { WelcomeName } from "./WelcomeName";
export { WelcomeNext } from "./WelcomeNext";
// The two lesson renderers do not have to load before a player can choose.
export const loadLesson = () => import("./WelcomeTry");
export const WelcomeTry = lazy(() => loadLesson().then(({ WelcomeTry }) => ({ default: WelcomeTry })));
