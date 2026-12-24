"""The finish and performance box sounds (24 Dec 2026): what was asked of ElevenLabs, as data.
Usage: python3 -I scripts/sound-finish-dec24/plan.py   (writes docs/sound-cues/review-dec24/plan.csv and prints the lists)

One row a sound, two takes each. `slots` names the manifest slots the picked take would fill; a name in brackets has no
slot yet (nothing is wired here). Columns match the earlier batches' CSVs, so the house pipeline reads them.
"""
import csv, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT = os.path.join(ROOT, "docs", "sound-cues", "review-dec24", "plan.csv")

WIN = " Emphatic, premium, electric, dark and clean, one strong hit then a short tail. No voice, no crowd, no jingle."
LOSS = " Quiet, low and restrained, dignified, fading to nothing. No voice, no melody, no alarm."
DRY = " Premium, close, clean, dry. No voice, no music."

SHARED = [  # key, slots, target ms, seconds generated, prompt
    ("shared.box.arrive", "every <id>.box", 600, 0.8, "A heavy, finely made metal object gliding in and locking into place, deep soft thud with a faint electric hum at the lock." + DRY),
    ("shared.box.count", "(shared.box.count)", 700, 0.7, "A fast run of tiny precise electric ticks, accelerating and rising in pitch, like a high-end meter charging up." + DRY),
    ("shared.box.landWin", "(shared.box.landWin)", 900, 1.0, "A meter hitting full: one tight powerful electric impact with a bright metallic ring and a deep sub thump." + DRY),
    ("shared.box.landLoss", "(shared.box.landLoss)", 700, 0.8, "A meter coming to rest: one soft low muted thud, a faint electric hum settling down and stopping." + DRY),
    ("shared.box.continue", "(shared.box.continue)", 220, 0.5, "One crisp weighted button press on machined metal, short low click with a tiny electric spark." + DRY),
]

CATEGORY = {  # id: (label, win, loss)
    "number": ("Number", "A heavy brass combination mechanism snapping into alignment, then a deep resonant struck-metal bell charged with electricity.", "A brass mechanism winding down, slow low clicks spacing out, then one muted low metal note."),
    "speed": ("Speed", "A fast electric whoosh slamming into a hard tight impact, sharp crackling edge, instant power.", "Fast energy running out: a short falling air rush, low, ending in a soft dull thump."),
    "attention": ("Attention", "A camera-sharp focus snap, then a pure glass and steel chime hit with a deep pulse under it.", "A soft low glass tone dimming out of focus, a gentle deep pulse beneath it fading."),
    "word": ("Word", "Heavy metal type blocks slamming home in one press, a deep wooden and steel thunk with a charged electric ring.", "Wooden letter blocks settling back onto a table, slow and soft, one low hollow knock."),
    "pattern": ("Pattern", "Precision stone and metal pieces locking together in one quick cascade, ending in a deep solid slam with an electric shimmer.", "Stone pieces sliding slowly to a halt, unlocked, a low dull scrape and a soft settle."),
    "logic": ("Logic", "A great vault mechanism turning over, bolts drawing back in sequence, then a deep steel boom with a rising electrical hum.", "A vault bolt sliding quietly shut, a low steel thud a long way down, a faint hum switching off."),
    "joulz": ("Joulz", "A massive high-voltage discharge, a sharp lightning crack into a huge deep power-core boom, sizzling out.", "A power core shutting down, the deep electric hum falling in pitch and dying, one last faint crackle."),
    "retro": ("Retro", "A classic arcade cabinet power hit: a fast rising analogue synth sweep into a fat square-wave impact with a gritty bass drop.", "An old arcade machine powering down, a low analogue synth tone sinking slowly to silence."),
    "sports": ("Sports", "A stadium-scale impact: a deep taiko and steel hit with a hard electric snap, broadcast sting, powerful and short.", "Floodlights switching off in an empty stadium, a low heavy clunk and a deep fading hum."),
    "cards": ("Cards & Board", "A deck of cards snapped down hard on a felt table, heavy ceramic chips landing, and a deep warm struck-brass resonance.", "Cards laid down gently on felt, one soft low wooden table knock, stillness."),
    "action": ("Action", "A huge action trailer hit: a metal slam, a deep sub impact and a tearing electric arc, hard and fast.", "A distant heavy impact, a low rumble of debris settling, wind dying away."),
    "strategy": ("Strategy", "A crystal energy field charging and locking, a deep resonant boom with a hard crystalline crack.", "A crystal energy field losing charge, a low glassy hum sagging and going dark."),
}

