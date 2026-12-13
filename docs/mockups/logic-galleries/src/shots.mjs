// The picture list, collected from src/shots/<game>.mjs in the games' agreed order. Each entry is taken at 375×667
// and 390×844; `t` freezes an animation at that second; `strip` takes a frame at each time and joins them.
export const ORDER = ["shikaku", "flood", "mosaic", "lamplighter", "tents", "islandlink", "loopline", "regions", "trail", "polypotions", "safecracker", "minefield", "hanoi", "boxsix"];

export const GAMES = [];
export const SHOTS = [];
for (const id of ORDER) {
  let mod;
  try { mod = await import(`./shots/${id}.mjs`); } catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; mod = null; }
  if (!mod) { GAMES.push({ id, name: id, plan: "", todo: true }); continue; }
  GAMES.push(mod.GAME);
  SHOTS.push(...mod.SHOTS);
}
