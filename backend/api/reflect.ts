import Anthropic from "@anthropic-ai/sdk";
import { createReflection, PhotoDeclinedError, ReflectError, MODEL, type ImageInput } from "../lib/reflect.js";
import { assertQuranLoaded, lookupPassage } from "../lib/quran.js";
import { countPhoto, limitStatus, DAILY_LIMIT_PER_PERSON } from "../lib/limit.js";

// Roughly 3 MB of base64. The app sends a resized JPEG well under this.
const MAX_BASE64_LENGTH = 4_000_000;
/** The app remembers fewer than this. */
const MAX_RECENT_AYAHS = 30;
const MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/** Keeps only real single-ayah references, so nothing else from a request can reach the model as text. */
function readRecentAyahs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_RECENT_AYAHS).filter((ref) => {
    const parts = typeof ref === "string" && /^(\d{1,3}):(\d{1,3})$/.exec(ref);
    return parts && lookupPassage(Number(parts[1]), Number(parts[2]), Number(parts[2]));
  });
}

/** False if the key has spaces, line breaks or symbols picked up while pasting. Never reveals the key. */
function apiKeyWellFormed(): boolean {
  return /^[\x21-\x7e]+$/.test((process.env.ANTHROPIC_API_KEY ?? "").trim());
}

function quranTextLoaded(): boolean {
  try {
    assertQuranLoaded();
    return true;
  } catch (err) {
    console.error("Could not load the verse text", err);
    return false;
  }
}

/** Open this URL in a browser to check the server is running, the key is set and the verse text loads. */
export async function GET(): Promise<Response> {
  const quranLoaded = quranTextLoaded();
  return json({
    ok: quranLoaded,
    app: "QuranLens",
    model: MODEL,
    apiKeyConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    apiKeyWellFormed: apiKeyWellFormed(),
    quranLoaded,
    usageLimit: await limitStatus(),
  });
}

export async function POST(request: Request): Promise<Response> {
  return handleReflect(request, () => new Anthropic());
}

export async function handleReflect(request: Request, makeClient: () => Anthropic): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return json({ error: "The server's API key is not set up yet." }, 500);
  }

  let body: { imageBase64?: unknown; mediaType?: unknown; recentAyahs?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const base64 = typeof body.imageBase64 === "string" ? body.imageBase64.replace(/^data:[^,]+,/, "") : "";
  const mediaType = typeof body.mediaType === "string" ? body.mediaType : "image/jpeg";
  if (!base64 || !MEDIA_TYPES.has(mediaType)) return json({ error: "Please send a photo." }, 400);
  if (base64.length > MAX_BASE64_LENGTH) return json({ error: "That photo is too large." }, 413);

  if (!apiKeyWellFormed()) {
    return json({ error: "The server's API key isn't working. Check it in Vercel." }, 500);
  }
  // Check before calling Claude, so a broken deployment never costs money.
  if (!quranTextLoaded()) return json({ error: "The server can't find its Quran text." }, 500);

  // Last check before Claude, so only photos that would cost money are counted.
  const over = await countPhoto(request);
  if (over === "person") {
    return json({ error: `You've reached today's limit of ${DAILY_LIMIT_PER_PERSON} photos. Please try again tomorrow.` }, 429);
  }
  if (over === "total") {
    return json({ error: "QuranLens has reached its limit for today. Please try again tomorrow." }, 429);
  }

  try {
    const result = await createReflection(
      makeClient(),
      { base64, mediaType: mediaType as ImageInput["mediaType"] },
      readRecentAyahs(body.recentAyahs),
    );
    return json(result);
  } catch (err) {
    if (err instanceof PhotoDeclinedError) {
      console.log(err.message);
      return json({ error: err.userMessage, declined: true }, err.status);
    }
    if (err instanceof ReflectError) {
      console.error(err.message);
      return json({ error: err.userMessage }, err.status);
    }
    if (err instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic authentication failed", err.message);
      return json({ error: "The server's API key isn't working. Check it in Vercel." }, 500);
    }
    if (err instanceof Anthropic.RateLimitError) {
      return json({ error: "Too many requests right now. Please wait a moment and try again." }, 429);
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Anthropic API error", err.status, err.message);
      return json({ error: "The AI service had a problem. Please try again." }, 502);
    }
    console.error(err);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
