import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CameraView } from "expo-camera";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import { pickPhoto, saveToGallery } from "../photos";
import { RoundButton } from "./controls";
import { Shamsa } from "./Shamsa";
import { StarryGround } from "./StarryGround";
import { COLORS, FONTS, shared } from "./theme";

type Props = { onPhoto: (uri: string) => void; onError: (message: string) => void };

export function CameraScreen({ onPhoto, onError }: Props) {
  const cameraRef = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [light, setLight] = useState(false);

  async function takePhoto() {
    if (!cameraRef.current || !ready || busy) return;
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      void saveToGallery(photo.uri);
      onPhoto(photo.uri);
    } catch {
      onError("The camera couldn't take that photo.");
    }
  }

  async function choosePhoto() {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await pickPhoto();
      if (uri) onPhoto(uri);
      else setBusy(false);
    } catch {
      onError("Couldn't open that photo.");
    }
  }

  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.88} />
      <Text style={styles.name} maxFontSizeMultiplier={1.3}>
        QuranLens
      </Text>
      <View style={styles.finder}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={light}
          // The app stays upright, so an iPhone held sideways needs this to save the photo the right way up. Android does it already.
          responsiveOrientationWhenOrientationLocked
          onCameraReady={() => setReady(true)}
          onMountError={() => onError("The camera couldn't start.")}
        />
      </View>
      <Text style={styles.hint}>Point at anything, then tap Go</Text>
      <View style={styles.controls}>
        <RoundButton icon="gallery" label="Choose a photo from your phone" onPress={choosePhoto} disabled={busy} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go. Take the photo"
          disabled={!ready || busy}
          onPress={takePhoto}
          style={({ pressed }) => [pressed && { transform: [{ scale: 0.94 }] }, (!ready || busy) && { opacity: 0.5 }]}
        >
          <Shamsa size={132}>
            <View style={styles.go}>
              <Text allowFontScaling={false} style={styles.goText}>
                Go
              </Text>
            </View>
          </Shamsa>
        </Pressable>
        <RoundButton icon="light" label="Light" on={light} onPress={() => setLight(!light)} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  name: {
    fontFamily: FONTS.serifMedium,
    fontSize: 24,
    lineHeight: 30,
    color: COLORS.onLapis,
    textAlign: "center",
    paddingVertical: 8,
  },
  finder: { flex: 1, borderRadius: 28, overflow: "hidden", backgroundColor: COLORS.lapisDeep },
  hint: { fontFamily: FONTS.sans, fontSize: 18, lineHeight: 24, color: COLORS.onLapis, textAlign: "center", marginTop: 16 },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingTop: 8,
    paddingBottom: 14,
  },
  go: { ...StyleSheet.absoluteFill, backgroundColor: COLORS.paper, alignItems: "center", justifyContent: "center" },
  goText: { fontFamily: FONTS.sansBold, fontSize: 30, color: COLORS.lapis },
});
