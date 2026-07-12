import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { Chips } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { SectionCard } from "@/components/ui/SectionCard";
import { Sheet } from "@/components/ui/Sheet";
import { formatDate } from "@/lib/format";
import { DEMO_TRAINER_ID } from "@/lib/metrics";
import { actions, memberById, membersForTrainer, useStore } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

export default function TrainerPlansScreen() {
  const plans = useStore((s) => s.exercisePlans.filter((p) => p.trainerId === DEMO_TRAINER_ID));
  const assigned = membersForTrainer(DEMO_TRAINER_ID);

  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [days, setDays] = useState("");

  function submit() {
    if (!memberId || !title.trim()) {
      Alert.alert("Missing details", "Pick a member and add a plan title.");
      return;
    }
    actions.addPlan({
      memberId,
      trainerId: DEMO_TRAINER_ID,
      title: title.trim(),
      description: description.trim() || undefined,
      days: days
        .split("\n")
        .map((d) => d.trim())
        .filter(Boolean)
    });
    setMemberId(null);
    setTitle("");
    setDescription("");
    setDays("");
    setOpen(false);
  }

  return (
    <AppScreen
      eyebrow="Trainer"
      title="Exercise plans"
      subtitle="Build and assign workout plans to your members."
      right={<AppButton icon="add" label="New" onPress={() => setOpen(true)} style={styles.addBtn} />}
    >
      {plans.length === 0 ? (
        <EmptyState icon="fitness-outline" title="No plans yet" body="Create a plan and assign it to a member." />
      ) : (
        <View style={styles.list}>
          {plans.map((plan) => (
            <SectionCard key={plan.id} title={plan.title} subtitle={`${memberById(plan.memberId)?.name ?? "Member"} · ${formatDate(plan.createdAt)}`}>
              {plan.description ? <Text style={styles.text}>{plan.description}</Text> : null}
              {plan.days.map((day, i) => (
                <Text key={i} style={styles.day}>• {day}</Text>
              ))}
            </SectionCard>
          ))}
        </View>
      )}

      <Sheet visible={open} title="New exercise plan" onClose={() => setOpen(false)}>
        <View>
          <Text style={styles.label}>Member</Text>
          <Chips options={assigned.map((m) => ({ label: m.name, value: m.id }))} value={memberId} onChange={setMemberId} />
        </View>
        <FormField label="Plan title" value={title} onChangeText={setTitle} placeholder="e.g. Strength Base – Phase 1" />
        <FormField label="Description" value={description} onChangeText={setDescription} multiline placeholder="Goal, duration, focus" />
        <FormField label="Days (one per line)" value={days} onChangeText={setDays} multiline placeholder={"Mon: Push\nWed: Pull\nFri: Legs"} hint="Each line becomes a training day." />
        <AppButton icon="fitness-outline" label="Assign plan" onPress={submit} />
      </Sheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  addBtn: { minHeight: 38, paddingHorizontal: spacing.md },
  text: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  day: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    marginBottom: 6,
    textTransform: "uppercase"
  }
});
