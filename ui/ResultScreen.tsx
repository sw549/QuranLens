import { useEffect, useRef, useState } from "react";
import { Image, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Passage, Reflection, Zikr } from "../types";
import { Button, RoundButton } from "./controls";
import { PolicyModal } from "./PolicyModal";
import { ResultLinks } from "./ResultLinks";
import { StarBand } from "./StarryGround";
import { COLORS, FONTS, type TextSize, textSizes } from "./theme";

const SIZE_KEY = "textSize";
/** Empty space under the last line, where the star pattern closes the page. */
const PAGE_END = 96;
/** The same side margin as the blue verse cards, so their edges line up. */
const PHOTO_MARGIN = 8;
/** The photo never gets shorter than this share of the screen, even if that pushes the verse down. */
const MIN_PHOTO_SHARE = 1 / 5;
const PASSAGE_PADDING = 16;
const VERSE_GAP = 10;
/** A little space between the first line of the verse and the buttons, so it never looks cut off. */
const BELOW_FIRST_LINE = 6;
const ARABIC_LINE = 1.95;

/** photoAspect is the photo's width divided by its height. */
type Props = { photoUri: string; photoAspect: number; data: Reflection; onNewPhoto: () => void; onStopSending: () => void };

export function ResultScreen({ photoUri, photoAspect, data, onNewPhoto, onStopSending }: Props) {
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const { sizes, sizeIndex, setSizeIndex } = useTextSize();
  const [sizing, setSizing] = useState(false);
  const [deeper, setDeeper] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const size = sizes[sizeIndex];
  const prose = [styles.prose, { fontSize: size.english, lineHeight: size.english * 1.45 }];
  // The server puts the one ayah that fits the photo best first.
  const [best, ...others] = data.passages;
  // The whole photo always shows, never cropped: as large as it can be while the first line of the verse
  // still shows without scrolling. The heights around it are measured, as they change with the words and text size.
  const [pageHeight, setPageHeight] = useState(0);
  const [sceneHeight, setSceneHeight] = useState(0);
  const [headHeight, setHeadHeight] = useState(0);
  // The text size buttons make the page shorter, so the photo shrinks to keep the verse in view. That only happens at
  // the top of the page: further down, it would move the words while they are being read.
  const atTop = useRef(true);
  const latestHeight = useRef(0);
  const fitPhoto = () => {
    if (atTop.current) setPageHeight(latestHeight.current);
  };
  const measured = pageHeight > 0 && sceneHeight > 0 && headHeight > 0;
  const verseStart = PASSAGE_PADDING + headHeight + VERSE_GAP + size.arabic * ARABIC_LINE * fontScale + BELOW_FIRST_LINE;
  const roomForPhoto = pageHeight - PHOTO_MARGIN - sceneHeight - verseStart;
  const photoHeight = Math.max(roomForPhoto, pageHeight * MIN_PHOTO_SHARE);
  const photoWidth = Math.min(width - 2 * PHOTO_MARGIN, photoHeight * photoAspect);

  return (
    <View style={styles.screen}>
      {/* Keeps the clock and battery readable however white the photo is. */}
      <View style={{ height: insets.top, backgroundColor: COLORS.lapis }} />
      <ScrollView
        style={{ opacity: measured ? 1 : 0 }}
        contentContainerStyle={styles.page}
        onLayout={(e) => {
          latestHeight.current = e.nativeEvent.layout.height;
          fitPhoto();
        }}
        scrollEventThrottle={16}
        onScroll={(e) => {
          atTop.current = e.nativeEvent.contentOffset.y <= 0;
          fitPhoto();
        }}
      >
        <Image source={{ uri: photoUri }} style={[styles.photo, { width: photoWidth, height: photoWidth / photoAspect }]} accessibilityLabel="Your photo" />
        <Text
          style={[styles.scene, { fontSize: size.english, lineHeight: size.english * 1.3 }]}
          onLayout={(e) => setSceneHeight(e.nativeEvent.layout.height)}
        >
          {data.scene}
        </Text>

        <PassageView passage={best} size={size} onHeadHeight={setHeadHeight} />
        <Text selectable style={[prose, styles.short]}>
          {data.shortReflection}
        </Text>
        <View style={styles.more}>
          <Button
            kind="outline"
            label={deeper ? "Show less" : "Read the deeper reflection"}
            icon={deeper ? "up" : "down"}
            onPress={() => setDeeper(!deeper)}
          />
        </View>

        {deeper && (
          <View>
            {others.map((p) => (
              <View key={p.reference}>
                <PassageView passage={p} size={size} />
                <Text selectable style={[prose, styles.connection]}>
                  {p.connection}
                </Text>
              </View>
            ))}
            <Text style={[styles.heading, { fontSize: size.english + 3, lineHeight: (size.english + 3) * 1.28 }]} accessibilityRole="header">
              Deeper reflection
            </Text>
            <Text selectable style={[prose, styles.long]}>
              {data.reflection}
            </Text>
            {data.zikr && <ZikrView zikr={data.zikr} size={size} />}
          </View>
        )}
        <Text style={styles.footnote}>
          The verses on blue are exact Quran text: Uthmani script with the Saheeh International translation.
          {deeper && data.zikr && " The zikr on gold is a known remembrance, not written by AI."} The words on white are
          written by AI. They are a reflection, not a religious ruling.
        </Text>
        <ResultLinks data={data} onPrivacy={() => setPrivacy(true)} />
        <PolicyModal visible={privacy} onClose={() => setPrivacy(false)} onStopSending={onStopSending} />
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
              disabled={sizeIndex === sizes.length - 1}
              onPress={() => setSizeIndex(sizeIndex + 1)}
            />
          </View>
        )}
        <View style={styles.barRow}>
          <RoundButton tone="paper" text="Aa" label="Text size" on={sizing} onPress={() => setSizing(!sizing)} />
          <Button grow kind="lapis" label="New photo" onPress={onNewPhoto} />
          <RoundButton
            tone="paper"
            icon="share"
            label="Share the verses and reflection"
            onPress={() => shareResult(data, deeper)}
          />
        </View>
      </View>
    </View>
  );
}

