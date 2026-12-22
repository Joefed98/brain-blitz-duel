/** Shared by the reveal and round summary; clean crossings no longer earn points. `cargo`: crossRev 18's deliveries. */
export function crossLine(r: { crossings: number; livesLost: number; cargo?: boolean }): string {
  const count = r.cargo ? `${r.crossings} of 5 deliveries` : `${r.crossings} crossing${r.crossings === 1 ? "" : "s"}`;
  return `${count} · ${r.livesLost} ${r.livesLost === 1 ? "life" : "lives"} lost`;
}
