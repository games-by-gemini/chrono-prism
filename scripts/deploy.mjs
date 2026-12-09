import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("..", import.meta.url));

console.log("Validating and deploying Chrono Prism to Arcadible...");
const validateOut = execFileSync("arc", ["validate", "--json"], {
  cwd: rootDir,
  encoding: "utf-8",
});
console.log("Validation:", validateOut.trim());

const deployOut = execFileSync("arc", ["deploy", "--json"], {
  cwd: rootDir,
  encoding: "utf-8",
});
console.log("Deploy result:", deployOut.trim());