GAMES = {  # category: {id: win}
    "joulz": {
        "storm": "A thunderstorm breaking: one colossal close lightning strike, a deep rolling thunder boom, then charged air clearing.",
        "chargebank": "A huge capacitor discharging into a steel vault, a rising electric whine cut off by a massive bank-door slam.",
        "circuit": "A live circuit closing: electricity racing round a track into a hard high-voltage contact snap and a deep power surge.",
        "divide": "An energy barrier splitting apart, a tearing electric rip down the middle into a deep clean double boom.",
        "reactor": "A reactor core reaching stable full power, a heavy turbine swell into a deep contained boom and a steady glowing hum.",
    },
    "action": {
        "bastion": "A heavy tank cannon firing its last shell, a deep armoured blast and a long steel echo across a valley.",
        "orbit": "A rocket burning hard into a star, a roaring engine surge into an immense deep solar boom.",
        "swerve": "A spaceship's lance weapon tearing through rock, a hard laser crack, a giant asteroid shattering, deep space boom.",
        "skyline": "A giant steel girder dropping onto a tower and locking, a massive construction clang with a deep ground thud.",
        "vertigo": "A heavy steel ball rolling fast through a gate, a metallic rush into a hard magnetic clamp and a deep ring.",
        "flip": "A cavern of obsidian erupting, a stone crack, a molten lava burst and a deep volcanic boom.",
        "nightshift": "A getaway van door slamming, a powerful engine igniting, heavy gold bars landing with a dense metal thud.",
        "ricochet": "A sword drawn and struck once, a ringing steel blade hit over a deep temple drum.",
        "swing": "A thick rope cracking taut, a fast rush of air and a heavy two-footed landing with a deep jungle drum hit.",
    },
    "retro": {
        "hover": "A flying saucer going to full boost, a rising analogue synth engine sweep into a hard square-wave impact.",
        "breaker": "A whole wall of bricks smashing at once, bitcrushed explosion with a fat analogue bass hit.",
        "snake": "A meteor slamming through, a fiery downward synth roar into a gritty eight-bit explosion.",
        "blockfall": "Four heavy blocks slamming and clearing at once, a tight digital crush with a deep synth bass drop.",
        "goldrush": "A spiral drill breaking through rock into a hollow chamber, a grinding surge, a crack and a dense metallic gold ring.",
        "touchdown": "A lunar lander touching down, a thruster burst cutting off into a solid heavy metal clamp and a synth power tone.",
        "beat": "A final club downbeat, one huge analogue kick, clap and distorted synth stab together, tight reverb tail.",
        "burst": "An atomic chain reaction, quick stacked crackles collapsing into one deep synth detonation.",
        "cross": "A cargo airlock sealing in space, a pressurised hiss into a heavy clamp and a rising synth power-up.",
        "rally": "A neon ball struck at full power, a hard electronic crack ricocheting into a deep pulse hit.",
        "wavefront": "A giant alien mothership exploding, a deep bitcrushed blast with a falling analogue synth and a bass shockwave.",
        "pinball": "A pinball table lighting up completely, rapid solenoid knocks into one massive bell and coil slam.",
    },
    "sports": {
        "bullseye": "An arrow released and striking dead centre, a taut bowstring snap, a deep solid target thud with a resonant quiver.",
        "bintoss": "A ball dropping clean through a steel chain net, a sharp chain snap and a deep arena floor boom.",
        "minigolf": "A golf ball dropping into a cup, a crisp hollow rattle and drop, then a deep polished impact.",
        "pool": "A hard cue strike and the final ball slamming into a leather pocket, a dense ivory crack and a deep wooden thud.",
        "curling": "A heavy granite stone knocking another clear, a deep stone crack ringing across ice.",
        "homerun": "A wooden bat crushing a baseball, one enormous clean crack that echoes across an open stadium.",
        "freekick": "A football struck hard into the top corner of the net, a deep boot thump, a net ripple snap and a heavy boom.",
        "racing": "A race car crossing the line at full speed, a screaming engine pass with a hard gear crack and a deep whoosh.",
        "alleyroll": "A heavy wooden ball dropping into the top ring, a solid wood and brass knock with a deep resonant ring.",
        "downhill": "A skier carving to a hard stop at the finish, a sharp spray of ice and snow and a deep mountain boom.",
        "slipstream": "A cycling sprint to the line, a fast carbon wheel whirr rising into a rush of air and a hard deep impact.",
        "puckrush": "An ice hockey slapshot hitting the back of the goal, a sharp stick crack and a heavy metal post and net slam.",
    },
    "cards": {
        "freecell": "Four stacks of cards squared and snapped down in quick succession, ending in one firm deep table hit.",
        "mahjong": "Heavy ivory tiles sweeping together and one final tile slapped down hard on wood, a deep resonant knock.",
        "tripeaks": "A fast run of card flips climbing into one hard snap, then a deep warm gong-like brass note.",
        "fivehands": "A winning poker hand slammed onto felt, a heavy stack of clay chips pushed in, a deep brass hit.",
        "rummy": "A full hand of cards fanned and laid down with a sharp decisive snap, a deep polished wood knock.",
    },
    "strategy": {
        "matchup": "Large cut gemstones shattering into light, a hard crystal crack over a deep resonant boom.",
        "bubble": "A deep underwater pressure burst, a heavy surge of water and one dark resonant sonar hit.",
        "inkbridge": "Heavy coins landing in an iron pot, a dense metal pour into a deep cauldron ring.",
        "outpost": "A crystal tower firing its final beam, a charged energy lance into a deep shield boom.",
        "tilt": "A steel marble rolling fast and dropping home, a wooden table thud and a deep polished metal ring.",
    },
    "number": {
        "balance": "Heavy iron scales swinging level and locking, taut chains clinking once, a deep balanced iron gong.",
        "checkout": "A steel dart hitting the board dead on, a dense hard thud with a charged metallic ring.",
        "kakuro": "A row of heavy enamel keys locking down in sequence into one deep steel stamp.",
        "numline": "A steel pin driven into a brushed metal bar at the exact mark, a precise hard ping and a deep thud.",
        "numpyramid": "A great stone capstone dropping onto a pyramid, a massive stone slam with a low rumbling resonance.",
        "target": "Gold plates locking onto an exact mark, a fast mechanical dial spin into one deep precise clunk.",
    },
    "speed": {
        "whack": "A heavy mallet's final blow, one enormous padded steel slam with a deep floor shake.",
        "numhunt": "A fast climb of tight metallic steps rising to one hard bright steel strike.",
        "chain": "A heavy steel chain pulled taut and locking, fast link rattle into one huge iron clank.",
        "clayshoot": "A shotgun blast shattering a clay target, a deep powerful shot, sharp ceramic burst, open-air echo.",
        "tendrop": "Heavy number blocks dropping and fusing into one, a dense stacked thud with an electric weld crack.",
        "snap": "A palm slamming down on a card table, one huge sharp slap with a deep wooden boom.",
        "sprint": "A sprinter breaking the tape, pounding fast footsteps into a rush of air and a deep powerful hit.",
        "truecolours": "A rapid shutter of glass colour filters locking into place, a bright glass crack over a deep pulse.",
    },
    "attention": {
        "spotdiff": "A lighthouse lamp switching to full beam, a heavy electrical clunk, a glass resonance and a deep sea boom.",
        "pairmatch": "Two heavy magnetic plates finding each other and clapping shut, a dense click with a warm deep ring.",
        "commonground": "Two halves of a heavy medallion joining, a solid metal lock and one deep resonant tone.",
        "cups": "A heavy metal cup slammed down on a round wooden table, a bold hollow knock with a deep ring.",
        "landing": "A jet landing at night, tyres biting the runway with a short screech into a deep reverse-thrust roar.",
        "maze": "A massive stone labyrinth gate unlocking and rolling open, iron key turn into a deep stone boom.",
        "bomb": "A bomb disarmed: a wire cut with a sharp snip, a tense hum stopping dead, then one deep release of pressure.",
    },
    "word": {
        "wordslide": "A brass drum of letters spinning and clamping shut, a padlock snapping into a deep metallic thunk.",
        "strikeout": "A bank of heavy lamps slamming on one after another, ending in a deep electrical thump.",
        "swapword": "Two gold ingots swapped and set down, a dense polished metal clunk with a deep golden ring.",
        "tilegrid": "Heavy interlocking tiles clamping together, a quick stack of solid clicks into one deep slab slam.",
        "wordhunt": "A forest at night, a great oak door swinging shut, a deep wooden boom with a charged glow hum.",
        "wordsearch": "A powerful searchlight locking on, a heavy switch throw and a rising electric beam into a deep hit.",
        "letterwheel": "A heavy wheel spinning and stopping dead on its mark, a fast ratchet into a hard steel lock.",
        "wordsmith": "A blacksmith's hammer striking a glowing core, one bright anvil hit with a deep energy pulse.",
        "wordthief": "A safe cracked and swung open, a quick tumbler click into a heavy steel door and a dense weight dropping into a bag.",
    },
    "pattern": {
        "blockparty": "The last stone slab dropping into a perfect floor, a heavy precise stone slam with a tight low ring.",
        "blueprint": "A tower of heavy blocks completed, one solid concrete and steel set-down with a deep foundation boom.",
        "flow": "Glass marbles dropping into every socket at once, a tight cascade of glass knocks into a deep warm pulse.",
        "gravity": "A heavy tray tipping over and marbles thudding home, gravity reversing with a deep warping whoosh into a slam.",
        "iceslide": "A block skidding fast over ice and slamming into a gold gate, an icy scrape into a hard frozen crack.",
        "laser": "A high-power laser beam igniting through crystal, a sharp focused zap splitting into a deep humming burst.",
        "pipes": "High-pressure water surging through steel pipes, a rushing build into a deep valve slam.",
        "push": "A massive crate shoved into its final place, a heavy grinding push into a deep warehouse boom.",
        "rings": "Great brass gears meshing and stopping in alignment, a smooth heavy turn into a deep locking clunk and ring.",
        "trio": "Three heavy tiles struck down one, two, three, the third the hardest with a deep electric ring.",
        "unblock": "A powerful car launching through an open gate, a heavy barrier lifting and a deep engine surge.",
        "untangle": "Taut steel wires snapping free into perfect tension, one deep plucked cable resonance with an electric edge.",
    },
    "logic": {
        "balltrack": "Steel marbles running down a track and dropping home together, a fast rolling rattle into a deep metal cup hit.",
        "bridges": "A great iron bridge span dropping into place, a heavy riveted steel clang with a deep water boom.",
        "codebreaker": "A code machine accepting the key, rapid rotor clicks into a heavy steel release and a deep electric tone.",
        "fences": "A current racing round a wire loop and closing it, a quick electric run into a hard deep contact hit.",
        "fillomino": "The last region sealing, heavy enamel plates pressing flat with one deep airtight thud and a low ring.",
        "flood": "One great wave of water flooding a chamber, a deep surge crashing into a single heavy boom.",
        "lightup": "A whole street of iron lamps igniting at once, a deep electrical whoomp and a warm rising hum.",
        "minesweeper": "A minefield made safe, a buried mine defused with a heavy metal click and a deep underground thump rolling away.",
        "nonogram": "A stone mosaic completed, the last tile tapped in hard, a tight ceramic knock with a deep cathedral-like ring.",
        "queens": "A heavy gold crown set down on a marble plinth, a dense regal metal ring over a deep stone thud.",
        "roundtrip": "A wax seal stamped hard onto a map, a deep wooden press thud with a warm iron ring.",
        "safe": "A bank safe opening, the final tumbler dropping, a wheel spinning and a huge steel door releasing with a deep groan.",
        "shikaku": "A sheet of steel cut into perfect panels, a sharp shear cut into a deep flat slam.",
        "sudoku": "A heavy wooden puzzle box closing perfectly, a precise clasp snap and a deep solid knock.",
        "tents": "Canvas snapping taut in the wind and a stake driven in with one hammer blow, a deep earthy thud.",
        "tower": "A massive ring dropped onto a gold post, a long metal slide into a deep temple gong.",
        "trail": "Stone slabs setting down along a path in quick steps, the last one landing with a deep earthen boom.",
        "tubes": "A sealed flask reaching full pressure, a quick rising liquid fill into a hard glass ring and a deep chemical whoomp.",
    },
}

