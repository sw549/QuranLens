import { Linking, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { PRIVACY_URL } from "../config";
import { Button, Spacer } from "./controls";
import { StarryGround } from "./StarryGround";
import { shared } from "./theme";

type Props = { yes: string; onYes: () => void; no: string; onNo: () => void };

/**
 * Says where photos go. Apple (5.1.2) and Google need a clear yes to this before the first photo is sent,
 * so keep the AI company's name and the two choices. Must match backend/public/privacy.html.
 */
export function PrivacyScreen({ yes, onYes, no, onNo }: Props) {
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={0.38} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={shared.title} accessibilityRole="header">
          Your photos
        </Text>
        <Text style={shared.body}>
          To find verses, QuranLens sends each photo you take or choose to our server, and on to Claude, an AI service made
          by Anthropic.
        </Text>
        <Text style={shared.body}>
          We don’t keep your photos. Anthropic normally deletes them within 30 days, and doesn’t train its AI on them.
        </Text>
        <Text style={shared.body}>Please avoid photos of private papers, or of people who haven’t agreed.</Text>
        <Spacer h={28} />
        <Button label={yes} onPress={onYes} />
        <Spacer h={8} />
        <Button kind="quiet" label={no} onPress={onNo} />
        <Button kind="quiet" label="Read the privacy policy" onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})} />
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
          <PrivacyScreen yes="Close" onYes={onClose} no="Stop sending my photos" onNo={onStopSending} />
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, paddingVertical: 24 },
});
