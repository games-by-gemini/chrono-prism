import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { arcadible } from "@arcadible/sdk";
import {
  SECTORS,
  generateEndlessSector,
  isNewerSemver,
  SaveManager,
} from "../main.js";

const rootDir = fileURLToPath(new URL("..", import.meta.url));

// Solution table for all 12 sectors: rotations map item index -> target dir
const SOLUTIONS = {
  1: { 1: 1, 2: 0 },
  2: { 1: 1, 2: 0, 3: 0 },
  3: {},
  4: { 1: 3, 2: 0 },
  5: { 3: 1 },
  6: { 1: 1, 2: 0, 5: 0 },
  7: { 4: 3, 5: 0, 8: 1 },
  8: {},
  9: { 2: 1, 3: 0, 5: 3, 6: 0 },
  10: { 1: 3, 2: 0, 4: 1 },
  11: { 3: 1, 4: 0, 5: 0 },
  12: { 3: 3, 4: 0, 6: 1 },
};

const DIR_DX = [1, 0, -1, 0];
const DIR_DY = [0, 1, 0, -1];

function simulateSector(sector, rotOverrides) {
  const items = sector.items.map((it, idx) => ({
    ...it,
    dir: rotOverrides[idx] !== undefined ? rotOverrides[idx] : it.dir,
    open: true, // assume pads held by player + time echoes
    energized: false,
  }));

  const queue = items
    .filter((i) => i.type === "emitter")
    .map((i) => ({ c: i.c, r: i.r, dir: i.dir, color: i.color, depth: 0 }));
  const visited = new Set();

  while (queue.length > 0) {
    const ray = queue.shift();
    if (ray.depth > 32) continue;
    const key = `${ray.c},${ray.r},${ray.dir},${ray.color}`;
    if (visited.has(key)) continue;
    visited.add(key);

    for (let step = 1; step <= 20; step++) {
      const nc = ray.c + DIR_DX[ray.dir] * step;
      const nr = ray.r + DIR_DY[ray.dir] * step;
      if (nc < 0 || nc >= 16 || nr < 0 || nr >= 9) break;
      const blocker = items.find((it) => it.c === nc && it.r === nr && it.type !== "pad");
      if (!blocker) continue;
      if (blocker.type === "wall" || blocker.type === "emitter") break;
      if (blocker.type === "gate") {
        if (!blocker.open) break;
        continue;
      }
      if (blocker.type === "prism") {
        queue.push({ c: nc, r: nr, dir: blocker.dir, color: ray.color, depth: ray.depth + 1 });
        break;
      }
      if (blocker.type === "splitter") {
        queue.push({ c: nc, r: nr, dir: blocker.dir, color: ray.color, depth: ray.depth + 1 });
        queue.push({ c: nc, r: nr, dir: (blocker.dir + 2) % 4, color: ray.color, depth: ray.depth + 1 });
        break;
      }
      if (blocker.type === "chromatic") {
        queue.push({
          c: nc,
          r: nr,
          dir: blocker.dir,
          color: ray.color === "white" ? "cyan" : ray.color,
          depth: ray.depth + 1,
        });
        queue.push({
          c: nc,
          r: nr,
          dir: (blocker.dir + 1) % 4,
          color: ray.color === "white" ? "magenta" : ray.color,
          depth: ray.depth + 1,
        });
        break;
      }
      if (blocker.type === "shifter") {
        queue.push({ c: nc, r: nr, dir: ray.dir, color: blocker.color, depth: ray.depth + 1 });
        break;
      }
      if (blocker.type === "resonator") {
        if (blocker.color === ray.color || ray.color === "white") {
          blocker.energized = true;
        }
        break;
      }
    }
  }

  const resonators = items.filter((i) => i.type === "resonator");
  return resonators.every((r) => r.energized);
}

for (const sec of SECTORS) {
  const ok = simulateSector(sec, SOLUTIONS[sec.id] || {});
  if (!ok) {
    throw new Error(`Sector ${sec.id} (${sec.name}) failed solvability simulation!`);
  }
}

for (let w = 1; w <= 5; w++) {
  const wave = generateEndlessSector(w);
  const ok = simulateSector(wave, { 1: 1, 2: 0 });
  if (!ok) {
    throw new Error(`Endless wave ${w} failed solvability simulation!`);
  }
}

console.log("All 12 sectors and 5 endless waves passed optical solvability unit tests!");

