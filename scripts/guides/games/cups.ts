import { defineGuide, type Look } from "../lib";

const TABLE: Look = [0, 190, 390, 436];

export default defineGuide({
  steps: [
    { kind: "goal", title: "Find the hidden charge", words: "See which cup it goes under. That is the one to pick at the end.", play: { clip: "show", cam: TABLE } },
    { kind: "controls", title: "Follow it, then tap", words: "Never look away from your cup. Tap it the moment they all stop.", play: { clip: "follow", to: 4400, cam: TABLE } },
    { kind: "score", title: "Where the 200 points are", words: "Enough right picks is worth 150. Quick, clean ones earn the last 50." },
    {
      kind: "master",
      title: "Wait for them to cross",
      words: "A fake turns back before half way. It is a real swap only if they pass.",
      play: [{ clip: "rest", cam: TABLE }, {
        clip: "fake",
        cut: true,
        to: 7900,
        cam: TABLE,
        marks: [
          { at: 250, ms: 950, kind: "say", on: "start", say: "Under this one", side: "above" },
          { at: 4560, ms: 1000, kind: "say", on: "fake", say: "A fake: they go back", side: "above" },
        ],
      }],
    },
  ],
  score: { Speed: "how soon you pick once the cups stop", Accuracy: "no wrong or late picks" },
  master: "Accuracy",
});
