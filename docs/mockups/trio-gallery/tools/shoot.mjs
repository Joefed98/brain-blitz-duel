// Draws the Trio gallery (see ../../snap-gallery/tools/shoot.mjs, which draws both): node docs/mockups/trio-gallery/tools/shoot.mjs
process.argv.splice(2, 0, "trio");
await import("../../snap-gallery/tools/shoot.mjs");
