import { Linking, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Spacer } from "./controls";
import { Book, Shamsa } from "./Shamsa";
import { shared } from "./theme";

type Props = { canUseCamera: boolean; onStart: () => void };

export function WelcomeScreen({ canUseCamera, onStart }: Props) {
  const { height } = useWindowDimensions();
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <View style={shared.centered}>
        <Shamsa size={Math.min(250, height * 0.3)}>
          <Book />
        </Shamsa>
        <Spacer h={36} />
        <Text style={[shared.title, { fontSize: 42, lineHeight: 48 }]}>QuranLens</Text>
        {canUseCamera ? (
          <>
            {/* Our own words, not a translation: never show this as a quote or with a verse reference. */}
            <Text style={[shared.title, { fontSize: 25, lineHeight: 33, marginTop: 14 }]}>
              His signs are all around you.{"\n"}Look, and reflect.
            </Text>
            <Text style={shared.body}>Take a photo to begin</Text>
          </>
        ) : (
          <Text style={shared.body}>
            The camera is turned off for QuranLens. Open settings, tap Permissions, then allow the camera.
          </Text>
        )}
        <Spacer h={32} />
        {canUseCamera ? (
          <Button label="Start" onPress={onStart} />
        ) : (
          <Button label="Open settings" onPress={() => Linking.openSettings()} />
        )}
      </View>
    </SafeAreaView>
  );
}
