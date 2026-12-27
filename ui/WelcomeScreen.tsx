import { Linking, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Spacer } from "./controls";
import { Book, Shamsa } from "./Shamsa";
import { shared } from "./theme";

type Props = { canAsk: boolean; onAllow: () => void };

export function WelcomeScreen({ canAsk, onAllow }: Props) {
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <View style={shared.centered}>
        <Shamsa size={250}>
          <Book />
        </Shamsa>
        <Spacer h={36} />
        <Text style={[shared.title, { fontSize: 42, lineHeight: 48 }]}>QuranLens</Text>
        <Text style={shared.body}>
          {canAsk
            ? "Photograph something around you and read verses of the Quran that relate to it."
            : "The camera is turned off for QuranLens. Open settings, tap Permissions, then allow the camera."}
        </Text>
        <Spacer h={32} />
        {canAsk ? (
          <Button label="Allow camera" onPress={onAllow} />
        ) : (
          <Button label="Open settings" onPress={() => Linking.openSettings()} />
        )}
      </View>
    </SafeAreaView>
  );
}
