import { useMemo } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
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

/** The starter page's background: a soft glow behind the medallion and a barely visible star pattern. */
export function StarryGround() {
  const { width, height } = useWindowDimensions();
  const pattern = useMemo(() => stars(width, height), [width, height]);
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="glow" gradientUnits="userSpaceOnUse" cx={width / 2} cy={height * 0.34} r={height * 0.42}>
          <Stop offset={0} stopColor={COLORS.lapisLight} stopOpacity={0.75} />
          <Stop offset={1} stopColor={COLORS.lapisLight} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="fade" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={height}>
          <Stop offset={0} stopColor="#fff" stopOpacity={0.13} />
          <Stop offset={0.5} stopColor="#fff" stopOpacity={0.03} />
          <Stop offset={0.8} stopColor="#fff" stopOpacity={0.03} />
          <Stop offset={1} stopColor="#fff" stopOpacity={0.13} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#glow)" />
      <Path d={pattern} fill="none" stroke="url(#fade)" strokeWidth={1} />
    </Svg>
  );
}
