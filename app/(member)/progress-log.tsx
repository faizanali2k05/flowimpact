import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { FormField } from "@/components/ui/FormField";
import { SectionCard } from "@/components/ui/SectionCard";
import { formatDate } from "@/lib/format";
import { DEMO_MEMBER_ID } from "@/lib/metrics";
import { actions, progressForMember, useStore } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

export default function ProgressLogScreen() {
  const logs = useStore(() => progressForMember(DEMO_MEMBER_ID));
  const [weight, setWeight] = useState("");
  const [completion, setCompletion] = useState("");
  const [energy, setEnergy] = useState("");
  const [notes, setNotes] = useState("");

  function submit() {
    const weightKg = Number(weight);
    const workoutCompletion = Math.max(0, Math.min(100, Number(completion) || 0));
    const energyLevel = Math.max(1, Math.min(10, Number(energy) || 5));
    if (!weightKg) {
      Alert.alert("Missing details", "Enter your current weight.");
      return;
    }
    actions.submitProgress({ memberId: DEMO_MEMBER_ID, weightKg, workoutCompletion, energyLevel, notes: notes.trim() || undefined });
    setWeight("");
    setCompletion("");
    setEnergy("");
    setNotes("");
    Alert.alert("Submitted", "Your weekly progress was sent to your trainer.");
  }

  return (
    <AppScreen eyebrow="Weekly Progress" title="Submit progress" subtitle="Log this week's stats for your trainer to review.">
      <View style={styles.wrap}>
        <SectionCard title="This week">
          <FormField label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="e.g. 78.5" />
          <FormField label="Workout completion (%)" value={completion} onChangeText={setCompletion} keyboardType="number-pad" placeholder="0 - 100" />
          <FormField label="Energy level (1-10)" value={energy} onChangeText={setEnergy} keyboardType="number-pad" placeholder="1 - 10" />
          <FormField label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="How did training feel this week?" />
          <AppButton icon="bar-chart-outline" label="Submit progress" onPress={submit} />
        </SectionCard>

        <SectionCard title={`History (${logs.length})`}>
          {logs.length === 0 ? (
            <Text style={styles.muted}>No logs yet. Submit your first week above.</Text>
          ) : (
            logs.map((log) => (
              <View key={log.id} style={styles.row}>
                <Text style={styles.rowDate}>{formatDate(log.weekStart)}</Text>
                <Text style={styles.rowStat}>
                  {log.weightKg}kg · {log.workoutCompletion}%
                </Text>
              </View>
            ))
          )}
        </SectionCard>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  muted: { color: colors.muted, fontSize: 13 },
  row: {
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.sm
  },
  rowDate: { color: colors.muted, fontSize: 13 },
  rowStat: { color: colors.ink, fontSize: 14, fontWeight: "700" }
});
