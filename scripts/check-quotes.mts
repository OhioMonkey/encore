import { extractText } from "unpdf";
import data from "../src/data/competitions.json";
import type { Competition } from "../src/lib/schema";

/**
 * Opens every official page and checks that each quote is really on it, word for word.
 * It can't tell if a quote was understood correctly, so a person should still read the page.
 */

/** Drops spaces and evens out quote marks, so only the words have to match. */
const plain = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[\s\u00a0\u200b]+/g, "")
    .toLowerCase();

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  ndash: "–",
  mdash: "—",
  hellip: "…",
};

function htmlToText(html: string) {
  return html
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (whole, name) => ENTITIES[name.toLowerCase()] ?? whole);
}

async function readPage(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; rules-check)" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`the page answered ${response.status}`);
  if (response.headers.get("content-type")?.includes("pdf"))
    return plain(
      (await extractText(new Uint8Array(await response.arrayBuffer()), { mergePages: true })).text,
    );
  return plain(htmlToText(await response.text()));
}

const pages = new Map<string, Promise<string>>();
const page = (url: string) => pages.get(url) ?? pages.set(url, readPage(url)).get(url)!;

let checked = 0;
let bad = 0;
await Promise.all(
  (data as unknown as Competition[])
    .filter((c) => !c.sample)
    .flatMap((c) => {
      const rules = Object.entries(c.rules).flatMap(([name, r]) => (r?.known ? [{ name, ...r }] : []));
      const quotes: { name: string; quote: string | null; url?: string }[] = [
        { name: "deadline", ...c.deadline },
        ...(c.opens ? [{ name: "opens", ...c.opens }] : []),
        ...rules,
        ...c.conditions.map((q) => ({ name: q.id, quote: q.quote, url: q.url })),
      ];
      return quotes.map(async ({ name, quote, url }) => {
        if (!quote) return;
        checked++;
        try {
          if ((await page(url ?? c.officialUrl)).includes(plain(quote))) return;
          console.error(`NOT FOUND  ${c.id} ${name}: ${quote}`);
        } catch (error) {
          console.error(`NO PAGE    ${c.id} ${name}: ${error instanceof Error ? error.message : error}`);
        }
        bad++;
      });
    }),
);
console.log(`${checked - bad} of ${checked} quotes are on their official pages.`);
process.exit(bad ? 1 : 0);
