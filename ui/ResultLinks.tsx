import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { sendReport } from "../api";
import type { Reflection, ReportReason } from "../types";
import { Icon } from "./controls";
import { COLORS, FONTS } from "./theme";

const REASONS: { reason: ReportReason; label: string }[] = [
  { reason: "offensive", label: "It is offensive or hurtful" },
  { reason: "wrong_verse", label: "The verse doesn’t fit" },
  { reason: "other", label: "Something else is wrong" },
];

type Props = { data: Reflection; onPrivacy: () => void };

/** The quiet line that ends every result. Google Play requires a way to report AI writing without leaving the app. */
export function ResultLinks({ data, onPrivacy }: Props) {
  const [step, setStep] = useState<"closed" | "open" | "sending" | "sent" | "failed">("closed");

  async function send(reason: ReportReason) {
    setStep("sending");
    try {
      await sendReport(reason, data);
      setStep("sent");
    } catch {
      setStep("failed");
    }
  }

  function toggleReport() {
    if (step === "closed") setStep("open");
    else if (step !== "sending") setStep("closed");
  }

  return (
    <View style={styles.box}>
      <View style={styles.line}>
        <IconLink icon="flag" label="Report this result" onPress={toggleReport} />
        <IconLink icon="lock" label="Privacy policy" onPress={onPrivacy} />
      </View>
      {step === "sending" && <Text style={styles.note}>Sending your report…</Text>}
      {step === "sent" && <Text style={styles.note}>Thank you. Your report was sent.</Text>}
      {step === "failed" && <Text style={styles.note}>That didn’t send. Please try again.</Text>}
      {(step === "open" || step === "failed") &&
        REASONS.map(({ reason, label }) => (
          <Text key={reason} accessibilityRole="button" style={styles.reason} onPress={() => send(reason)}>
            {label}
          </Text>
        ))}
    </View>
  );
}

function IconLink({ icon, label, onPress }: { icon: "flag" | "lock"; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} color={COLORS.inkSoft} size={21} />
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { paddingTop: 10 },
  // The icons have empty space around them, so they start a little further out to line up with the text above.
  line: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 16, paddingLeft: 17, paddingRight: 22 },
  link: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 48 },
  linkText: { fontFamily: FONTS.sans, fontSize: 16, lineHeight: 22, color: COLORS.inkSoft },
  note: { fontFamily: FONTS.sans, fontSize: 16, lineHeight: 22, color: COLORS.inkSoft, paddingHorizontal: 22, paddingVertical: 11 },
  reason: {
    alignSelf: "flex-start",
    fontFamily: FONTS.sans,
    fontSize: 17,
    lineHeight: 24,
    color: COLORS.ink,
    marginHorizontal: 22,
    marginBottom: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.line,
    overflow: "hidden",
  },
});
