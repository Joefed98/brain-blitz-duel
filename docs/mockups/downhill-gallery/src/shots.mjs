// Every picture in the Downhill gallery: name (file stem), page URL, the frozen time t or a frame strip of times.
export const SHOTS = [
  { name: "downhill-1-play", url: "downhill.html?s=play", t: 1.4 },
  { name: "downhill-2-gold", url: "downhill.html?s=gold", t: 1.95 },
  { name: "downhill-3-lean", url: "downhill.html?s=play", strip: [0.3, 0.8, 1.3, 1.8, 2.3, 2.8] },
  { name: "downhill-4-push", url: "downhill.html?s=push", t: 0.62 },
  { name: "downhill-5-push-frames", url: "downhill.html?s=push", strip: [0.3, 0.5, 0.75, 2.25, 2.8, 3.0] },
  { name: "downhill-6-tuck", url: "downhill.html?s=tuck", t: 1.6 },
  { name: "downhill-7-tuck-frames", url: "downhill.html?s=tuck", strip: [0.05, 0.4, 1.0, 1.9, 2.55, 2.95] },
  { name: "downhill-8-win", url: "downhill.html?s=win", t: 2.4 },
  { name: "downhill-9-win-frames", url: "downhill.html?s=win", strip: [0.4, 1.1, 1.5, 2.4, 2.8, 3.8] },
  { name: "downhill-10-loss", url: "downhill.html?s=loss", t: 2.2 },
  { name: "downhill-11-loss-frames", url: "downhill.html?s=loss", strip: [0.2, 0.6, 1.0, 1.6, 2.4, 3.6] },
  { name: "downhill-12-reveal", url: "downhill.html?s=reveal", t: 1.0 },
];
