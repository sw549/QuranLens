import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Spacer } from "./controls";
import { Shamsa } from "./Shamsa";
import { StarryGround } from "./StarryGround";
import { shared } from "./theme";

const SLOW_AFTER_MS = 12_000;

export function LoadingScreen({ photoUri, onCancel }: { photoUri: string; onCancel: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.38} />
      <View style={shared.centered}>
        <PhotoInShamsa uri={photoUri} spinning />
        <Spacer h={32} />
        <View accessibilityLiveRegion="polite">
          <Text style={shared.title}>Looking for verses</Text>
          <Text style={shared.body}>
            {slow ? "Still working. Some photos take a little longer." : "This usually takes a few moments."}
          </Text>
        </View>
        <Spacer h={20} />
        <Button kind="quiet" label="Cancel" onPress={onCancel} />
      </View>
    </SafeAreaView>
  );
}

type ErrorProps = { photoUri?: string; message: string; onRetry: () => void; onNewPhoto: () => void };

export function ErrorScreen({ photoUri, message, onRetry, onNewPhoto }: ErrorProps) {
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.38} />
      <View style={shared.centered}>
        {photoUri && <PhotoInShamsa uri={photoUri} />}
        <Spacer h={32} />
        <Text style={shared.title}>That didn’t work</Text>
        <Text style={shared.body}>{message}</Text>
        <Spacer h={28} />
        {photoUri && <Button label="Try this photo again" onPress={onRetry} />}
        <Spacer h={8} />
        <Button kind={photoUri ? "quiet" : "gold"} label="Take a new photo" onPress={onNewPhoto} />
      </View>
    </SafeAreaView>
  );
}

/** For a photo the server judged unsuitable. It is not shown again, and there is no retry. */
export function DeclinedScreen({ message, onNewPhoto }: { message: string; onNewPhoto: () => void }) {
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.38} />
      <View style={shared.centered}>
        <Text style={shared.title}>Let’s pause here</Text>
        <Text style={shared.body}>{message}</Text>
        <Spacer h={28} />
        <Button label="Take a new photo" onPress={onNewPhoto} />
      </View>
    </SafeAreaView>
  );
}

function PhotoInShamsa({ uri, spinning }: { uri: string; spinning?: boolean }) {
  const { height } = useWindowDimensions();
  return (
    <Shamsa size={Math.min(310, height * 0.38)} spinning={spinning}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel="Your photo" />
    </Shamsa>
  );
}
