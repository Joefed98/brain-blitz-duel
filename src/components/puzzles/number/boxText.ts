/** How long a performance box's words are, for its own smaller sizes: a figure needs none; "Scoring…" 1; "Couldn’t be confirmed" 2. */
export const scoreLength = ({ text, pending }: { text: string; pending: boolean }): 1 | 2 | undefined =>
  text.length > 13 ? 2 : pending || text.length > 3 ? 1 : undefined;

/** A result line too long for the object at its signed size. */
export const lineLength = (line: string): 1 | undefined => (line.length > 27 ? 1 : undefined);
