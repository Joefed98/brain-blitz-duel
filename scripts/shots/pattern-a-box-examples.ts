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
};
