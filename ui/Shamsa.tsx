import { useEffect, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { COLORS } from "./theme";

// A shamsa ("little sun") is the round medallion that opens many illuminated Qurans.
// Here it doubles as the app's lens: the camera button, the frame around the photo, and the icon.

const PETALS = 16;
const STEP = (Math.PI * 2) / PETALS;
/** Half a petal's width. It follows the number of petals, so they always just meet. */
const WIDTH = 178 / PETALS;
/** Share of the medallion's width that the round opening takes up. */
const OPENING = 0.6;

/** A point in the 200x200 drawing: `out` from the centre along direction `a`, then `side` across it. */
const at = (a: number, out: number, side: number) =>
  `${(100 + out * Math.sin(a) + side * Math.cos(a)).toFixed(2)} ${(100 - out * Math.cos(a) + side * Math.sin(a)).toFixed(2)}`;

const ring = (count: number, offset: number, draw: (a: number) => string) =>
  Array.from({ length: count }, (_, i) => draw((i * Math.PI * 2) / count + offset)).join("");

/** A petal with full shoulders that narrow to a fine point, like the arches in manuscript borders. */
const petal = (inner: number, outer: number, half: number) => (a: number) => {
  const h = outer - inner;
  const side = (s: number) => [
    `${at(a, inner + h * 0.3, s * half * 1.12)} ${at(a, inner + h * 0.52, s * half)} ${at(a, inner + h * 0.68, s * half * 0.56)}`,
    `${at(a, inner + h * 0.8, s * half * 0.26)} ${at(a, inner + h * 0.92, s * half * 0.12)} ${at(a, outer, 0)}`,
  ];
  const [l1, l2] = side(-1);
  const back1 = `${at(a, inner + h * 0.92, half * 0.12)} ${at(a, inner + h * 0.8, half * 0.26)} ${at(a, inner + h * 0.68, half * 0.56)}`;
  const back2 = `${at(a, inner + h * 0.52, half)} ${at(a, inner + h * 0.3, half * 1.12)} ${at(a, inner, half * 0.86)}`;
  return `M${at(a, inner, -half * 0.86)}C${l1}C${l2}C${back1}C${back2}Z`;
};

const dot = (r: number, size: number) => (a: number) =>
  `M${at(a, r, -size)}A${size} ${size} 0 1 1 ${at(a, r, size)}A${size} ${size} 0 1 1 ${at(a, r, -size)}Z`;

const BACK = ring(PETALS, STEP / 2, petal(67, 87, WIDTH * 1.03));
const FRONT = ring(PETALS, 0, petal(67, 91, WIDTH));
const HEARTS = ring(PETALS, 0, petal(71.5, 84, WIDTH * 0.4));
const RAYS = ring(PETALS, 0, (a) => `M${at(a, 91, 0)}L${at(a, 96, 0)}`);
const TIPS = ring(PETALS, 0, dot(97.6, 1.1));
const BERRIES = ring(PETALS, STEP / 2, dot(89.4, 0.9));
const BEADS = ring(PETALS * 2, 0, dot(64.4, 0.85));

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
          <Path d={BACK} fill={COLORS.lapisDeep} stroke={COLORS.gold} strokeWidth={0.6} />
          <Path d={FRONT} fill={COLORS.lapisLight} stroke={COLORS.gold} strokeWidth={1} strokeLinejoin="round" />
          <Path d={HEARTS} fill={COLORS.gold} />
          <Path d={RAYS} stroke={COLORS.gold} strokeWidth={0.7} />
          <Path d={TIPS} fill={COLORS.gold} />
          <Path d={BERRIES} fill={COLORS.vermilion} />
          <Circle cx={100} cy={100} r={67.6} fill={COLORS.lapisDeep} stroke={COLORS.gold} strokeWidth={1.2} />
          <Path d={BEADS} fill={COLORS.gold} />
          <Circle cx={100} cy={100} r={61} fill={COLORS.lapisDeep} stroke={COLORS.gold} strokeWidth={1.2} />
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
      <Path d="M50 75C41 69.5 29 67.5 15 69V33.5L20 31V65L50 71L80 65V31L85 33.5V69C71 67.5 59 69.5 50 75Z" fill={COLORS.gold} />
      <Path d="M50 37C42 30 31 27.5 19 29V64.5C31 63 42 65.5 50 72Z" fill={COLORS.paper} />
      <Path d="M50 37C58 30 69 27.5 81 29V64.5C69 63 58 65.5 50 72Z" fill="#E6EBFA" />
      <Path
        d="M25 36.5C32 36.2 39 38 44.5 41.5M25 43.5C32 43.2 39 45 44.5 48.5M25 50.5C32 50.2 39 52 44.5 55.5M75 36.5C68 36.2 61 38 55.5 41.5M75 43.5C68 43.2 61 45 55.5 48.5M75 50.5C68 50.2 61 52 55.5 55.5"
        fill="none"
        stroke={COLORS.lapisLight}
        strokeOpacity={0.55}
        strokeWidth={1.3}
        strokeLinecap="round"
      />
    </Svg>
  );
}
