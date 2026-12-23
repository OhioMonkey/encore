/** One college from public/colleges.json, which scripts/build-colleges.mjs makes. null means not reported. */
export type College = {
  id: number;
  name: string;
  city: string;
  state: string;
  url: string | null;
  control: number;
  level: number;
  students: number | null;
  admitted: number | null;
  netPrice: number | null;
  finished: number | null;
};

export type Row = [
  number,
  string,
  string,
  string,
  string | null,
  number,
  number,
  number | null,
  number | null,
  number | null,
  number | null,
];

export const CONTROL: Record<number, string> = { 1: "Public", 2: "Private nonprofit", 3: "For-profit" };
export const LEVEL: Record<number, string> = { 1: "Four-year", 2: "Two-year", 3: "Under two years" };
export const SORTS = {
  name: "Name",
  price: "Lowest yearly cost",
  admitted: "Easiest to get into",
  selective: "Hardest to get into",
  finished: "Most students finish",
} as const;
export type Sort = keyof typeof SORTS;

export const toCollege = (r: Row): College => ({
  id: r[0],
  name: r[1],
  city: r[2],
  state: r[3],
  url: r[4],
  control: r[5],
  level: r[6],
  students: r[7],
  admitted: r[8],
  netPrice: r[9],
  finished: r[10],
});

export type Filters = { query: string; state: string; control: string; level: string; sort: Sort };

const SORT_BY: Record<Exclude<Sort, "name">, { field: keyof College; most: boolean }> = {
  price: { field: "netPrice", most: false },
  admitted: { field: "admitted", most: true },
  selective: { field: "admitted", most: false },
  finished: { field: "finished", most: true },
};

/** The list arrives in name order. Colleges that didn't report the sorted number go last. */
export function searchColleges(all: College[], f: Filters): College[] {
  const wanted = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = all.filter(
    (c) =>
      (!f.state || c.state === f.state) &&
      (!f.control || String(c.control) === f.control) &&
      (!f.level || String(c.level) === f.level) &&
      wanted.every((w) => `${c.name} ${c.city}`.toLowerCase().includes(w)),
  );
  if (f.sort === "name") return found;
  const { field, most } = SORT_BY[f.sort];
  return found.sort((a, b) => {
    const x = a[field] as number | null;
    const y = b[field] as number | null;
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return most ? y - x : x - y;
  });
}
