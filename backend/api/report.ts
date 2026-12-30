import { saveReport } from "../lib/limit.js";

const REASONS = new Set(["offensive", "wrong_verse", "other"]);
const MAX_TEXT = 6000;

/** "Report this result" in the app. Google Play requires it for AI-written content. No photo is sent or kept. */
export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const { reason, references, text } = (body ?? {}) as Record<string, unknown>;
  if (typeof reason !== "string" || !REASONS.has(reason) || typeof text !== "string" || !Array.isArray(references)) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const outcome = await saveReport(request, {
    reason,
    references: references.slice(0, 5).map((r) => String(r).slice(0, 20)),
    text: text.slice(0, MAX_TEXT),
  });
  if (outcome === "limit") return Response.json({ error: "Too many reports today." }, { status: 429 });
  if (outcome === "unavailable") return Response.json({ error: "Couldn't save the report." }, { status: 503 });
  return Response.json({ ok: true });
}
