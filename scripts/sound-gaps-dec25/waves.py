"""The sound gaps (docs/sound-cues/gaps-dec25.md): what each wave makes. One entry a sound, three takes each.
slot: (name, when it plays, prompt, seconds asked for, most ms kept, reward). A reward is written from the feeling and kept in C major.
FREE: slots a file already in the app could fill: (name, when it plays, the file in public/sounds).
"""
REWARD = " Premium game reward sound, instant start, clean ending, no voice."
STAGE = "Premium game sound design"
WAVES = {
    1: {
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
}

# Sounds whose first three takes all measured badly, asked for again in other words. The best three of the six go to review.
REWORDED = {
    # All bass, which a phone speaker barely plays.
    "room.round.over": "Round finished: two quick clear mid-high marimba and synth notes falling, G to C, stopped dead. Neat, final, friendly. Bright and dry, no bass, no buzzer. Premium game sound design, instant start, no voice.",
    "room.final.off": "Arena power cut: a loud sharp metallic switch clack with a bright electric spark, then a mid-range hum whining quickly down to nothing. Tense, dramatic, crisp, no deep bass. Premium game sound design, instant start, no voice, no crowd.",
    "room.captain.land": "Hero lands hard: a sharp cracking stone impact and a bright lightning burst snapping outward, crackling sparks trailing off. Mid and high frequencies, tight punch, no sub bass, no rumble. Powerful and thrilling. Premium game sound design, instant start, no voice.",
}
# A reverse sound stops at its loudest on purpose.
ENDS_LOUD = {"room.over.drain"}
