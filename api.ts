import { API_URL, REPORT_URL } from "./config";
import type { Reflection, ReportReason } from "./types";

/** The server judged the photo unsuitable, so trying the same one again won't help. */
export class PhotoDeclinedError extends Error {}

export async function requestReflection(imageBase64: string, recentAyahs: string[], signal?: AbortSignal): Promise<Reflection> {
  if (API_URL.includes("YOUR-VERCEL-PROJECT")) {
    throw new Error("The app isn't connected to its server yet. Add the server address in config.ts.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  const onCancel = () => controller.abort();
  signal?.addEventListener("abort", onCancel);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64, mediaType: "image/jpeg", recentAyahs }),
      signal: controller.signal,
    });
    const body = await res.json().catch(() => null);
    if (body?.declined) throw new PhotoDeclinedError(body.error);
    if (!res.ok) throw new Error(body?.error ?? `The server replied with an error (${res.status}).`);
    return body as Reflection;
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") throw new Error("That took too long. Please try again.");
    if (e instanceof TypeError) throw new Error("Couldn't reach the server. Check your internet connection.");
    throw e;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onCancel);
  }
}

/** Tells us about a bad result. Sends the words and verse references, never the photo. */
export async function sendReport(reason: ReportReason, data: Reflection): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(REPORT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reason,
        references: data.passages.map((p) => p.reference),
        text: [
          data.scene,
          data.shortReflection,
          ...data.passages.map((p) => p.connection),
          data.reflection,
          ...(data.zikr ? [data.zikr.leadIn, data.zikr.english] : []),
        ].join("\n\n"),
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Report refused (${res.status}).`);
  } finally {
    clearTimeout(timer);
  }
}
