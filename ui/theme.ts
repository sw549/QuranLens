import { Dimensions, Platform, StyleSheet } from "react-native";

// Colours come from illuminated Quran manuscripts: lapis pages, gold leaf, small vermilion touches.
// Quran text always sits on lapis. Anything written by the AI sits on white paper. The zikr, which is neither, sits on pale gold.
export const COLORS = {
  lapis: "#14286B",
  lapisDeep: "#0E1C4F",
  lapisLight: "#3352B5",
  gold: "#F0BE4B",
  goldPale: "#FDF5DF",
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

/**
 * True on Android tablets. Unfolded phones are nearly square, so they count as phones. iPads run the iPhone version.
 * The screen is measured, not the window, so the system bars don't change the answer.
 */
function isTablet() {
  const { width, height } = Dimensions.get("screen");
  const short = Math.min(width, height);
  return Platform.OS === "android" && short >= 600 && Math.max(width, height) / short >= 1.3;
}

/** Reading sizes the person can step through on the results screen. All the English (photo description, translation and reflections) shares one size. */
const PHONE_SIZES = [
  { arabic: 26, english: 18 },
  { arabic: 30, english: 20 },
  { arabic: 32, english: 22 },
  { arabic: 40, english: 24 },
  { arabic: 46, english: 27 },
];
/** Tablets have two more, added at the end so that a size someone already chose stays the same. */
const TABLET_SIZES = [...PHONE_SIZES, { arabic: 52, english: 30 }, { arabic: 58, english: 34 }];

/** Read when a page opens, because unfolding a phone changes the screen. */
export function textSizes() {
  return isTablet() ? { sizes: TABLET_SIZES, start: 5 } : { sizes: PHONE_SIZES, start: 2 };
}
export type TextSize = (typeof PHONE_SIZES)[number];

export const shared = StyleSheet.create({
  lapisScreen: { flex: 1, backgroundColor: COLORS.lapis },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  title: { fontFamily: FONTS.serifMedium, fontSize: 30, lineHeight: 36, color: COLORS.onLapis, textAlign: "center" },
  body: { fontFamily: FONTS.sans, fontSize: 18, lineHeight: 26, color: COLORS.onLapisSoft, textAlign: "center", marginTop: 10 },
});
