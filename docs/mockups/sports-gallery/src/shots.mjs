// Every picture in the gallery: name (file stem), page URL, the frozen time t or a frame strip of times.
export const SHOTS = [
  // Apex
  { name: "apex-1-race", url: "apex.html?s=race", t: 2.0 },
  { name: "apex-2-slide", url: "apex.html?s=slide", t: 2.0 },
  { name: "apex-2b-easy-line", url: "apex.html?s=easy", t: 2.0 },
  { name: "apex-3-chase", url: "apex.html?s=race", strip: [1.0, 2.0, 3.0, 4.0, 5.0, 6.0] },
  { name: "apex-4-win", url: "apex.html?s=win", t: 2.6 },
  { name: "apex-5-win-drone", url: "apex.html?s=win", strip: [0.6, 1.4, 2.0, 2.6, 3.2, 4.4] },
  { name: "apex-6-loss", url: "apex.html?s=loss", t: 3.2 },
  { name: "apex-7-loss-roll", url: "apex.html?s=loss", strip: [0.2, 1.0, 1.8, 2.6, 3.6, 5.2] },
  { name: "apex-8-controls-joystick", url: "apex-controls.html?c=joystick", t: 2.0 },
  { name: "apex-9-controls-tilt", url: "apex-controls.html?c=tilt", t: 2.0 },
  { name: "apex-10-controls-thumbs", url: "apex-controls.html?c=thumbs", t: 2.0 },
];
