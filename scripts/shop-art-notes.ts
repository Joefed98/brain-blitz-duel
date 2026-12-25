/**
 * One or two lines an item on the shop art build's sheets (scripts/shots/shop-art-sheet.ts): what was built, where it
 * leaves the concept on purpose, and what moves (nothing under Reduce Motion or Battery saver).
 */
export const NOTES: Readonly<Record<string, string>> = {
  "card-art.grid": "A real floor of lit tubes falling into a well. Light runs down the tubes in three waves.",
  "card-art.circuit": "A bolt chip on a modelled board: glowing glass, polished frame, steel legs, tracks. The chip breathes and a pulse leaves along the tracks.",
  "card-art.dots": "Two strands of glass beads joined by rungs. The light travels along the strands, bead by bead.",
  "card-art.static": "The concept's bolt, built: it stands out of a wall of signal blocks, and its cyan and magenta ghosts slip either side of it.",
  "card-art.lava": "A volcano at night, its ash cloud lit red from below. The crater glows and lava runs in three waves.",
  "card-art.neon-pulse": "A heartbeat drawn in glass tube over a wet floor. A beat runs along the tube.",
  "card-art.frost": "One snow crystal, every arm modelled, over a frozen lake. The light behind it breathes and its facets catch in turn.",
  "card-art.tier.charge": "Changed: the concept's stone temple became a real generator: a ringed column under a glass globe of plasma, throwing arcs. The core breathes and the arcs trade places.",
  "card-art.emerald": "Cut crystal, each face its own plane, growing out of dark rock. The heart glows, then the edges catch.",
  "card-art.neon-city": "A modelled street of towers, a raised road and a wet avenue. Windows and signs come on in groups.",
  "card-art.tier.surge": "Built again for this pass: a breaking wave cut along its own flow, so the light rides round the hollow, with some sixty thousand flecks of foam. The light in the water swells and the spray catches it.",
  "card-art.event-horizon": "The ring is where light really goes: the disc's paths round the dark centre were solved, so its far side bends up over the top.",
  "card-art.maple-dusk": "A hilltop pagoda, a maple and a low sun, all modelled. Lamps flicker and leaves stir.",
  "frame.bronze": "Riveted plates and a woven grille over coals. The vents glow and dim.",
  "frame.silver": "Ridged silver blades with deep blue stones cut into them. The stones light in turn.",
  "frame.gold": "Changed: the concept's winged V became our own crest: a black enamel medal with the Joulz bolt between laurel sprays. A shine crosses the gold.",
  "frame.obsidian": "A rail of solid volcanic glass cracked with violet light, black blades and cut crystals at the corners. The cracks and the crystals pulse.",
  "frame.diamond": "Cut baguettes climbing to one big blue stone, and a pointed blue crystal at each corner. Fire passes from stone to stone.",
  "frame.neon-circuit": "Machined panels carrying lit traces and pink cells. Light runs the traces in three steps.",
  "frame.s1-surge": "One breaking wave a side: it draws up from the foot of the card and throws its crest over the corner in fingers of foam. Light swells through the water.",
  "frame.championship": "Ruby enamel in gold, feathered wings, the cup over a ribbon, and the CHAMPION plaque kept. Its switch stays off, as it was before this work.",
  "frame.firebird": "A bird of separate feathers over the top rail, its wingtips at the corners. Flame travels in from the corners until the wings light.",
  "card-back.twin-currents": "Two silver koi over red waves carved in black lacquer, every scale its own piece. Changed: it reads the same either way up, as a card back should. Still, like the other backs.",
  "name-colour.chrome": "Solid polished letters with a horizon line. A shine sweeps across.",
  "name-colour.sapphire": "Clear blue letters with a lit upper edge and a soft halo outside them.",
  "name-colour.amethyst": "Violet letters with a lit upper edge and a soft halo outside them.",
  "name-colour.neon-red": "Coral centres, the red glow kept outside the letters.",
  "name-colour.electric-orange": "Solid tangerine letters with a lemon highlight.",
  "game-skin.crazy-golf.watermelon": "Built in the game: a dimpled ball in rind, with a wedge of flesh and pips. Photographed on its hole.",
  "game-skin.crazy-golf.disco": "Built in the game: mirror tiles in bands of colour that light themselves, and glints that follow the ball. Photographed on its hole.",
  "game-skin.cue-ball.pixel-pool": "Built in the game: all sixteen balls in glossy cubes, inside each ball's own size. Photographed on the table.",
  "game-skin.top-bins.comet": "Built in the game: black iron over molten seams, with a flame along its flight. Photographed on the pitch.",
  "game-skin.top-bins.retro-leather": "Built in the game: stitched panels of worn leather. Photographed on the pitch.",
  "game-skin.apex.racing-stripes": "Changed: the concept drew a road car, but the game's car is an open-wheeler, so its own car wears the stripes.",
  "game-skin.curl-champ.glacier": "Built in the game: the stone cut from cracked blue ice, its handle polished gold. Photographed on the sheet.",
  "avatar-finish.carbon": "A real twill under deep gloss, the visor's cyan caught along every edge, in a polished bezel.",
  "avatar-finish.neon-glow": "Four trails of light flying round the Captain, pink and cyan, over a halo in the player's own colour.",
  "avatar-accessory.neon-bolt": "A pin of deep pink and blue glass in a pale metal rim, forked lightning caught inside it.",
  "reaction.captains-calls": "Four moulded plates, a colour each. The words and their sizes are unchanged.",
  "tile-style.circuit-trace": "A bevelled case with lit keys and traces round the rim. The middle stays clear for the game's own picture.",
  "celebration.spotlight": "A truss of four stage lamps over the podium, gold confetti, the Captain in the corner. The beams come up in pairs.",
  "celebration.fireworks": "Three bursts over the podium, each lighting the scene in its own colour as it opens.",
  "celebration.shockwave": "A ring of violet light bursting out from behind the podium and across the floor.",
  "celebration.circuit-overload": "Coils and board round the podium. Traces charge, then an arc jumps.",
};

/**
 * The fallback list (Joe, 24 Dec 2026): items whose build still falls clearly short of the concept at the size the shop
 * shows them, and why. Each keeps today's look in the app until Joe decides (a new
 * item has none, and is offered nowhere); the concept picture is ready in
 * docs/design/shop-art-dec24/fallback, wired to nothing. Never a game skin: a skin must be the game's own drawing.
 */
export const FALLBACK: Readonly<Record<string, string>> = {
  "frame.s1-surge": "Clearly short on finish. The wave has the right shape, but its foam still reads as beads and the water is paler and flatter than the concept's deep, wet blue. Today's frame stays in the app.",
  "frame.championship": "Clearly short on richness. The cup is small and plain beside the concept's, the ribbon is flat and the red has no depth. Its switch was off already, so today's frame stays in the app.",
  "frame.firebird": "Short on ornament. The bird holds its own, but the corners are plain beside the concept's curling plumes, and the feathers lack its fine gold edges. A new item, offered nowhere yet, so nothing ships either way.",
};
