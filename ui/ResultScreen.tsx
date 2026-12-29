import { useEffect, useState } from "react";
import { Image, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Passage, Reflection } from "../types";
import { Button, RoundButton } from "./controls";
import { StarBand } from "./StarryGround";
import { COLORS, DEFAULT_TEXT_SIZE, FONTS, TEXT_SIZES } from "./theme";

const SIZE_KEY = "textSize";
/** Empty space under the last line, where the star pattern closes the page. */
const PAGE_END = 96;

type Props = { photoUri: string; data: Reflection; onNewPhoto: () => void };

export function ResultScreen({ photoUri, data, onNewPhoto }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [sizeIndex, setSizeIndex] = useTextSize();
  const [sizing, setSizing] = useState(false);
  const size = TEXT_SIZES[sizeIndex];
  const photoHeight = Math.round(height * 0.4);

  return (
    <View style={styles.screen}>
      {/* Keeps the clock and battery readable however white the photo is. */}
      <View style={{ height: insets.top, backgroundColor: COLORS.lapis }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Image source={{ uri: photoUri }} style={{ width: "100%", height: photoHeight }} accessibilityLabel="Your photo" />
        <View>
          <StarBand height={96} color={COLORS.lapis} opacity={0.16} strongest="top" />
          <Text style={styles.scene}>{data.scene}</Text>
        </View>

        {data.passages.map((p) => (
          <PassageView key={p.reference} passage={p} size={size} />
        ))}

        <View style={styles.reflection}>
          <Text style={styles.heading} accessibilityRole="header">
            Reflection
          </Text>
          <Text selectable style={[styles.prose, { fontSize: size.english, lineHeight: size.english * 1.55 }]}>
            {data.reflection}
          </Text>
          <Text style={styles.footnote}>
            The verses on blue are exact Quran text: Uthmani script with the Saheeh International translation. The words
            on white are written by AI. They are a reflection, not a religious ruling.
          </Text>
        </View>
        <StarBand height={PAGE_END} color={COLORS.lapis} opacity={0.2} strongest="bottom" />
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {sizing && (
          <View style={styles.sizer}>
            <Text style={styles.sizerLabel}>Text size</Text>
            <RoundButton
              tone="paper"
              text="A−"
              label="Smaller text"
              disabled={sizeIndex === 0}
              onPress={() => setSizeIndex(sizeIndex - 1)}
            />
            <RoundButton
              tone="paper"
              text="A+"
              label="Larger text"
              disabled={sizeIndex === TEXT_SIZES.length - 1}
              onPress={() => setSizeIndex(sizeIndex + 1)}
            />
          </View>
        )}
        <View style={styles.barRow}>
          <RoundButton tone="paper" text="Aa" label="Text size" on={sizing} onPress={() => setSizing(!sizing)} />
          <Button grow kind="lapis" label="New photo" onPress={onNewPhoto} />
          <RoundButton tone="paper" icon="share" label="Share the verses" onPress={() => shareVerses(data.passages)} />
        </View>
      </View>
    </View>
  );
}

function PassageView({ passage: p, size }: { passage: Passage; size: (typeof TEXT_SIZES)[number] }) {
  return (
    <View>
      <View style={styles.passage}>
        <StarBand height={78} color="#fff" opacity={0.2} strongest="top" />
        <View style={styles.passageHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.surah} accessibilityRole="header">
              {p.surahTransliteration} {p.reference}
            </Text>
            <Text style={styles.surahMeaning}>{p.surahTranslation}</Text>
          </View>
          <Text style={styles.surahArabic}>{p.surahName}</Text>
        </View>
        {p.verses.map((v) => (
          <View key={v.ayah} style={styles.verse}>
            <Text selectable style={[styles.arabic, { fontSize: size.arabic, lineHeight: size.arabic * 2.05 }]}>
              {v.arabic} <Text style={styles.ayahMark}>{ayahMark(v.ayah)}</Text>
            </Text>
            <Text selectable style={[styles.english, { fontSize: size.english, lineHeight: size.english * 1.45 }]}>
              {p.verses.length > 1 && <Text style={styles.ayahNumber}>{v.ayah} </Text>}
              {v.english}
            </Text>
          </View>
        ))}
      </View>
      <Text style={[styles.connection, { fontSize: size.english, lineHeight: size.english * 1.45 }]}>{p.connection}</Text>
    </View>
  );
}

/** The traditional end-of-ayah roundel. The font draws the digits inside it. */
function ayahMark(n: number) {
  return "\u06DD" + String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

/** Shares only the verified verses, never the AI's words. */
function shareVerses(passages: Passage[]) {
  const message = passages
    .map((p) => {
      const arabic = p.verses.map((v) => v.arabic).join("\n");
      const english = p.verses.map((v) => v.english).join(" ");
      return `${arabic}\n\n${english}\n\nQuran ${p.reference} (${p.surahTransliteration}), Saheeh International`;
    })
    .join("\n\n\n");
  Share.share({ message }).catch(() => {});
}

function useTextSize() {
  const [index, setIndex] = useState(DEFAULT_TEXT_SIZE);
  useEffect(() => {
    AsyncStorage.getItem(SIZE_KEY)
      .then((saved) => {
        const n = saved === null ? NaN : Number(saved);
        if (TEXT_SIZES[n]) setIndex(n);
      })
      .catch(() => {});
  }, []);
  const save = (n: number) => {
    setIndex(n);
    AsyncStorage.setItem(SIZE_KEY, String(n)).catch(() => {});
  };
  return [index, save] as const;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  page: { paddingBottom: PAGE_END },
  scene: {
    fontFamily: FONTS.serifMedium,
    fontSize: 25,
    lineHeight: 32,
    color: COLORS.ink,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 22,
  },
  passage: { overflow: "hidden", backgroundColor: COLORS.lapis, marginHorizontal: 8, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 20 },
  passageHead: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  surah: { fontFamily: FONTS.sansBold, fontSize: 19, lineHeight: 25, color: COLORS.gold },
  surahMeaning: { fontFamily: FONTS.sans, fontSize: 16, lineHeight: 22, color: COLORS.onLapisSoft },
  surahArabic: { fontFamily: FONTS.arabic, fontSize: 26, lineHeight: 48, marginTop: -6, color: COLORS.gold },
  verse: { marginTop: 18 },
  arabic: { fontFamily: FONTS.arabic, color: COLORS.onLapis, textAlign: "right", writingDirection: "rtl" },
  ayahMark: { color: COLORS.gold },
  english: { fontFamily: FONTS.serif, color: COLORS.onLapis, marginTop: 18 },
  ayahNumber: { fontFamily: FONTS.sansBold, color: COLORS.gold },
  connection: { fontFamily: FONTS.serif, color: COLORS.ink, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 28 },
  reflection: { marginHorizontal: 22, paddingTop: 24, borderTopWidth: 1, borderTopColor: COLORS.line },
  heading: { fontFamily: FONTS.serifMedium, fontSize: 25, lineHeight: 32, color: COLORS.ink, marginBottom: 8 },
  prose: { fontFamily: FONTS.serif, color: COLORS.ink },
  footnote: { fontFamily: FONTS.sans, fontSize: 15, lineHeight: 21, color: COLORS.inkSoft, marginTop: 24 },
  bar: { backgroundColor: COLORS.paper, borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 12, paddingHorizontal: 16 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  sizer: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12 },
  sizerLabel: { flex: 1, fontFamily: FONTS.sansBold, fontSize: 18, color: COLORS.ink },
});
