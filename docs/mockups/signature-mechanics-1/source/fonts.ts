/**
 * Fonts for the gallery, loaded before anything imports the renderers: Archivo (the app's face, OFL, from public/fonts).
 * In this Node set-up Skia did not fall back for glyphs Archivo lacks (the → and ← in today's HUD chips came out as
 * boxes), so DejaVu Sans is named after Archivo in every font string.
 */
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { join } from "node:path";

const ROOT = new URL("../../../../", import.meta.url).pathname;
GlobalFonts.registerFromPath(join(ROOT, "public/fonts/archivo-var-latin.woff2"), "Archivo");
// The Retro HUD and pixel labels (OFL, public/fonts).
GlobalFonts.registerFromPath(join(ROOT, "public/fonts/press-start-2p-400-latin.woff2"), "Press Start 2P");
// Every font that names Archivo also names DejaVu Sans after it, so glyphs Archivo lacks (→, ←) fall back to it.
const proto = Object.getPrototypeOf(createCanvas(8, 8).getContext("2d")) as object;
const desc = Object.getOwnPropertyDescriptor(proto, "font")!;
Object.defineProperty(proto, "font", {
  configurable: true,
  get: desc.get,
  set(this: unknown, v: string) {
    desc.set!.call(this, /Archivo|Press Start/.test(v) && !/DejaVu/.test(v) ? `${v}, DejaVu Sans` : v);
  },
});
