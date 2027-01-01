import type { Skill } from "./play";
/** Every clip: its shape, its deal, and where in the run it starts (ticks). */
export const CLIPS: Record<string, { shape: "box" | "cube" | "drum"; seed: number; from: number; secs: number; skill?: Skill; vs?: boolean; opts?: object }> = {
  "1-box-played-well": { shape: "box", seed: 102, from: 60, secs: 22 },
  "2-cube-played-well": { shape: "cube", seed: 137, from: 1200, secs: 22 },
  "3-drum-played-well": { shape: "drum", seed: 127, from: 1680, secs: 22 },
  "1-box-beginner-and-master": { shape: "box", seed: 214, from: 0, secs: 22, vs: true },
  "2-cube-beginner-and-master": { shape: "cube", seed: 294, from: 0, secs: 22, vs: true },
  "3-drum-beginner-and-master": { shape: "drum", seed: 223, from: 0, secs: 22, vs: true },
  "skill-a-skim": { shape: "drum", seed: 103, from: 60, secs: 18, skill: "skim" },
  "skill-b-corner-cut": { shape: "drum", seed: 113, from: 60, secs: 18, skill: "cut" },
};
