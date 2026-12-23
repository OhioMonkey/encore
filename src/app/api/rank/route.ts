import { aiIsOn, rankWithAi } from "@/lib/ai-rank";
import { competitions } from "@/lib/competitions";
import { MAX_DESCRIPTION, mergeFits, rankByKeywords } from "@/lib/ranking";
import { refuse } from "@/lib/request-guard";

export const maxDuration = 40;

/**
 * Receives only the project description. Interests, age, grade and country never leave the browser.
 * The description isn't saved or logged here.
 */
export async function POST(request: Request) {
  if (!aiIsOn()) return Response.json({ error: "AI ranking is off." }, { status: 503 });

  const refused = refuse(request);
  if (refused) return refused;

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
