"""The sound gaps (docs/sound-cues/gaps-dec25.md): what each wave makes. One entry a sound, three takes each.
slot: (name, when it plays, prompt, seconds asked for, most ms kept, reward). A reward is written from the feeling and kept in C major.
FREE: slots a file already in the app could fill: (name, when it plays, the file in public/sounds).
"""
REWARD = " Premium game reward sound, instant start, clean ending, no voice."
STAGE = "Premium game sound design"
WAVES = {
    "1": {
        "title": "Wave 1: every round, every room",
        "sounds": {
            "shared.tier.charged": ("Score tier: Charged", "Your score passes 150.", "Good going, you earned this: two quick bright bell notes stepping up, C to E, with a warm little golden glow and a tiny electric fizz on the last one. Pleased, light, wanting more. C major." + REWARD, 0.8, 800, True),
            "shared.tier.supercharged": ("Score tier: Supercharged", "Your score passes 175, a step up from Charged.", "Better than good, a real thrill: three fast bright bell notes leaping up, C E G, the last one ringing gold and rich with a crackle of electric sparkle. Excited and proud. C major." + REWARD, 0.9, 900, True),
            "shared.tier.overload": ("Score tier: Overload", "Your score passes 190.", "Almost perfect, a big prize arriving: a rushing run of golden bells and bright synth climbing into a wide, warm, glowing C major chord, shimmering and humming with electric energy. Thrilling, generous, triumphant." + REWARD, 1.1, 1100, True),
            "shared.tier.lightning": ("Score tier: Lightning", "Your score reaches 200, the best there is.", "The best score there is, a golden prize arriving: a fast brilliant run of glassy bells racing up C E G C into a huge warm glowing major chord with electric sparkle raining over the top. Pure joy and pride. C major." + REWARD, 1.4, 1400, True),
            "room.round.colour": ("Round title: the colour arrives", "Every round title, as the light turns the game's colour.", "Colour flooding a dark room: a smooth quick synth bloom opening from muffled to bright, with a light glassy shimmer on top. Fresh, inviting, a new game starting. " + STAGE + ", soft start, clean ending, no voice.", 0.7, 700, False),
            "room.round.over": ("Round over", "Every round, when the clock runs out (not while the announcer is speaking).", "Time is up: one firm, rounded synth stop hit, clear mid tone, instantly damped. Final but friendly, never a harsh buzzer. " + STAGE + ", instant start, no voice.", 0.5, 450, False),
            "room.over.drain": ("Round over: the colour drains", "Every round, just after the stop: the screen fades to black.", "Short soft reverse suction, energy draining away: an airy synth breath pulled quickly inward and downward to nothing. Smooth, quiet, no hit, no voice.", 0.5, 450, False),
            "room.over.open": ("Round over: the result opens", "Every round, as the dark opens onto the result.", "Darkness opening onto the result: a quick wide airy whoosh parting outward into a bright expectant shimmer. Here it comes. " + STAGE + ", clean ending, no hit, no voice.", 0.6, 600, False),
            "room.lead.lamp": ("New leader: the lamp on the old leader", "Before Standings, when the lead changes.", "Single follow-spot lamp warming on: a soft click and a gentle rising electric glow, suspenseful, small and close. One event. No voice.", 0.5, 450, False),
            "room.lead.move": ("New leader: the light swings across", "The light moves from the old leader to the new one.", "Quick swinging whoosh sweeping across from one side to the other, bright electric edge, rising in excitement at the end. The lead changing hands. No hit, no voice.", 0.5, 450, False),
            "room.lead.take": ("New leader: it lands", "The light lands on the new leader.", "A new leader, the top spot is yours: a bold bright brass-and-bell hit on a golden C major chord with a quick sparkling lift on top. Proud, exciting, a crown moment. Premium game reward sound, instant start, clean ending, no voice, no crowd.", 0.9, 800, True),
            "room.start.down": ("Start: the lights go down", "Once a room, when Start is tapped.", "Theatre house lights dimming: a heavy switch clunk, then a soft electric hum sliding quickly down in pitch to silence. Anticipation. " + STAGE + ", clean and tight, instant start, no voice, no crowd.", 0.6, 600, False),
            "room.start.lift": ("Start: the players' cards rise", "Once a room, just after the lights go down.", "Soft airy whoosh rising smoothly upward with a warm glowing synth swell, ending on a light glassy glint. Hopeful, being lifted into the spotlight. " + STAGE + ", instant start, no voice.", 0.7, 650, False),
            "room.start.floor": ("Start: the stage floor lights up", "Once a room, as the floor lights along its line.", "Electric power surging along a line from left to right: a bright buzzing neon sweep that swells and settles into a short warm hum. The arena waking up. " + STAGE + ", clean, instant start, no voice, no crowd.", 1.0, 1000, False),
            "room.walkon.lamp": ("Walk-on: a lamp picks you out", "Prepare to Joulz, once for each player or row of players.", "Big stage spotlight snapping on: one punchy metallic clack with a bright electric ping and a very short warm hum. Crisp, confident, dry. One single hit. No voice.", 0.5, 450, False),
            "room.walkon.off": ("Walk-on: the lamps go off", "The end of Prepare to Joulz, into the round title.", "Row of stage spotlights switching off together: a soft double clack and a quick downward electric whoosh, clearing the way for what comes next. " + STAGE + ", clean ending, instant start, no voice.", 0.6, 550, False),
            "room.prepare.tail": ("Prepare to Joulz: the tail of the flash", "Under the announcer, once everyone is out.", "Long shimmering tail after a bright electric flash: airy golden sparkle and a soft glowing synth haze fading slowly and evenly to silence. Gentle, spacious, no hit at the start, no bass, no melody, no voice.", 2.5, 2500, False),
            "room.final.off": ("Final round: every light goes out", "The start of the last round's title.", "Main power cut in a huge arena: one deep breaker-switch slam, the electric hum dying instantly into tense silence. Dramatic, serious. " + STAGE + ", instant start, no voice, no crowd.", 0.6, 550, False),
            "room.captain.drop": ("Final round: the Captain drops in", "The last round's title, a third of a second before he lands.", "Fast heavy whoosh of something big plunging down from above, air rushing, pitch falling quickly, stopping just before the impact. No impact, no voice.", 0.5, 380, False),
            "room.captain.land": ("Final round: the Captain lands", "The last round's title.", "Superhero landing: one powerful punchy ground slam with a cracking electric shockwave bursting outward and a short crackling tail. Commanding, exciting, clear on a small speaker. " + STAGE + ", instant start, no voice.", 0.9, 850, False),
            "room.final.face": ("Final round: he turns to face you", "The last round's title, just after the announcer starts.", "Hero turning to face you: a slow heavy cape swish into a short glinting electric zing. Cool, confident, a dare. " + STAGE + ", clean ending, no voice, no melody.", 0.7, 650, False),
            "room.seal.plate": ("Winner reveal: a score is sealed", "After the last round, once for each player.", "Metal plate stamping shut over a secret: one solid satisfying clunk with a crisp latch click. Tight, dry, mid-weight. One single hit. No voice.", 0.5, 350, False),
            "room.seal.dim": ("Winner reveal: the lights go down", "Just before \u201cand the winner is\u201d.", "The whole room falling into suspense: warm synth hum and lights sinking slowly down in pitch and brightness, leaving a held breath. Tense, hushed, just before the winner is named. Clean ending, no hit, no voice, no crowd.", 1.0, 950, False),
        },
        "free": {
            "shared.tier.reel": ("The tier word rolling", "A soft tick as each word rolls in while your score counts up.", "shared.celebrate.countTick.mp3"),
            "room.lead.count": ("New leader: the total counts up", "The new leader's score climbing.", "shared.celebrate.countTick.mp3"),
        },
    },
    # Asked for again from Joe's notes on wave 1 (docs/sound-cues/review-gaps/picks.md).
    "1b": {
        "title": "Wave 1 again, from your notes",
        "sounds": {
            "shared.tier.charged": ("Score tier: Charged", "Your score passes 150.", "Charging up: an electric engine revving fast from low to high, energy loading with a crackling current, snapping into a bright charged zap at the top. Exciting, eager, more to come. Mid and high frequencies, clear on a small speaker. Premium game sound design, instant start, clean ending, no voice.", 0.8, 800, False),
            "shared.tier.supercharged": ("Score tier: Supercharged", "Your score passes 175, a step up from Charged.", "Supercharging: a powerful electric turbo revving hard and climbing in two quick surges, thick crackling current loading up, bursting into a big bright electric blast with sparks. Much stronger than a small zap, thrilling, full of power. Mid and high frequencies. Premium game sound design, instant start, clean ending, no voice.", 0.9, 900, False),
            "shared.tier.overload": ("Score tier: Overload", "Your score passes 190, a step up from Supercharged.", "Overload, power past the limit: a massive electric reactor revving to a screaming peak, current crackling wildly and building faster and faster, then exploding in a huge bright electric discharge with a golden shimmer and raining sparks. Overwhelming, triumphant, maximum energy. Premium game sound design, instant start, clean ending, no voice.", 1.1, 1100, False),
            "shared.tier.lightning": ("Score tier: Lightning", "Your score reaches 200, the best there is.", "Golden lightning strike: an instant razor-sharp crack of lightning, hugely powerful, bursting open into a radiant warm golden C major chord with brilliant electric sparkle raining down. The greatest score there is, awe and pure excitement. Bright, clear on a small speaker, not a dark storm. Premium game reward sound, clean ending, no voice.", 1.4, 1400, False),
            "room.lead.lamp": ("New leader: the lamp on the old leader", "Before Standings, when the lead changes.", "The spotlight hits, something big is about to happen: a bold punchy lamp strike blooming at once into a warm, rich, powerful golden electric glow that swells upward. Exciting, warm, confident. Clear on a small speaker. Premium game sound design, instant start, no voice.", 0.5, 450, False),
            "shared.tier.reel": ("The tier word rolling", "One tick as each word rolls in while your score counts up.", "One single charged click: a tiny crisp electric snap with a warm golden ping inside it, like power stepping up one notch. Satisfying, bright, premium, very short and dry. One hit only, instant start, no tail, no voice.", 0.5, 200, False),
            "room.lead.count": ("New leader: the total counts up", "The new leader's score climbing. It plays once, so this is a whole run and not a tick.", "Score racing upward: a very fast run of tight bright electric ticks accelerating and rising in pitch, energy building with a warm golden charge underneath, stopping right at the top. Exciting, urgent, about to overtake. Premium game sound design, instant start, no voice.", 0.5, 480, False),
        },
        "free": {},
    },
    "2": {
        "title": "Wave 2: the 11 silent December puzzles",
        "sounds": {
            "cups.lift": ("Three Cups: the cup lifts", "A round starts and the cup shows the charge under it.", "Light metal cup lifted off green felt: a soft quick scrape and a faint bright electric hum revealed underneath. Curious, playful. Close, dry, premium game sound design, instant start, no voice.", 0.5, 300, False),
            "cups.swap": ("Three Cups: a swap", "Each move of the shuffle, real or fake alike.", "One quick slide of a light metal cup across felt, a short smooth swish, dry and close. Very short, one single move, instant start, no tail, no voice.", 0.5, 260, False),
            "cups.pick": ("Three Cups: you pick a cup", "Your tap on a cup.", "One fingertip tap on a small upturned metal cup: a bright little tink, crisp and dry. One single hit, instant start, no ringing tail, no voice.", 0.5, 260, False),
            "cups.right": ("Three Cups: right", "Your cup lifts on the charge.", "Found it, you kept your eye on it: a delighted bright rising two-note ping, G to C, with a warm golden electric crackle. Quick joy. C major. Premium game reward sound, instant start, clean ending, no voice.", 0.5, 450, True),
            "cups.wrong": ("Three Cups: wrong", "Your cup is empty and the right one lifts.", "Empty metal cup: one hollow little knock on felt with a soft falling tone, nothing there. Gentle disappointment, not harsh, no buzzer. Mid tone, dry, instant start, no voice.", 0.5, 380, False),
            "codebreaker.check": ("Codebreaker: Check", "You press Check on a full row.", "Small brass latch on a vintage code machine clicking firmly shut: one crisp mechanical clack, precise and satisfying. One single hit, dry, instant start, no voice.", 0.5, 220, False),
            "codebreaker.note": ("Codebreaker: a note", "A long press marks a colour as in or out.", "One light pencil tap making a quick note on card: a tiny dry wooden tick with a hint of graphite. One single tap, close, instant start, no tail, no voice.", 0.5, 150, False),
            "blueprint.check": ("Blueprint: Check", "You press Check on Easy.", "Architect's drafting pen clicked once: a crisp precise metal and plastic click, neat and businesslike. One single click, close and dry, instant start, no voice.", 0.5, 200, False),
            "blueprint.miss": ("Blueprint: not a match", "A Check that does not match, from Normal up.", "Not quite right: a dull flick of stiff drawing paper and two soft muted wooden notes stepping down. Kind, brief, try again. Mid tone, no buzzer, instant start, clean ending, no voice.", 0.5, 480, False),
            "blueprint.lamp": ("Blueprint: the lamp", "The lamp lights a shadow card.", "Desk lamp switched on over a drawing board: a crisp switch click, then a short warm glowing hum rising gently. A helpful idea arriving. Clear on a small speaker, instant start, clean ending, no voice.", 0.6, 580, False),
            "blueprint.match": ("Blueprint: every shadow matches", "The cubes turn to gold.", "It all lines up, exactly as you pictured it: warm bright notes stacking upward one on another, C E G C, opening into a rich golden C major glow with a gentle shimmer. Pride and satisfaction, a prize arriving. Premium game reward sound, instant start, clean ending, no voice.", 1.4, 1400, True),
            "untangle.lift": ("Untangle: pick up a bead", "Each time you pick up a bead.", "Small glass bead picked up from velvet: a tiny soft glassy tick with a faint tight thread twang, light and rising. Very short, delicate, close, instant start, no voice.", 0.5, 320, False),
            "untangle.drop": ("Untangle: put a bead down", "A drop that clears nothing, and Undo and Reset.", "Small glass bead set down on velvet: one soft rounded glassy tap, gentle and muffled, slightly lower. Very short, close, instant start, no tail, no voice.", 0.5, 200, False),
            "untangle.clear": ("Untangle: a crossing clears", "A drop that leaves fewer crossings.", "A knot letting go: one bright relieved pluck of a taut thread, a clear harp-like G with a tiny crystal sparkle. Light, freeing, a small win. C major. Instant start, clean ending, no voice.", 0.5, 350, True),
            "untangle.pinned": ("Untangle: a steel bead", "A fixed bead that will not move.", "Steel bead that will not move: one short muted metal tap, solid and stuck, damped at once. Firm but polite. Mid tone, dry, one single hit, instant start, no voice.", 0.5, 220, False),
            "queens.crown": ("Crowns: place a crown", "A crown on a square that breaks no rule.", "A confident royal placement: one small regal golden clink set down on polished marble, with a short warm bright ring. Elegant, sure, satisfying. One hit, instant start, short ending, no voice.", 0.5, 300, False),
            "commonground.pair": ("Common Ground: found it", "You tap the shared picture and a new pair of cards appears.", "You spotted it: a quick happy bright pop and two round picture cards flipping in with a soft double flick. Fast, playful, on to the next. Instant start, very short, no voice.", 0.5, 300, False),
            "commonground.wrong": ("Common Ground: wrong picture", "You tap a picture that is not on both cards.", "Wrong picture: a soft rubbery wobble of a round card with a short falling muted tone. Playful oops, not harsh, no buzzer. Mid tone, instant start, clean ending, no voice.", 0.6, 500, False),
            "roundtrip.join": ("Round Trip: reach a town", "The line snaps to a town.", "Route line snapping into a town on a map: one small clean glassy tick with a tiny enamel click, bright and neat. One single hit, very short, dry, instant start, no voice.", 0.5, 200, False),
            "roundtrip.close": ("Round Trip: back to Start", "Every town is joined and the line comes home.", "Home again, the journey complete: a warm bright two-note glass chime rising G to C, gently glowing. Relief and contentment. C major. Premium game reward sound, instant start, clean ending, no voice.", 0.5, 480, True),
            "snap.hit": ("Snap: a right tap", "A right tap on a match. It rises a step for each match in a row.", "Fast sharp hand slap on a playing card on a table: one crisp snappy smack with a bright edge, quick reflexes, satisfying. One single hit, very short and dry, instant start, no voice.", 0.5, 200, False),
            "snap.wrong": ("Snap: a wrong tap", "A tap when the cards do not match.", "Card game slip: a short muted double buzz, soft and rounded, like a playing card rattling. Quick no, not harsh. Mid tone, very short, instant start, no voice.", 0.5, 420, False),
            "snap.miss": ("Snap: a match missed", "A match goes by untapped.", "Missed your chance: one soft padded card thud with a small falling sigh of a tone. Quiet, short, a little regret. Low-mid tone but clear on a small speaker, instant start, no voice.", 0.5, 280, False),
            "snap.rule": ("Snap: the rule changes", "The new rule's banner crosses the board.", "The rules just changed, stay sharp: a quick card-fan sweep rushing across into a bright two-note alert. Energetic, attention-grabbing. Instant start, clean ending, no voice.", 0.5, 480, False),
            "trio.found": ("Trio: three cards match", "The cards light gold.", "Three things click together in your mind: a quick bright golden three-note chime, C E G, warm and sparkling. Clever, delighted. C major. Premium game reward sound, instant start, clean ending, no voice.", 0.5, 560, True),
            "trio.wrong": ("Trio: not a trio", "Three wrong cards, and the table locks for 3 seconds.", "Three stiff cards clacking together and locking: one dull wooden clack, short and blocked. Firm no, not harsh, no buzzer. Mid tone, dry, instant start, no voice.", 0.5, 260, False),
            "trio.goal": ("Trio: goal reached", "The last trio you needed. Play carries on.", "You did it, and you can keep going: a fast golden flourish of bright notes rising C E G C into a warm sparkling glow. Proud, energised, generous. C major. Premium game reward sound, instant start, clean ending, no voice.", 0.6, 600, True),
            "truecolours.right": ("True Colours: a right grab", "A right grab at the normal score.", "Quick correct grab: a crisp snatch and tap on a card table with one bright cheerful bell note, C. Fast, clean, good catch. Very short, instant start, no voice.", 0.5, 280, False),
            "truecolours.streak": ("True Colours: on a streak", "A right grab at double or triple.", "On a roll: a crisp quick tap leaping into two bright golden bell notes, E to G, with a rising electric sparkle. Faster, hotter, worth more. C major. Premium game reward sound, instant start, short clean ending, no voice.", 0.5, 400, True),
            "truecolours.wrong": ("True Colours: a wrong grab", "The token shakes red and you are locked for 0.6 seconds.", "Wrong object grabbed: a dull wooden knock with a short soft wobble falling in pitch. Locked for a moment. Not harsh, mid tone, clear on a small speaker, instant start, clean ending, no voice.", 0.5, 400, False),
            "truecolours.timeout": ("True Colours: too slow", "A card runs out.", "Too slow: a playing card flicked away with a small muted note slipping down. Quick, light, a missed moment. Mid tone, instant start, short ending, no voice.", 0.5, 300, False),
            "wordthief.bank": ("Word Thief: a new word", "Your word is banked.", "That word is yours: a quick bright two-note chime, E to G, warm and a little cheeky, like slipping something into your pocket. C major. Premium game reward sound, instant start, short clean ending, no voice.", 0.5, 350, True),
            "wordthief.grow": ("Word Thief: a word grown", "You build on a word to make a longer one.", "Bigger and better, a clever steal: three bright golden notes springing upward, C E G, each fuller than the last, with a cheeky sparkle on top. Mischievous delight. C major. Premium game reward sound, instant start, clean ending, no voice.", 0.5, 480, True),
            "wordthief.refused": ("Word Thief: not accepted", "Your try is refused.", "Not a word: a short muted double knock of a wooden letter tile, blocked and dry. Polite no, mid tone, no buzzer, very short, instant start, no voice.", 0.5, 250, False),
            "wordthief.goal": ("Word Thief: goal reached", "Your points reach the goal.", "You reached it, the prize is yours: a bright golden run of notes C E G C blooming into a warm shining chord with soft sparkle. Triumphant, glowing, rewarding. C major. Premium game reward sound, instant start, clean ending, no voice.", 0.7, 680, True),
        },
        "free": {
            "codebreaker.place": ("Codebreaker: place a peg", "A peg drops into the row.", "tilegrid.place.mp3"),
            "codebreaker.lift": ("Codebreaker: lift a peg", "A peg comes back out.", "tilegrid.pick.mp3"),
            "codebreaker.mark": ("Codebreaker: a mark lands", "Each mark in the row's key box, one after another.", "countup.mark.mp3"),
            "blueprint.drop": ("Blueprint: drop a cube", "A cube drops onto the column.", "blockparty.place.mp3"),
            "blueprint.lift": ("Blueprint: take a cube off", "Remove or Undo.", "blockparty.pickup.mp3"),
            "queens.cross": ("Crowns: cross a square", "A square is crossed out.", "nonogram.mark.mp3"),
            "queens.clear": ("Crowns: clear a square", "A square is cleared.", "sudoku.clear.mp3"),
            "queens.clash": ("Crowns: a clash", "A crown that breaks a rule.", "sudoku.clash.mp3"),
            "queens.undo": ("Crowns: Undo", "Undo.", "bridges.undo.mp3"),
            "queens.reset": ("Crowns: Reset", "Reset.", "bridges.reset.mp3"),
            "roundtrip.undo": ("Round Trip: Undo", "The last leg goes.", "fences.undo.mp3"),
            "roundtrip.clear": ("Round Trip: Clear", "Every leg goes.", "fences.clear.mp3"),
            "snap.deal": ("Snap: a card lands", "Each new card on the pile.", "cards_deal.mp3"),
            "trio.pick": ("Trio: pick a card", "A card picked or put back.", "cards_pick.mp3"),
            "wordthief.letter": ("Word Thief: a new letter", "A letter drops into the pool.", "wordsmith.letter.mp3"),
        },
    },
    # Joe turned down the free one: "Not a nice sound."
    "2b": {
        "title": "Trio, made new",
        "sounds": {
            "trio.pick": ("Trio: pick a card", "A card picked or put back.", "A pleasing little pick: one soft rounded pop with a warm glassy ping inside it, smooth and light, lovely to hear again and again. One single hit, very short, instant start, no scrape, no harsh click, no voice.", 0.5, 200, False),
        },
        "free": {},
    },
    "3": {
        "title": "Wave 3: ranked, start to finish",
        "sounds": {
            "rated.search": ("Searching for a match", "Plays round and round while the search rings pulse, until a rival is found.", "Searching for a rival: a soft electric radar ring pulsing outward every 2.4 seconds, each one a warm glassy ping blooming into a gentle airy shimmer, over a very quiet charged hum. Patient, hopeful, quietly exciting, never tiring. No heavy bass, no melody, no voice.", 4.8, 4800, False),
            "rated.found.echo": ("Match found: the ring comes back", "A rated rival is found, just before the two cards meet.", "Someone answered: a bright electric ping coming straight back, close and strong, with a fast thrilling zing rising at the end. Sudden excitement, a rival is here. Clear on a small speaker. Premium game sound design, instant start, no voice.", 0.5, 400, False),
            "rated.forge.crack": ("Promotion: the old emblem cracks", "Plays seven times in under a second, just before the new emblem appears.", "One sharp crack splitting through metal with a hot electric spark escaping: tight, bright, full of pressure about to burst. One single crack, very short and dry, instant start, no bass, no tail, no voice.", 0.5, 160, False),
            "rated.promote": ("Promotion: the new emblem lands", "You move up a tier.", "You made it to the next level, you belong here now: a powerful warm golden bloom, rich bright notes rising C G C into a deep glowing major chord with a crackle of electric energy. Huge pride, earned, spine-tingling. C major. Premium game reward sound, instant start, clean ending, no fanfare, no voice.", 1.2, 1200, True),
            "rated.promoteSweep": ("Promotion: the light opens", "Straight after the emblem lands, the light opens round it.", "Golden light bursting open all around you: a wide sparkling sweep rushing outward and up, shimmering bright and warm, fading into glittering air. Wonder, glory. In C major. Premium game reward sound, instant start, clean ending, no hit, no voice.", 0.9, 900, True),
            "rated.demote": ("You drop a tier", "The kind line on the result.", "A gentle step down, you will be back: two soft warm mellow notes easing downward, G to E, like a kind hand on the shoulder. Calm, brief, hopeful, never a fail sound. C major. Clear on a small speaker, instant start, soft ending, no buzzer, no voice.", 0.7, 700, True),
            "rated.match.won": ("You win a ranked match", "The result screen opens on a win.", "You beat them, victory is yours: a bold thrilling burst of golden bells and bright brass-like synth leaping up C E G C into a big triumphant shining chord, electric sparks raining down. Fist in the air, pure joy. C major. Premium game reward sound, instant start, clean ending, no voice, no crowd.", 1.4, 1400, True),
            "rated.match.lost": ("You lose a ranked match", "The result screen opens on a loss.", "So close, next time: three soft warm synth notes settling down, G E C, with a fading electric glow. Respectful, a little wistful, ready to go again. C major. Never a buzzer, not sad or mocking. Premium game sound design, instant start, soft clean ending, no voice, no crowd.", 1, 1000, True),
            "rated.match.draw": ("A ranked draw", "The result screen opens on a draw.", "Dead level, nothing between you: two equal bright bell-synth notes, the same G struck twice, ringing together into an open, balanced shimmer. Surprised, evenly matched, unresolved. Premium game sound design, instant start, clean ending, no voice, no crowd.", 0.9, 900, False),
            "card.open": ("Player card opens", "You open a player's full card.", "Premium player card sliding up into view: a smooth quick glide on felt with a soft rising golden glint at the end. Sleek, inviting, classy. Instant start, short clean ending, no voice.", 0.5, 450, False),
            "card.close": ("Player card closes", "You close it.", "Premium player card sliding away: a quick smooth glide on felt falling softly, ending in a tiny muted tap. Neat, quiet, very short. Instant start, no voice.", 0.5, 300, False),
        },
        "free": {},
    },
}

