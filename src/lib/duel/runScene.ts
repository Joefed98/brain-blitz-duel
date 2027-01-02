/**
 * The arcade games whose answer reveal opens on the play itself, as the run left it, as large as the stage holds (RunScene.tsx,
 * 30 Dec 2026; display only). The rest draw a full-size picture of their own; Fragile's own reveal draws the same picture.
 */
export const RUN_SCENE_TYPES: ReadonlySet<string> = new Set(["hover", "swerve", "breaker", "pinball", "rally", "beat", "snake", "cross", "wavefront", "burst", "blockfall", "bintoss", "bullseye", "matchup", "bubble", "inkbridge", "swing", "touchdown", "pastlives", "sender", "bringdown", "goldrush", "nightshift", "flip", "alleyroll", "tilt", "bastion"]);
