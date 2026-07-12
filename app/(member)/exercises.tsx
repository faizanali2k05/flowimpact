import { AppScreen } from "@/components/layout/AppScreen";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionCard } from "@/components/ui/SectionCard";
import { StyleSheet, Text, View } from "react-native";
import { formatDate } from "@/lib/format";
import { DEMO_MEMBER_ID } from "@/lib/metrics";
import { plansForMember, trainerById, useStore } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

export default function ExercisesScreen() {
  const plans = useStore(() => plansForMember(DEMO_MEMBER_ID));

  return (
    <AppScreen eyebrow="Exercise Plans" title="Your workouts" subtitle="Plans your trainer has assigned to you.">
      {plans.length === 0 ? (
        <EmptyState icon="reader-outline" title="No plans yet" body="Your trainer will assign workout plans here." />
      ) : (
        <View style={styles.list}>
          {plans.map((plan) => (
            <SectionCard key={plan.id} title={plan.title} subtitle={`${trainerById(plan.trainerId)?.name ?? "Trainer"} · ${formatDate(plan.createdAt)}`}>
              {plan.description ? <Text style={styles.text}>{plan.description}</Text> : null}
              {plan.days.map((day, i) => (
                <Text key={i} style={styles.day}>• {day}</Text>
              ))}
            </SectionCard>
          ))}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  text: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  day: { color: colors.muted, fontSize: 13, lineHeight: 19 }
});
