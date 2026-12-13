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
  // Curl Champ
  { name: "curl-1-throw", url: "curl.html?s=play", t: 2.4 },
  { name: "curl-2-house", url: "curl.html?s=play", t: 6.5 },
  { name: "curl-3-throw-cut", url: "curl.html?s=play", strip: [0.6, 1.8, 3.0, 4.0, 4.6, 6.4] },
  { name: "curl-4-sweep", url: "curl.html?s=sweep", t: 2.4 },
  { name: "curl-5-win", url: "curl.html?s=win", t: 2.0 },
  { name: "curl-6-win-lights", url: "curl.html?s=win", strip: [0.2, 0.8, 1.4, 2.0, 2.8, 4.2] },
  { name: "curl-7-loss", url: "curl.html?s=loss", t: 2.0 },
  { name: "curl-8-loss-dim", url: "curl.html?s=loss", strip: [0.2, 0.8, 1.4, 2.0, 2.8, 4.2] },
  { name: "curl-9-sweep-swipe", url: "curl-sweep-swipe.html", strip: [0.8, 1.6, 2.4, 3.2, 4.0] },
  { name: "curl-10-sweep-taps", url: "curl-sweep-taps.html", strip: [0.8, 1.6, 2.4, 3.2, 4.0] },
  { name: "curl-11-sweep-rhythm", url: "curl-sweep-rhythm.html", strip: [0.8, 1.6, 2.4, 3.2, 4.0] },
  { name: "curl-12-sweep-thumbs", url: "curl-sweep-thumbs.html", strip: [0.8, 1.6, 2.4, 3.2, 4.0] },
];
