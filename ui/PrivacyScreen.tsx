import { Linking, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { PRIVACY_URL } from "../config";
import { Button, Spacer } from "./controls";
import { StarryGround } from "./StarryGround";
import { COLORS, FONTS, shared } from "./theme";

type Props = { title?: string; yes: string; onYes: () => void; no: string; onNo: () => void };

/**
 * Says where photos go. Apple (5.1.2) and Google need a clear yes to this before the first photo is sent,
 * so keep the app's name, "sends only the photos you take or choose", Claude's name and the two choices. "Photos", because it
 * is asked only once. The details are in backend/public/privacy.html.
 */
export function PrivacyScreen({ title = "Before you begin", yes, onYes, no, onNo }: Props) {
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.38} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={shared.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.disclosure}>
          QuranLens sends only the photos you take or choose to Claude, an AI service, to find verses that fit what you
          see.
        </Text>
        <Text style={styles.disclosure}>Your photos are not used to train AI.</Text>
        <Spacer h={28} />
        <Button label={yes} onPress={onYes} />
        <Spacer h={8} />
        <View style={styles.choices}>
          <Button kind="quiet" label={no} onPress={onNo} />
          <Button kind="quiet" label="Privacy policy" onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type ModalProps = { visible: boolean; onClose: () => void; onStopSending: () => void };

/** The same page, opened later from the results, where the person can take back their yes. */
export function PrivacyModal({ visible, onClose, onStopSending }: ModalProps) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <View style={shared.lapisScreen}>
          <PrivacyScreen title="Your photos" yes="Close" onYes={onClose} no="Stop sending my photos" onNo={onStopSending} />
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  disclosure: { fontFamily: FONTS.sans, fontSize: 21, lineHeight: 30, color: COLORS.onLapis, textAlign: "center", marginTop: 12 },
  choices: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  page: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, paddingVertical: 24 },
});