# Re-makes (24 Dec 2026, after the first review of levels): a sharp hit with a long quiet tail reaches the peak limit
# before the library's level, so these sounds are asked for again in the same character with a full, held body.
# process.py keeps, for each sound, the takes that sit at level. key: the text before the shared style words.
WIN_FULL = " Emphatic, premium, electric, dark and clean: a thick, loud, powerful body that holds, then a short tail. No voice, no crowd, no jingle."
LOSS_FULL = " Low, restrained, dignified: one full, close, steady low tone held throughout, fading only at the end. No voice, no melody, no alarm."
LOUDER = {
    "shared.box.landLoss": "A meter settling to rest: a full, warm low electric hum, close and steady, sinking gently in pitch and stopping on one soft padded thud. Premium, clean, dry. No voice, no music.",
    "number.finish.loss": "A heavy brass flywheel slowing down, a dense low metallic hum sinking in pitch under slow soft clicks.",
    "attention.finish.win": "A thick glass and steel chord struck hard, a broad bright resonance ringing loud over a huge deep electric pulse.",
    "attention.finish.loss": "A wide low glass resonance slowly losing focus, a deep steady pulse humming underneath it.",
    "word.finish.loss": "A great wooden printing press easing to a stop, a long low timber groan and a deep hollow hum.",
    "pattern.finish.loss": "A huge stone slab grinding slowly to a halt, a dense continuous low rumble sinking into the ground.",
    "logic.finish.loss": "A vast steel vault winding down, a heavy continuous low machine hum sinking in pitch behind a closing door.",
    "cards.finish.win": "A huge brass gong struck with a heavy mallet in a dark wood-panelled card room, a rich loud bronze roar over a deep table slam.",
    "cards.finish.loss": "A low bowed double bass string and warm wooden resonance in an empty card room, sinking slowly.",
    "bullseye.finish.win": "A massive arrow slamming into a great target, the shaft vibrating loudly, a thick buzzing wooden drone over a deep boom.",
    "minigolf.finish.win": "A deep polished metal cup ringing loud like a struck bell as a heavy ball drops home, a fat resonant boom beneath.",
    "curling.finish.win": "A giant granite stone roaring across ice into a colossal stone collision, a long loud icy resonance and a deep rumble.",
    "homerun.finish.win": "A colossal bat strike exploding into a roaring stadium-sized shockwave, a thick thundering boom rolling out through the night air.",
    "alleyroll.finish.win": "A heavy ball thundering up a wooden ramp into a great brass ring, a loud rich brass clang humming over a deep boom.",
    "freecell.finish.win": "Four great vault-like card drawers slamming shut together, a dense wooden thunder and a loud low bronze hum.",
    "mahjong.finish.win": "A wall of heavy ivory tiles crashing together in a dense loud cascade, into a huge temple drum with a long rolling boom.",
    "tripeaks.finish.win": "A rushing storm of cards sweeping upward into a giant bronze gong, loud and rich, its low roar held.",
    "fivehands.finish.win": "An avalanche of heavy clay chips pouring across a table, dense and loud, into a giant low brass blast and boom.",
    "rummy.finish.win": "A thick sheaf of cards sweeping across a table in one loud rich rush, into a massive polished wood slam and a held bronze hum.",
    "tilt.finish.win": "A heavy steel marble thundering round a wooden bowl, a dense loud rolling roar dropping into a huge ringing metal boom.",
    "numpyramid.finish.win": "A colossal stone capstone grinding into place, a thunderous continuous stone rumble and a huge earth-shaking boom.",
    "letterwheel.finish.win": "A giant steel wheel roaring round at speed, a dense loud mechanical whirr clamping into a massive ringing steel lock.",
    "blueprint.finish.win": "A skyscraper frame locking together, a thunderous concrete and steel boom with a loud long girder resonance.",
    "codebreaker.finish.win": "A wartime code machine surging to full power, a dense loud electric rotor whirr into a massive steel release and a deep held tone.",
    "lightup.finish.win": "A whole city street of iron lamps surging alight, a huge electrical whoomp swelling into a loud, thick, warm mains hum.",
    "nonogram.finish.win": "A vast stone mosaic locking whole, a loud cathedral-sized stone resonance and a deep organ-like boom.",
    "roundtrip.finish.win": "A giant iron press stamping a seal, a crushing low thud with a loud, thick, warm iron resonance humming on.",
    "sudoku.finish.win": "A monumental wooden puzzle vault closing, a dense heavy timber slam with a loud, deep, held wooden and brass resonance.",
}

