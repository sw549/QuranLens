import { useEffect, useRef, useState } from "react";
import { AppState, BackHandler, View } from "react-native";
import { Alegreya_400Regular } from "@expo-google-fonts/alegreya/400Regular";
import { Alegreya_500Medium } from "@expo-google-fonts/alegreya/500Medium";
import { AlegreyaSans_500Medium } from "@expo-google-fonts/alegreya-sans/500Medium";
import { AlegreyaSans_700Bold } from "@expo-google-fonts/alegreya-sans/700Bold";
import { ScheherazadeNew_500Medium } from "@expo-google-fonts/scheherazade-new/500Medium";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCameraPermissions } from "expo-camera";
import { useFonts } from "expo-font";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PhotoDeclinedError, requestReflection } from "./api";
import { forgetAyahs, recentAyahs, rememberAyah } from "./recentAyahs";
import type { Reflection } from "./types";
import { CameraScreen } from "./ui/CameraScreen";
import { PrivacyScreen } from "./ui/PrivacyScreen";
import { ResultScreen } from "./ui/ResultScreen";
import { shared } from "./ui/theme";
import { DeclinedScreen, ErrorScreen, LoadingScreen } from "./ui/WaitingScreens";
import { WelcomeScreen } from "./ui/WelcomeScreen";

SplashScreen.preventAutoHideAsync().catch(() => {});

const AGREED_KEY = "agreedToSendPhotos";

type State =
  | { kind: "camera" }
  | { kind: "loading"; photoUri: string }
  | { kind: "result"; photoUri: string; photoAspect: number; data: Reflection }
  | { kind: "declined"; message: string }
  | { kind: "error"; photoUri?: string; message: string };

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Alegreya_400Regular,
    Alegreya_500Medium,
    AlegreyaSans_500Medium,
    AlegreyaSans_700Bold,
    ScheherazadeNew_500Medium,
  });
  const [permission, requestPermission, checkPermission] = useCameraPermissions();
  // The starter page opens the app every time, even once the camera is allowed.
  const [started, setStarted] = useState(false);
  // Both stores require a clear yes before a photo goes to an outside AI service. Null while loading.
  const [agreed, setAgreed] = useState<boolean | null>(null);
  const [asking, setAsking] = useState(false);
  const ready = (fontsLoaded || !!fontError) && !!permission && agreed !== null;

  useEffect(() => {
    AsyncStorage.getItem(AGREED_KEY)
      .then((saved) => setAgreed(saved === "yes"))
      .catch(() => setAgreed(false));
  }, []);

  function agree() {
    setAgreed(true);
    setAsking(false);
    AsyncStorage.setItem(AGREED_KEY, "yes").catch(() => {});
    openCamera();
  }

  /** Takes back the yes, so the next photo asks again, and clears the ayahs that went with photos. */
  function stopSending() {
    setAgreed(false);
    setStarted(false);
    AsyncStorage.removeItem(AGREED_KEY).catch(() => {});
    forgetAyahs();
  }

  async function openCamera() {
    const granted = permission?.granted || (await requestPermission()).granted;
    if (granted) setStarted(true);
  }

  // Android's back gesture leaves the question instead of closing the app.
  useEffect(() => {
    if (!asking) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setAsking(false);
      return true;
    });
    return () => sub.remove();
  }, [asking]);

  // Notice when the person comes back from the phone's settings having allowed the camera.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") checkPermission().catch(() => {});
    });
    return () => sub.remove();
  }, [checkPermission]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!ready ? (
        <View style={shared.lapisScreen} />
      ) : asking ? (
        <PrivacyScreen onYes={agree} onNo={() => setAsking(false)} />
      ) : started && agreed && permission.granted ? (
        <Main onStopSending={stopSending} />
      ) : (
        <WelcomeScreen
          canUseCamera={permission.granted || permission.canAskAgain}
          onStart={() => (agreed ? openCamera() : setAsking(true))}
        />
      )}
    </SafeAreaProvider>
  );
}

function Main({ onStopSending }: { onStopSending: () => void }) {
  const [state, setState] = useState<State>({ kind: "camera" });
  // The request in progress. Leaving the loading screen aborts it, and its late answer is ignored.
  const request = useRef<AbortController | null>(null);

  async function reflectOn(photoUri: string) {
    const controller = new AbortController();
    request.current = controller;
    setState({ kind: "loading", photoUri });
    try {
      // Shrink the photo so it uploads quickly and costs less to analyse.
      const rendered = await ImageManipulator.manipulate(photoUri).resize({ width: 1024 }).renderAsync();
      const small = await rendered.saveAsync({ compress: 0.6, format: SaveFormat.JPEG, base64: true });
      if (controller.signal.aborted) return;
      if (!small.base64) throw new Error("Couldn't process the photo.");

      const data = await requestReflection(small.base64, await recentAyahs(), controller.signal);
      if (controller.signal.aborted) return;
      rememberAyah(data.passages[0].reference);
      setState({ kind: "result", photoUri, photoAspect: small.width / small.height, data });
    } catch (e) {
      if (controller.signal.aborted) return;
      if (e instanceof PhotoDeclinedError) return setState({ kind: "declined", message: e.message });
      setState({ kind: "error", photoUri, message: e instanceof Error ? e.message : "Something went wrong." });
    }
  }

  function backToCamera() {
    request.current?.abort();
    setState({ kind: "camera" });
  }

  // Android's back gesture returns to the camera instead of closing the app.
  const onCamera = state.kind === "camera";
  useEffect(() => {
    if (onCamera) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      backToCamera();
      return true;
    });
    return () => sub.remove();
  }, [onCamera]);

  switch (state.kind) {
    case "camera":
      return <CameraScreen onPhoto={reflectOn} onError={(message) => setState({ kind: "error", message })} />;
    case "loading":
      return <LoadingScreen photoUri={state.photoUri} onCancel={backToCamera} />;
    case "declined":
      return <DeclinedScreen message={state.message} onNewPhoto={backToCamera} />;
    case "error": {
      const { photoUri, message } = state;
      return (
        <ErrorScreen
          photoUri={photoUri}
          message={message}
          onRetry={() => photoUri && reflectOn(photoUri)}
          onNewPhoto={backToCamera}
        />
      );
    }
    case "result":
      return (
        <ResultScreen
          photoUri={state.photoUri}
          photoAspect={state.photoAspect}
          data={state.data}
          onNewPhoto={backToCamera}
          onStopSending={onStopSending}
        />
      );
  }
}
