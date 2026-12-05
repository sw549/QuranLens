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
  reflection: string;
  passages: Passage[];
};
