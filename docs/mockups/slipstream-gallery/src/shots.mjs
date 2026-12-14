// Every picture in the Slipstream gallery: name (file stem), page URL, the frozen time t or a frame strip of times.
export const SHOTS = [
  { name: "slipstream-1-play", url: "slipstream.html?s=play", t: 1.4 },
  { name: "slipstream-2-swoop", url: "slipstream.html?s=swoop", t: 3.95 },
  { name: "slipstream-3-swoop-frames", url: "slipstream.html?s=swoop", strip: [0.3, 1.4, 3.3, 3.95, 4.5, 5.1] },
  { name: "slipstream-4-cover", url: "slipstream.html?s=cover", t: 1.1 },
  { name: "slipstream-5-cover-frames", url: "slipstream.html?s=cover", strip: [0.5, 0.95, 1.18, 1.5, 2.0, 2.8] },
  { name: "slipstream-6-miss-frames", url: "slipstream.html?s=miss", strip: [0.5, 0.95, 1.4, 1.75, 2.5, 3.3] },
  { name: "slipstream-7-sprint-a", url: "slipstream.html?s=sprintA", t: 1.3 },
  { name: "slipstream-8-sprint-a-frames", url: "slipstream.html?s=sprintA", strip: [0.2, 0.7, 1.3, 1.9, 2.4] },
  { name: "slipstream-9-sprint-b", url: "slipstream.html?s=sprintB", t: 1.45 },
  { name: "slipstream-10-sprint-b-frames", url: "slipstream.html?s=sprintB", strip: [0.2, 0.9, 1.45, 1.75, 2.3] },
  { name: "slipstream-11-fade-frames", url: "slipstream.html?s=fade", strip: [0.9, 1.6, 2.1, 2.7, 3.3] },
  { name: "slipstream-12-win", url: "slipstream.html?s=win", t: 2.6 },
  { name: "slipstream-13-win-frames", url: "slipstream.html?s=win", strip: [0.3, 1.0, 1.6, 2.6, 3.0, 3.8] },
  { name: "slipstream-14-loss", url: "slipstream.html?s=loss", t: 2.2 },
  { name: "slipstream-15-loss-frames", url: "slipstream.html?s=loss", strip: [0.3, 0.9, 1.6, 2.4, 3.6] },
  { name: "slipstream-16-reveal", url: "slipstream.html?s=reveal", t: 1.0 },
];
