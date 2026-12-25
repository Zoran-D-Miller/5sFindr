#!/usr/bin/env node
// Render low-poly stills (free, unlimited, offline): see content/lowpoly/README.md
//
//   npm run lowpoly                      -> all sample stills
//   npm run lowpoly -- couch             -> one sample by name
//   npm run lowpoly -- '{"scene":"pitch","caption":"hi","expression":"shock"}' out.png
//
// Output goes to content/lowpoly/samples/<name>.png unless a path is given.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const studio = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(studio, "../lowpoly/samples");

const SAMPLES = {
  pitch: { scene: "pitch", caption: "go outside and lose in person", emphasis: [{ word: "outside", color: "#5dff6a" }] },
  couch: { scene: "couch", caption: "heart emergencies more than doubled", emphasis: [{ word: "doubled", color: "#ff4d4d" }] },
  void: { scene: "void", caption: "stress revs your heart", emphasis: [{ word: "heart", color: "#ff4d4d" }] },
};

function render(props, out) {
  mkdirSync(dirname(out), { recursive: true });
  const r = spawnSync(
    "npx",
    ["remotion", "still", "src/index.ts", "PolyStill", out, `--props=${JSON.stringify(props)}`, "--gl=angle", "--log=error"],
    { cwd: studio, stdio: "inherit" },
  );
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(`wrote ${out}`);
}

const [arg, outArg] = process.argv.slice(2);
if (arg?.trim().startsWith("{")) {
  render(JSON.parse(arg), resolve(process.cwd(), outArg ?? `${outDir}/custom.png`));
} else {
  const names = arg ? [arg] : Object.keys(SAMPLES);
  for (const n of names) {
    if (!SAMPLES[n]) throw new Error(`unknown sample "${n}" (have: ${Object.keys(SAMPLES).join(", ")})`);
    render(SAMPLES[n], `${outDir}/${n}.png`);
  }
}
