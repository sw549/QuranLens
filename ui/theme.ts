import { StyleSheet } from "react-native";

// Colours come from illuminated Quran manuscripts: lapis pages, gold leaf, small vermilion touches.
// Quran text always sits on lapis. Anything written by the AI sits on white paper.
export const COLORS = {
  lapis: "#14286B",
  lapisDeep: "#0E1C4F",
  lapisLight: "#3352B5",
  gold: "#F0BE4B",
  vermilion: "#E0533A",
  paper: "#FFFFFF",
  ink: "#121A38",
  inkSoft: "#4B5475",
  onLapis: "#FFFFFF",
  onLapisSoft: "#C6D1F5",
  line: "#DCE1F0",
};

export const FONTS = {
  arabic: "ScheherazadeNew_500Medium",
  serif: "Alegreya_400Regular",
  serifMedium: "Alegreya_500Medium",
  sans: "AlegreyaSans_500Medium",
  sansBold: "AlegreyaSans_700Bold",
};

/** Reading sizes the person can step through on the results screen. All the English (photo description, translation and reflections) shares one size. */
export const TEXT_SIZES = [
  { arabic: 26, english: 18 },
  { arabic: 30, english: 20 },
  { arabic: 32, english: 22 },
  { arabic: 40, english: 24 },
  { arabic: 46, english: 27 },
];
export const DEFAULT_TEXT_SIZE = 2;

export const shared = StyleSheet.create({
  lapisScreen: { flex: 1, backgroundColor: COLORS.lapis },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  title: { fontFamily: FONTS.serifMedium, fontSize: 30, lineHeight: 36, color: COLORS.onLapis, textAlign: "center" },
  body: { fontFamily: FONTS.sans, fontSize: 18, lineHeight: 26, color: COLORS.onLapisSoft, textAlign: "center", marginTop: 10 },
});
