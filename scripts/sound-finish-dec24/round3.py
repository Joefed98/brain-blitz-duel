"""Round 3: the category stings and each game's own finish sounds.

Two kinds of prompt. Category stings are rewards, written from what the moment means to the player
(as in round 2). Game finishes are the event the signed finish shows, made for a game and not a film.
KEPT lists the first-round game wins that already are that event; nothing is spent on those.

  python3 -I scripts/sound-finish-dec24/round3.py lists > lists.json   # the prompts, grouped by length
  python3 -I scripts/sound-finish-dec24/round3.py <originals dir> <generations.json> <cache dir> [--measure]
The second levels the downloaded originals (<generation id>.mp3) and writes docs/sound-cues/review-dec24/round3/*.mp3
and round3.csv, or with --measure only reports. Nothing here is wired.
"""
import json, sys

GAME = " Punchy video game win sound, clean and tight, instant start, short bright tail in C major. No voice, no crowd, no music bed."
GAME_LOSS = " Short, soft video game loss sound, gentle and clean, instant start, quick fade, middle register. No voice, no buzzer, no music bed."
STING = " Premium game reward sound, C major, instant start, no voice."
STING_LOSS = " Premium game sound, C major, middle-high register, soft and kind, instant start, no voice."

# First-round game wins whose prompt is the event in the signed finish. Hover's is the reference.
KEPT = """storm circuit divide reactor bastion orbit skyline vertigo nightshift swing hover breaker blockfall
touchdown beat burst rally wavefront pinball bullseye minigolf pool homerun racing alleyroll downhill slipstream
freecell mahjong fivehands rummy outpost tilt balance kakuro clayshoot tendrop sprint landing bomb wordslide
strikeout letterwheel blueprint flow gravity laser pipes rings unblock untangle codebreaker fences flood
lightup tower""".split()

CATEGORY = {
    "number": ("The numbers add up exactly and the player wins, precise and satisfying: four crisp glass mallet notes climbing C E G C, perfectly even, landing on one bright gold bell chord.",
               "So close, have another go: three soft glass mallet notes stepping down G E C, evenly spaced, with a warm felt touch."),
    "speed": ("The fastest hands win, breathless and thrilling: a lightning-quick upward run of tiny electric plucks, over in a blink, into one bright sparkling synth chord.",
              "Out of breath, go again: a light quick run of electric plucks slowing down as it falls, A G E C, ending on a soft airy note."),
    "attention": ("You saw what everyone else missed: one clear glass ping, a shimmer opening up like eyes going wide, then a bright glowing bell chord.",
                  "It slipped past you this time: two soft glass pings, the second a step lower, in a gentle hazy shimmer."),
    "word": ("The perfect word, just in time: a brisk run of warm kalimba and wooden key notes skipping upward, landing on a rich piano and bell chord.",
             "The word did not come, never mind: three soft kalimba notes trailing down E D C like an unfinished sentence, warm and light."),
    "pattern": ("Everything falls into place: two quick interlocking lines of marimba and music box plucks weaving upward and meeting on one bright ringing chord.",
                "The pieces nearly fitted: two soft marimba plucks and two soft music box plucks taking turns downward, settling gently on C."),
    "logic": ("The answer clicks, clever and proud: two quiet muted plucks, a tiny pause, then a harp run opening into a warm glowing bell chord.",
              "Not solved yet, think again: a soft harp note, then two lower ones, unhurried and thoughtful, G E C."),
    "joulz": ("Pure electric victory, the biggest win in the house: a crackling zap sweeping up in pitch into a huge glowing golden synth chord with sparks dancing on top.",
              "The power gently runs down, ready to recharge: one soft electric synth note gliding down from G to C, with a last tiny friendly spark."),
    "retro": ("High score at the arcade: a fast square-wave chip arpeggio leaping up two octaves into a bright pulsing eight-bit chord with a sparkling coin shimmer. An original phrase.",
              "Insert another coin: four soft triangle-wave chip notes hopping down G E D C, rounded and friendly. An original phrase."),
    "sports": ("The final whistle and you are the champion: two quick stadium drum hits, then a bright bold brass and synth fanfare chord with a gleaming cymbal shimmer.",
               "Good game, next time: a soft muted brass phrase of three notes falling G E C over one light brushed drum."),
    "cards": ("You take the pot, smooth and stylish: a crisp card-snap accent, a quick vibraphone flourish running up, and a warm jazzy C major chord with a glint of gold.",
              "The table takes this one: a mellow vibraphone phrase of three notes easing down, A G E, with a soft brushed touch."),
    "action": ("You made it, heart pounding: a tight double drum hit driving into a soaring synth power chord, C to G to high C, bright and heroic.",
               "Down but not out: one soft rounded tom and a warm synth note bending gently down from G to E, with air around it."),
    "strategy": ("The plan worked, noble and assured: a warm horn-like synth rising from G up to C with crystal chimes blooming around it into a wide golden chord.",
                 "The plan needs one more try: a warm horn-like synth stepping down G to E, with a few crystal chimes fading softly."),
}

