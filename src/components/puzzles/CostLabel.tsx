/** A control's word with what it costs under it ("Undo", "free"): the Pattern games' Undo and Reset (22 Dec 2026). */
export function CostLabel({ word, cost }: { word: string; cost: string }) {
  return (
    <span className="flex flex-col items-center leading-tight" data-control-cost={cost}>
      <span>{word}</span>
      <small className="text-[11px] font-semibold opacity-80">{cost}</small>
    </span>
  );
}
