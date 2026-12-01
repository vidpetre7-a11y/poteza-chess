import { cp, mkdir, writeFile, readdir, rm } from "node:fs/promises";
await mkdir("docs", { recursive: true });
// Only docs/ is a generated deployment directory.
for (const entry of await readdir("docs"))
  await rm("docs/" + entry, { recursive: true, force: true });
await cp("dist", "docs", {
  recursive: true,
  filter: (path) => !path.includes("__qa-"),
});
await writeFile("docs/.nojekyll", "");
console.log("GitHub Pages release prepared in docs/.");
