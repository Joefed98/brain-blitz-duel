import type { Play } from "../lib";

/** The deal's one order: 6, 7, 2, 5, 1, 4. Wire 2 only comes out while the switch is left, and 5 moves it. */
export default (async (d) => {
  const wire = (n: number) => `[data-bomb-wire-row="${n}"]`;
  const card = (kind: string) => `[data-bomb-card="${kind}"]`;
  await d.clip("Tap a card to see what it means", async () => {
    await d.wait(600);
    await d.tap(card("whenSwitch"), { after: 1700 });
    await d.tap(card("before"), { after: 1500 });
  });
  await d.clip("Tap a wire to cut it", async () => {
    await d.wait(500);
    await d.tap(wire(6), { after: 1500 });
    await d.tap(wire(7), { after: 1400 });
  });
  await d.clip("Some cuts move the switch", async () => {
    await d.wait(400);
    await d.tap(wire(2), { after: 1100 });
    await d.tap(card("move"), { after: 1500 });
    await d.tap(wire(5), { after: 1900 });
  });
  await d.clip("Six steps, then Defuse", async () => {
    await d.wait(300);
    await d.tap(wire(1), { after: 700 });
    await d.tap(wire(4), { after: 800 });
    await d.tap(d.text("DEFUSE"), { after: 1900 });
  });
}) satisfies Play;
