import { readFileSync } from "node:fs";
import { findDataProblems } from "../src/lib/schema";

// Runs before every build. A bad entry stops the build, so it can't reach the site.
const file = process.argv[2] ?? "src/data/competitions.json";
const data: unknown = JSON.parse(readFileSync(file, "utf8"));
const problems = findDataProblems(data, new Date());

if (problems.length > 0) {
  console.error(`${file} has ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
const entries = data as { sample: boolean }[];
const samples = entries.filter((e) => e.sample).length;
console.log(`${file} is fine: ${entries.length - samples} real, ${samples} fake sample(s).`);