type PassageProps = { passage: Passage; size: TextSize; onHeadHeight?: (height: number) => void };

function PassageView({ passage: p, size, onHeadHeight }: PassageProps) {
  return (
    <View style={styles.passage}>
      <StarBand height={78} color="#fff" opacity={0.2} strongest="top" />
      <View style={styles.passageHead} onLayout={(e) => onHeadHeight?.(e.nativeEvent.layout.height)}>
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
          <Text selectable style={[styles.arabic, { fontSize: size.arabic, lineHeight: size.arabic * ARABIC_LINE }]}>
            {v.arabic} <Text style={styles.ayahMark}>{ayahMark(v.ayah)}</Text>
          </Text>
          <Text selectable style={[styles.english, { fontSize: size.english, lineHeight: size.english * 1.4 }]}>
            {p.verses.length > 1 && <Text style={styles.ayahNumber}>{v.ayah} </Text>}
            {v.english}
          </Text>
        </View>
      ))}
    </View>
  );
}

function ZikrView({ zikr, size }: { zikr: Zikr; size: TextSize }) {
  return (
    <View style={styles.zikr}>
      <Text style={styles.zikrLabel} accessibilityRole="header">
        A zikr to take with you
      </Text>
      <Text selectable style={[styles.zikrArabic, { fontSize: size.arabic + 4, lineHeight: (size.arabic + 4) * ARABIC_LINE }]}>
        {zikr.arabic}
      </Text>
      <Text selectable style={[styles.zikrEnglish, { fontSize: size.english, lineHeight: size.english * 1.4 }]}>
        {zikr.english}
      </Text>
      <Text style={styles.zikrSource}>{zikr.source}</Text>
    </View>
  );
}

