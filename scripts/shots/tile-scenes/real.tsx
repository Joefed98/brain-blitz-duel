/**
 * Tile scenes cut from the real game (24 Dec 2026): the photograph scripts/shots/tile-photos.ts took of the game being
 * played (photos/<type>.webp), lit by v5.ts like every tile. A game listed here has no hand-made scene.
 */
import { domScene, type SceneSet } from "./scene";

const FILES = import.meta.glob<string>("./photos/*.webp", { eager: true, query: "?url", import: "default" });

function photo(type: string) {
  const src = FILES[`./photos/${type}.webp`];
  return () => <img data-tile-photo={type} src={src} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />;
}

export const REAL_SCENES: SceneSet = {
};
