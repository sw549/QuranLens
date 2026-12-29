import { useEffect, useRef, useState } from "react";
import { AppState, BackHandler, View } from "react-native";
import { Alegreya_400Regular } from "@expo-google-fonts/alegreya/400Regular";
import { Alegreya_500Medium } from "@expo-google-fonts/alegreya/500Medium";
import { AlegreyaSans_500Medium } from "@expo-google-fonts/alegreya-sans/500Medium";
import { AlegreyaSans_700Bold } from "@expo-google-fonts/alegreya-sans/700Bold";
import { ScheherazadeNew_500Medium } from "@expo-google-fonts/scheherazade-new/500Medium";
import { useCameraPermissions } from "expo-camera";
import { useFonts } from "expo-font";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PhotoDeclinedError, requestReflection } from "./api";
import { pickPhoto } from "./photos";
import type { Reflection } from "./types";
import { CameraScreen } from "./ui/CameraScreen";
import { ResultScreen } from "./ui/ResultScreen";
import { shared } from "./ui/theme";
import { DeclinedScreen, ErrorScreen, LoadingScreen } from "./ui/WaitingScreens";
import { WelcomeScreen } from "./ui/WelcomeScreen";

SplashScreen.preventAutoHideAsync().catch(() => {});

type State =
  | { kind: "camera" }
  | { kind: "loading"; photoUri: string }
  | { kind: "result"; photoUri: string; data: Reflection }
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
  // A photo chosen on the starter page by someone who has not allowed the camera.
  const [chosenPhoto, setChosenPhoto] = useState<string | null>(null);
  const ready = (fontsLoaded || !!fontError) && !!permission;

  async function start() {
    const granted = permission?.granted || (await requestPermission()).granted;
    if (granted) setStarted(true);
  }

  async function choosePhoto() {
    // If the picker can't open, the person simply stays on the starter page.
    const uri = await pickPhoto().catch(() => null);
    if (uri) setChosenPhoto(uri);
  }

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
      ) : chosenPhoto ? (
        <Main firstPhoto={chosenPhoto} onLeave={() => setChosenPhoto(null)} />
      ) : started && permission.granted ? (
        <Main />
      ) : (
        <WelcomeScreen permission={permission} onStart={start} onChoosePhoto={choosePhoto} />
      )}
    </SafeAreaProvider>
  );
}

type MainProps = {
  /** Start with this photo instead of the camera. */
  firstPhoto?: string;
  /** Where to go instead of the camera, for someone who has not allowed it. */
  onLeave?: () => void;
};

function Main({ firstPhoto, onLeave }: MainProps) {
  const [state, setState] = useState<State>(
    firstPhoto ? { kind: "loading", photoUri: firstPhoto } : { kind: "camera" },
  );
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

      const data = await requestReflection(small.base64, controller.signal);
      if (!controller.signal.aborted) setState({ kind: "result", photoUri, data });
    } catch (e) {
      if (controller.signal.aborted) return;
      if (e instanceof PhotoDeclinedError) return setState({ kind: "declined", message: e.message });
      setState({ kind: "error", photoUri, message: e instanceof Error ? e.message : "Something went wrong." });
    }
  }

  function backToCamera() {
    request.current?.abort();
    if (onLeave) onLeave();
    else setState({ kind: "camera" });
  }

  useEffect(() => {
    if (firstPhoto) reflectOn(firstPhoto);
  }, [firstPhoto]);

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
      return <ResultScreen photoUri={state.photoUri} data={state.data} onNewPhoto={backToCamera} />;
  }
}