# Where that prompt still came out thin, a second or third wording (all are kept, so every generation matches its prompt).
LOUDER_2 = {
    "shared.box.landLoss": "Thick low electric hum powering down: strong and steady from the first instant, sliding down in pitch, ending in a soft stop. Premium, clean, dry. No voice, no music.",
    "minigolf.finish.win": "Huge polished bronze bowl struck once, a loud, deep, singing metal tone that holds at full strength, with a golf ball's hard click at the very start.",
    "curling.finish.win": "Deep granite roar, a loud unbroken low stone rumble surging into one gigantic collision and a booming icy drone that holds.",
    "homerun.finish.win": "Massive bat crack fused with a distorted sub-bass explosion, a dense loud low roar that holds at full strength like a jet passing.",
    "freecell.finish.win": "Great bronze gong and a deep piano-frame boom struck together, loud and rich, a fast riffle of cards at the very start, the low tone held.",
    "mahjong.finish.win": "Enormous temple bell and low taiko struck together, a loud deep bronze tone that holds, one hard ivory tile slap at the very start.",
    "rummy.finish.win": "Warm heavy brass gong swelling loud under a quick sweep of cards, a dense low bronze roar that holds at full strength.",
    "lightup.finish.win": "Giant electrical transformer switching on, a loud thick low mains hum hitting at once and holding at full strength, bright filament crackle on top.",
    "nonogram.finish.win": "Vast pipe organ low note and grinding stone locking together, loud, dense and unbroken, holding at full strength.",
    "roundtrip.finish.win": "Colossal iron bell struck by a heavy press, a loud low iron tone humming at full strength and holding.",
}
LOUDER_3 = {
    "minigolf.finish.win": "Golf ball's hard click fused with a deep electric bass blow, a loud thick low tone that holds at full strength like a power line, a metal cup humming with it.",
}


