import data from "@/data/competitions.json";
import type { Competition } from "./schema";

// "npm run check:data" has already checked this file by the time the site is built.
export const competitions = data as unknown as Competition[];

export function getCompetition(id: string) {
  return competitions.find((c) => c.id === id);
}
