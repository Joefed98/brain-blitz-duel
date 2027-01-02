/* Puts the page together: node build.cjs */
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, f), "utf8"), root = path.join(__dirname, "..");
const js = ["../../reactor-jan1/src/kit.js", "../../reactor-jan1/src/look.js", "orders.js", "one.js", "draw.js"].map(read).join("\n");
fs.writeFileSync(path.join(root, "index.html"), read("page.src.html").replace("/*INLINE*/", () => js));
fs.copyFileSync(path.join(__dirname, "../../../../public/fonts/archivo-var-latin.woff2"), path.join(root, "archivo.woff2"));
