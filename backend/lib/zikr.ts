export type Zikr = { arabic: string; english: string; /** A Quran reference such as "27:93", or the hadith. */ source: string };

/**
 * The only zikr the app can show, all approved by the app's owner. The model picks a key and never writes the words.
 * Those from the Quran are exact parts of an ayah in quran.json, in the Saheeh International translation (a test checks this).
 * Saheeh International doesn't translate hadith, so the other three carry their usual meaning and name the hadith.
 */
export const ZIKR = {
  alhamdulillah: {
    arabic: "ٱلۡحَمۡدُ لِلَّهِ",
    english: "[All] praise is [due] to Allah",
    source: "27:93",
    fits: "gratitude, such as food, water, family or a home",
  },
  subhanallah: {
    arabic: "سُبۡحَٰنَ ٱللَّهِ",
    english: "Exalted is Allah",
    source: "59:23",
    fits: "wonder at something finely made, such as a flower or a bee",
  },
  la_ilaha_illallah: {
    arabic: "لَآ إِلَٰهَ إِلَّا ٱللَّهُ",
    english: "There is no deity except Allah",
    source: "47:19",
    fits: "stillness, and reflections on Allah being One",
  },
  ma_sha_allah: {
    arabic: "مَا شَآءَ ٱللَّهُ لَا قُوَّةَ إِلَّا بِٱللَّهِ",
    english: "What Allah willed [has occurred]; there is no power except in Allah",
    source: "18:39",
    fits: "a blessing someone has or made, such as a garden, a harvest or good work",
  },
  hasbunallah: {
    arabic: "حَسۡبُنَا ٱللَّهُ وَنِعۡمَ ٱلۡوَكِيلُ",
    english: "Sufficient for us is Allah, and [He is] the best Disposer of affairs",
    source: "3:173",
    fits: "worry, fear or waiting",
  },
  inna_lillah: {
    arabic: "إِنَّا لِلَّهِ وَإِنَّآ إِلَيۡهِ رَٰجِعُونَ",
    english: "Indeed we belong to Allah, and indeed to Him we will return",
    source: "2:156",
    fits: "a clear loss only, such as a grave. Never for someone who is ill",
  },
  allahu_akbar: {
    arabic: "اللَّهُ أَكْبَرُ",
    english: "Allah is the Greatest",
    source: "Sahih Muslim 2137",
    fits: "something vast, such as mountains, the sky or the sea",
  },
  astaghfirullah: {
    arabic: "أَسْتَغْفِرُ اللَّهَ",
    english: "I seek forgiveness of Allah",
    source: "Sahih Muslim 591",
    fits: "turning back to Allah, or time passing",
  },
  la_hawla: {
    arabic: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    english: "There is no might and no power except with Allah",
    source: "Sahih al-Bukhari 6384",
    fits: "tiredness, illness, weakness or hard work",
  },
} as const satisfies Record<string, Zikr & { fits: string }>;

export type ZikrKey = keyof typeof ZIKR;
export const ZIKR_KEYS = Object.keys(ZIKR) as ZikrKey[];

/** Returns the fixed words, or null if the key isn't on the list. */
export function lookupZikr(key: unknown): Zikr | null {
  if (typeof key !== "string" || !Object.hasOwn(ZIKR, key)) return null;
  const { arabic, english, source } = ZIKR[key as ZikrKey];
  return { arabic, english, source };
}
