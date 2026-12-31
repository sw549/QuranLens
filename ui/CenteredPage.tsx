import type { ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StarryGround } from "./StarryGround";
import { shared } from "./theme";

/** A blue page with its content in the middle. It scrolls when large text on a small phone doesn't fit. */
export function CenteredPage({ glowAt, children }: { glowAt: number; children: ReactNode }) {
  return (
    <SafeAreaView style={shared.lapisScreen}>
      <StarryGround glowAt={glowAt} />
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, paddingVertical: 12 },
});
