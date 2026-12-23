import "server-only";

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

/** Turns away other websites and too many tries. Returns null when the request is fine. */
export function refuse(request: Request): Response | null {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host"))
    return Response.json({ error: "Wrong site." }, { status: 403 });
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"))
    return Response.json({ error: "Too many tries. Wait a minute." }, { status: 429 });
  return null;
}
