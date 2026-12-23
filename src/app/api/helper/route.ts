import { askAi } from "@/lib/ai-helper";
import { aiIsOn } from "@/lib/ai-rank";
import { competitions } from "@/lib/competitions";
import { cleanAiReply, MAX_QUESTION } from "@/lib/helper";
import { refuse } from "@/lib/request-guard";

export const maxDuration = 40;

/** Receives only the question typed to the owl. It isn't saved or logged here. */
export async function POST(request: Request) {
  if (!aiIsOn()) return Response.json({ error: "AI answers are off." }, { status: 503 });
  const refused = refuse(request);
  if (refused) return refused;

  const body: unknown = await request.json().catch(() => null);
  const question = (body as { question?: unknown } | null)?.question;
  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION)
    return Response.json({ error: `Send a question of up to ${MAX_QUESTION} characters.` }, { status: 400 });

  try {
    const reply = cleanAiReply(await askAi(question, competitions), competitions);
    if (reply) return Response.json({ reply });
  } catch (error) {
    // Log the kind of failure only, never the student's words.
    console.error("AI helper failed:", error instanceof Error ? error.name : "unknown");
  }
  return Response.json({ error: "AI couldn't answer that." }, { status: 502 });
}
