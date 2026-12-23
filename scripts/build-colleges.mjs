/**
 * Turns the US Department of Education's College Scorecard file into the small list the site uses.
 * Get "Most Recent Institution-Level Data" from https://collegescorecard.ed.gov/data/, unzip it, then:
 *   node scripts/build-colleges.mjs path/to/Most-Recent-Cohorts-Institution.csv "November 2, 2026"
 */
import { createReadStream, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const [file, updated] = process.argv.slice(2);
if (!file || !updated) throw new Error("Give the CSV file and the date it was updated.");

/** Splits one CSV line, keeping commas that are inside quotes. */
function cells(line) {
  const out = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') cell += line[++i];
    else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) {
      out.push(cell);
      cell = "";
    } else cell += c;
  }
  return [...out, cell];
}

/** Missing or hidden values stay null. We never fill them in. */
const number = (text) => (text === "" || !Number.isFinite(Number(text)) ? null : Number(text));
const percent = (text) => (number(text) === null ? null : Math.round(Number(text) * 100));

function webAddress(text) {
  const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  return text && text !== "NA" && URL.canParse(url) ? url : null;
}

let column;
const colleges = [];
for await (const line of createInterface({ input: createReadStream(file) })) {
  const row = cells(line.replace(/^\uFEFF/, ""));
  if (!column) {
    column = Object.fromEntries(row.map((name, i) => [name, i]));
    continue;
  }
  const get = (name) => row[column[name]];
  if (get("CURROPER") !== "1") continue; // Closed colleges stay out.
  colleges.push([
    Number(get("UNITID")),
    get("INSTNM"),
    get("CITY"),
    get("STABBR"),
    webAddress(get("INSTURL")),
    Number(get("CONTROL")), // 1 public, 2 private nonprofit, 3 for-profit
    Number(get("ICLEVEL")), // 1 four-year, 2 two-year, 3 less than two years
    number(get("UGDS")),
    percent(get("ADM_RATE")),
    number(get("NPT4_PUB")) ?? number(get("NPT4_PRIV")),
    percent(get("C150_4")) ?? percent(get("C150_L4")),
  ]);
}
colleges.sort((a, b) => a[1].localeCompare(b[1]));
writeFileSync("public/colleges.json", JSON.stringify({ updated, colleges }));
console.log(`Wrote ${colleges.length} colleges.`);
