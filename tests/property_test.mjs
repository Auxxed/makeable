import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const scriptBlock = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes("/*__UI__*/"));
const engineCode = scriptBlock.split("/*__UI__*/")[0];
const M = new Function(engineCode + "\nreturn {TOOLS, GROUPS, CRAFTS, LEVELS, STARTER, PROJECTS, USES, analyze, nextTools, missing, reqOptions, reqMet, reqLabel, statusOf, ownedMask, orList};")();

// Deterministic PRNG (Mulberry32) for reproducible property-based testing
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomBoard(rng, p = rng()) {
  const s = new Set();
  for (const [id] of M.TOOLS) if (rng() < p) s.add(id);
  return s;
}

// Independent brute-force oracle (no bitmasks)
function oracleNextTools(owned) {
  const isMet = (r, s) => M.reqOptions(r).some(t => s.has(t));
  const isReady = (proj, s) => proj.need.every(r => isMet(r, s));
  const open = M.PROJECTS.filter(p => !isReady(p, owned));
  const out = [];
  for (const [id] of M.TOOLS) {
    if (owned.has(id)) continue;
    const plus = new Set(owned);
    plus.add(id);
    const unlocked = open.filter(p => isReady(p, plus));
    const uses = M.PROJECTS.filter(p => p.need.some(r => M.reqOptions(r).includes(id))).length;
    out.push({ id, unlockedIds: unlocked.map(p => p.id), uses });
  }
  out.sort((a, b) => b.unlockedIds.length - a.unlockedIds.length || b.uses - a.uses);
  return out;
}

test("Property: bitmask analyze() matches brute-force oracle across 500 random boards", () => {
  const rng = makeRng(0x5eed1234);
  const special = [new Set(), new Set(M.STARTER), new Set(M.TOOLS.map(t => t[0])), new Set(["drill", "tape", "square", "sandblock"])];
  for (let i = 0; i < 500; i++) {
    const owned = i < special.length ? special[i] : randomBoard(rng);
    const res = M.analyze(owned);
    const oracle = oracleNextTools(owned);

    assert.equal(res.ranked.length, oracle.length);
    for (let j = 0; j < oracle.length; j++) {
      assert.equal(res.ranked[j].id, oracle[j].id);
      assert.equal(res.ranked[j].uses, oracle[j].uses);
      assert.deepEqual(res.ranked[j].unlocked.map(p => p.id), oracle[j].unlockedIds);
    }

    // Partition conservation + true 1-tool-away equivalence
    const nearByOracle = new Set(oracle.flatMap(x => x.unlockedIds));
    let readyCount = 0, nearCount = 0, farCount = 0;
    for (const p of M.PROJECTS) {
      const st = M.statusOf(p);
      if (st === "ready") readyCount++;
      else if (st === "near") nearCount++;
      else farCount++;
      assert.equal(st === "near", nearByOracle.has(p.id), `Mismatch on ${p.name}`);
      assert.equal(p._miss.length, M.missing(p, owned).length);
    }
    assert.equal(readyCount, res.ready);
    assert.equal(nearCount, res.near);
    assert.equal(readyCount + nearCount + farCount, M.PROJECTS.length);
  }
});

test("Property (regression for Z3 counterexample): overlapping groups (@cut + @curve via jigsaw) are classified as 'near'", () => {
  const rng = makeRng(0xbeef0001);
  for (let i = 0; i < 200; i++) {
    // Random board guaranteed to contain drill, tape, square, sandblock and NO saw in @cut or @curve
    const excluded = new Set([...M.GROUPS.cut.any, ...M.GROUPS.curve.any]);
    const owned = new Set(["drill", "tape", "square", "sandblock"]);
    for (const [id] of M.TOOLS) if (!excluded.has(id) && rng() < 0.4) owned.add(id);

    const res = M.analyze(owned);
    const adirondack = M.PROJECTS.find(p => p.name === "Adirondack chair");
    const cornhole = M.PROJECTS.find(p => p.name === "Cornhole boards");
    assert.equal(M.statusOf(adirondack), "near");
    assert.equal(M.statusOf(cornhole), "near");
    const jigsaw = res.ranked.find(x => x.id === "jigsaw");
    assert.ok(jigsaw.unlocked.includes(adirondack));
    assert.ok(jigsaw.unlocked.includes(cornhole));
  }
});

test("Property: monotonicity under tool addition across 300 random transitions", () => {
  const rng = makeRng(0xcafe4242);
  for (let i = 0; i < 300; i++) {
    const owned = randomBoard(rng);
    const before = M.analyze(owned);
    const readyBefore = new Set(M.PROJECTS.filter(p => M.statusOf(p) === "ready").map(p => p.id));
    const missBefore = new Map(M.PROJECTS.map(p => [p.id, p._miss.length]));

    const addId = M.TOOLS[Math.floor(rng() * M.TOOLS.length)][0];
    const next = new Set(owned);
    next.add(addId);
    const after = M.analyze(next);

    assert.ok(after.ready >= before.ready);
    for (const p of M.PROJECTS) {
      if (readyBefore.has(p.id)) assert.equal(M.statusOf(p), "ready");
      assert.ok(p._miss.length <= missBefore.get(p.id));
    }
  }
});

test("Property: reqLabel returns a human-readable string for every requirement and board", () => {
  const rng = makeRng(0x9999);
  for (let i = 0; i < 100; i++) {
    const owned = randomBoard(rng);
    for (const p of M.PROJECTS) {
      for (const r of p.need) {
        const lbl = M.reqLabel(r, owned);
        assert.equal(typeof lbl, "string");
        assert.ok(lbl.length > 0);
      }
    }
  }
});
