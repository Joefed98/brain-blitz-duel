// Round 4 (Joe's sign-off of round 3, Dec 2026): Pull! only. The scene fills the screen like today's, and the reload
// frame draws the same shotgun broken open at the hinge. Every screen at 390x844; the one marked small also at 375x667.
var GAMES4 = {
  pull: {
    title: "Pull!",
    review: "The sky-and-field scene fills the screen as today's does: edge to edge from under the header down to the bottom, with the clay count drawn on the sky. The reload frame draws the same shotgun from the gun's view, broken open at the hinge with both chambers empty. Everything else as round 3.",
    screens: [
      { id: "normal", q: "", cap: "Normal: the scene edge to edge under the header, down to the bottom", small: true },
      { id: "reload", q: "s=reload", cap: "Reload: the same shotgun broken open at the hinge, both chambers empty, a shell going in" },
      { id: "win", q: "s=win", cap: "Win: the last clay bursts in slow motion" },
      { id: "loss", q: "s=loss", cap: "Loss: time runs out and the last pair falls unhit" },
    ],
  },
};
