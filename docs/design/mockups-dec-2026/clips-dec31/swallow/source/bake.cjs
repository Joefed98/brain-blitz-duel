/* The game's own pictures, from the game's own shaders (docs/design/new-games-dec27/swallow_art.cjs), baked larger, since worlds fill
   more of the screen here, and with a sky wide enough to travel across.  node bake.cjs OUT_DIR */
const fs = require("fs"), path = require("path"), Module = require("module");
const from = path.resolve(__dirname, "../../../../new-games-dec27/swallow_art.cjs");
let code = fs.readFileSync(from, "utf8");
const swap = (a, b) => { if (!code.includes(a)) throw new Error("not found: " + a); code = code.split(a).join(b); };
swap("vec2(468.,936.); p.y=936.-p.y;", "vec2(1700.,2100.); p.y=2100.-p.y;");
swap('"sky", SKY, 702, 1404', '"sky", SKY, 1700, 2100');
swap("[[0, 3, 48], [1, 4, 96], [2, 4, 128], [3, 4, 224], [4, 3, 288]]", "[[1, 4, 200], [2, 4, 400], [3, 4, 720], [4, 3, 720]]");
swap('"sun", SUN, 512, 512', '"sun", SUN, 1100, 1100'); swap('"disc", DISC, 768, 768', '"disc", DISC, 1100, 1100'); swap('"rim", DISC, 512, 512', '"rim", DISC, 900, 900');
const m = new Module(from, module); m.filename = from; m.paths = Module._nodeModulePaths(path.dirname(from)); m._compile(code, from);