# id: (win event or None when a first-round take is kept, loss event)
GAMES = {
    # Joulz
    "storm": (None, "A bolt of electricity catches a small glowing shield: a quick crisp zap, then the shield's hum powers gently down with a few drops of rain."),
    "chargebank": ("A power machine filling to full charge: a fast rising electric whine as coil after coil lights, then one bright lightning crack that rings like gold.",
                   "An overloaded power coil letting go: a short fizz of sparks, then the hum winding softly down to nothing."),
    "circuit": (None, "A spark running along a wire meets a break: a quick electric trickle, one small pop, and the current fizzing out."),
    "divide": (None, "A bright laser line being drawn is snipped: a light rising electric trace cut by a neat zap, then a small falling fizzle."),
    "reactor": (None, "A small reactor core shutting itself down: two soft pressure hisses, a turbine whirr spinning down and a quiet click."),
    # Action
    "bastion": (None, "A stone and timber wall giving way: one compact muffled blast, a short tumble of bricks and planks, and settling dust."),
    "orbit": (None, "A little rocket falling back to its planet: a thruster sputtering twice, a short falling whistle and a soft bump."),
    "swerve": ("A sleek starfighter bursting clear of an asteroid field: crumbling rock flicked aside, then twin engines igniting and streaking upward into a bright shimmering whoosh.",
               "A spaceship breaking apart lightly and the escape pod popping out: a crisp crunch, a small hatch pop and a gentle drifting whoosh."),
    "skyline": (None, "A building floor slipping off a tall tower: a cable twang, a falling whoosh and a soft distant crash of planks and dust."),
    "vertigo": (None, "A big glassy ball rolling to a stop short of the gate: a hollow roll slowing down, a light iron clink and one soft rock back."),
    "flip": ("A runner bursting out of a dark cave into daylight: quick footsteps, a stone door bursting open and a wide radiant whoosh of light with warm chimes.",
             "A runner tumbling on a stone floor as the torches blow out: a light scuffed tumble, then three soft flame puffs going out one by one."),
    "nightshift": (None, "Caught at the museum: a sweeping spotlight clunks on, a heavy gold bar drops into a sack and a parked van's engine sputters off."),
    "ricochet": ("A nimble climber landing on a moonlit rooftop: a quick cloth flutter, two soft tile taps, then paper lanterns floating up with a rising sparkle of wind chimes.",
                 "Rooftop lanterns going out along a string: a light cloth flutter, a hand catching a stone ledge and four soft puffs in a falling row."),
    "swing": (None, "A vine slipping from a hand in the jungle: a short rope creak, a leafy swish and a small soft splash of water."),
    # Retro
    "hover": (None, "A flying saucer running out of time at the gate: a synth hover tone wobbling and sinking gently down, with one small force-field blip."),
    "breaker": (None, "A bouncing arcade ball slipping past the paddle: two light digital bleeps, a falling synth zip and a soft electric crackle across the floor."),
    "snake": ("A comet streaking up the screen and bursting into a golden star: a chain of quick rising digital blips turning into a bright zooming synth sweep and a glittering pop.",
              "A comet fizzling out: a digital zoom slowing and dropping in pitch, one soft bitty pop and a few falling sparks."),
    "blockfall": (None, "Falling blocks jamming at the top: three soft digital block clicks stacking up, then the stack powering down with a gentle synth droop."),
    "goldrush": ("Gold light racing up a mine shaft and coins fountaining out: a rising glittering synth rush, then a lively spray of bright arcade coin chimes.",
                 "A mining drill winding down: a small motor grinding slower and slower, then a few coins trickling away down a shaft."),
    "touchdown": (None, "A little lander drifting off its pad with the engine cutting out: a thruster coughing twice, then a wobbly falling synth tone and a soft bump."),
    "beat": (None, "The music losing its power: one held synth note bending gently down as the tape slows, with a soft click at the end."),
    "burst": (None, "An energy pulse failing to go off: a synth charge rising halfway, then collapsing with a soft electric crackle and a falling hum."),
    "cross": ("Five deliveries lighting up a space station: five quick bright synth beams switching on one after another, climbing in pitch, into a shining teleport shimmer.",
              "An astronaut floating off into space: a soft tether twang, a slow airy drift down in pitch and one tiny radio blip."),
    "rally": (None, "A neon ball slipping past the paddle: a light electronic tock, a fast zip downward and a soft ripple of current across the table."),
    "wavefront": (None, "A small starship losing power: one compact arcade pop, then its engine tone sliding gently down and out."),
    "pinball": (None, "A pinball draining between the flippers: two quick flipper clacks, a steel ball rolling away and one low soft bell as the table lights drop."),
    # Sports
    "bullseye": (None, "An arrow falling short: a light bowstring twang, a soft thup into the grass and a small wooden wobble."),
    "bintoss": ("A shower of crumpled paper balls dropping into a plastic bin: a rapid flurry of light papery pops and one hollow bucket bonk, topped with a bright gold sparkle.",
                "A crumpled paper ball bouncing off the rim of a plastic bin: a hollow plastic tick, two light papery bounces on the desk and stillness."),
    "minigolf": (None, "A golf ball rolling past the cup as the windmill stops: a soft roll over felt slowing down, one tiny lip tick and a wooden sail creaking to rest."),
    "pool": (None, "A ball rattling in the jaws of a pocket and staying out: a clean cue click, two quick knocks on the cushions and a short slow roll."),
    "curling": ("A polished granite stone gliding down the ice and settling dead on the button: a smooth icy slide, one crisp stone kiss and a wide shining chime.",
                "A curling stone running out of slide: a smooth icy glide slowing to a whisper, and one soft stone tap."),
    "homerun": (None, "A baseball dropping into a fielder's glove: a light bat tick, a short falling whistle and a soft leather pop."),
    "freekick": ("A football curled into the top corner: a crisp boot strike, a fast bending whoosh, the net rippling loudly and a bright triumphant shimmer.",
                 "A free kick kept out: a crisp boot strike, a padded slap of gloves and the ball bouncing twice away on grass."),
    "racing": (None, "A rival race car slipping past at the line: a quick engine pass falling in pitch, then your own engine easing off and ticking over."),
    "alleyroll": (None, "The last arcade ball missing the rings: a wooden ball rolling, a hollow bump into the gutter and a light gate clacking shut."),
    "downhill": (None, "A skier sliding to a stop too late: two soft ski carves, a light spray of snow and a slalom pole wobbling."),
    "slipstream": (None, "A sprint cyclist easing off: a whirring wheel and clicking freewheel slowing down, with a rival's soft whoosh passing by."),
    "puckrush": ("An air hockey puck smashed into the goal slot: a sharp plastic mallet crack, a fast glide and rebound, a loud goal drop clunk and a bright arcade goal chime.",
                 "An air hockey puck slowing on the table: one light plastic clack, a gliding puck losing speed and the table's air fan winding down."),
    # Cards & Board
    "freecell": (None, "Cards turning face down along a table: a quick soft ripple of card flips slowing to one last light tap on felt."),
    "mahjong": (None, "Mahjong tiles turning over and lying still: four gentle ivory clicks slowing down, the last one softly set on felt."),
    "tripeaks": ("Three mountain peaks lighting up in turn as the last card goes: a crisp card flick, then three rising golden bell strikes, each brighter than the last, with a sparkle.",
                 "The last card of the deck turned with no move left: a single card slide, a soft flip onto felt and one small muted bell."),
    "fivehands": (None, "Poker cards flipped face down and a few chips slid away: a soft run of four card flips and a light clay chip clatter."),
    "rummy": (None, "A hand of cards folded and laid down: a gentle fan closing, two soft card taps and quiet felt."),
    # Strategy
    "matchup": ("A treasure chest dropping out of a wall of gems and popping open: a quick rush of glassy gem clinks, a wooden lid pop and a bright spill of gold coins.",
                "Gems losing their shine: a soft glassy sweep across a row of crystals, falling in pitch, and one wooden chest tapping shut."),
    "bubble": ("Treasure chests floating down in bubbles and bursting open on the sea bed: a string of round bubble pops climbing in pitch, soft thumps and a gleaming coin shimmer.",
               "Bubbles reaching the line: three slow round underwater bubble bloops sinking in pitch, in soft water."),
    "inkbridge": ("A rainbow arching across the sky into a pot of gold: a smooth rising glittering sweep through a whole scale, then a bright ringing splash of coins in the pot.",
                  "A rainbow bridge losing its colour: a soft shimmering slide down in pitch, a cape flutter and one coin tinkling away."),
    "outpost": (None, "A crystal core going dark: a delicate crystal crack, its glowing hum sinking gently and two stone pebbles dropping."),
    "tilt": (None, "A marble rolling to rest in a wooden maze: a steel ball rolling slower along wood, one soft wall tick and stillness."),
    # Number
    "balance": (None, "Scales left hanging uneven: a soft chain creak, a brass beam tipping and rocking twice, and a quiet weight tap."),
    "checkout": ("Winning darts landing one after another: three fast solid darts thudding into the board, each a step higher, the last with a brilliant golden ring.",
                 "A dart dropping out of the board: one soft thunk, a light metal clatter on wood and a lamp clicking down."),
    "kakuro": (None, "Number tiles left unfinished: three soft enamel tile taps, each lower and slower, the last one muffled."),
    "numline": ("Five steel pins firing into a ruler one after another, then gold racing to the top: five rapid clean pings climbing in pitch into a shining upward slide.",
                "A slider handle slipping down a steel ruler: a light metal slide falling in pitch and a soft click at the bottom."),
    "numpyramid": ("Stone blocks hopping into place up a pyramid, row by row: a quick climbing run of bright stone knocks, then two gleaming capstones landing with a golden ring.",
                   "The last stone of a pyramid not reaching the top: two small stone knocks climbing, then one sliding softly back down."),
    "target": ("Three number keys leaping up and striking a metal plate: a springy triple clack, one brilliant ringing metal hit and the keys dropping back neatly.",
               "A counter stopping just short of its number: a quick soft run of mechanical ticks slowing down and one muted plate tap."),
    # Speed
    "whack": ("The champion gopher popping up in a crown: three springy pops climbing in pitch, a cheerful hollow bonk and a gleaming crown sparkle.",
              "The gophers ducking away as the mallet rests: three soft hollow plops sinking in pitch and a wooden mallet laid on grass."),
    "numhunt": ("A wave of light turning twenty-four coins gold: a very fast rising ripple of clear metal coin chimes, ending in one wide bright ring.",
                "Coins dropping into neat rows as time runs out: a soft quick patter of coin taps falling in pitch and slowing."),
    "chain": ("A jewelled necklace closing its clasp: a fast glittering run of little gold links and gems, one neat clasp click and a radiant gem chime.",
              "Two links slipping off a necklace: a light golden snap, two tiny links bouncing on velvet and a soft fading glint."),
    "clayshoot": (None, "A clay disc sailing away unhit: a spinning whirr passing overhead and fading into open air, with one soft empty click."),
    "tendrop": (None, "Falling number blocks stopping in mid-lane: two soft wooden block taps and a string of small lamps clicking off downwards."),
    "snap": ("A winning snap: one sharp clean slap of a card on a card, then three hands of cards fanning out in quick bright rising ripples.",
             "A snap that came too late: a card slid down, a light tap of a hand and a few cards slipping softly apart."),
    "sprint": (None, "A sprinter pulling up short of the tape: quick footsteps on a running track slowing to a walk, and one breathy soft whoosh."),
    "truecolours": ("Twenty colourful toys flying out and locking into a ring: a swirling whoosh of glassy pops spinning upward, each a new note, into one vivid sparkling chord.",
                    "The colours fading from the last card: a soft glassy chord sliding down and dimming, with one card settling."),
    # Attention
    "spotdiff": ("Sunrise spreading over a harbour as four hidden finds connect: four bright pings joining up in rising steps, then a warm radiant swell of light.",
                 "A lighthouse beam sweeping past the one you missed: a slow soft rotating whoosh, a little rain and one distant buoy bell."),
    "pairmatch": ("A whole table of cards flipping over in a wave: a fast crisp ripple of card flips rising in pitch, landing together with a bright double chime.",
                  "One card turning back face down: a slow single card flip, a soft tap and a small fading glass note."),
    "commonground": ("Two matching pictures found and a ring of lamps completing around them: two bright matching pings together, then a fast circular run of tiny lamp clicks into a full warm chime.",
                     "Two matching pictures left unfound in the dark: one soft ping on each side, answering a step lower, as a lamp fades."),
    "cups": ("A magic cup lifting to show the glowing charge beneath: a quick metal cup slide, a hollow airy lift and a dazzling electric ta-da shimmer.",
             "The cup was empty: a hollow metal cup tipping over, rolling half a turn and rocking to a stop on a wooden table."),
    "landing": (None, "A plane circling away as the runway lights go down: a soft distant jet whoosh passing and a row of lights clicking off, falling in pitch."),
    "maze": ("The garden maze gate swinging open and a flag unfurling at the exit: a light iron latch, a leafy rush of gold racing along the path and a crisp flag snap with chimes.",
             "A marble stopping a few steps from the way out: a glassy roll over gravel slowing down, and a soft evening chime."),
    "bomb": (None, "A bomb's timer powering down harmlessly: three soft electronic ticks slowing down and a small electric hum switching off."),
    # Word
    "wordslide": (None, "Letter reels stopping on the wrong word: brass reels clicking slower and slower, then a light wooden shutter closing."),
    "strikeout": (None, "Shutters closing over the missing letters: a quick soft row of small metal shutters flapping shut, falling in pitch."),
    "swapword": ("Two letter tiles slamming into each other's places and the whole board flipping gold: a quick double tile slap, then rings of tiles flipping outward in a bright rising ripple.",
                 "Three loose letter tiles sinking into their slots: three soft wooden tile taps, each a little lower."),
    "tilegrid": ("Joined letter tiles tumbling like dominoes and springing back gold: a fast bright run of ivory domino clicks rising in pitch, ending in one solid ringing clack.",
                 "A drawer sliding shut on the unused letter tiles: a few light ivory clinks, a wooden slide and a soft close."),
    "wordhunt": ("A spark racing through woodland letter tiles and flipping them to gold: a fizzing fuse skipping along, wooden tiles popping up in quick rising knocks and a leafy golden chime.",
                 "A glowing trail through the woods fading out: a soft fizz dying away, two wooden tile taps and a rustle of leaves."),
    "wordsearch": ("Six found words lighting up under the night sky: six quick smooth light sweeps, each a note higher, joining into one starry shining chord.",
                   "Unfound words fading into dusk: two soft airy sweeps sliding down in pitch, with one last faint star chime."),
    "letterwheel": (None, "A letter wheel turning slowly to rest: a light ratchet clicking slower and slower and one soft low chime."),
    "wordsmith": ("Seven sparks of charge flying into a glowing core: seven tiny electric zips converging faster and faster, then the core flaring with a brilliant ringing pulse.",
                  "A glowing core slipping into eclipse: a warm electric hum dimming down in pitch, with one small spark falling away."),
    "wordthief": ("Gold bars dropping into the vault one after another: four quick heavy gold clinks climbing in pitch, a row of lights filling and a rich burst of sparkling coins.",
                  "Vault shutters meeting over the loose letters: two smooth metal shutters sliding together, a soft clunk and a neat padlock click."),
    # Pattern
    "blockparty": ("The last mosaic piece springing home and the whole board bouncing: a rubbery pop, a chunky wave of colourful block clicks rising in pitch and gold studs popping.",
                   "The last block left in the tray: a chunky block lifted, set back down with a soft plastic tap and a lamp clicking lower."),
    "blueprint": (None, "Three workshop lamps going out over an unfinished model: a wooden block tap, then three soft lamp clicks stepping down."),
    "flow": (None, "Two glass tube ends that never met: two soft glass pings pulling apart, one rising, one falling, then a small dull clink."),
    "gravity": (None, "One marble left without a cup: a single glass marble rolling in a wooden tray, slowing and ticking once against the side."),
    "iceslide": ("An ice puck rebounding off the goal and cracking the ice into gold: a sharp frozen crack, then a brilliant sparkle racing back along the ice in quick skips.",
                 "An ice puck stopping one slide short: a smooth icy glide slowing down, a faint crackle of frost and stillness."),
    "laser": (None, "A laser beam missing its last crystal: a thin bright beam tone thinning out and sliding down, with one small glass tick."),
    "pipes": (None, "Water stopping at a turned pipe: a short gurgle through metal, a trickle slowing to three drips."),
    "push": ("Five crates jumping up and slamming into their marks: five quick punchy wooden thumps in a row, climbing in pitch, then big warehouse lamps clanking on with a warm glow.",
             "The last crate stuck just off its mark: a short wooden scrape, a soft bump and a small metal shutter staying put."),
    "rings": (None, "Brass gears stopping short: a smooth clockwork turn slowing over four soft clicks and a small brass tick."),
    "trio": ("Rows of cards lifting and flipping to gold in threes: three quick bursts of three crisp card flips, each burst higher, landing on a bright gilded chime.",
             "Seven of ten sets found: a soft row of light clicks counting up and stopping early, with one muted card tap."),
    "unblock": (None, "A car waiting at a closed gate: an engine idling down and switching off, a soft barrier clunk and one gentle electronic blip."),
    "untangle": (None, "Two threads still crossed: two softly plucked strings rubbing together, bending down a little and going slack."),
    # Logic
    "balltrack": ("Marbles rolling home into their own cups: a quick wooden marble run, then three bright glassy cup drops climbing in pitch and a glowing chime.",
                  "A marble dropping into the wrong cup: a short wooden track roll, one dull cup plop and a soft echo from the empty one."),
    "bridges": ("The last bridge joining the islands and lanterns lighting all the way across: a neat wooden span clack, then a fast rising chain of warm lantern pops and a gold harbour bell.",
                "The lanterns stopping at a gap in the bridge: three warm lantern pops, then none, a soft lap of water and a furled sail."),
    "codebreaker": (None, "The code still locked: three soft peg clicks, a small mechanism turning halfway and settling back with a muted clunk."),
    "fences": (None, "A pulse of light reaching the open end of a loop: a quick electric run along a wire that fades out with a tiny pop."),
    "fillomino": ("Coloured regions rising in a wave and snapping back into the board: a smooth rolling run of enamel tile pops climbing in pitch, into one satisfying full-board click and shimmer.",
                  "A few tiles left blank: three soft enamel tile taps settling lower, with a gentle shadowy whoosh."),
    "flood": (None, "Paint drawing back before it fills the board: a soft liquid wave receding and three small round drips."),
    "lightup": (None, "Lamps cooling in a dark hall: two small filament pings and a warm electric hum dimming gently away."),
    "minesweeper": ("The minefield made safe and the radar sweeping it clean: a crisp cover pop, then a smooth radar sweep picking off nine quick bright pings in rising steps.",
                    "The radar switching off with squares still covered: one slow soft radar ping, its echo lower, and a small switch click."),
    "nonogram": ("The last mosaic tile dropping in and colour racing up the picture: a neat ceramic click, then rows of tiles flipping in a fast rising glassy ripple to a vivid chime.",
                 "A row of mosaic tiles left empty: two soft ceramic taps and a gentle shadow sweeping down in pitch."),
    "queens": ("Golden crowns leaping, spinning and landing together: a quick rising flutter of metallic spins, then one regal gleaming crown landing that rings like a bell.",
               "A crown without a square: one light golden ring spinning on its edge, slowing and settling softly on velvet."),
    "roundtrip": ("The route closing its loop and every town lighting up: a quick zipping line racing round the map past a run of tiny rising town bells, meeting with a bright ring.",
                  "The road home left unfinished: a short pencil line on a paper map trailing off, and one small distant town bell, soft."),
    "safe": ("A bank vault swinging open onto stacks of gold: the last tumbler clicks, steel bolts slide back in a quick clean run, and the door opens with a brilliant golden shimmer.",
             "The safe staying shut: a combination dial spinning slowly down, one steel stop sliding across and a soft firm clunk."),
    "shikaku": ("Coloured panels flipping over in a wave and the last one snapping flat: a quick rising run of smooth glossy panel flips, one crisp snap and gold tracing the seams.",
                "The last panels missing from the board: a smooth sheet sliding halfway, stopping and laid softly down."),
    "sudoku": ("Every digit springing up gold and pressing back into the page: a fast rippling run of springy key pops climbing in pitch, then one firm, bright stamp.",
               "The reading lamp fading over empty squares: a soft pencil laid down on paper and a small lamp clicking off."),
    "tents": ("Lanterns lighting along the camp paths and tents springing up one by one: a wooden gate latch, then quick canvas pops climbing in pitch with warm lantern chimes.",
              "The camp gate closing at dusk: a light wooden gate creak, a latch and one lantern dimming with a cricket-quiet hush."),
    "tower": (None, "A wooden ring left off its post: a ring wobbling on its edge on a wooden board, faster and quieter until it lies flat."),
    "trail": ("The last number locking in and a pulse running back along the whole trail: a clean stone click, then numbered tiles hopping up in a fast rising run with a glowing amber chime.",
              "The glowing trail stopping short: a run of three soft stone taps slowing down and the glow humming away."),
    "tubes": ("Corks popping off a row of full potions: a quick bubbly fill, then five lively cork pops climbing in pitch and a fizzy glittering splash of colour.",
              "A potion left half mixed: a slow liquid gurgle settling in a glass flask, two small bubbles and a soft cork tap."),
}

