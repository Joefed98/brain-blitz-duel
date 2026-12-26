/* Puts the sims, the drawing and the page into one file: node build.cjs */
const fs = require("fs"), p = f => __dirname + "/" + f; const js = ["kit.js", ...fs.readdirSync(p("games")).map(f => "games/" + f), "draw.js"].map(f => fs.readFileSync(p(f), "utf8")).join("\n");
fs.writeFileSync(p("index.html"), fs.readFileSync(p("page.src.html"), "utf8").replace("/*INLINE*/", () => js));
