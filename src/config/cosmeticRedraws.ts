/**
 * Cosmetics redraws (phase 2 step 4, 15 Nov 2026; docs/design/cosmetics-redraws/GALLERY.md and AUDIT.md).
 *
 * One switch per redrawn item. false draws today's art exactly; true draws the redraw, everywhere that item is drawn.
 * Turning one on is this one line, for Joe to approve item by item (Joe's verdicts of 15 Nov 2026: the items set true;
 * the rest wait for polish, a redo or his approval).
 *
 * A switch changes only the drawing: never who owns an item, what is offered or priced, or whether it is withdrawn.
 * A withdrawn item stays withdrawn whatever its switch says; bringing it back is its own one line,
 * `SELECT economy.restore_item('<id>', '<note>');` (docs/economy/withdrawn.md).
 */
export const REDRAWN_ART_ON: Readonly<Record<string, boolean>> = {
  "card-art.joulz-navy": true,
  "card-art.bolt-stripes": true,
  "card-art.grid": true,
  "card-art.waves": true,
  "card-art.hexes": true,
  "card-art.dots": true,
  "card-art.sunburst": true,
  "card-art.tier.spark": true,
  "card-art.tier.charge": true,
  "card-art.tier.volt": true,
  "card-art.tier.surge": true,
  "card-art.tier.storm": true,
  "card-art.tier.lightning": true,
  "card-art.tier.top-500": true,
  "card-art.crimson": true,
  "card-art.galaxy": true,
  "card-art.royal": true,
  "card-art.emerald": true,
  "card-art.lava": true,
  "card-art.diamond-plate": true,
  "card-art.frost": true,
  "card-art.neon-skyline": true,
  "card-art.static": true,
  // Stage 12 A3: the flat card arts rendered on the studio (scripts/identity-art/card_arts.py); Neon Circuit, Gold
  // Circuit and Aurora animated with their own light (scripts/cosmetic-redraws/v3/showpieces.ts).
  "card-art.sunset": true,
  "card-art.neon-city": true,
  "card-art.gold-circuit": true,
  "card-art.aurora": true,
  "card-art.neon-wave": true,
  "card-art.grid-runner": true,
  "card-art.neon-pulse": true,
  "card-art.neon-circuit": true,
  "card-art.circuit": true,
  // New (24 Dec 2026, the shop art build; docs/art/wave-5/catalogue.json): drawn when equipped, offered nowhere yet.
  "card-art.event-horizon": true,
  "card-art.maple-dusk": true,
  "frame.bronze": true,
  "frame.silver": true,
  "frame.obsidian": true,
  "frame.plain": true,
  "frame.gold": true,
  "frame.diamond": true,
  "frame.neon-circuit": true,
  "frame.founding": true,
  "frame.top-500": true,
  // Off for the beta (Joe, 6 Dec 2026): the Championship is switched off, so its frame keeps today's drawing.
  "frame.championship": false,
  "frame.s1-spark": true,
  "frame.s1-charge": true,
  "frame.s1-volt": true,
  "frame.s1-surge": true,
  "frame.s1-storm": true,
  "frame.s1-lightning": true,
  "frame.s1-top-500": true,
  "frame.firebird": true,
  "name-colour.chrome": true,
  "name-colour.neon-pink": true,
  "name-colour.neon-cyan": true,
  "name-colour.neon-red": true,
  "name-colour.electric-orange": true,
  "name-colour.amethyst": true,
  "name-colour.gold-leaf": true,
  "name-colour.emerald-glow": true,
  "name-colour.sapphire": true,
  "name-colour.prism": true,
  "name-colour.neon-flux": true,
  "avatar-finish.carbon": true,
  "avatar-finish.chrome": true,
  "avatar-finish.holographic": true,
  "avatar-finish.neon-glow": true,
  "avatar-accessory.neon-bolt": true,
  "reaction.spark": true,
  "reaction.zap": true,
  "reaction.clutch": true,
  "reaction.captains-calls": true,
  "reaction.retro-arcade": true,
  "reaction.neon-signs": true,
  "celebration.spotlight": true,
  "celebration.shockwave": true,
  "celebration.circuit-overload": true,
  "celebration.confetti-pop": true,
  "celebration.fireworks": true,
  "celebration.gold-rush": true,
  "celebration.power-surge": true,
  "avatar-special-edition.neon-captain-joulz": true,
  "tile-style.circuit-trace": true,
  "card-back.royal-damask": true,
  "card-back.holo-foil": true,
  "card-back.neon": true,
  "card-back.twin-currents": true,
  "game-skin.crazy-golf.watermelon": true,
  "game-skin.crazy-golf.disco": true,
  "game-skin.crazy-golf.neon-glow": true,
  "game-skin.crazy-golf.plasma": true,
  "game-skin.cue-ball.pixel-pool": true,
  "game-skin.cue-ball.galaxy-set": true,
  "game-skin.cue-ball.neon-8-ball": true,
  "game-skin.cue-ball.neon-ball-set": true,
  "game-skin.curl-champ.glacier": true,
  "game-skin.curl-champ.aurora": true,
  "game-skin.curl-champ.neon-stones": true,
  "game-skin.full-house.midnight-felt": true,
  "game-skin.full-house.crimson-velvet": true,
  "game-skin.full-house.neon-felt": true,
  "game-skin.top-bins.comet": true,
  "game-skin.top-bins.retro-leather": true,
  "game-skin.top-bins.neon-football": true,
  "game-skin.apex.racing-stripes": true,
  "game-skin.apex.molten-gold": true,
  "game-skin.apex.neon-paint": true,
  "world-theme.apex.neon-night": true,
  "world-theme.crazy-golf.neon-course": true,
  "world-theme.curl-champ.neon-rink": true,
  "world-theme.cue-ball.neon-table": true,
};

/** Whether this item draws its redrawn art (false for anything not listed). */
export function redrawnArtOn(id: string | null | undefined): boolean {
  return !!id && REDRAWN_ART_ON[id] === true;
}

/**
 * Redrawn default looks: what every player sees with nothing equipped (not cosmetics, so not in the catalogue). Off
 * draws today's look exactly; on draws the redraw. One line per look, for Joe to approve.
 */
export const REDRAWN_DEFAULT_LOOKS: Readonly<Record<string, boolean>> = {
  "default.crazy-golf.course": true,
};

/** Whether a default look draws its redraw (false for anything not listed). */
export function redrawnDefaultOn(id: string): boolean {
  return REDRAWN_DEFAULT_LOOKS[id] === true;
}
