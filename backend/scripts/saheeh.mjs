// The one place the app's English verse text comes from: the complete Saheeh International
// edition ("en.sahih") in the pinned @faha1999/al-quran-database package.
import { readFileSync } from "node:fs";

/** All 6,236 verses in order, exactly as published, closing punctuation included. */
export function saheehInternational() {
  const file = new URL("./data/ayah-editions/en.sahih.json", import.meta.resolve("@faha1999/al-quran-database"));
  const rows = JSON.parse(readFileSync(file, "utf8")).sort((a, b) => a.ayah_id - b.ayah_id);
  if (rows.length !== 6236 || rows.some((r, i) => r.ayah_id !== i + 1 || !r.data?.trim())) {
    throw new Error("The Saheeh International source is incomplete");
  }
  return rows.map((r) => r.data);
}

/** Letters and digits only, for comparing wording without punctuation. */
export const wording = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
