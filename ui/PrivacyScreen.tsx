import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PRIVACY_URL } from "../config";
import { Button, Spacer } from "./controls";
import { StarryGround } from "./StarryGround";
import { COLORS, FONTS, shared } from "./theme";

type Props = { onYes: () => void; onNo: () => void };

/**
 * Says where photos go. Apple (5.1.2) and Google need a clear yes to this before the first photo is sent,
 * so keep the app's name, "sends only the photos you take or choose", Claude's name and the two choices. "Photos", because it
 * is asked only once. The details are in backend/public/privacy.html.
 */
export function PrivacyScreen({ onYes, onNo }: Props) {
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.38} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={shared.title} accessibilityRole="header">
          Before you begin
        </Text>
        <Text style={styles.disclosure}>
          QuranLens sends only the photos you take or choose to Claude, an AI service, to find verses that fit what you
          see.
        </Text>
        <Text style={styles.disclosure}>Your photos are not used to train AI.</Text>
        <Spacer h={28} />
        <Button label="I agree" onPress={onYes} />
        <Spacer h={8} />
        <View style={styles.choices}>
          <Button kind="quiet" label="Not now" onPress={onNo} />
          <Button kind="quiet" label="Privacy policy" onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  disclosure: { fontFamily: FONTS.sans, fontSize: 21, lineHeight: 30, color: COLORS.onLapis, textAlign: "center", marginTop: 12 },
  choices: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  page: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, paddingVertical: 24 },
});