# Second wordings, for sounds whose first takes measured badly (too quiet, a blip, boomy, off key).
AGAIN = {
    "retro.finish.loss": "Insert another coin: three rounded triangle-wave chip notes stepping down G, E, C, slow and even, using only the notes of a C major chord. Friendly, hopeful. An original phrase.",
    "action.finish.win": "You made it, heart racing: three quick bright synth stabs climbing C, E, G in a high register, bursting into a brilliant ringing C major chord with a crisp sparkle. Light and fast, no drums, no bass.",
    "action.finish.loss": "Dust yourself off and go again: two bright, soft synth plucks stepping down from G to C in a middle-high register, with a light airy swoosh. No drums, no bass.",
    "numline.finish.win": "Five little steel pins popping up one after another, each a higher clear ping, then a glittering metal slide racing up to a bright bell. High, shining and light, no bass.",
    "swapword.finish.win": "Two letter tiles clack into each other's places, then a whole board of glossy tiles flips over one after another in a long bright rising ripple, a full second of it, ending on a golden chord.",
    "nonogram.finish.win": "A ceramic tile clicks home, then row after row of glass tiles flips over in a long bright rising ripple, a full second of it, up into a vivid ringing golden chord.",
    "ricochet.finish.loss": "Paper lanterns going out one by one along a rooftop string: four light airy puffs, each a little lower, with a soft wind chime swaying after them. Light and high, no bass.",
    "breaker.finish.loss": "An arcade ball slipping away past the paddle: three light electronic blips stepping down in pitch, then a thin zip and a fading crackle. Bright and thin, no bass.",
    "blockfall.finish.loss": "Digital blocks stacking up to the top one after another: four soft clicks slowing down over a full second, then the whole stack powering down with a long gentle synth slide.",
    "bullseye.finish.loss": "An arrow falling short: a bowstring twang, a long falling whistle through the air, a soft thup into the grass and the wooden shaft wobbling to rest. A full second.",
    "freekick.finish.loss": "A shot saved: the ball slaps into a goalkeeper's leather gloves, then bounces away three times on dry turf, each bounce lighter. Crisp and light, no bass, no boom.",
    "tripeaks.finish.loss": "The last cards with no move left: a card slides slowly across the felt, flips over, two more cards settle after it, then one small muted bell rings softly for a moment. A full second.",
    "checkout.finish.loss": "A dart dropping out of the board: a soft thunk, a short silence, then the metal dart clattering on a wooden floor, three light bounces rolling to rest. A full second.",
    "target.finish.loss": "A counter stopping just short of its number: six soft mechanical ticks, slower and slower, then one muted tap and silence.",
    "pairmatch.finish.loss": "A card turning slowly back face down: a soft paper lift, the flip, a gentle tap on the table, then a small glass note falling and ringing away. A full second.",
    "swapword.finish.loss": "Three loose letter tiles settling one after another: three soft wooden taps spread over a full second, each lower than the last, the final one sliding a little into its slot.",
    "tilegrid.finish.loss": "Unused letter tiles tipped back into a drawer: a handful of light ivory clinks tumbling, then a smooth wooden drawer sliding slowly shut with a soft close. A full second.",
    "blockparty.finish.loss": "The last block left over: a chunky toy block tipped on its corner, rocking back and forth three times on a wooden tray, slower each time, until it lies still. A full second.",
    "flow.finish.loss": "Two glass tubes that never met: one soft glass ping, a second a step lower, then a third lower still, each ringing gently into the next over a full second.",
    "balltrack.finish.loss": "A marble in the wrong cup: a glass marble rolling along a wooden track, dropping into a wooden cup with a hollow plop and spinning round inside it until it stops. A full second.",
    "fences.finish.loss": "A pulse of light reaching a gap in the loop: a quick electric run of four little zips along a wire, one tiny pop at the gap, then silence.",
}


