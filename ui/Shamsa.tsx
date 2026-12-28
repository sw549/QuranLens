import { useEffect, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { COLORS } from "./theme";

// A shamsa ("little sun") is the round medallion that opens many illuminated Qurans.
// Here it doubles as the app's lens: the camera button, the frame around the photo, and the icon.

const PETALS = 16;
const STEP = (Math.PI * 2) / PETALS;
/** Share of the medallion's width that the round opening takes up. */
const OPENING = 0.6;

const at = (r: number, a: number) => `${(100 + r * Math.sin(a)).toFixed(2)} ${(100 - r * Math.cos(a)).toFixed(2)}`;

function petals(inner: number, outer: number, halfWidth: number, offset: number) {
  let d = "";
  for (let i = 0; i < PETALS; i++) {
    const a = i * STEP + offset;
    const shoulder = inner + (outer - inner) * 0.55;
    d += `M${at(inner, a - halfWidth)}Q${at(shoulder, a - halfWidth * 1.15)} ${at(outer, a)}`;
    d += `Q${at(shoulder, a + halfWidth * 1.15)} ${at(inner, a + halfWidth)}Z`;
  }
  return d;
}

const BACK = petals(66, 98, STEP * 0.5, STEP / 2);
const FRONT = petals(66, 92, STEP * 0.46, 0);
const HEART = petals(69, 83, STEP * 0.24, 0);
const DOTS = Array.from({ length: PETALS }, (_, i) => i * STEP + STEP / 2);

type Props = { size: number; spinning?: boolean; children?: ReactNode };

export function Shamsa({ size, spinning = false, children }: Props) {
  const turn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!spinning) return;
    let loop: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      loop = Animated.loop(
        Animated.timing(turn, { toValue: 1, duration: 24_000, easing: Easing.linear, useNativeDriver: true })
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [spinning, turn]);

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const opening = size * OPENING;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Path d={BACK} fill={COLORS.lapisLight} />
          <Path d={FRONT} fill={COLORS.gold} />
          <Path d={HEART} fill={COLORS.lapis} />
          {DOTS.map((a) => (
            <Circle
              key={a}
              cx={100 + 86 * Math.sin(a)}
              cy={100 - 86 * Math.cos(a)}
              r={2.4}
              fill={COLORS.vermilion}
            />
          ))}
          <Circle cx={100} cy={100} r={67} fill={COLORS.gold} />
          <Circle cx={100} cy={100} r={63.5} fill={COLORS.lapisDeep} />
        </Svg>
      </Animated.View>
      <View
        style={{
          width: opening,
          height: opening,
          borderRadius: opening / 2,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {children}
      </View>
    </View>
  );
}

/** An open book that fills the medallion's opening. (A round blue lens here reads as an evil-eye charm.) */
export function Book() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={50} fill={COLORS.lapisDeep} />
      <Path d="M50 74C41 67 29 65 16 67V71C29 69 41 71 50 78C59 71 71 69 84 71V67C71 65 59 67 50 74Z" fill={COLORS.gold} />
      <Path d="M48.5 36C40 29 28 27 16 29V63C28 61 40 63 48.5 70Z" fill={COLORS.paper} />
      <Path d="M51.5 36C60 29 72 27 84 29V63C72 61 60 63 51.5 70Z" fill={COLORS.paper} />
    </Svg>
  );
}
