// The one place the app's English verse text comes from: Saheeh International, version 1.1.2,
// saved as downloaded from quranenc.com in scripts/sources/saheeh-international.json.
import { readFileSync } from "node:fs";

/** All 6,236 verses by reference ("2:255"), exactly as published, minus the footnote numbers like "[12]". */
export function saheehInternational() {
  const file = new URL("./sources/saheeh-international.json", import.meta.url);
  const verses = Object.entries(JSON.parse(readFileSync(file, "utf8")).verses);
  if (verses.length !== 6236 || verses.some(([, text]) => !text.trim())) {
    throw new Error("The Saheeh International source is incomplete");
  }
  return new Map(verses.map(([ref, text]) => [ref, text.replace(/\[\d+\]/g, "").trim()]));
}