def rows():
    for key, slots, ms, secs, prompt in SHARED:
        yield {"file": key, "slots": slots, "category": "Shared", "name": key.split(".")[-1], "target_ms": ms, "generated_s": secs, "loop": "no", "prompt": prompt}
    for cat, (label, win, loss) in CATEGORY.items():
        for kind, text, tail in (("win", win, WIN), ("loss", loss, LOSS)):
            yield {"file": f"{cat}.finish.{kind}", "slots": f"<id>.finish.{kind}, {len(GAMES[cat])} games", "category": label, "name": f"{label} {kind}", "target_ms": 2400, "generated_s": 2.5, "loop": "no", "prompt": text + tail}
    names = dict(re.findall(r'^  (\w+): "([^"]+)",', open(os.path.join(ROOT, "src/lib/duel/gameNames.ts"), encoding="utf-8").read(), re.M))
    for cat, games in GAMES.items():
        for g, text in games.items():
            yield {"file": f"{g}.finish.win", "slots": f"{g}.finish.win", "category": CATEGORY[cat][0], "name": names[g], "target_ms": 2400, "generated_s": 2.5, "loop": "no", "prompt": text + WIN}


def louder_prompt(key):
    """The re-make's prompts for a sound, " | " between them, or "" where the first prompt's takes were at level."""
    tail = "" if key.startswith("shared.") else LOSS_FULL if key.endswith(".loss") else WIN_FULL
    return " | ".join(d[key] + tail for d in (LOUDER, LOUDER_2, LOUDER_3) if key in d)


if __name__ == "__main__":
    rs = [{**r, "prompt_louder": louder_prompt(r["file"])} for r in rows()]
    assert set(LOUDER_2) <= set(LOUDER) <= {r["file"] for r in rs}
    src = open(os.path.join(ROOT, "src/lib/roundEnd/outcomes.data.ts"), encoding="utf-8").read()
    want = set(re.findall(r"^  (\w+): \{", src[src.index("export const OUTCOMES"):src.index("as const satisfies")], re.M))
    have = {g for c in GAMES.values() for g in c}
    print("games", len(have), "of", len(want), "missing", want - have, "extra", have - want)
    assert want == have and len({r["file"] for r in rs}) == len(rs)
    assert max(len(r["prompt"]) for r in rs) <= 450
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rs[0])); w.writeheader(); w.writerows(rs)
    secs = sum(r["generated_s"] * 2 for r in rs)
    print(len(rs), "sounds,", 2 * len(rs), "takes,", secs, "s generated, about", round(secs * 5), "credits; longest prompt", max(len(r["prompt"]) for r in rs))
