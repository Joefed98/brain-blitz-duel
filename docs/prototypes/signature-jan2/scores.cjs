const fs = require("fs"),
  vm = require("vm");
for (const name of process.argv.slice(2)) {
  const run = vm.runInNewContext(
    fs.readFileSync("common.js", "utf8") +
      "\n" +
      fs.readFileSync("cards.js", "utf8") +
      "\n" +
      fs.readFileSync(name + "/game.js", "utf8") +
      "\n(level,seed)=>trial(game,level,seed)",
  );
  const rows = Array.from({ length: 24 }, (_, i) => [
    i + 1,
    ...[0, 1, 2].map((l) => run(l, i + 1)),
  ]);
  const means = [1, 2, 3].map((j) => (rows.reduce((a, r) => a + r[j], 0) / 24).toFixed(1));
  console.log(name, means, rows.slice(0, 3));
  fs.writeFileSync(
    name + "/scores.csv",
    "deal,learning,good,master\n" + rows.map((r) => r.join(",")).join("\n") + "\n",
  );
}
