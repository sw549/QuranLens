export type Passage = {
  reference: string;
  surahNumber: number;
  surahName: string;
  surahTransliteration: string;
  surahTranslation: string;
  ayahStart: number;
  ayahEnd: number;
  connection: string;
  verses: { ayah: number; arabic: string; english: string }[];
};

export type Reflection = {
  scene: string;
  /** About the first passage only. */
  shortReflection: string;
  reflection: string;
  /** First the one ayah that fits the photo best, then any for the deeper reflection. */
  passages: Passage[];
};

export type ReportReason = "offensive" | "wrong_verse" | "other";
