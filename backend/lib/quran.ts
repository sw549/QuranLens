import { readFileSync } from "node:fs";
import path from "node:path";

type Surah = {
  id: number;
  name: string;
  transliteration: string;
  translation: string;
  verses: [arabic: string, english: string][];
};

export type VersePassage = {
  reference: string; // e.g. "2:255" or "94:5-6"
  surahNumber: number;
  surahName: string; // Arabic name
  surahTransliteration: string;
  surahTranslation: string;
  ayahStart: number;
  ayahEnd: number;
  verses: { ayah: number; arabic: string; english: string }[];
};

let cache: Surah[] | null = null;

function load(): Surah[] {
  if (!cache) {
    // process.cwd() is the backend folder locally and on Vercel (data/** is bundled via vercel.json).
    const file = path.join(process.cwd(), "data", "quran.json");
    cache = JSON.parse(readFileSync(file, "utf8")) as Surah[];
  }
  return cache;
}

export const MAX_AYAHS_PER_PASSAGE = 5;

/** Returns the passage, or null if the reference does not exist in the Quran. */
export function lookupPassage(surahNumber: number, ayahStart: number, ayahEnd: number): VersePassage | null {
  if (!Number.isInteger(surahNumber) || !Number.isInteger(ayahStart) || !Number.isInteger(ayahEnd)) return null;
  const surah = load()[surahNumber - 1];
  if (!surah || surah.id !== surahNumber) return null;
  if (ayahStart < 1 || ayahEnd < ayahStart || ayahEnd > surah.verses.length) return null;
  if (ayahEnd - ayahStart + 1 > MAX_AYAHS_PER_PASSAGE) return null;

  const verses = [];
  for (let a = ayahStart; a <= ayahEnd; a++) {
    const [arabic, english] = surah.verses[a - 1];
    verses.push({ ayah: a, arabic, english });
  }
  return {
    reference: ayahStart === ayahEnd ? `${surahNumber}:${ayahStart}` : `${surahNumber}:${ayahStart}-${ayahEnd}`,
    surahNumber,
    surahName: surah.name,
    surahTransliteration: surah.transliteration,
    surahTranslation: surah.translation,
    ayahStart,
    ayahEnd,
    verses,
  };
}
