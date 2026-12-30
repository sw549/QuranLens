import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { sendReport } from "../api";
import type { Reflection, ReportReason } from "../types";
import { COLORS, FONTS } from "./theme";

const REASONS: { reason: ReportReason; label: string }[] = [
  { reason: "offensive", label: "It is offensive or hurtful" },
  { reason: "wrong_verse", label: "The verse doesn’t fit" },
  { reason: "other", label: "Something else is wrong" },
];

/** Lets people report what the AI wrote without leaving the app, which Google Play requires. */
export function ReportLink({ data }: { data: Reflection }) {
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

  if (step === "sent") return <Text style={styles.note}>Thank you. Your report was sent.</Text>;
  if (step === "sending") return <Text style={styles.note}>Sending your report…</Text>;
  return (
    <View style={styles.box}>
      <Text accessibilityRole="button" style={styles.link} onPress={() => setStep(step === "closed" ? "open" : "closed")}>
        Report this result
      </Text>
      {step === "failed" && <Text style={styles.note}>That didn’t send. Please try again.</Text>}
      {step !== "closed" &&
        REASONS.map(({ reason, label }) => (
          <Text key={reason} accessibilityRole="button" style={styles.reason} onPress={() => send(reason)}>
            {label}
          </Text>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "flex-start", paddingTop: 10 },
  link: { fontFamily: FONTS.sansBold, fontSize: 16, lineHeight: 22, color: COLORS.lapis, paddingHorizontal: 22, paddingVertical: 11 },
  note: { fontFamily: FONTS.sans, fontSize: 16, lineHeight: 22, color: COLORS.inkSoft, paddingHorizontal: 22, paddingVertical: 11 },
  reason: {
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
