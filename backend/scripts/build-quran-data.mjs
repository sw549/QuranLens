// Rebuilds data/quran.json from the "quran-json" package (v3.1.2).
// Sources (see README in that package):
//   - Arabic: Uthmani text from The Noble Qur'an Encyclopedia (quranenc.com)
//   - English: Saheeh International, via tanzil.net
// The app never lets the AI write verse text. It only looks verses up here.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const require = createRequire(import.meta.url);
const src = JSON.parse(readFileSync(require.resolve("quran-json/dist/quran_en.json"), "utf8"));

const out = src.map((s) => ({
  id: s.id,
  name: s.name,
  transliteration: s.transliteration,
  translation: s.translation,
  verses: s.verses.map((v) => [v.text, v.translation]),
}));

const total = out.reduce((n, s) => n + s.verses.length, 0);
if (out.length !== 114 || total !== 6236) throw new Error(`Unexpected counts: ${out.length} surahs, ${total} verses`);

const json = JSON.stringify(out);
writeFileSync(new URL("../data/quran.json", import.meta.url), json);
console.log(`Wrote data/quran.json: 114 surahs, ${total} verses, sha256 ${createHash("sha256").update(json).digest("hex")}`);
