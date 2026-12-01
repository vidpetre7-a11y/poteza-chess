import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { Chess } from "chess.js";
await mkdir("dist/vendor", { recursive: true });
await copyFile(
  "node_modules/chess.js/dist/esm/chess.js",
  "dist/vendor/chess.js",
);
await copyFile(
  "node_modules/chess.js/LICENSE",
  "dist/vendor/chess.LICENSE.txt",
);
const openings = [];
for (const file of ["b", "c"]) {
  const raw = await readFile(`data/${file}.tsv`, "utf8");
  for (const row of raw.trim().split("\n").slice(1)) {
    const [eco, name, pgn] = row.split("\t");
    if (!/^(French Defense|Caro-Kann Defense)(:|$)/.test(name)) continue;
    const game = new Chess();
    game.loadPgn(pgn);
    openings.push({
      id:
        "o-" +
        createHash("sha256")
          .update(eco + "|" + pgn)
          .digest("hex")
          .slice(0, 12),
      eco,
      name,
      pgn,
      course: name.startsWith("French") ? "french" : "caro",
      moves: game.history(),
    });
  }
}
await writeFile(
  "dist/openings.json",
  JSON.stringify({
    source: "https://github.com/lichess-org/chess-openings",
    license: "CC0-1.0",
    retrieved: "2026-12-01",
    openings,
  }),
);
console.log(`Built ${openings.length} verified opening lines.`);
