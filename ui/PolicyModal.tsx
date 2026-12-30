import { Linking, Modal, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { PRIVACY_URL } from "../config";
import { Button } from "./controls";
import { COLORS, shared } from "./theme";

type Props = { visible: boolean; onClose: () => void; onStopSending: () => void };

/** The privacy policy itself, with the button that takes back the yes given on the consent page. Apple requires that. */
export function PolicyModal({ visible, onClose, onStopSending }: Props) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={shared.lapisScreen}>
          <WebView
            style={styles.page}
            source={{ uri: PRIVACY_URL }}
            // Links to other sites and the email address open outside the app.
            originWhitelist={["*"]}
            onShouldStartLoadWithRequest={({ url }) => {
              if (url.startsWith(PRIVACY_URL) || url === "about:blank") return true;
              Linking.openURL(url).catch(() => {});
              return false;
            }}
            renderError={() => (
              <View style={[StyleSheet.absoluteFill, styles.page, shared.centered]}>
                <Text style={[shared.body, { color: COLORS.ink }]}>
                  Couldn’t open the privacy policy. Check your internet connection.
                </Text>
              </View>
            )}
          />
          <View style={styles.bar}>
            <Button label="Close" onPress={onClose} />
            <Button kind="quiet" label="Stop sending my photos" onPress={onStopSending} />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.paper },
  bar: { alignItems: "center", paddingTop: 14, paddingBottom: 6 },
});