// --- @arcadible/sdk 1.7.5 Version & Clean Node Exit Verification ---
assert.equal(arcadible.version, "1.7.5");
execFileSync(process.execPath, ["--input-type=module", "-e", 'import "./main.js";'], {
  cwd: rootDir,
  timeout: 5000,
});
console.log("Verified @arcadible/sdk 1.7.5 exits cleanly in Node without process.exit()!");

// --- SemVer & @arcadible/sdk 1.7.5 SaveManager Compatibility Unit Tests ---
assert.equal(isNewerSemver("0.1.1", "0.2.1"), false);
assert.equal(isNewerSemver("0.2.0", "0.2.1"), false);
assert.equal(isNewerSemver("0.2.1", "0.2.1"), false);
assert.equal(isNewerSemver("0.2.1", "0.2.1-beta.1"), true);
assert.equal(isNewerSemver("0.2.1-beta.2", "0.2.1-beta.1"), true);
assert.equal(isNewerSemver("0.3.0", "0.2.1"), true);
assert.equal(isNewerSemver(null, "0.2.1"), false);

function createMockSdk({
  buildVersion = "0.2.1",
  where = "game",
  initialData = null,
  initialSaveVersion = "0.2.0",
  failRetry = "later",
} = {}) {
  let storedData = initialData;
  let storedVersion = initialData !== null ? initialSaveVersion : null;
  let failRead = false;
  let writeError = null;
  let writeCount = 0;

  return {
    get storedData() {
      return storedData;
    },
    get writeCount() {
      return writeCount;
    },
    set failRead(val) {
      failRead = val;
    },
    set writeError(err) {
      writeError = err;
    },
    setRemoteSave(data, ver) {
      storedData = data;
      storedVersion = ver;
    },
    sdk: {
      build: buildVersion ? { version: buildVersion, channel: "production" } : null,
      saves: {
        where,
        async read(name) {
          assert.equal(name, "progress");
          if (failRead) {
            const err = new Error("Saves unavailable");
            err.name = "ArcadibleError";
            err.code = "unavailable";
            err.retry = failRetry;
            throw err;
          }
          return storedData;
        },
        async info(name) {
          assert.equal(name, "progress");
          if (storedData === null) return null;
          return { name: "progress", version: storedVersion, savedAt: new Date().toISOString() };
        },
        async write(name, data) {
          assert.equal(name, "progress");
          if (writeError) throw writeError;
          writeCount += 1;
          storedData = data;
          storedVersion = buildVersion;
          return { name: "progress", version: storedVersion, savedAt: new Date().toISOString() };
        },
      },
    },
  };
}

// 1. Preserves existing v0.1.1 and v0.2.0 player progress across update to v0.2.1
for (const priorVersion of ["0.1.1", "0.2.0"]) {
  const priorPayload = JSON.stringify({
    schema: 1,
    unlockedSector: 6,
    sectorStars: { 1: 3, 2: 2, 3: 3, 4: 1, 5: 3 },
    bestTimes: { 1: 8.4, 2: 14.2, 3: 15.0, 4: 29.5, 5: 19.8 },
    endlessHighScore: 1450,
    reducedMotion: true,
    muted: true,
  });
  const mock = createMockSdk({
    buildVersion: "0.2.1",
    initialData: priorPayload,
    initialSaveVersion: priorVersion,
  });
  const sm = new SaveManager(mock.sdk, { retryDelayMs: 60000 });
  await sm.init();
  assert.equal(sm.readFailed, false);
  assert.equal(sm.newerVersionDetected, false);
  assert.equal(sm.state.unlockedSector, 6);
  assert.equal(sm.state.sectorStars[5], 3);
  assert.equal(sm.state.bestTimes[1], 8.4);
  assert.equal(sm.state.endlessHighScore, 1450);
  assert.equal(sm.state.reducedMotion, true);
  assert.equal(sm.state.muted, true);

  // Player clears Sector 6 and toggles audio back on
  sm.state.sectorStars[6] = 2;
  sm.state.bestTimes[6] = 21.3;
  sm.state.unlockedSector = 7;
  sm.state.muted = false;
  await sm.save({ mergeRemote: true });

  const saved = JSON.parse(mock.storedData);
  assert.equal(saved.unlockedSector, 7);
  assert.equal(saved.sectorStars[5], 3);
  assert.equal(saved.sectorStars[6], 2);
  assert.equal(saved.muted, false);
  assert.equal(saved.reducedMotion, true);
  sm.clearRetryTimer();
}

