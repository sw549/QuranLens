import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { COLORS, FONTS } from "./theme";

const ICONS = {
  gallery: "M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.2v.1",
  light: "M13 3 6 13.5h5L10 21l8-11h-5.5z",
  share: "M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8",
  down: "M6 9.5l6 6 6-6",
  up: "M6 14.5l6-6 6 6",
  flag: "M6 21V4M6 4.5h12l-2.5 4 2.5 4H6",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  close: "M6 6l12 12M18 6 6 18",
};

export function Icon({ name, color, size = 26 }: { name: keyof typeof ICONS; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

type ButtonProps = { label: string; onPress: () => void; kind?: "gold" | "lapis" | "quiet" | "outline"; grow?: boolean; icon?: keyof typeof ICONS };

export function Button({ label, onPress, kind = "gold", grow, icon }: ButtonProps) {
  const color = kind === "gold" ? COLORS.lapisDeep : kind === "outline" ? COLORS.lapis : COLORS.onLapis;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[kind], grow && { flex: 1 }, pressed && styles.pressed]}
    >
      <Text
        maxFontSizeMultiplier={1.4}
        style={[styles.label, { color }]}
      >
        {label}
      </Text>
      {icon && <Icon name={icon} color={color} size={22} />}
    </Pressable>
  );
}

type RoundProps = {
  label: string;
  onPress: () => void;
  icon?: keyof typeof ICONS;
  text?: string;
  on?: boolean;
  tone?: "lapis" | "paper";
  disabled?: boolean;
};

/** A 52pt round button holding an icon or a couple of letters. */
export function RoundButton({ label, onPress, icon, text, on, tone = "lapis", disabled }: RoundProps) {
  const paper = tone === "paper";
  const color = on ? COLORS.lapisDeep : paper ? COLORS.lapis : COLORS.onLapis;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!on, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: on ? COLORS.gold : paper ? "#E9EDF9" : COLORS.lapisLight },
        (pressed || disabled) && styles.pressed,
      ]}
    >
      {icon ? (
        <Icon name={icon} color={color} />
      ) : (
        <Text allowFontScaling={false} style={[styles.roundText, { color }]}>
          {text}
        </Text>
      )}
    </Pressable>
  );
}

export function Spacer({ h }: { h: number }) {
  return <View style={{ height: h }} />;
}

const styles = StyleSheet.create({
  button: { flexDirection: "row", gap: 8, minHeight: 54, paddingHorizontal: 30, borderRadius: 27, alignItems: "center", justifyContent: "center" },
  gold: { backgroundColor: COLORS.gold },
  lapis: { backgroundColor: COLORS.lapis },
  outline: { borderWidth: 2, borderColor: COLORS.lapis },
  quiet: { backgroundColor: "transparent" },
  pressed: { opacity: 0.6 },
  label: { flexShrink: 1, textAlign: "center", fontFamily: FONTS.sansBold, fontSize: 19 },
  round: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  roundText: { fontFamily: FONTS.sansBold, fontSize: 21 },
});
