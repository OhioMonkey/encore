import { aiIsOn, rankWithAi } from "@/lib/ai-rank";
import { competitions } from "@/lib/competitions";
import { MAX_DESCRIPTION, mergeFits, rankByKeywords } from "@/lib/ranking";

export const maxDuration = 40;

const PER_MINUTE = 8;
const recent = new Map<string, number[]>();

/** A simple limit so one visitor can't run up the bill. Each server keeps its own count. */
function tooMany(visitor: string) {
  const now = Date.now();
  const times = (recent.get(visitor) ?? []).filter((t) => now - t < 60_000);
  if (recent.size > 5000) recent.clear();
  recent.set(visitor, [...times, now]);
  return times.length >= PER_MINUTE;
}

/**
 * Receives only the project description. Age, grade and country never leave the browser.
 * The description isn't saved or logged here.
 */
export async function POST(request: Request) {
  if (!aiIsOn()) return Response.json({ error: "AI ranking is off." }, { status: 503 });

  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host"))
    return Response.json({ error: "Wrong site." }, { status: 403 });
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"))
    return Response.json({ error: "Too many tries. Wait a minute." }, { status: 429 });

  const body: unknown = await request.json().catch(() => null);
  const description = (body as { description?: unknown } | null)?.description;
  if (typeof description !== "string" || !description.trim() || description.length > MAX_DESCRIPTION)
    return Response.json({ error: "Send a description of up to 2,000 characters." }, { status: 400 });

  try {
    const fits = await rankWithAi(description, competitions);
    return Response.json({ fits: mergeFits(fits, rankByKeywords(description, competitions)) });
  } catch (error) {
    // Log the kind of failure only, never the student's words.
    console.error("AI ranking failed:", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "AI ranking didn't work." }, { status: 502 });
  }
}