// 2. Never overwrites a save when initial read transiently fails ("unavailable")
{
  const priorPayload = JSON.stringify({
    schema: 1,
    unlockedSector: 9,
    sectorStars: { 1: 3, 8: 3 },
    bestTimes: { 1: 7.9 },
    endlessHighScore: 2200,
    reducedMotion: false,
    muted: false,
  });
  const mock = createMockSdk({
    buildVersion: "0.2.1",
    initialData: priorPayload,
    initialSaveVersion: "0.2.0",
  });
  mock.failRead = true;
  const sm = new SaveManager(mock.sdk, { retryDelayMs: 60000 });
  await sm.init();
  sm.clearRetryTimer();
  assert.equal(sm.readFailed, true);

  // Pause flush while readFailed is true MUST NOT overwrite priorPayload
  await sm.save({ mergeRemote: false });
  assert.equal(mock.writeCount, 0);
  assert.equal(JSON.parse(mock.storedData).unlockedSector, 9);

  // Once saves become reachable again, checkpoint save merges existing progress
  sm.state.sectorStars[2] = 3;
  mock.failRead = false;
  await sm.save({ mergeRemote: true });
  sm.clearRetryTimer();
  assert.equal(sm.readFailed, false);
  assert.equal(mock.writeCount, 1);
  const merged = JSON.parse(mock.storedData);
  assert.equal(merged.unlockedSector, 9);
  assert.equal(merged.sectorStars[8], 3);
  assert.equal(merged.sectorStars[2], 3);
  assert.equal(merged.endlessHighScore, 2200);
}

// 3. In @arcadible/sdk 1.7.5 unanswered play-page state (saves.where === null),
// never overwrites saves and schedules no background retry timer
{
  const mock = createMockSdk({
    buildVersion: null,
    where: null,
    initialData: JSON.stringify({ schema: 1, unlockedSector: 10 }),
    initialSaveVersion: "0.2.0",
    failRetry: "yes",
  });
  mock.failRead = true;
  const sm = new SaveManager(mock.sdk, { retryDelayMs: 60000 });
  await sm.init();
  assert.equal(sm.readFailed, true);
  assert.equal(sm.retryTimer, null);
  await sm.save({ mergeRemote: false });
  await sm.save({ mergeRemote: true });
  assert.equal(mock.writeCount, 0);
  assert.equal(sm.retryTimer, null);
}

// 4. Never overwrites a save written by a newer game version
{
  const futurePayload = JSON.stringify({
    schema: 1,
    unlockedSector: 11,
    sectorStars: { 1: 3 },
    bestTimes: {},
    endlessHighScore: 900,
    futureField: "keep-me",
  });
  const mock = createMockSdk({
    buildVersion: "0.2.1",
    initialData: futurePayload,
    initialSaveVersion: "0.3.0",
  });
  const sm = new SaveManager(mock.sdk, { retryDelayMs: 60000 });
  await sm.init();
  assert.equal(sm.newerVersionDetected, true);
  assert.equal(sm.state.unlockedSector, 11);

  await sm.save({ mergeRemote: false });
  await sm.save({ mergeRemote: true });
  assert.equal(mock.writeCount, 0);
  assert.equal(JSON.parse(mock.storedData).futureField, "keep-me");
  sm.clearRetryTimer();
}

console.log("All @arcadible/sdk 1.7.5 SaveManager backwards-compatibility and safety tests passed!");

// Build & Arcadible CLI validation checks
execFileSync("npm", ["run", "build"], { cwd: rootDir, stdio: "inherit" });

const valOut = execFileSync("arc", ["validate", "--json"], { cwd: rootDir, encoding: "utf-8" });
const valJson = JSON.parse(valOut);
console.log("arc validate --json:", valOut.trim());
assert.equal(valJson.issues.length, 0, "arc validate reported issues");
assert.equal(valJson.warnings.length, 0, "arc validate reported warnings");

const packOut = execFileSync("arc", ["pack", "--json"], { cwd: rootDir, encoding: "utf-8" });
const packJson = JSON.parse(packOut);
console.log("arc pack --json:", packOut.trim());
assert.ok(packJson.artifact?.path, "arc pack did not produce an artifact path");
assert.equal(packJson.warnings.length, 0, "arc pack reported warnings");
