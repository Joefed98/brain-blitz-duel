// title: Cue Ball 3D tilt — aim, shot, foul, win and loss (mockup)
import { state, Q } from "../kit.js";
import { cuePage } from "../cuePage.js";
cuePage({ state: state || "aim", flat: Q.get("view") === "flat" });
