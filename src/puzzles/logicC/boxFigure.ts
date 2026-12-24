import type { BoxPart } from "@/components/roundEnd/performanceBox";

/** What a performance box writes for a part: its counting figure, or a stored fact in words ("67 s of 120"), marked `data-words` so the css
 * sets it smaller; in a narrow piece it breaks only before "of". */
export function boxFigure(part: BoxPart): { children: string; "data-words"?: "" } {
  return part.value === null && part.text ? { children: part.text.replace(" s ", "\u00a0s ").replace(" of ", " of\u00a0"), "data-words": "" } : { children: part.text };
}
