/**
 * Preloads a game's world art by puzzle type. Presentation only: never
 * imported by a sim or the server.
 */
import { preloadGameSheets } from "./gameSheets.renderer";
import { captainRunSheet } from "./captainRunSheet";
import { preloadSceneImages } from "./skins/sceneImages";
import { COURSE_IMAGES } from "./skins/minigolfCourse";
/** Captain Joulz on the Crazy Golf course (minigolf.renderer.ts drawCaptain). */
const CAPTAIN_IMAGES = ["mg.captain-address", "mg.captain-back", "mg.captain-putt", "mg.captain-chipback", "mg.captain-chip"] as const;
import { arcadeWorldOf } from "./arcadeFxGames.renderer";
import { whenSportsSprites } from "./sportsSprites";
import { isArtWorld, preloadArtWorld } from "./sprites.renderer";

/**
 * Starts loading the art for a game's world and resolves once every sprite is
 * ready or has failed. Resolves at once for games with no art world; never rejects.
 */
export function preloadGameArt(type: string): Promise<void> {
  loadGameArtFonts();
  const world = arcadeWorldOf(type);
  const art = isArtWorld(world) ? preloadArtWorld(world) : Promise.resolve();
  // Crazy Golf's rendered course and Captain Joulz's sprites (Blender WebPs, ~100 KB in all).
  // Roofbound's runner: Captain Joulz's run sheet from the A1 rig (stage 12 N3).
  if (type === "flip") captainRunSheet();
  if (type === "minigolf") return Promise.all([art, preloadSceneImages([...COURSE_IMAGES, ...CAPTAIN_IMAGES])]).then(() => undefined);
  // Start the sheet downloads only for the selected game. The demo and Play do not wait for them.
  if (type === "tightfit") void import("./tightfit.renderer").then((m) => preloadGameSheets(m.TIGHT_FIT_SHEETS)).catch(() => undefined);
  if (type === "onematch") void import("./onematch.renderer").then((m) => preloadGameSheets(m.ONE_MATCH_SHEETS)).catch(() => undefined);
  // Iron Wall's field (public/action/bastion), from the game's own chunk.
  if (type === "bastion") return Promise.all([art, import("./bastionField.renderer").then((m) => m.fieldArtReady())]).then(() => undefined);
  // Orbit's worlds, sun and craft (public/action/orbit), from the game's own chunk.
  if (type === "orbit") return Promise.all([art, import("./orbitArt.renderer").then((m) => m.orbitArtReady())]).then(() => undefined);
  // Vertigo's road, islands, valley and gate (public/action/vertigo), from the game's own chunk.
  if (type === "vertigo") return Promise.all([art, import("./vertigoArt.renderer").then((m) => m.vertigoArtReady())]).then(() => undefined);
  // Roofbound's cave and its runner (public/action/flip), from the game's own chunk.
  if (type === "flip") return Promise.all([art, import("./flipCaveArt.renderer").then((m) => m.flipCaveArtReady())]).then(() => undefined);
  // Sports' signed looks (December 2026): the pieces each game's picture is drawn from (public/sports/<folder>/).
  const look = SPORTS_LOOKS[type];
  if (look) return Promise.all([art, whenSportsSprites(look.game, look.names)]).then(() => undefined);
  return art;
}

/** By name only: a renderer imported here would join this shared chunk. */
const SPORTS_LOOKS: Partial<Record<string, { game: string; names: readonly string[] }>> = {
  bullseye: { game: "flightpath", names: ["field", "kit"] },
  bintoss: { game: "swish", names: ["room", "kit"] },
  alleyroll: { game: "ringer", names: ["cabinet", "kit"] },
  puckrush: { game: "puckrush", names: ["table", "whole", "kit"] },
};

/** The face several games' canvas art names (gameArtFonts.css); asked for once, so it is ready before the round. */
export const GAME_ART_MONO = "JetBrains Mono";
/** Retro's pixel face (RETRO_FONT), in gameArtFonts.css since speed fix F16. */
export const GAME_ART_RETRO = "Press Start 2P";
let artFontsAsked = false;
function loadGameArtFonts(): void {
  if (artFontsAsked || typeof document === "undefined" || !document.fonts) return;
  artFontsAsked = true;
  for (const weight of [600, 700]) void document.fonts.load(`${weight} 16px "${GAME_ART_MONO}"`).catch(() => undefined);
  // Retro's pixel face (speed fix F16: self-hosted, no longer loaded with every page).
  void document.fonts.load(`16px "${GAME_ART_RETRO}"`).catch(() => undefined);
}
