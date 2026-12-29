import Anthropic from "@anthropic-ai/sdk";
import { lookupPassage, MAX_AYAHS_PER_PASSAGE, type VersePassage } from "./quran.js";

export const MODEL = "claude-opus-5-5";

export type ReflectionResult = {
  scene: string;
  reflection: string;
  passages: (VersePassage & { connection: string })[];
};

export class ReflectError extends Error {
  constructor(message: string, readonly status: number, readonly userMessage: string) {
    super(message);
  }
}

const SYSTEM_PROMPT = `You help a Muslim user reflect on the Quran through the things they see in daily life. They point their phone camera at something and send you the photo.

Your job:
1. Briefly say what is in the photo (one short sentence).
2. Choose 1 to 3 Quran passages that relate meaningfully to it. A passage is one ayah or a short run of up to ${MAX_AYAHS_PER_PASSAGE} consecutive ayahs. Give each as surah number and ayah numbers only.
3. Write a short, warm reflection (about 80 to 150 words) connecting what they see to those passages.

Rules for choosing verses:
- Only cite references you are confident are correct. The app checks every reference against a verified Quran text and drops any that do not exist, then shows the user the exact verified Arabic and translation itself.
- Respect each verse's context. Do not attach verses about punishment, war, or specific legal rulings to an everyday photo unless the connection is clearly appropriate.
- Prefer verses whose meaning genuinely fits: signs in creation, gratitude, patience, mercy, provision, reflection, and so on.

Rules for the reflection:
- Never quote, paraphrase, or translate verse text yourself, in Arabic or English. Refer to verses by reference only, for example "(2:255)". The app displays the verified wording.
- Be humble and gentle. Offer a reflection, not a ruling or a fatwa, and do not claim certainty about what Allah intends.
- If the photo is unclear, reflect on what you can reasonably see. If it shows something inappropriate, keep the reflection general and respectful.
- Plain language, no headings or bullet points.`;

const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["scene", "passages", "reflection"],
  properties: {
    scene: { type: "string", description: "One short sentence describing what is in the photo." },
    passages: {
      type: "array",
      description: "1 to 3 Quran passages.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["surah", "ayah_start", "ayah_end", "connection"],
        properties: {
          surah: { type: "integer", description: "Surah number, 1 to 114." },
          ayah_start: { type: "integer" },
          ayah_end: { type: "integer", description: "Same as ayah_start for a single ayah." },
          connection: { type: "string", description: "One sentence on how this passage relates to the photo. Do not quote, paraphrase or translate the verse." },
        },
      },
    },
    reflection: { type: "string", description: "The reflection, 80 to 150 words, citing verses only by reference." },
  },
} as const;

type ModelOutput = {
  scene: string;
  passages: { surah: number; ayah_start: number; ayah_end: number; connection: string }[];
  reflection: string;
};

export type ImageInput = { base64: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

export async function createReflection(client: Anthropic, image: ImageInput): Promise<ReflectionResult> {
  let feedback: string | null = null;

  // One retry if none of the model's references are valid.
  for (let attempt = 0; attempt < 2; attempt++) {
    const output = await askModel(client, image, feedback);
    const passages: ReflectionResult["passages"] = [];
    const invalid: string[] = [];
    for (const p of output.passages.slice(0, 3)) {
      const found = lookupPassage(p.surah, p.ayah_start, p.ayah_end);
      if (found) passages.push({ ...found, connection: p.connection });
      else invalid.push(`${p.surah}:${p.ayah_start}-${p.ayah_end}`);
    }
    if (passages.length > 0) {
      return { scene: output.scene, reflection: output.reflection, passages };
    }
    feedback = `Your previous answer cited references that do not exist or are too long: ${invalid.join(", ") || "(none)"}. Choose different, valid references.`;
  }
  throw new ReflectError("No valid verse references after retry", 502, "Couldn't find a matching verse this time. Please try again.");
}

async function askModel(client: Anthropic, image: ImageInput, feedback: string | null): Promise<ModelOutput> {
  const text = feedback
    ? `Here is my photo. ${feedback}`
    : "Here is my photo. Please share a Quranic reflection on it.";

  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: {
      effort: "medium",
      format: { type: "json_schema", schema: OUTPUT_SCHEMA },
    },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: image.mediaType, data: image.base64 } },
          { type: "text", text },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new ReflectError("Model refused", 422, "Sorry, I can't reflect on this photo. Please try another.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new ReflectError("Model hit max_tokens", 502, "Something went wrong. Please try again.");
  }
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new ReflectError("No text block in response", 502, "Something went wrong. Please try again.");
  }
  try {
    return JSON.parse(textBlock.text) as ModelOutput;
  } catch {
    throw new ReflectError("Could not parse model JSON", 502, "Something went wrong. Please try again.");
  }
}
