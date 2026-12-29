import { readFileSync } from "node:fs";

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
    // Resolve from this file, not process.cwd(): on Vercel the working directory is the
    // repo root, while data/** is bundled under backend/ (see vercel.json).
    const file = new URL("../data/quran.json", import.meta.url);
    cache = JSON.parse(readFileSync(file, "utf8")) as Surah[];
  }
  return cache;
}

/** The most ayahs one photo can bring up, counted across all its passages. */
export const MAX_AYAHS = 3;

/** Loads the verse text, and throws if it is missing from the deployment. */
export function assertQuranLoaded(): void {
  if (load().length !== 114) throw new Error("quran.json is incomplete");
}

/** Returns the passage, or null if the reference does not exist in the Quran. */
export function lookupPassage(surahNumber: number, ayahStart: number, ayahEnd: number): VersePassage | null {
  if (!Number.isInteger(surahNumber) || !Number.isInteger(ayahStart) || !Number.isInteger(ayahEnd)) return null;
  const surah = load()[surahNumber - 1];
  if (!surah || surah.id !== surahNumber) return null;
  if (ayahStart < 1 || ayahEnd < ayahStart || ayahEnd > surah.verses.length) return null;
  if (ayahEnd - ayahStart + 1 > MAX_AYAHS) return null;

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
