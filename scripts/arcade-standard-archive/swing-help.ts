/**
 * Grappler's help and intro line as they read on swingRev 20 (until swingRev 21, the race, 22 Dec 2026): what the checks of
 * swingRev 8 to 20 hold those stamps' words to. A record: never changed. The live help is swing-race-check's.
 */
export const SWING_V20_HELP: { goal: string; how: { action: string; detail: string; helpOnly?: boolean }[]; score: string; intro: string } = {
  goal: "Swing the jungle vines to the end.",
  how: [
    { action: "Hold to grab the nearest vine,", detail: "let go to fly." },
    { action: "Swinging vines:", detail: "time the grab as they swing." },
    { action: "Clean grabs in a row", detail: "build a streak." },
    { action: "Most of the course is swinging, vine to vine:", detail: "each grab is a choice. Hold grabs the nearest vine in reach; swing back and forth for more height, swipe up to shorten the rope.", helpOnly: true },
    { action: "Tree platforms:", detail: "kick off, land the next.", helpOnly: true },
    { action: "Squeezes:", detail: "fly the gap between the trunks and rocks, catch the far vine.", helpOnly: true },
    { action: "Swinging vines", detail: "sway back and forth along a short path, so time the grab as well as aim it. A swinging vine stops where you grab it. There are none in the first quarter of the course and more further on (18 in all).", helpOnly: true },
    { action: "The clean-swing streak:", detail: "every new vine you grab within 2.5 seconds of your last grab or landing adds one. A miss, or hanging about longer, starts it again. Every 8 in a row pays 2, up to 40.", helpOnly: true },
    { action: "6 short platform runs", detail: "are a start platform, one or two vines and a landing platform at a time, 3 of them with a squeeze (roof and floor close to a gap).", helpOnly: true },
    { action: "Miss (into the river, or a squeeze’s trunk or rock)", detail: "and you are back hanging from the last vine you held (on a platform run, back on its start platform). The clock keeps running; gates lit since then are put back.", helpOnly: true },
    { action: "The course is 51 stretches:", detail: "the counter at the top left shows the one you’re on (“Stretch 23 / 51”), and the result says how many you cleared.", helpOnly: true },
    { action: "Par times:", detail: "each stretch has one. Finish it under par for points: the further under, the more.", helpOnly: true },
    { action: "The jungle gets deeper and darker", detail: "the further you swing. The vines, platforms and gates stay just as easy to see.", helpOnly: true },
    { action: "Speed gates", detail: "(5) sit on the line between two vines, all in the first two thirds of the course: a well-timed, fast release flies through and lights them.", helpOnly: true },
    { action: "Over the last quarter a pterodactyl swoops in behind you.", detail: "If it catches you, it is a miss. A marker at the left edge shows how far back it is.", helpOnly: true },
    { action: "The run lasts 90 seconds.", detail: "Only the fastest reach the end of the course.", helpOnly: true },
    { action: "Everyone", detail: "gets the same course, vines, swinging vines, gates and par times.", helpOnly: true },
    { action: "Levels:", detail: "Easy has no pterodactyl and a gentler course; on Hard and Expert the pterodactyl chases you from the first vine, faster on Expert, and every stretch’s time counts, so the whole course has to be quick. Expert also has a shorter reach and seven platform runs.", helpOnly: true },
  ],
  score: "Course: every stretch cleared counts by its length, all of it at 70 % of the way, up to 110. Pars: clear stretches under their par time (the further under, the more), up to 40. Gates: 2 for each gate, up to 10. Clean-swing streak: 2 for every 8 clean swings in a row, up to 40. Total 200.",
  intro: "Swing along the course; bonuses for pars, gates and clean-swing streaks. Up to 200.",
};
