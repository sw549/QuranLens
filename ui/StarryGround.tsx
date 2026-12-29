import { useId, useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { COLORS } from "./theme";

const TILE = 64;

/** Eight-pointed stars that touch at their tips, leaving crosses between them: a classic tilework pattern. */
function stars(width: number, height: number) {
  let d = "";
  const columns = Math.ceil(width / TILE / 2);
  for (let y = 0; y <= height + TILE; y += TILE) {
    for (let c = -columns; c <= columns; c++) {
      const x = width / 2 + c * TILE;
      for (let i = 0; i < 16; i++) {
        const r = (TILE / 2) * (i % 2 ? 0.7654 : 1);
        const a = (i * Math.PI) / 8;
        d += `${i ? "L" : "M"}${(x + r * Math.sin(a)).toFixed(1)} ${(y - r * Math.cos(a)).toFixed(1)}`;
      }
      d += "Z";
    }
  }
  return d;
}

function usePaintId(name: string) {
  return name + useId().replace(/\W/g, "");
}

type GroundProps = {
  /** How far down the screen the soft glow is centred, from 0 to 1. */
  glowAt: number;
};

/** The background of the blue screens: a soft glow and a barely visible star pattern. */
export function StarryGround({ glowAt }: GroundProps) {
  const [{ width, height }, setSize] = useState<{ width: number; height: number }>(useWindowDimensions());
  const pattern = useMemo(() => stars(width, height), [width, height]);
  const glow = usePaintId("glow");
  const fade = usePaintId("fade");
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id={glow} gradientUnits="userSpaceOnUse" cx={width / 2} cy={height * glowAt} r={height * 0.42}>
            <Stop offset={0} stopColor={COLORS.lapisLight} stopOpacity={0.75} />
            <Stop offset={1} stopColor={COLORS.lapisLight} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={fade} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={height}>
            <Stop offset={0} stopColor="#fff" stopOpacity={0.13} />
            <Stop offset={0.5} stopColor="#fff" stopOpacity={0.03} />
            <Stop offset={0.8} stopColor="#fff" stopOpacity={0.03} />
            <Stop offset={1} stopColor="#fff" stopOpacity={0.13} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill={`url(#${glow})`} />
        <Path d={pattern} fill="none" stroke={`url(#${fade})`} strokeWidth={1} />
      </Svg>
    </View>
  );
}

type BandProps = { height: number; color: string; opacity: number; strongest: "top" | "bottom" };

/**
 * A strip of the same pattern that fades to nothing. The reading page uses it only at the edges,
 * so that no pattern ever sits behind the Quran text or the reflection.
 */
export function StarBand({ height, color, opacity, strongest }: BandProps) {
  const [width, setWidth] = useState(0);
  const pattern = useMemo(() => stars(width, height), [width, height]);
  const fade = usePaintId("band");
  const top = strongest === "top";
  return (
    <View
      style={[styles.band, { height }, top ? { top: 0 } : { bottom: 0 }]}
      pointerEvents="none"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={fade} gradientUnits="userSpaceOnUse" x1={0} y1={top ? 0 : height} x2={0} y2={top ? height : 0}>
              <Stop offset={0} stopColor={color} stopOpacity={opacity} />
              <Stop offset={1} stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={pattern} fill="none" stroke={`url(#${fade})`} strokeWidth={1} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { position: "absolute", left: 0, right: 0, overflow: "hidden" },
});
