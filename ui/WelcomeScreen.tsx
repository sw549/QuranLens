import { Linking, Text, useWindowDimensions, View } from "react-native";
import type { PermissionResponse } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Spacer } from "./controls";
import { Book, Shamsa } from "./Shamsa";
import { StarryGround } from "./StarryGround";
import { shared } from "./theme";

// Our own words, not a translation: never show this as a quote or with a verse reference.
const TAGLINE = "His signs are all around you.\nLook, and reflect.";

type Props = { permission: PermissionResponse; onStart: () => void; onChoosePhoto: () => void };

export function WelcomeScreen({ permission, onStart, onChoosePhoto }: Props) {
  const canUseCamera = permission.granted || permission.canAskAgain;
  // Someone who said no to the camera can still use a photo they already have.
  const saidNo = permission.status === "denied";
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
            The camera is turned off for QuranLens. To turn it on, open settings, tap Permissions, then allow the camera.
          </Text>
        )}
        <Spacer h={32} />
        {canUseCamera ? (
          <Button label="Take a photo" onPress={onStart} />
        ) : (
          <Button label="Open settings" onPress={() => Linking.openSettings()} />
        )}
        {saidNo && (
          <>
            <Spacer h={8} />
            <Button kind="quiet" label="Choose from your gallery" onPress={onChoosePhoto} />
          </>
        )}
        {!permission.granted && canUseCamera && (
          <Text style={[shared.body, { marginTop: 20 }]}>
            Your phone will ask to use the camera. Photos you take are also saved to your gallery.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}
