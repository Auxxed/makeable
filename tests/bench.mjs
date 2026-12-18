import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEngine(html, isNew) {
  const block = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes("/*__UI__*/"));
  const code = block.split("/*__UI__*/")[0];
  const exports = isNew
    ? "return {TOOLS, PROJECTS, STARTER, analyze, nextTools, missing};"
    : "return {TOOLS, PROJECTS, STARTER, nextTools, missing};";
  return new Function(code + "\n" + exports)();
}

const oldHtml = execFileSync("git", ["show", "dbf6bbf3cca5:index.html"], { cwd: ROOT, encoding: "utf8" });
const newHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const oldM = loadEngine(oldHtml, false);
const newM = loadEngine(newHtml, true);

const boards = [
  new Set(),
  new Set(oldM.STARTER),
  new Set(["drill", "tape", "square", "sandblock"]),
  new Set(oldM.TOOLS.slice(0, 25).map(t => t[0])),
  new Set(oldM.TOOLS.slice(0, 45).map(t => t[0])),
];

// Warmup
for (let i = 0; i < 100; i++) {
  for (const b of boards) {
    oldM.nextTools(b);
    for (const p of oldM.PROJECTS) oldM.missing(p, b);
    newM.analyze(b);
  }
}

const ITERS = 1000;
const t0 = performance.now();
let sinkOld = 0;
for (let i = 0; i < ITERS; i++) {
  for (const b of boards) {
    const nt = oldM.nextTools(b);
    sinkOld += nt.length ? nt[0].unlocked.length : 0;
    for (const p of oldM.PROJECTS) sinkOld += oldM.missing(p, b).length;
  }
}
const dtOld = performance.now() - t0;

const t1 = performance.now();
let sinkNew = 0;
for (let i = 0; i < ITERS; i++) {
  for (const b of boards) {
    const res = newM.analyze(b);
    sinkNew += res.ranked.length ? res.ranked[0].unlocked.length : 0;
    for (const p of newM.PROJECTS) sinkNew += p._miss.length;
  }
}
const dtNew = performance.now() - t1;

const evals = ITERS * boards.length;
console.log(`Workload: ${evals} full board evaluations (nextTools + per-project missing counts)`);
console.log(`Baseline (pre-overhaul): ${(dtOld).toFixed(2)} ms (${(dtOld / evals * 1000).toFixed(2)} us/eval), sink=${sinkOld}`);
console.log(`Optimized:       ${(dtNew).toFixed(2)} ms (${(dtNew / evals * 1000).toFixed(2)} us/eval), sink=${sinkNew}`);
console.log(`Speedup:         ${(dtOld / dtNew).toFixed(1)}x`);
if (sinkOld !== sinkNew) throw new Error(`Sink mismatch: ${sinkOld} vs ${sinkNew}`);
