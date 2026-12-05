import { useRef, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { CameraView, useCameraPermissions } from "expo-camera";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { requestReflection } from "./api";
import type { Reflection } from "./types";

const COLORS = {
  bg: "#0F1F1A",
  card: "#FBF8F1",
  accent: "#C9A646",
  text: "#1E2A26",
  muted: "#5C6B66",
  light: "#F3EFE4",
};

type State =
  | { kind: "camera" }
  | { kind: "loading"; photoUri: string }
  | { kind: "result"; photoUri: string; data: Reflection }
  | { kind: "error"; photoUri?: string; message: string };

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [permission, requestPermission] = useCameraPermissions();
  const [state, setState] = useState<State>({ kind: "camera" });
  const [cameraReady, setCameraReady] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  async function onGo() {
    if (!cameraRef.current || !cameraReady) return;
    let photoUri: string | undefined;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      photoUri = photo.uri;
      setState({ kind: "loading", photoUri });

      // Shrink the photo so it uploads quickly and costs less to analyse.
      const rendered = await ImageManipulator.manipulate(photo.uri).resize({ width: 1024 }).renderAsync();
      const small = await rendered.saveAsync({ compress: 0.6, format: SaveFormat.JPEG, base64: true });
      if (!small.base64) throw new Error("Couldn't process the photo.");

      const data = await requestReflection(small.base64);
      setState({ kind: "result", photoUri, data });
    } catch (e) {
      setState({ kind: "error", photoUri, message: e instanceof Error ? e.message : "Something went wrong." });
    }
  }

  if (!permission) return <View style={styles.dark} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.dark, styles.center]}>
        <Text style={styles.title}>QuranLens</Text>
        <Text style={styles.lightText}>
          Point your camera at anything and receive a reflection from the Quran. To begin, allow camera access.
        </Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Allow camera</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (state.kind === "camera") {
    return (
      <View style={styles.dark}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setCameraReady(true)} />
        <SafeAreaView style={styles.overlay} pointerEvents="box-none">
          <Text style={styles.overlayTitle}>QuranLens</Text>
          <View style={styles.bottom}>
            <Text style={styles.hint}>Point at anything, then tap Go</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go"
              style={({ pressed }) => [styles.goButton, pressed && { opacity: 0.8 }, !cameraReady && { opacity: 0.5 }]}
              onPress={onGo}
              disabled={!cameraReady}
            >
              <Text style={styles.goText}>Go</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const reset = () => {
    setCameraReady(false);
    setState({ kind: "camera" });
  };

  if (state.kind === "loading") {
    return (
      <SafeAreaView style={[styles.dark, styles.center]}>
        <Image source={{ uri: state.photoUri }} style={styles.thumb} />
        <ActivityIndicator size="large" color={COLORS.accent} style={{ marginTop: 24 }} />
        <Text style={[styles.lightText, { marginTop: 16 }]}>Looking and reflecting…</Text>
      </SafeAreaView>
    );
  }

  if (state.kind === "error") {
    return (
      <SafeAreaView style={[styles.dark, styles.center]}>
        {state.photoUri && <Image source={{ uri: state.photoUri }} style={styles.thumb} />}
        <Text style={[styles.lightText, { marginTop: 24 }]}>{state.message}</Text>
        <Pressable style={styles.button} onPress={reset}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const { data, photoUri } = state;
  return (
    <SafeAreaView style={styles.dark} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Image source={{ uri: photoUri }} style={styles.photo} />
        <Text style={styles.scene}>{data.scene}</Text>

        {data.passages.map((p) => (
          <View key={p.reference} style={styles.card}>
            <Text style={styles.refLine}>
              {p.surahTransliteration} ({p.surahTranslation}) · {p.reference}
            </Text>
            {p.verses.map((v) => (
              <View key={v.ayah} style={styles.verse}>
                <Text style={styles.arabic}>
                  {v.arabic} ﴿{toArabicDigits(v.ayah)}﴾
                </Text>
                <Text style={styles.english}>
                  <Text style={styles.ayahNum}>{v.ayah}. </Text>
                  {v.english}
                </Text>
              </View>
            ))}
            <Text style={styles.connection}>{p.connection}</Text>
          </View>
        ))}

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Reflection</Text>
          <Text style={styles.reflection}>{data.reflection}</Text>
        </View>

        <Text style={styles.footnote}>
          Verse text: Uthmani script and Saheeh International translation, looked up from a verified dataset. The
          reflection is written by AI and is not a religious ruling.
        </Text>

        <Pressable style={[styles.button, { alignSelf: "center" }]} onPress={reset}>
          <Text style={styles.buttonText}>Take another</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function toArabicDigits(n: number) {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

const styles = StyleSheet.create({
  dark: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: "center", justifyContent: "center", padding: 24 },
  title: { color: COLORS.accent, fontSize: 32, fontWeight: "700", marginBottom: 16 },
  lightText: { color: COLORS.light, fontSize: 16, textAlign: "center", lineHeight: 24 },
  button: { marginTop: 24, backgroundColor: COLORS.accent, paddingVertical: 14, paddingHorizontal: 32, borderRadius: 28 },
  buttonText: { color: COLORS.bg, fontSize: 17, fontWeight: "700" },
  overlay: { flex: 1, justifyContent: "space-between" },
  overlayTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 12,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowRadius: 6,
  },
  bottom: { alignItems: "center", paddingBottom: 32 },
  hint: { color: "#fff", fontSize: 15, marginBottom: 16, textShadowColor: "rgba(0,0,0,0.7)", textShadowRadius: 6 },
  goButton: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#fff",
  },
  goText: { color: COLORS.bg, fontSize: 24, fontWeight: "800" },
  thumb: { width: 200, height: 260, borderRadius: 16 },
  scroll: { padding: 16, paddingBottom: 48 },
  photo: { width: "100%", aspectRatio: 3 / 4, borderRadius: 16 },
  scene: { color: COLORS.light, fontSize: 15, fontStyle: "italic", marginVertical: 12, textAlign: "center" },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 14 },
  refLine: { color: COLORS.muted, fontSize: 13, fontWeight: "600", marginBottom: 8 },
  verse: { marginBottom: 12 },
  arabic: { fontSize: 24, lineHeight: 44, color: COLORS.text, textAlign: "right", writingDirection: "rtl" },
  english: { fontSize: 16, lineHeight: 24, color: COLORS.text, marginTop: 6 },
  ayahNum: { color: COLORS.accent, fontWeight: "700" },
  connection: { fontSize: 14, color: COLORS.muted, fontStyle: "italic", borderTopWidth: 1, borderTopColor: "#E5DFCF", paddingTop: 8 },
  sectionLabel: { color: COLORS.accent, fontSize: 13, fontWeight: "700", letterSpacing: 1, marginBottom: 6, textTransform: "uppercase" },
  reflection: { fontSize: 16, lineHeight: 25, color: COLORS.text },
  footnote: { color: "#9FB0AA", fontSize: 12, textAlign: "center", marginVertical: 12, lineHeight: 18 },
});
