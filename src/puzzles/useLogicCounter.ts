import { useGoalText } from "@/components/duel/GameFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import "@/polish-logic/counters.css";

/** Use the existing single-line goal slot. Bare demos keep their local summaries. */
export function useLogicCounter(text: string): boolean {
  useGoalText(text);
  return useInFrame();
}