def style(slot):
    """The shared words after a slot's own."""
    who, _, how = slot.split(".")
    return {("win", True): STING, ("loss", True): STING_LOSS, ("win", False): GAME, ("loss", False): GAME_LOSS}[how, who in CATEGORY]


WIN_S, LOSS_S, STING_WIN_S, STING_LOSS_S = 1.7, 1.3, 1.6, 1.2


def rows():
    """(slot, prompt, seconds), categories first, then wins, then losses."""
    for c, (w, l) in CATEGORY.items():
        yield f"{c}.finish.win", w + STING, STING_WIN_S
        yield f"{c}.finish.loss", l + STING_LOSS, STING_LOSS_S
    for g, (w, _) in GAMES.items():
        if w:
            yield f"{g}.finish.win", w + GAME, WIN_S
    for g, (_, l) in GAMES.items():
        yield f"{g}.finish.loss", l + GAME_LOSS, LOSS_S


if __name__ == "__main__" and sys.argv[1:] == ["lists"]:
    by = {}
    for slot, prompt, s in rows():
        by.setdefault(s, []).append({"slot": slot, "text": prompt})
    out = []
    for s, items in by.items():
        out += [{"seconds": s, "items": items[i:i + 16]} for i in range(0, len(items), 16)]
    json.dump(out, sys.stdout, indent=1)


