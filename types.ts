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

/** A short remembrance. Only the sentence leading into it is written by the AI; the rest comes from the server's fixed list. */
export type Zikr = { leadIn: string; arabic: string; english: string; source: string };

export type Reflection = {
  scene: string;
  /** About the first passage only. */
  shortReflection: string;
  reflection: string;
  /** First the one ayah that fits the photo best, then any for the deeper reflection. */
  passages: Passage[];
  /** Ends the deeper reflection. Missing when none fits. */
  zikr?: Zikr;
};

export type ReportReason = "offensive" | "wrong_verse" | "other";