/** The traditional end-of-ayah roundel. The font draws the digits inside it. */
function ayahMark(n: number) {
  return "\u06DD" + String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

const BY_AI = "(written by AI in the QuranLens app)";

/** Shares what is showing, in the same order. Every reflection is labelled, so nobody takes the AI's words for Quran text. */
function shareResult({ passages: [best, ...others], shortReflection, reflection, zikr }: Reflection, deeper: boolean) {
  const parts = [verseText(best), `Reflection ${BY_AI}\n\n${shortReflection}`];
  if (deeper) {
    for (const p of others) parts.push(verseText(p), `Reflection ${BY_AI}\n\n${p.connection}`);
    parts.push(`Deeper reflection ${BY_AI}\n\n${reflection}`);
    if (zikr) parts.push(`Zikr\n\n${zikr.arabic}\n\n${zikr.english}\n\n${zikr.source}`);
  }
  Share.share({ message: parts.join("\n\n\n") }).catch(() => {});
}

function verseText(p: Passage) {
  const arabic = p.verses.map((v) => v.arabic).join("\n");
  const english = p.verses.map((v) => v.english).join(" ");
  return `${arabic}\n\n${english}\n\nQuran ${p.reference} (${p.surahTransliteration}), Saheeh International`;
}

function useTextSize() {
  const [{ sizes, start }] = useState(textSizes);
  const [sizeIndex, setIndex] = useState(start);
  useEffect(() => {
    AsyncStorage.getItem(SIZE_KEY)
      .then((saved) => {
        const n = saved === null ? NaN : Number(saved);
        if (sizes[n]) setIndex(n);
      })
      .catch(() => {});
  }, []);
  const setSizeIndex = (n: number) => {
    setIndex(n);
    AsyncStorage.setItem(SIZE_KEY, String(n)).catch(() => {});
  };
  return { sizes, sizeIndex, setSizeIndex };
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  page: { paddingBottom: PAGE_END },
  photo: { alignSelf: "center", marginTop: PHOTO_MARGIN, borderRadius: 24 },
  scene: {
    fontFamily: FONTS.serifMedium,
    color: COLORS.ink,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 14,
  },
  passage: { overflow: "hidden", backgroundColor: COLORS.lapis, marginHorizontal: 8, borderRadius: 24, paddingHorizontal: 18, paddingVertical: PASSAGE_PADDING },
  passageHead: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  surah: { fontFamily: FONTS.sansBold, fontSize: 19, lineHeight: 25, color: COLORS.gold },
  surahMeaning: { fontFamily: FONTS.sans, fontSize: 16, lineHeight: 22, color: COLORS.onLapisSoft },
  surahArabic: { fontFamily: FONTS.arabic, fontSize: 26, lineHeight: 48, marginTop: -6, color: COLORS.gold },
  verse: { marginTop: VERSE_GAP },
  arabic: { fontFamily: FONTS.arabic, color: COLORS.onLapis, textAlign: "right", writingDirection: "rtl" },
  ayahMark: { color: COLORS.gold },
  english: { fontFamily: FONTS.serif, color: COLORS.onLapis, marginTop: 12 },
  ayahNumber: { fontFamily: FONTS.sansBold, color: COLORS.gold },
  prose: { fontFamily: FONTS.serif, color: COLORS.ink, paddingHorizontal: 22 },
  short: { paddingTop: 14 },
  long: { paddingBottom: 26 },
  connection: { paddingTop: 14, paddingBottom: 26 },
  more: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 26 },
  heading: { fontFamily: FONTS.serifMedium, color: COLORS.ink, paddingHorizontal: 22, marginBottom: 10 },
  zikr: { backgroundColor: COLORS.goldPale, borderWidth: 1.5, borderColor: COLORS.gold, borderRadius: 24, marginHorizontal: 8, marginBottom: 26, paddingHorizontal: 18, paddingVertical: 16 },
  zikrLabel: { fontFamily: FONTS.sansBold, fontSize: 18, lineHeight: 24, color: COLORS.lapis, textAlign: "center" },
  zikrArabic: { fontFamily: FONTS.arabic, color: COLORS.lapis, textAlign: "center", writingDirection: "rtl" },
  zikrEnglish: { fontFamily: FONTS.serif, color: COLORS.ink, textAlign: "center", marginTop: 4 },
  zikrSource: { fontFamily: FONTS.sans, fontSize: 15, lineHeight: 21, color: COLORS.inkSoft, textAlign: "center", marginTop: 8 },
  footnote: { fontFamily: FONTS.sans, fontSize: 15, lineHeight: 21, color: COLORS.inkSoft, paddingHorizontal: 22 },
  bar: { backgroundColor: COLORS.paper, borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 12, paddingHorizontal: 16 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  sizer: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12 },
  sizerLabel: { flex: 1, fontFamily: FONTS.sansBold, fontSize: 18, color: COLORS.ink },
});
