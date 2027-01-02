// Deals a round off the main thread, so the page never stutters while drops are proved.
importScripts("sim.js");
onmessage = (e) => postMessage({ id: e.data.id, drops: RB.deal(e.data.seed, e.data.level) });