# Sounds whose first three takes all measured badly, asked for again in other words. The best three of the six go to review.
REWORDED = {
    # All bass, which a phone speaker barely plays.
    "room.round.over": "Round finished: two quick clear mid-high marimba and synth notes falling, G to C, stopped dead. Neat, final, friendly. Bright and dry, no bass, no buzzer. Premium game sound design, instant start, no voice.",
    "room.final.off": "Arena power cut: a loud sharp metallic switch clack with a bright electric spark, then a mid-range hum whining quickly down to nothing. Tense, dramatic, crisp, no deep bass. Premium game sound design, instant start, no voice, no crowd.",
    "room.captain.land": "Hero lands hard: a sharp cracking stone impact and a bright lightning burst snapping outward, crackling sparks trailing off. Mid and high frequencies, tight punch, no sub bass, no rumble. Powerful and thrilling. Premium game sound design, instant start, no voice.",
    # Out of key, all three.
    "trio.found": "It clicks, a clever little win: three quick warm marimba and soft synth notes stepping up a C major chord, C then E then G, round, pure and in tune, with a small golden glow at the end. Delighted. Premium game reward sound, instant start, clean ending, no metal clang, no voice.",
    # The rings came unevenly. One 2.4 s ring, the length of the rings on the search screen, keeps time with them however long it loops.
    "rated.search": "One soft electric radar ping right at the start, warm and glassy, blooming outward into a gentle airy shimmer that slowly fades over a faint charged hum. One single ping only, then the long fade. Patient, hopeful, quietly exciting, pleasant on repeat. No heavy bass, no melody, no voice.",
    # All bass and out of key.
    "rated.demote": "Chin up, you will be back: two clear mid-high notes on a soft marimba and glassy bell, stepping gently down, G5 then E5, pure and in tune, with a small warm glow after. Kind, brief, hopeful. C major. Bright enough for a phone speaker, no bass, instant start, clean ending, no buzzer, no voice.",
}
# A reverse sound stops at its loudest on purpose.
ENDS_LOUD = {"room.over.drain"}
# Joe's earlier pick, kept on the page beside the new takes to compare: (wave, take).
EARLIER = {"shared.tier.charged": ("1", 3), "shared.tier.supercharged": ("1", 2), "shared.tier.overload": ("1", 3), "shared.tier.lightning": ("1", 3)}
# Made as seamless loops: kept whole, and the page plays them round and round.
LOOPS = {"rated.search"}
