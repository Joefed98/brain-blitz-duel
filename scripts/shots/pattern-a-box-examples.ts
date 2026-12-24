/** Example box figures for the review frames (pattern-a-looks.ts), taken from the signed boxes. Never used by the app. */
export interface BoxExample {
  score: number;
  parts: { name: string; value: number; max: number | null }[];
  line: string;
}
export const BOX_EXAMPLES: Record<string, { win: BoxExample; loss: BoxExample } | undefined> = {
  blockparty: {
    win: { score: 200, parts: [{ name: "Complete fit", value: 150, max: 150 }, { name: "Speed", value: 30, max: 30 }, { name: "Clean drops", value: 20, max: 20 }], line: "All 9 pieces locked in" },
    loss: { score: 106, parts: [{ name: "40 of 44 squares", value: 91, max: 100 }, { name: "1 of 2 joins", value: 15, max: 30 }], line: "Silver T left in the tray" },
  },
  blueprint: {
    win: { score: 194, parts: [{ name: "Three views matched", value: 150, max: 150 }, { name: "Speed", value: 24, max: 30 }, { name: "Minimum cubes", value: 20, max: 20 }], line: "9 cubes cast all 3 shadows" },
    loss: { score: 98, parts: [{ name: "Front shadow", value: 31, max: 44 }, { name: "Side shadow", value: 31, max: 43 }, { name: "Top shadow", value: 36, max: 43 }], line: "One stack missing" },
  },
  flow: {
    win: { score: 200, parts: [{ name: "Full coverage", value: 150, max: 150 }, { name: "Speed", value: 30, max: 30 }, { name: "Route care", value: 20, max: 20 }], line: "All 6 pairs connected" },
    loss: { score: 108, parts: [{ name: "5 of 6 pairs", value: 54, max: 65 }, { name: "30 of 36 cells", value: 54, max: 65 }], line: "Red ends still apart" },
  },
  gravity: {
    win: { score: 194, parts: [{ name: "All boards clear", value: 150, max: 150 }, { name: "Speed", value: 24, max: 30 }, { name: "Tilt efficiency", value: 20, max: 20 }], line: "24 marbles home" },
    loss: { score: 120, parts: [{ name: "23 marbles home", value: 115, max: 120 }, { name: "Early placements", value: 5, max: 10 }], line: "White still loose" },
  },
  iceslide: {
    win: { score: 197, parts: [{ name: "Exit reached", value: 150, max: 150 }, { name: "Speed", value: 27, max: 30 }, { name: "Minimum slides", value: 20, max: 20 }], line: "27 slides to the exit" },
    loss: { score: 125, parts: [{ name: "Route progress", value: 125, max: 130 }, { name: "Exit reached", value: 0, max: 150 }], line: "One slide from the exit" },
  },
  laser: {
    win: { score: 198, parts: [{ name: "Safe shot", value: 150, max: 150 }, { name: "Speed", value: 28, max: 30 }, { name: "Mirror efficiency", value: 20, max: 20 }], line: "All 6 gems in one shot" },
    loss: { score: 105, parts: [{ name: "5 gems lit", value: 100, max: 120 }, { name: "Early light", value: 5, max: 9 }], line: "One gem outside the beam" },
  },
};