MAX_SHORT = 3  # the house limiter may push a sharp, sparse take to this near its level
LOSS_DB = 3  # a loss sits this much softer than a win, as in round 2
KEEP = 3
FIELDS = ["file", "sound", "take", "ms", "lufs", "target_lufs", "true_peak", "attack_ms", "end_db", "low", "in_c", "moved", "score", "faults",
          "generation", "credits", "prompt"]


def house():
    """The house levelling pipeline, loaded once in each worker."""
    import importlib.util, os
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location("sound_batch_2", os.path.join(here, "..", "sound-batch-2", "process.py"))
    B2 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(B2)
    return B2


def take(job):
    """Trim one original to its first sound, cut its tail, level it, and measure what a listener would mind."""
    import numpy as np, os
    global B2
    if "B2" not in globals():
        B2 = house()
    P, SR = B2.P, B2.SR
    slot, prompt, seconds, gen, src, out = job
    x = P.decode(os.path.join(src, gen["id"] + ".mp3"))[0]
    peak = np.abs(x).max()
    x = x[max(0, np.nonzero(np.abs(x) > 0.02 * peak)[0][0] - SR // 1000):]
    x = x[:np.nonzero(np.abs(x) > peak * 10 ** (-45 / 20))[0][-1] + 1][:int(seconds * SR)]
    level = lambda: np.array([np.sqrt((x[i:i + 441] ** 2).mean()) for i in range(0, max(1, len(x) - 440), 441)])
    env = level()
    if (late := np.nonzero(env > env.max() / 8)[0][0]) > 10:  # a faint lead-in: start just before the sound itself
        x = x[(late - 4) * 441:]
        env = level()
    end_db = 20 * np.log10(env[-6:].mean() / env.max() + 1e-6)  # how loud it still is where it stops
    attack = int(np.nonzero(env > env.max() / 8)[0][0]) * 10  # ms until it is within 18 dB of its loudest
    power = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    low = power[f < 200].sum() / power.sum()
    band = (f > 200) & (f < 4000)
    note = np.round(69 + 12 * np.log2(f[band] / 440)).astype(int) % 12
    in_c = power[band][np.isin(note, [0, 2, 4, 5, 7, 9, 11])].sum() / power[band].sum()
    sting, moved = slot.split(".")[0] in CATEGORY, 0
    if sting and in_c < 0.9:  # a sting that came back in another key is moved to C major, by the least that does it
        fits = {k: power[band][np.isin((note + k) % 12, [0, 2, 4, 5, 7, 9, 11])].sum() / power[band].sum() for k in (0, -1, 1, -2, 2)}
        moved = max(fits, key=lambda k: fits[k] - 0.05 * abs(k))
        in_c = fits[moved]
        x = B2.shift(x, moved)
    x[:44] *= np.linspace(0, 1, 44)
    n = min(len(x), int((0.12 if end_db > -30 else 0.02) * SR))
    x[-n:] *= 0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))
    loss = slot.endswith(".loss")
    base = P.target_lufs
    want = lambda s, l: base(s, l) - (LOSS_DB if loss else 0)
    P.target_lufs = want
    path = os.path.join(out, gen["id"] + ".mp3")
    try:
        P.level(x, path, False, max_short=MAX_SHORT)
    finally:
        P.target_lufs = base
    lufs, tp = B2.fix.ebur(B2.fix.load(path)[0], SR)
    ms, target = len(x) / SR * 1000, want(len(x) / SR, False)
    # Lower is better: under level, a blip, a slow start, chopped at the end, boomy, and for a sting out of key.
    faults = [name for name, bad in (
        ("quiet", target - lufs > 3.5), ("blip", ms < 0.4 * seconds * 1000), ("chopped", end_db > -12),
        ("boomy", low > 0.7), ("off key", sting and in_c < 0.8)) if bad]
    score = (max(0, target - lufs - 0.5) * 2 + max(0, 0.45 * seconds * 1000 - ms) / 50 + max(0, attack - 40) / 40
             + max(0, end_db + 24) / 4 + max(0, low - 0.35) * 8 + (max(0, 0.9 - in_c) * 15 if sting else 0))
    return {"sound": slot, "ms": round(ms), "lufs": round(float(lufs), 1), "target_lufs": round(target, 1), "true_peak": round(float(tp), 1),
            "attack_ms": attack, "end_db": round(float(end_db), 1), "low": round(float(low), 2), "in_c": round(float(in_c), 2), "moved": moved,
            "score": round(float(score), 2), "faults": " ".join(faults), "generation": gen["id"], "credits": round(gen.get("credits") or 0, 2), "prompt": prompt}


