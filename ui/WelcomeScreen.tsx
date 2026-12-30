import { Linking, Platform, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Spacer } from "./controls";
import { Book, Shamsa } from "./Shamsa";
import { StarryGround } from "./StarryGround";
import { shared } from "./theme";

// Our own words, not a translation: never show this as a quote or with a verse reference.
const TAGLINE = "His signs are all around you.\nLook, and reflect.";

type Props = { canUseCamera: boolean; onStart: () => void };

export function WelcomeScreen({ canUseCamera, onStart }: Props) {
  const { height } = useWindowDimensions();
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.34} />
      <View style={shared.centered}>
        <Shamsa size={Math.min(250, height * 0.3)}>
          <Book />
        </Shamsa>
        <Spacer h={36} />
        <Text style={[shared.title, { fontSize: 42, lineHeight: 48 }]}>QuranLens</Text>
        {canUseCamera ? (
          <Text style={[shared.title, { fontSize: 25, lineHeight: 33, marginTop: 14 }]}>{TAGLINE}</Text>
        ) : (
          <Text style={shared.body}>
            {Platform.OS === "ios"
              ? "The camera is turned off for QuranLens. Open settings, then turn on Camera."
              : "The camera is turned off for QuranLens. Open settings, tap Permissions, then allow the camera."}
          </Text>
        )}
        <Spacer h={32} />
        {canUseCamera ? (
          <Button label="Take a photo" onPress={onStart} />
        ) : (
          <Button label="Open settings" onPress={() => Linking.openSettings()} />
        )}
      </View>
    </SafeAreaView>
  );
}
