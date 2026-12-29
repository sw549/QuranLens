// Rebuilds data/quran.json. Sources (see data/SOURCES.md):
//   - Arabic and surah names: "quran-json" (Uthmani text from quranenc.com)
//   - English: Saheeh International only, from scripts/saheeh.mjs
// quran-json has its own Saheeh International copy, but it is missing the closing
// punctuation, so it is used only to double-check the wording of every verse.
// The app never lets the AI write verse text. It only looks verses up here.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { saheehInternational, wording } from "./saheeh.mjs";

const require = createRequire(import.meta.url);
const src = JSON.parse(readFileSync(require.resolve("quran-json/dist/quran_en.json"), "utf8"));

const english = saheehInternational();
let next = 0;

const out = src.map((s) => ({
  id: s.id,
  name: s.name,
  transliteration: s.transliteration,
  translation: s.translation,
  verses: s.verses.map((v) => {
    const text = english[next++];
    if (wording(text) !== wording(v.translation)) throw new Error(`The two sources disagree at ${s.id}:${v.id}`);
    return [v.text, text];
  }),
}));

const total = out.reduce((n, s) => n + s.verses.length, 0);
if (out.length !== 114 || total !== 6236) throw new Error(`Unexpected counts: ${out.length} surahs, ${total} verses`);

const json = JSON.stringify(out);
writeFileSync(new URL("../data/quran.json", import.meta.url), json);
console.log(`Wrote data/quran.json: 114 surahs, ${total} verses, sha256 ${createHash("sha256").update(json).digest("hex")}`);