def process(src, gens_path, cache, only_measure=False, workers=4):
    """Level every take that has an original (once: cache keeps them), keep the best KEEP of each sound by measurement."""
    import concurrent.futures, csv, os, shutil
    review = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "sound-cues", "review-dec24")
    out = os.path.join(review, "round3")
    gens = [g for g in json.load(open(gens_path)) if os.path.exists(os.path.join(src, g["id"] + ".mp3"))]
    by = {}
    for slot, prompt, s in rows():
        # A status listing cuts a long prompt at 200 characters, so match on the start; every start is unique.
        words = [prompt] + ([AGAIN[slot] + style(slot)] if slot in AGAIN else [])
        by[slot] = [(slot, p, s, g) for p in words for g in gens if p.startswith(g["prompt"][:200])]
    ids = [g["id"] for v in by.values() for *_, g in v]
    assert len(set(ids)) == len(ids), "a generation matched two prompts"
    os.makedirs(cache, exist_ok=True)
    known_path = os.path.join(cache, "measures.json")
    known = json.load(open(known_path)) if os.path.exists(known_path) else {}
    with concurrent.futures.ProcessPoolExecutor(workers) as ex:
        jobs = [(*j, src, cache) for v in by.values() for j in v if j[3]["id"] not in known]
        for n, r in enumerate(ex.map(take, jobs), 1):
            known[r["generation"]] = r
            if n % 10 == 0 or n == len(jobs):
                json.dump(known, open(known_path, "w"))
        done = [known[j[3]["id"]] for v in by.values() for j in v]
        best = []
        for slot in by:
            mine = sorted((r for r in done if r["sound"] == slot), key=lambda r: (bool(r["faults"]), r["score"]))
            for n, r in enumerate(mine[:KEEP], 1):
                best.append({"file": f"{slot}.take{n}.mp3", "take": n, **r})
        if not only_measure:
            shutil.rmtree(out, ignore_errors=True)
            os.makedirs(out)
            for r in best:
                shutil.copy(os.path.join(cache, r["generation"] + ".mp3"), os.path.join(out, r["file"]))
            with open(os.path.join(review, "round3.csv"), "w", newline="") as f:
                w = csv.DictWriter(f, FIELDS)
                w.writeheader()
                w.writerows(best)
    few = [s for s in by if len(by[s]) < KEEP]
    poor = [(r["sound"], r["take"], r["faults"], r["score"], r["ms"], r["lufs"], r["end_db"], r["low"], r["in_c"]) for r in best if r["faults"]]
    print(len(done), "takes made,", len(best), "kept of", len(by), "sounds; credits", round(sum(r["credits"] for r in done), 1))
    print("fewer than", KEEP, "takes:", len(few), few[:12])
    print("takes kept with a fault:", len(poor))
    for p in poor:
        print("  ", *p)


if __name__ == "__main__" and sys.argv[1:2] and sys.argv[1] not in ("lists",):
    process(*sys.argv[1:4], "--measure" in sys.argv)
